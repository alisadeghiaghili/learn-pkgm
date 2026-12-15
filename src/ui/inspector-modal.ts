/**
 * Interactive Inspector Modal (Phase 8c).
 *
 * Connects the three headless Phase 8/10 engines to the DOM:
 * - Artifact Diff Inspector (`diffProjectFiles`)
 * - Real-Shell & DevContainer Exporter (`exportLevelScript`, `exportDevContainerJson`)
 *
 * The Backtrack Trace tab was removed: no production command path feeds it
 * (every resolution is greedy by design — the levels teach manual
 * backtracking), so it could only ever show the empty state. The resolver's
 * `resolveWithBacktracking` / `backtrackTrace` engine stays in core; the tab
 * can return when a command actually surfaces a trace.
 */

import type { FileDiff } from '../core/diff';
import {
  exportDevContainerJson,
  exportLevelScript,
} from '../core/export-shell';
import type { Os } from '../core/os';
import type { LevelDefinition } from '../core/types';

export interface InspectorModalOptions {
  diffs: FileDiff[];
  level?: LevelDefinition | null;
  os?: Os;
  initialTab?: 'diff' | 'export';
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

export function renderDiffPanel(diffs: FileDiff[]): HTMLElement {
  const wrap = el('div', 'inspector-panel inspector-diff');
  if (diffs.length === 0) {
    wrap.appendChild(
      el('p', 'inspector-empty', 'No project file changes in the last command.'),
    );
    return wrap;
  }

  for (const file of diffs) {
    const card = el('section', 'diff-card');
    const header = el('div', 'diff-card-header');
    header.appendChild(el('strong', 'diff-filename', file.filename));
    header.appendChild(
      el('span', `diff-badge diff-badge-${file.status}`, file.status),
    );
    header.appendChild(
      el('span', 'diff-counts', `+${file.added} / -${file.removed}`),
    );
    card.appendChild(header);

    const pre = el('pre', 'diff-lines');
    for (const line of file.lines) {
      const prefix = line.kind === 'add' ? '+ ' : line.kind === 'remove' ? '- ' : '  ';
      const row = el('div', `diff-line diff-line-${line.kind}`, prefix + line.text);
      pre.appendChild(row);
    }
    card.appendChild(pre);
    wrap.appendChild(card);
  }
  return wrap;
}

export function renderExportPanel(
  level: LevelDefinition | null | undefined,
  os: Os = 'linux',
): HTMLElement {
  const wrap = el('div', 'inspector-panel inspector-export');
  if (!level) {
    wrap.appendChild(
      el('p', 'inspector-empty', 'Load a level to export a real-environment verification script.'),
    );
    return wrap;
  }

  const scriptText = exportLevelScript(level, { os, includeSolution: true });
  const devcontainerText = exportDevContainerJson(level.id);

  const scriptTitle = el(
    'h4',
    'export-heading',
    os === 'windows' ? 'PowerShell verification script' : 'Bash verification script',
  );
  const scriptPre = el('pre', 'export-code', scriptText);

  const devTitle = el(
    'h4',
    'export-heading',
    '.devcontainer/devcontainer.json',
  );
  const devPre = el('pre', 'export-code', devcontainerText);

  wrap.appendChild(scriptTitle);
  wrap.appendChild(scriptPre);
  wrap.appendChild(devTitle);
  wrap.appendChild(devPre);
  return wrap;
}

/** Open the Inspector Modal in document.body and return its close handle. */
export function openInspectorModal(
  options: InspectorModalOptions,
): { overlay: HTMLElement; close: () => void } {
  const overlay = el('div', 'modal-overlay inspector-overlay');
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'LearnPkgM Inspector');

  const dialog = el('div', 'modal inspector-modal');
  const header = el('div', 'modal-header');
  header.appendChild(el('h3', 'modal-title', 'Inspector'));

  const close = (): void => {
    overlay.remove();
  };

  const closeBtn = el('button', 'modal-close', '×');
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', 'Close inspector');
  closeBtn.addEventListener('click', close);
  header.appendChild(closeBtn);
  dialog.appendChild(header);

  const tabs = el('div', 'inspector-tabs');
  const body = el('div', 'inspector-body');
  const tabDefs: Array<{ id: 'diff' | 'export'; label: string }> = [
    { id: 'diff', label: `Diff (${options.diffs.length})` },
    { id: 'export', label: 'Run for real' },
  ];

  let activeTab: 'diff' | 'export' = options.initialTab ?? 'diff';

  const renderBody = (): void => {
    body.innerHTML = '';
    if (activeTab === 'diff') {
      body.appendChild(renderDiffPanel(options.diffs));
    } else {
      body.appendChild(renderExportPanel(options.level, options.os ?? 'linux'));
    }
    for (const btn of Array.from(tabs.querySelectorAll('button'))) {
      btn.setAttribute('aria-selected', btn.dataset.tab === activeTab ? 'true' : 'false');
    }
  };

  for (const t of tabDefs) {
    const btn = el('button', 'inspector-tab', t.label);
    btn.type = 'button';
    btn.dataset.tab = t.id;
    btn.addEventListener('click', () => {
      activeTab = t.id;
      renderBody();
    });
    tabs.appendChild(btn);
  }

  dialog.appendChild(tabs);
  dialog.appendChild(body);
  overlay.appendChild(dialog);
  document.body.appendChild(overlay);
  renderBody();

  return { overlay, close };
}
