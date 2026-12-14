// @vitest-environment jsdom
/**
 * Lesson-one flow (user report 2026-12-14): the terminal "next command" hint
 * must advance as solution steps are executed — after `python -m venv .venv`
 * the guidance moves to `source .venv/bin/activate`, and clearing the level
 * removes it. learn-dvc setHint/solutionProgress parity.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/ui/app';
import { setLocale } from '../src/i18n';
import { resetOs, setOs } from '../src/core/os';

function mountApp(): HTMLElement {
  document.body.innerHTML = '<div id="app"></div>';
  localStorage.clear();
  setLocale('en');
  const root = document.querySelector('#app') as HTMLElement;
  new App(root);
  return root;
}

describe('lesson-one next-command hint', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline'))));
    // Pin the OS pick: this flow is written in unix activation form, and the
    // jsdom UA on a Windows host would otherwise detect Windows (the picker
    // defaults to the visitor's real OS — correct, but these assertions are
    // about the unix form).
    setOs('linux');
  });

  afterEach(() => resetOs());

  it('advances from step 1 to step 2, then clears on solve', () => {
    const root = mountApp();
    (root.querySelector('[data-action="levels"]') as HTMLElement).click();
    (root.querySelector('#levels-backdrop [data-level="pip-01"]') as HTMLElement).click();

    const hint = root.querySelector('#term-hint') as HTMLElement;
    const input = root.querySelector('#term-input') as HTMLInputElement;
    const type = (cmd: string) => {
      input.value = cmd;
      input.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    };

    // Level start: the first solution step is the guidance.
    expect(hint.hidden).toBe(false);
    expect(hint.textContent).toContain('python -m venv .venv');

    // Step 1 executed → guidance moves to the activation step.
    type('python -m venv .venv');
    expect(hint.textContent).toContain('source .venv/bin/activate');
    expect(hint.textContent).not.toContain('python -m venv');

    // Step 2 executed → level solved, no next step remains.
    type('source .venv/bin/activate');
    expect(hint.hidden).toBe(true);
    expect(root.querySelector('#stat-status')?.textContent).toContain('solved');
  });

  it('undo rewinds the guidance to the previous step', () => {
    const root = mountApp();
    (root.querySelector('[data-action="levels"]') as HTMLElement).click();
    (root.querySelector('#levels-backdrop [data-level="pip-01"]') as HTMLElement).click();
    const hint = root.querySelector('#term-hint') as HTMLElement;
    const input = root.querySelector('#term-input') as HTMLInputElement;
    const type = (cmd: string) => {
      input.value = cmd;
      input.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    };

    type('python -m venv .venv');
    expect(hint.textContent).toContain('source .venv/bin/activate');
    type('undo');
    expect(hint.textContent).toContain('python -m venv .venv');
  });

  it('sandbox shows no next-command hint', () => {
    const root = mountApp();
    const hint = root.querySelector('#term-hint') as HTMLElement;
    expect(hint.hidden).toBe(true);
  });
});

describe('next-command hint under the Windows OS pick (audit 2026-12-14)', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline'))));
    setOs('windows');
  });

  afterEach(() => resetOs());

  function mount(): HTMLElement {
    document.body.innerHTML = '<div id="app"></div>';
    localStorage.clear();
    setLocale('en');
    const root = document.querySelector('#app') as HTMLElement;
    new App(root);
    (root.querySelector('[data-action="levels"]') as HTMLElement).click();
    (root.querySelector('#levels-backdrop [data-level="pip-01"]') as HTMLElement).click();
    return root;
  }

  function typer(root: HTMLElement): (cmd: string) => void {
    const input = root.querySelector('#term-input') as HTMLInputElement;
    return (cmd: string) => {
      input.value = cmd;
      input.dispatchEvent(
        new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }),
      );
    };
  }

  it('shows the Windows activation form and the Windows form advances the step', () => {
    const root = mount();
    const hint = root.querySelector('#term-hint') as HTMLElement;
    const type = typer(root);

    expect(hint.textContent).toContain('python -m venv .venv');
    type('python -m venv .venv');
    // Display adapts to the pick …
    expect(hint.textContent).toContain('.venv\\Scripts\\activate');
    expect(hint.textContent).not.toContain('source .venv/bin/activate');
    // … and typing the Windows form marks the unix-form solution step done.
    type('.venv\\Scripts\\activate');
    expect(hint.hidden).toBe(true);
    expect(root.querySelector('#stat-status')?.textContent).toContain('solved');
  });

  it('the hint meta command shows the Windows form', () => {
    const root = mount();
    const type = typer(root);
    type('clear'); // drop the level brief (it lists every OS form by design)
    type('hint');
    const term = root.querySelector('#term-scroll')?.textContent ?? '';
    expect(term).toContain('.venv\\Scripts\\activate');
    expect(term).not.toContain('source .venv/bin/activate');
  });

  it('the revealed solution shows the Windows form', () => {
    const root = mount();
    const type = typer(root);
    type('python -m venv .venv');
    type('pip list'); // no active env → error → solution gate unlocks
    type('clear');
    type('solution');
    const term = root.querySelector('#term-scroll')?.textContent ?? '';
    expect(term).toContain('.venv\\Scripts\\activate');
  });
});