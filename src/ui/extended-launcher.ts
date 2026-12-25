/**
 * Non-invasive Extended Lab & Inspector Launcher (Phase 20; P3 progress badge).
 *
 * Mounts an "Extended Lab" button directly into `#nav-drawer` using the
 * native toolbar button styling (falling back to `root` in isolated tests),
 * and re-injects it via App's `shell:render` hook whenever the app shell
 * re-renders (e.g. on language switch — P0-2, replaces the root observer).
 * The button carries a persistent progress badge (`Extended Lab (3/18)`)
 * backed by the canonical progress store; the modal itself lives in
 * `extended-lab-modal.ts`.
 */

import { ui } from '../i18n';
import { EXTENDED_LEVELS } from '../levels/extended-levels';
import type { AppEvents } from './app-events';
import { loadSolvedExtended, onExtendedProgressChange } from './extended-progress';
import { openExtendedLabModal } from './extended-lab-modal';

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** Render the persistent solved-count badge into the launcher button. */
function updateExtendedLabBadge(btn: HTMLElement): void {
  const solved = loadSolvedExtended().size;
  // P1-5: localized label (i18n), not hardcoded English.
  btn.textContent = `${ui().extendedLab} (${solved}/${EXTENDED_LEVELS.length})`;
}

let badgeUnsubscribe: (() => void) | null = null;

function injectExtendedButton(root: HTMLElement): HTMLButtonElement {
  const existing = root.querySelector<HTMLButtonElement>('.extended-lab-btn');
  if (existing) return existing;

  const btn = el('button', 'tb-btn extended-lab-btn', '');
  btn.id = 'btn-extended-lab';
  btn.type = 'button';
  btn.setAttribute('aria-label', ui().extendedLabAria);
  updateExtendedLabBadge(btn);
  btn.addEventListener('click', () => {
    openExtendedLabModal();
  });

  const drawer = root.querySelector('#nav-drawer');
  const levelsBtn = drawer?.querySelector('[data-action="levels"]');
  if (drawer && levelsBtn) {
    drawer.insertBefore(btn, levelsBtn);
  } else if (drawer) {
    drawer.insertBefore(btn, drawer.firstChild);
  } else {
    root.appendChild(btn);
  }
  return btn;
}

/**
 * Mount the Extended Lab button inside `#nav-drawer` and re-inject it whenever
 * the app shell re-renders (e.g. on language switch — fixes #8). Also keeps
 * the progress badge in sync with solved-level persistence (P3).
 *
 * `app` is optional: isolated-test mounts without an App still get the
 * initial injection (and badge updates via the progress-change listeners),
 * they just do not re-inject on shell re-renders.
 */
export function mountExtendedLauncher(root: HTMLElement, app?: AppEvents): HTMLButtonElement {
  const btn = injectExtendedButton(root);
  updateExtendedLabBadge(btn);
  if (!badgeUnsubscribe) {
    badgeUnsubscribe = onExtendedProgressChange(() => {
      const current = document.querySelector<HTMLElement>('.extended-lab-btn');
      if (current) updateExtendedLabBadge(current);
    });
  }
  // Direct hook: the shell has finished rebuilding when this fires.
  app?.onShellRender((r) => {
    updateExtendedLabBadge(injectExtendedButton(r));
  });
  return btn;
}
