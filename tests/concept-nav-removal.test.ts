// @vitest-environment jsdom
/**
 * The top nav drawer must NOT carry a "Concepts & Quiz" button anymore.
 * Concept lessons stay part of the curriculum: each one is reachable from
 * its dashed row inside the Levels modal (concept-inline), and progress /
 * celebrations are unchanged. These tests boot the real main.ts wiring so a
 * re-introduced drawer button fails the suite.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { setLocale } from '../src/i18n';

async function boot(): Promise<HTMLElement> {
  document.body.innerHTML = '<div id="app"></div>';
  localStorage.clear();
  setLocale('en');
  vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline'))));
  // Fresh module registry so each test re-runs main.ts's mount wiring.
  vi.resetModules();
  await import('../src/main');
  return document.querySelector('#app') as HTMLElement;
}

describe('nav drawer — Concepts & Quiz button removed', () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
  });

  it('does not inject a concepts/quiz button into the nav drawer', async () => {
    const root = await boot();
    const drawer = root.querySelector('#nav-drawer');
    expect(drawer, 'nav drawer exists').toBeTruthy();

    expect(root.querySelector('#btn-concept-quizzes')).toBeNull();
    const quizBtn = [...drawer!.querySelectorAll('button')].find((b) =>
      /quiz|konzepte|concept|مفاهیم|آزمون/i.test(b.textContent ?? ''),
    );
    expect(quizBtn, `unexpected drawer button: ${quizBtn?.textContent}`).toBeUndefined();
  });

  it('keeps concept lessons reachable from the Levels modal rows', async () => {
    const root = await boot();
    (root.querySelector('[data-action="levels"]') as HTMLButtonElement).click();
    // concept-inline injects its rows synchronously via the App levels:render
    // hook (P0-2); the small wait keeps the assertion robust to any future
    // async rendering.
    await new Promise((r) => setTimeout(r, 20));
    const rows = document.querySelectorAll('#levels-backdrop .concept-row');
    expect(rows.length, 'concept rows inside the levels modal').toBeGreaterThan(0);
  });
});
