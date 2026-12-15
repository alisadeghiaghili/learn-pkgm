/**
 * Non-invasive Extended Lab & Inspector Launcher (Phase 20; P3 progress badge).
 *
 * Mounts an "Extended Lab" button directly into `#nav-drawer` using the
 * native toolbar button styling (falling back to `root` in isolated tests),
 * and re-injects it via MutationObserver whenever the app shell re-renders
 * (e.g. on language switch). The button carries a persistent progress badge
 * (`Extended Lab (3/18)`) backed by localStorage (`learn-pkgm:extended-solved`);
 * the modal itself lives in `extended-lab-modal.ts`.
 */

import { EXTENDED_LEVELS } from '../levels/extended-levels';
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
  btn.textContent = `Extended Lab (${solved}/${EXTENDED_LEVELS.length})`;
}

let badgeUnsubscribe: (() => void) | null = null;

function injectExtendedButton(root: HTMLElement): HTMLButtonElement {
  const existing = root.querySelector<HTMLButtonElement>('.extended-lab-btn');
  if (existing) return existing;

  const btn = el('button', 'tb-btn extended-lab-btn', '');
  btn.id = 'btn-extended-lab';
  btn.type = 'button';
  btn.setAttribute('aria-label', 'Open Extended Lab & Inspector');
  updateExtendedLabBadge(btn);
  btn.addEventListener('click', () => {
    openExtendedLabModal();
  });

  const drawer = root.querySelector('#nav-drawer');
  const visitorStat = drawer?.querySelector('#visitor-stat');
  if (drawer && visitorStat) {
    drawer.insertBefore(btn, visitorStat);
  } else if (drawer) {
    drawer.appendChild(btn);
  } else {
    root.appendChild(btn);
  }
  return btn;
}

/**
 * Mount the Extended Lab button inside `#nav-drawer` and re-inject it whenever
 * the app shell re-renders (e.g. on language switch — fixes #8). Also keeps
 * the progress badge in sync with solved-level persistence (P3).
 */
export function mountExtendedLauncher(root: HTMLElement): HTMLButtonElement {
  const btn = injectExtendedButton(root);
  updateExtendedLabBadge(btn);
  if (!badgeUnsubscribe) {
    badgeUnsubscribe = onExtendedProgressChange(() => {
      const current = document.querySelector<HTMLElement>('.extended-lab-btn');
      if (current) updateExtendedLabBadge(current);
    });
  }
  const observer = new MutationObserver(() => {
    if (root.querySelector('#nav-drawer') && !root.querySelector('.extended-lab-btn')) {
      injectExtendedButton(root);
    }
  });
  observer.observe(root, { childList: true });
  return btn;
}