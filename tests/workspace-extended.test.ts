import { beforeEach, describe, expect, it } from 'vitest';
import { resetWorkspaceState, runExtendedCommand } from '../src/commands/extended';
import { createEmptyState, stateFromStart } from '../src/core/state';
import { EXTENDED_LEVELS } from '../src/levels/extended-levels';

describe('uv Workspaces & Monorepo CLI (P2.2)', () => {
  beforeEach(() => {
    resetWorkspaceState();
  });

  it('uv workspace init prints root [tool.uv.workspace] TOML with shared uv.lock', () => {
    const state = createEmptyState();
    const res = runExtendedCommand(
      'uv workspace init acme-mono --members packages/core,services/api',
      state,
    );
    expect(res.handled).toBe(true);
    expect(res.ok).toBe(true);
    const out = res.lines.join('\n');
    expect(out).toContain('[tool.uv.workspace]');
    expect(out).toContain('members = ["packages/core", "services/api"]');
    expect(out).toContain('uv.lock');
  });

  it('uv sync --package resolves a single member against the shared workspace lockfile', () => {
    const state = createEmptyState();
    runExtendedCommand(
      'uv workspace init acme-mono --members packages/core,services/api',
      state,
    );

    const res = runExtendedCommand('uv sync --package services/api', state);
    expect(res.handled).toBe(true);
    expect(res.ok).toBe(true);
    const out = res.lines.join('\n');
    expect(out).toContain('services/api');
    expect(out).toContain('uv.lock');
  });

  it('uv sync --package accepts the --package=<member> form', () => {
    const state = createEmptyState();
    runExtendedCommand(
      'uv workspace init acme-mono --members packages/core,services/api',
      state,
    );

    const res = runExtendedCommand('uv sync --package=services/api', state);
    expect(res.handled).toBe(true);
    expect(res.ok).toBe(true);
    expect(res.lines.join('\n')).toContain('services/api');
  });

  it('uv sync --package errors for a member outside the workspace', () => {
    const state = createEmptyState();
    runExtendedCommand(
      'uv workspace init acme-mono --members packages/core,services/api',
      state,
    );

    const res = runExtendedCommand('uv sync --package services/unknown', state);
    expect(res.handled).toBe(true);
    expect(res.ok).toBe(false);
    expect(res.lines.join('\n')).toContain('not a member');
  });

  it('uv sync --package fails before any workspace init', () => {
    const state = createEmptyState();
    const res = runExtendedCommand('uv sync --package services/api', state);
    expect(res.handled).toBe(true);
    expect(res.ok).toBe(false);
    expect(res.lines.join('\n')).toContain('no uv workspace');
  });

  it('ws-01 level solution completes end-to-end', () => {
    const level = EXTENDED_LEVELS.find((l) => l.id === 'ws-01');
    expect(level).toBeDefined();
    expect(level!.series).toBe('uv');
    expect(level!.difficulty).toBe(3);
    expect(level!.par).toBe(2);

    const state = stateFromStart(level!.start);
    for (const cmd of level!.solution ?? []) {
      const res = runExtendedCommand(cmd, state);
      expect(res.handled, `"${cmd}" should be handled`).toBe(true);
      expect(res.ok, `"${cmd}" should succeed`).toBe(true);
    }
  });
});