// @vitest-environment jsdom
/**
 * Lesson-one flow (user report 2026-12-14): the terminal "next command" hint
 * must advance as solution steps are executed — after `python -m venv .venv`
 * the guidance moves to `source .venv/bin/activate`, and clearing the level
 * removes it. learn-dvc setHint/solutionProgress parity.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/ui/app';
import { setLocale } from '../src/i18n';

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
  });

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