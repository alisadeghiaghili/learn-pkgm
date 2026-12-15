import { beforeEach, describe, expect, it } from 'vitest';
import { resetPepStandardsState, runExtendedCommand } from '../src/commands/extended';
import { createEmptyState } from '../src/core/state';
import { EXTENDED_LEVELS } from '../src/levels/extended-levels';

describe('PEP 735 & PEP 723 workflows (P2.3)', () => {
  beforeEach(() => {
    resetPepStandardsState();
  });

  it('uv add --group renders [dependency-groups] TOML and uv sync --group installs base + group', () => {
    const state = createEmptyState();

    const add = runExtendedCommand('uv add --group lint ruff', state);
    expect(add.handled).toBe(true);
    expect(add.ok).toBe(true);
    const addOut = add.lines.join('\n');
    expect(addOut).toContain('[dependency-groups]');
    expect(addOut).toContain('lint = ["ruff"]');
    // The separation rationale must be part of the output.
    expect(addOut).toContain('[project.optional-dependencies]');

    const sync = runExtendedCommand('uv sync --group lint', state);
    expect(sync.handled).toBe(true);
    expect(sync.ok).toBe(true);
    const syncOut = sync.lines.join('\n');
    expect(syncOut).toContain('base');
    expect(syncOut).toContain('ruff');
  });

  it('uv sync --group errors for an undefined dependency group', () => {
    const state = createEmptyState();
    const sync = runExtendedCommand('uv sync --group lint', state);
    expect(sync.handled).toBe(true);
    expect(sync.ok).toBe(false);
    expect(sync.lines.join('\n')).toContain('not defined');
  });

  it('uv add --script renders the # /// script block and uv run --script executes it', () => {
    const state = createEmptyState();

    const add = runExtendedCommand('uv add --script report.py httpx', state);
    expect(add.handled).toBe(true);
    expect(add.ok).toBe(true);
    const addOut = add.lines.join('\n');
    expect(addOut).toContain('# /// script');
    expect(addOut).toContain('#   "httpx",');
    expect(addOut).toContain('# ///');

    const run = runExtendedCommand('uv run --script report.py', state);
    expect(run.handled).toBe(true);
    expect(run.ok).toBe(true);
    expect(run.lines.join('\n')).toContain('Hello from report');
  });

  it('uv run --script errors for a script without inline metadata', () => {
    const state = createEmptyState();
    const run = runExtendedCommand('uv run --script missing.py', state);
    expect(run.handled).toBe(true);
    expect(run.ok).toBe(false);
    expect(run.lines.join('\n')).toContain('no inline script metadata');
  });

  it('pep735-01 and pep723-01 level solutions complete end-to-end', () => {
    for (const id of ['pep735-01', 'pep723-01']) {
      const level = EXTENDED_LEVELS.find((l) => l.id === id);
      expect(level, `level ${id} should exist`).toBeDefined();
      const state = createEmptyState();
      for (const cmd of level!.solution ?? []) {
        const res = runExtendedCommand(cmd, state);
        expect(res.handled, `"${cmd}" should be handled`).toBe(true);
        expect(res.ok, `"${cmd}" should succeed`).toBe(true);
      }
    }
  });
});