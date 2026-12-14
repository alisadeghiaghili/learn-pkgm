// @vitest-environment jsdom
/**
 * Mobile-friendly workspace (learn-sql 89bd27e parity, ported to the pkgm
 * shell): a tabbed terminal/graph workspace on phones, an error dot + live
 * package-count badge on the tabs, snap-back to the terminal when a level
 * starts, and the UI-guide focus switching panels into view. Plus the CSS
 * contracts jsdom cannot compute (dvh, safe-area, touch-action, 16px input).
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/ui/app';
import { setLocale } from '../src/i18n';
// The contract tests read the real files from disk. Vitest's `?raw` import
// resolves .css to an empty module, so fs it is — with the minimal ambient
// types in tests/node-readfiles.d.ts (no @types/node dependency, learn-sql
// parity).
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

function mountApp(): HTMLElement {
  document.body.innerHTML = '<div id="app"></div>';
  localStorage.clear();
  setLocale('en');
  const root = document.querySelector('#app') as HTMLElement;
  new App(root);
  return root;
}

function type(root: HTMLElement, cmd: string): void {
  const input = root.querySelector('#term-input') as HTMLInputElement;
  input.value = cmd;
  input.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
}

function tab(root: HTMLElement, id: 'terminal' | 'graph'): HTMLElement {
  return root.querySelector(`.mobile-tab[data-mobile-tab="${id}"]`) as HTMLElement;
}

function startLevelFromModal(root: HTMLElement, id: string): void {
  (root.querySelector('[data-action="levels"]') as HTMLButtonElement).click();
  (root.querySelector(`#levels-backdrop [data-level="${id}"]`) as HTMLButtonElement).click();
}

beforeEach(() => {
  // Keep the visitor counter off the network in tests.
  vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline'))));
});

describe('mobile tabs (learn-sql mobile-tab parity)', () => {
  it('mounts a two-tab workspace nav, terminal active by default', () => {
    const root = mountApp();
    const nav = root.querySelector('nav.mobile-tabs');
    expect(nav).toBeTruthy();
    expect(nav?.getAttribute('aria-label')).toBeTruthy();
    expect(root.querySelectorAll('.mobile-tab')).toHaveLength(2);
    expect(tab(root, 'terminal').classList.contains('active')).toBe(true);
    expect(tab(root, 'graph').classList.contains('active')).toBe(false);
    expect(tab(root, 'terminal').getAttribute('aria-selected')).toBe('true');
    expect(tab(root, 'graph').getAttribute('aria-selected')).toBe('false');
    expect(root.querySelector('.body')?.getAttribute('data-mobile-tab')).toBe('terminal');
  });

  it('switching tabs updates data-mobile-tab and the active states', () => {
    const root = mountApp();
    tab(root, 'graph').click();
    expect(root.querySelector('.body')?.getAttribute('data-mobile-tab')).toBe('graph');
    expect(tab(root, 'graph').classList.contains('active')).toBe(true);
    expect(tab(root, 'terminal').classList.contains('active')).toBe(false);
    tab(root, 'terminal').click();
    expect(root.querySelector('.body')?.getAttribute('data-mobile-tab')).toBe('terminal');
    expect(tab(root, 'terminal').classList.contains('active')).toBe(true);
  });

  it('starting a level snaps back to the terminal tab (learn-sql: reset to code)', () => {
    const root = mountApp();
    tab(root, 'graph').click();
    startLevelFromModal(root, 'pip-01');
    expect(root.querySelector('.body')?.getAttribute('data-mobile-tab')).toBe('terminal');
  });

  it('terminal tab carries a fail dot after an errored command, clears after a clean one', () => {
    const root = mountApp();
    const dot = () => tab(root, 'terminal').querySelector('.tab-dot') as HTMLElement;
    // Sandbox, no env: `pip list` fails with "No active environment."
    type(root, 'pip list');
    expect(dot()?.classList.contains('fail')).toBe(true);
    expect(dot()?.hidden).toBe(false);
    type(root, 'python -m venv .venv');
    expect(dot()?.classList.contains('fail')).toBe(false);
    expect(dot()?.hidden).toBe(true);
  });

  it('graph tab badge counts installed packages across envs', () => {
    const root = mountApp();
    const badge = () => tab(root, 'graph').querySelector('.tab-badge') as HTMLElement;
    expect(badge()?.textContent).toBe('0');
    startLevelFromModal(root, 'pip-02');
    type(root, 'pip install requests');
    // requests 2.32.3 pulls certifi + charset-normalizer + idna + urllib3 = 5.
    expect(badge()?.textContent).toBe('5');
  });

  it('UI guide focus switches the mobile tab so the highlighted panel is visible', () => {
    const root = mountApp();
    (root.querySelector('[data-action="help"]') as HTMLButtonElement).click();
    const vizFocus = root.querySelector(
      '[data-guide-highlight="viz"]',
    ) as HTMLButtonElement;
    expect(vizFocus).toBeTruthy();
    vizFocus.click();
    expect(root.querySelector('.body')?.getAttribute('data-mobile-tab')).toBe('graph');
    const termFocus = root.querySelector(
      '[data-guide-highlight="terminal"]',
    ) as HTMLButtonElement;
    termFocus.click();
    expect(root.querySelector('.body')?.getAttribute('data-mobile-tab')).toBe('terminal');
  });
});

describe('mobile CSS contracts (jsdom cannot compute styles)', () => {
  const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
  const css = readFileSync(resolve(process.cwd(), 'src/styles/main.css'), 'utf8');

  /** Extract one @media block: from its marker up to the next @media. */
  function mediaBlock(marker: string): string {
    const start = css.indexOf(marker);
    expect(start, `media block for ${marker}`).toBeGreaterThanOrEqual(0);
    const next = css.indexOf('@media', start + marker.length);
    return css.slice(start, next === -1 ? css.length : next);
  }

  it('viewport meta opts into the safe area (viewport-fit=cover)', () => {
    expect(html).toContain('viewport-fit=cover');
  });

  it('base layer: dvh height, no overscroll, no tap highlight, manipulation touch-action', () => {
    expect(css).toContain('height: 100dvh');
    expect(css).toContain('overscroll-behavior: none');
    expect(css).toContain('-webkit-tap-highlight-color: transparent');
    expect(css).toContain('touch-action: manipulation');
  });

  it('chrome respects the safe-area insets', () => {
    expect(css).toContain('env(safe-area-inset-top)');
    expect(css).toContain('env(safe-area-inset-bottom)');
    expect(css).toContain('env(safe-area-inset-left)');
  });

  it('touch/narrow devices get a 16px terminal input (no iOS auto-zoom)', () => {
    const block = mediaBlock('@media (hover: none) and (pointer: coarse)');
    expect(block).toContain('.term-input');
    expect(block).toContain('font-size: 16px');
  });

  it('≤720px defines the tabbed workspace driven by data-mobile-tab', () => {
    const block = mediaBlock('@media (max-width: 720px) {');
    expect(block).toContain('.mobile-tabs');
    expect(block).toContain('.mobile-tab');
    expect(block).toContain('.tab-dot');
    expect(block).toContain('.tab-badge');
    expect(block).toContain(".body[data-mobile-tab='terminal'] .panel:not(.terminal)");
    expect(block).toContain(".body[data-mobile-tab='graph'] .panel.terminal");
  });

  it('≤600px modals go full-width with a 92dvh cap and roomy footer buttons', () => {
    const block = mediaBlock('@media (max-width: 600px) {');
    expect(block).toContain('max-height: 92dvh');
    expect(block).toContain('min-height: 42px');
  });
});
