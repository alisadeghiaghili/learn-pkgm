/**
 * Extended Lab & Inspector modal (extracted from `extended-launcher.ts` in P3).
 *
 * The interactive modal: extended-command input, the extended level grid with
 * persistent progress checkmarks, and the Inspector export entry. A level is
 * marked solved — and persisted via `extended-progress.ts` → the canonical
 * progress store (`learn-pkgm-extended-solved`) — whenever the learner runs all of its
 * solution commands, either through a card's "Run solution" button or by
 * typing them into the lab input.
 */

import { runExtendedCommand } from '../commands/extended';
import { createEmptyState, stateFromStart } from '../core/state';
import { getOs } from '../core/os';
import { getExtendedLevelCopy, type ExtendedLocale } from '../i18n/extended-levels';
import { EXTENDED_LEVELS } from '../levels/extended-levels';
import { loadSolvedExtended, markExtendedSolved } from './extended-progress';
import { openInspectorModal } from './inspector-modal';

function detectLocale(): ExtendedLocale {
  const lang = (document.documentElement.lang || 'en').toLowerCase();
  if (lang.startsWith('fa')) return 'fa';
  if (lang.startsWith('de')) return 'de';
  return 'en';
}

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

/** Normalize a command for solution matching: trim, collapse inner spaces, lowercase. */
const normCmd = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase();

/** Open the interactive Extended Lab modal (Extended Terminal + Levels + Inspector). */
export function openExtendedLabModal(): { overlay: HTMLElement; close: () => void } {
  const locale = detectLocale();
  const overlay = el('div', 'modal-overlay extended-lab-overlay');
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'LearnPkgM Extended Lab');
  overlay.style.cssText =
    'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,0.65);display:flex;align-items:center;justify-content:center;padding:16px;';

  const dialog = el('div', 'modal extended-lab-modal');
  dialog.style.cssText =
    'background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:10px;max-width:760px;width:100%;max-height:88vh;display:flex;flex-direction:column;overflow:hidden;font-family:inherit;';

  const close = (): void => {
    overlay.remove();
  };

  const header = el('div', 'modal-header');
  header.style.cssText =
    'display:flex;align-items:center;justify-content:space-between;padding:12px 16px;border-bottom:1px solid #30363d;';
  header.appendChild(
    el('h3', 'modal-title', locale === 'fa' ? 'آزمایشگاه توسعه‌یافته و Inspector' : 'Extended Lab & Inspector'),
  );
  const closeBtn = el('button', 'modal-close', '×');
  closeBtn.type = 'button';
  closeBtn.style.cssText =
    'background:none;border:none;color:#e6edf3;font-size:22px;cursor:pointer;padding:0 6px;';
  closeBtn.addEventListener('click', close);
  header.appendChild(closeBtn);
  dialog.appendChild(header);

  const body = el('div', 'extended-lab-body');
  body.style.cssText = 'padding:16px;overflow-y:auto;display:flex;flex-direction:column;gap:12px;';

  // Interactive command input + output
  let state = createEmptyState();
  state.files.pyprojectToml = { name: 'demo-pkg', dependencies: ['requests'], requiresPython: '>=3.11' };

  /** Commands run in this lab session (for solution-completion tracking). */
  const sessionCommands = new Set<string>();

  const form = el('form', 'extended-lab-form');
  form.style.cssText = 'display:flex;gap:8px;';
  const input = el('input', 'extended-lab-input');
  input.type = 'text';
  input.placeholder = 'uv build | twine check | pip download -d wheelhouse requests | docker init-uv | audit-policy';
  input.style.cssText =
    'flex:1;padding:8px 10px;border-radius:6px;border:1px solid #30363d;background:#0d1117;color:#e6edf3;font-family:monospace;font-size:13px;';
  const runBtn = el('button', 'extended-lab-run', locale === 'fa' ? 'اجرا' : 'Run');
  runBtn.type = 'submit';
  runBtn.style.cssText =
    'padding:8px 14px;border-radius:6px;border:none;background:#238636;color:#fff;cursor:pointer;font-weight:600;';
  form.appendChild(input);
  form.appendChild(runBtn);
  body.appendChild(form);

  const output = el('pre', 'extended-lab-output', '$ Ready — try a command or click any level below.');
  output.style.cssText =
    'margin:0;padding:12px;border-radius:6px;background:#0d1117;border:1px solid #30363d;color:#7ee787;font-family:monospace;font-size:12px;white-space:pre-wrap;min-height:90px;max-height:220px;overflow-y:auto;';
  body.appendChild(output);

  const list = el('div', 'extended-levels-list');
  list.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(310px,1fr));gap:10px;';

  function refreshCardCheckmark(levelId: string): void {
    const title = list
      .querySelector(`[data-level-id="${levelId}"] .extended-level-title`);
    if (!title) return;
    const solved = loadSolvedExtended().has(levelId);
    const base = (title.textContent ?? '').replace(/^✓\s*/, '');
    title.textContent = solved ? `✓ ${base}` : base;
  }

  /** Track solution completion; persist + flag cards when a level is done. */
  function recordCommand(cmd: string): void {
    sessionCommands.add(normCmd(cmd));
    for (const level of EXTENDED_LEVELS) {
      const solution = level.solution ?? [];
      if (solution.length === 0) continue;
      const complete = solution.every((c) =>
        sessionCommands.has(normCmd(c)),
      );
      if (!complete) continue;
      const wasSolved = loadSolvedExtended().has(level.id);
      markExtendedSolved(level.id);
      if (!wasSolved) refreshCardCheckmark(level.id);
    }
  }

  const runLine = (cmd: string): void => {
    const res = runExtendedCommand(cmd, state);
    const text = res.handled
      ? `$ ${cmd}\n${res.lines.join('\n')}`
      : `$ ${cmd}\nUnrecognized extended command. Try: uv build, twine check, uv publish --testpypi --oidc, wheel check, pixi init, docker init-uv, pip download, diagnose, advise, audit-policy`;
    output.textContent = text;
    if (res.handled) {
      recordCommand(cmd);
    }
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const cmd = input.value.trim();
    if (cmd) runLine(cmd);
  });

  // Extended Levels grid with Run + Export Inspector buttons
  const levelsHeading = el(
    'h4',
    'extended-lab-heading',
    locale === 'fa'
      ? `${EXTENDED_LEVELS.length} مرحله توسعه‌یافته`
      : `${EXTENDED_LEVELS.length} Extended Levels`,
  );
  levelsHeading.style.cssText = 'margin:4px 0 0;font-size:14px;color:#8b949e;';
  body.appendChild(levelsHeading);
  body.appendChild(list);
  dialog.appendChild(body);
  overlay.appendChild(dialog);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) close();
  });
  document.body.appendChild(overlay);

  for (const level of EXTENDED_LEVELS) {
    const copy = getExtendedLevelCopy(level.id, locale);
    const solved = loadSolvedExtended().has(level.id);
    const card = el('div', 'extended-level-card');
    card.setAttribute('data-level-id', level.id);
    card.style.cssText =
      'padding:10px 12px;border-radius:8px;border:1px solid #30363d;background:#0d1117;display:flex;flex-direction:column;gap:6px;';
    card.appendChild(
      el(
        'strong',
        'extended-level-title',
        `${solved ? '✓ ' : ''}${level.id}: ${copy?.name ?? level.name}`,
      ),
    );
    const desc = el('p', undefined, copy?.instructions ?? level.instructions);
    desc.style.cssText = 'margin:0;font-size:12px;color:#8b949e;line-height:1.45;';
    card.appendChild(desc);

    const actions = el('div', undefined);
    actions.style.cssText = 'display:flex;gap:8px;margin-top:4px;';

    const playBtn = el('button', 'extended-level-run', locale === 'fa' ? 'اجرای راه‌حل' : 'Run solution');
    playBtn.type = 'button';
    playBtn.style.cssText =
      'padding:5px 10px;border-radius:5px;border:1px solid #30363d;background:#21262d;color:#e6edf3;cursor:pointer;font-size:12px;';
    playBtn.addEventListener('click', () => {
      const wasSolved = loadSolvedExtended().has(level.id);
      state = stateFromStart(level.start);
      const allLines: string[] = [];
      for (const cmd of level.solution ?? []) {
        const res = runExtendedCommand(cmd, state);
        allLines.push(`$ ${cmd}`, ...res.lines, '');
        recordCommand(cmd);
      }
      output.textContent = allLines.join('\n').trim();
      if (!wasSolved && loadSolvedExtended().has(level.id)) {
        output.textContent += `\n\n★ Level solved — progress saved (${loadSolvedExtended().size}/${EXTENDED_LEVELS.length}).`;
      }
    });

    const inspectBtn = el('button', undefined, locale === 'fa' ? 'Inspector / خروجی' : 'Inspector / Export');
    inspectBtn.type = 'button';
    inspectBtn.style.cssText =
      'padding:5px 10px;border-radius:5px;border:1px solid #30363d;background:#21262d;color:#e6edf3;cursor:pointer;font-size:12px;';
    inspectBtn.addEventListener('click', () => {
      openInspectorModal({
        diffs: [],
        level,
        os: getOs(),
        initialTab: 'export',
      });
    });

    actions.appendChild(playBtn);
    actions.appendChild(inspectBtn);
    card.appendChild(actions);
    list.appendChild(card);
  }

  return { overlay, close };
}