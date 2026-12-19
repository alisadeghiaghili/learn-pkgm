// @vitest-environment jsdom
/**
 * P0-2: App lifecycle hooks replace the document.body MutationObserver hacks.
 *
 * The satellites (lesson auto-open, unified progress, concept rows, extended
 * launcher, mobile quickbar) used to scrape the DOM with permanent observers.
 * They now subscribe to typed App hooks: level:start, level:complete,
 * levels:render, shell:render.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/ui/app';
import { setLocale } from '../src/i18n';
import { mountLessonAutoOpen } from '../src/ui/lesson-autoopen';
import { mountConceptInline } from '../src/ui/concept-inline';
import { mountUnifiedProgress, unifiedProgress } from '../src/ui/progress-unified';

function mountApp(): { root: HTMLElement; app: App } {
  document.body.innerHTML = '<div id="app"></div>';
  localStorage.clear();
  setLocale('en');
  const root = document.querySelector('#app') as HTMLElement;
  const app = new App(root);
  return { root, app };
}

function type(root: HTMLElement, cmd: string): void {
  const input = root.querySelector('#term-input') as HTMLInputElement;
  input.value = cmd;
  input.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
}

function startLevelFromModal(root: HTMLElement, id: string): void {
  (root.querySelector('[data-action="levels"]') as HTMLButtonElement).click();
  (root.querySelector(`#levels-backdrop [data-level="${id}"]`) as HTMLButtonElement).click();
}

beforeEach(() => {
  // Keep the visitor counter off the network in tests.
  vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline'))));
});

describe('App lifecycle hooks', () => {
  it('emits level:start when a level starts', () => {
    const { root, app } = mountApp();
    const started: string[] = [];
    app.onLevelStart((lv) => started.push(lv.id));
    startLevelFromModal(root, 'pip-01');
    expect(started).toEqual(['pip-01']);
  });

  it('emits levels:render with the modal backdrop', () => {
    const { root, app } = mountApp();
    let rendered: HTMLElement | null = null;
    app.onLevelsModalRender((backdrop) => {
      rendered = backdrop;
    });
    (root.querySelector('[data-action="levels"]') as HTMLButtonElement).click();
    expect(rendered).toBeTruthy();
    expect(rendered!.id).toBe('levels-backdrop');
    expect(root.querySelector('#levels-backdrop')).toBe(rendered);
  });

  it('mountLessonAutoOpen opens the lesson dialog on level:start (no DOM scraping)', () => {
    const { root, app } = mountApp();
    mountLessonAutoOpen(root, app);
    expect(root.querySelector('#lesson-backdrop')).toBeNull();
    startLevelFromModal(root, 'pip-01');
    expect(root.querySelector('#lesson-backdrop')).toBeTruthy();
  });

  it('mountConceptInline injects concept rows on levels:render', () => {
    const { root, app } = mountApp();
    mountConceptInline(root, app);
    (root.querySelector('[data-action="levels"]') as HTMLButtonElement).click();
    // No macrotask wait: the hook fires synchronously when the modal renders.
    const rows = root.querySelectorAll('#levels-backdrop .concept-row');
    expect(rows.length).toBeGreaterThan(0);
  });

  it('mountUnifiedProgress patches the level-complete modal via level:complete', () => {
    const { root, app } = mountApp();
    mountUnifiedProgress(app);
    startLevelFromModal(root, 'pip-01');
    // Solve pip-01: create + activate the venv.
    type(root, 'python -m venv .venv');
    type(root, 'source .venv/bin/activate');
    const backdrop = root.querySelector('#complete-backdrop');
    expect(backdrop, 'celebration modal opened').toBeTruthy();
    const note = backdrop!.querySelector('.celebrate-progress .par-note') as HTMLElement;
    const fill = backdrop!.querySelector('.celebrate-progress .prog-fill') as HTMLElement;
    const { solved, total } = unifiedProgress();
    expect(note.textContent).toContain(`${solved} of ${total}`);
    expect(fill.style.width).toBe(
      `${Math.min(100, Math.round((solved / Math.max(1, total)) * 100))}%`,
    );
  });
});