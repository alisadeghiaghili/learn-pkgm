// @vitest-environment jsdom
/**
 * Tab word-completion (learn-dvc parity): ghost suffix, one-word Tab
 * completion, repeat-Tab cycling, Esc clear, and candidate order
 * (level-solution extras → built-in library → history).
 */
import { describe, expect, it } from 'vitest';
import { TabCompleter } from '../src/ui/completion';

function setup(opts?: { extra?: string[]; history?: string[] }) {
  document.body.innerHTML = `
    <div class="term-input-wrap">
      <div class="term-ghost" id="ghost"></div>
      <input class="term-input" id="input" />
    </div>
    <div class="term-hint" id="hint" hidden></div>`;
  const input = document.querySelector('#input') as HTMLInputElement;
  const ghost = document.querySelector('#ghost') as HTMLElement;
  const hint = document.querySelector('#hint') as HTMLElement;
  const history = opts?.history ?? [];
  const completer = new TabCompleter(input, ghost, hint, {
    getExtra: () => opts?.extra ?? [],
    getHistory: () => history,
  });
  completer.attach();
  return { input, ghost, hint, completer };
}

function type(input: HTMLInputElement, value: string): void {
  input.value = value;
  input.dispatchEvent(new Event('input'));
}

function pressTab(input: HTMLInputElement): void {
  input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }));
}

describe('TabCompleter', () => {
  it('shows a ghost suffix for the rest of the current word', () => {
    const { input, ghost } = setup();
    type(input, 'pip inst');
    expect(ghost.dataset.visible).toBe('1');
    expect(ghost.textContent).toBe('all');
  });

  it('Tab completes one word at a time', () => {
    const { input } = setup();
    type(input, 'pip ins');
    pressTab(input);
    expect(input.value).toBe('pip install');
  });

  it('repeat Tab cycles through next-word candidates after a space', () => {
    const { input } = setup();
    type(input, 'pip install ');
    pressTab(input);
    expect(input.value).toBe('pip install requests');
    pressTab(input);
    // Second candidate: the -r requirements form.
    expect(input.value).toBe('pip install -r');
  });

  it('Tab advances to the next word when the current word is complete', () => {
    const { input } = setup();
    type(input, 'pip install');
    pressTab(input);
    expect(input.value).toBe('pip install requests');
    // Repeat Tab keeps cycling the next-word candidates from the new position.
    pressTab(input);
    expect(input.value).toBe('pip install -r');
  });

  it('Tab on a fully typed command is a no-op', () => {
    const { input } = setup();
    type(input, 'pip install requests');
    pressTab(input);
    expect(input.value).toBe('pip install requests');
  });

  it('ghost cues the next word once the current word is complete', () => {
    const { input, ghost } = setup();
    type(input, 'pip install');
    expect(ghost.dataset.visible).toBe('1');
    expect(ghost.textContent).toBe(' requests');
  });

  it('Esc clears the input and the ghost', () => {
    const { input, ghost } = setup();
    type(input, 'pip inst');
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    expect(input.value).toBe('');
    expect(ghost.dataset.visible).toBe('0');
  });

  it('level-solution extras come before the built-in library', () => {
    const { input } = setup({ extra: ['pip install pandas==2.2.3'] });
    // Empty current word: extras are offered ahead of the library's 'requests'.
    type(input, 'pip install ');
    pressTab(input);
    expect(input.value).toBe('pip install pandas==2.2.3');
  });

  it('recent history entries are offered as candidates', () => {
    const { input } = setup({ history: ['conda create -n geo python=3.11'] });
    // 'geo' matches no built-in command, so only the history entry can complete.
    type(input, 'conda create -n g');
    pressTab(input);
    expect(input.value).toBe('conda create -n geo');
  });

  it('no candidates leaves the input untouched', () => {
    const { input } = setup();
    type(input, 'zzz qqq');
    pressTab(input);
    expect(input.value).toBe('zzz qqq');
  });

  it('the built-in library covers the poetry track (audit 2026-12-14)', () => {
    const { input } = setup();
    type(input, 'poetry a');
    pressTab(input);
    expect(input.value).toBe('poetry add');
    type(input, 'poetry ');
    pressTab(input);
    expect(input.value).toContain('poetry ');
  });

  it('the built-in library covers the audit and uv-python forms (audit 2026-12-14)', () => {
    const { input } = setup();
    type(input, 'pip-aud');
    pressTab(input);
    expect(input.value).toBe('pip-audit');
    const other = setup();
    type(other.input, 'uv python l');
    pressTab(other.input);
    expect(other.input.value).toBe('uv python list');
  });
});

describe('TabCompleter hint (learn-dvc parity)', () => {
  it('setHint shows the Next line in the hint element', () => {
    const { hint, completer } = setup();
    completer.setHint('uv sync');
    expect(hint.hidden).toBe(false);
    expect(hint.textContent).toContain('uv sync');
  });

  it('the hint word is offered ahead of the library candidates', () => {
    const { input, completer } = setup();
    completer.setHint('uv sync');
    type(input, 'uv ');
    pressTab(input);
    // Library order would offer 'venv' first; the hint wins.
    expect(input.value).toBe('uv sync');
  });

  it('Tab on empty input types the hint first word', () => {
    const { input, completer } = setup();
    completer.setHint('pip install requests');
    pressTab(input);
    expect(input.value).toBe('pip');
  });

  it('the hint line returns after Esc clears a cycle preview', () => {
    const { input, hint, completer } = setup();
    completer.setHint('uv sync');
    type(input, 'uv ');
    pressTab(input); // 'sync' — the next-word cycle opens (hint first)
    pressTab(input); // 'venv' — preview line visible
    expect(hint.textContent).toContain('Tab word');
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    expect(input.value).toBe('');
    expect(hint.textContent).toContain('uv sync');
    expect(hint.hidden).toBe(false);
  });
});
