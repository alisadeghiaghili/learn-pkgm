// @vitest-environment jsdom
import { describe, expect, it, afterEach } from 'vitest';
import { diffProjectFiles } from '../src/core/diff';
import { resolveWithBacktracking } from '../src/core/resolver';
import { LEVELS } from '../src/levels/levels';
import { openInspectorModal } from '../src/ui/inspector-modal';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('Inspector Modal UI (Phase 8c)', () => {
  it('renders live file diffs, backtrack trace, and real-shell export tabs', () => {
    const diffs = diffProjectFiles(
      { pyprojectToml: { name: 'app', dependencies: ['requests'] } },
      { pyprojectToml: { name: 'app', dependencies: ['requests', 'rich'] } },
    );
    const res = resolveWithBacktracking({
      roots: ['flask', 'werkzeug==2.3.8'],
      existing: {},
      tool: 'pip',
    });
    const trace = res.ok ? res.backtrackTrace : undefined;
    const lv = LEVELS.find((l) => l.id === 'pip-01')!;

    const { overlay, close } = openInspectorModal({
      diffs,
      backtrackTrace: trace,
      level: lv,
      os: 'linux',
      initialTab: 'diff',
    });

    // Diff tab
    expect(overlay.textContent).toContain('pyproject.toml');
    expect(overlay.textContent).toContain('+   "rich",');

    // Switch to Backtrack tab
    const traceBtn = overlay.querySelector<HTMLButtonElement>('button[data-tab="trace"]')!;
    traceBtn.click();
    expect(overlay.textContent).toContain('flask 3.0.3 rejected');
    expect(overlay.textContent).toContain('2.3.3');

    // Switch to Export tab
    const exportBtn = overlay.querySelector<HTMLButtonElement>('button[data-tab="export"]')!;
    exportBtn.click();
    expect(overlay.textContent).toContain('#!/usr/bin/env bash');
    expect(overlay.textContent).toContain('devcontainer.json');

    close();
    expect(document.body.querySelector('.inspector-overlay')).toBeNull();
  });
});
