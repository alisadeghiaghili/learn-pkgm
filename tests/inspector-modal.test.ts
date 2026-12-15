// @vitest-environment jsdom
import { describe, expect, it, afterEach } from 'vitest';
import { diffProjectFiles } from '../src/core/diff';
import { LEVELS } from '../src/levels/levels';
import { openInspectorModal } from '../src/ui/inspector-modal';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('Inspector Modal UI (Phase 8c)', () => {
  it('renders live file diffs and real-shell export — no dead Backtrack tab', () => {
    const diffs = diffProjectFiles(
      { pyprojectToml: { name: 'app', dependencies: ['requests'] } },
      { pyprojectToml: { name: 'app', dependencies: ['requests', 'rich'] } },
    );
    const lv = LEVELS.find((l) => l.id === 'pip-01')!;

    const { overlay, close } = openInspectorModal({
      diffs,
      level: lv,
      os: 'linux',
      initialTab: 'diff',
    });

    // Diff tab
    expect(overlay.textContent).toContain('pyproject.toml');
    expect(overlay.textContent).toContain('+   "rich",');

    // The Backtrack tab is gone: no production engine path ever feeds it
    // (every command resolution is greedy by design — levels teach manual
    // backtracking), so an always-empty tab is misleading UI noise.
    expect(overlay.querySelector('button[data-tab="trace"]')).toBeNull();
    expect(
      [...overlay.querySelectorAll<HTMLButtonElement>('button.inspector-tab')].map(
        (b) => b.dataset.tab,
      ),
    ).toEqual(['diff', 'export']);

    // Switch to Export tab
    const exportBtn = overlay.querySelector<HTMLButtonElement>('button[data-tab="export"]')!;
    exportBtn.click();
    expect(overlay.textContent).toContain('#!/usr/bin/env bash');
    expect(overlay.textContent).toContain('devcontainer.json');

    close();
    expect(document.body.querySelector('.inspector-overlay')).toBeNull();
  });
});
