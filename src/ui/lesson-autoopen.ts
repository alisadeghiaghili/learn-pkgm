/**
 * Auto-open the stepped lesson dialog whenever a level starts.
 *
 * Wired directly into App's `level:start` lifecycle hook (P0-2) — the old
 * MutationObserver that scraped the terminal for the "— level <id>: …" meta
 * line is gone. Every start path (levels modal, `level <id>`, next-level)
 * goes through App.startLevel, so the lesson opens on all of them; session
 * restore and language switches never fire the hook, so they stay quiet.
 */

import type { AppEvents } from './app-events';

export function mountLessonAutoOpen(root: HTMLElement, app?: AppEvents): void {
  const openLesson = (): void => {
    if (root.querySelector('#lesson-backdrop')) return;
    const btn = root.querySelector<HTMLButtonElement>('#btn-lesson');
    if (!btn || btn.disabled) return;
    btn.click();
  };

  app?.onLevelStart(() => {
    openLesson();
  });
}