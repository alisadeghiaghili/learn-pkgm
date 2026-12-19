/**
 * Mobile Quick-Insert Bar — learn-sql style command & symbol chips above the
 * terminal input on narrow/touch screens so mobile users don't have to type
 * repetitive CLI flags and symbols on a phone keyboard.
 */

import type { AppEvents } from './app-events';
import { getOs } from '../core/os';

interface QuickChip {
  label: string;
  /** Static insert text, or a function resolved at click time (OS-aware chips). */
  insert: string | (() => string);
  kind?: 'cmd' | 'sym' | 'meta';
}

const CHIPS: QuickChip[] = [
  { label: 'venv', insert: 'python -m venv .venv', kind: 'cmd' },
  {
    label: 'activate',
    // P1-5: respect the learner's OS pick — `.venv\Scripts\activate` on
    // Windows vs `source .venv/bin/activate` on macOS/Linux. Resolved at
    // click time so an OS switch takes effect without a re-mount.
    insert: () =>
      getOs() === 'windows' ? '.venv\\Scripts\\activate' : 'source .venv/bin/activate',
    kind: 'cmd',
  },
  { label: 'pip install', insert: 'pip install ', kind: 'cmd' },
  { label: 'pip freeze', insert: 'pip freeze', kind: 'cmd' },
  { label: 'pip list', insert: 'pip list', kind: 'cmd' },
  { label: 'pip check', insert: 'pip check', kind: 'cmd' },
  { label: 'conda', insert: 'conda ', kind: 'cmd' },
  { label: 'uv', insert: 'uv ', kind: 'cmd' },
  { label: 'poetry', insert: 'poetry ', kind: 'cmd' },
  { label: '==', insert: '==', kind: 'sym' },
  { label: '>=', insert: '>=', kind: 'sym' },
  { label: '--', insert: '--', kind: 'sym' },
  { label: '-r ', insert: '-r ', kind: 'sym' },
  { label: '-n ', insert: '-n ', kind: 'sym' },
  { label: 'goal', insert: 'goal', kind: 'meta' },
  { label: 'hint', insert: 'hint', kind: 'meta' },
  { label: 'help', insert: 'help', kind: 'meta' },
];

function injectQuickbar(root: HTMLElement): void {
  if (root.querySelector('.mobile-quickbar')) return;

  const input = root.querySelector<HTMLInputElement>('#term-input');
  if (!input) return;

  const bar = document.createElement('div');
  bar.className = 'mobile-quickbar';
  bar.setAttribute('role', 'toolbar');
  bar.setAttribute('aria-label', 'Quick command chips');

  for (const chip of CHIPS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `mq-chip mq-${chip.kind ?? 'cmd'}`;
    btn.textContent = chip.label;
    btn.addEventListener('click', () => {
      const insert = typeof chip.insert === 'function' ? chip.insert() : chip.insert;
      const start = input.selectionStart ?? input.value.length;
      const end = input.selectionEnd ?? input.value.length;
      const before = input.value.slice(0, start);
      const after = input.value.slice(end);
      input.value = `${before}${insert}${after}`;
      const nextPos = start + insert.length;
      input.setSelectionRange(nextPos, nextPos);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.focus();
    });
    bar.appendChild(btn);
  }

  const row = input.closest('.term-input-row') ?? input;
  row.parentElement?.insertBefore(bar, row);
}

export function mountMobileQuickbar(root: HTMLElement, app?: AppEvents): void {
  injectQuickbar(root);

  // Direct hook (P0-2): re-inject automatically when App.mount() rebuilds
  // root.innerHTML on language switch — replaces the root MutationObserver.
  app?.onShellRender((r) => {
    injectQuickbar(r);
  });
}
