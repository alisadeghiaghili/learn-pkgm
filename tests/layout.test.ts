import { beforeEach, describe, expect, it } from 'vitest';
import { resetLayoutState, runExtendedCommand } from '../src/commands/extended';
import { createEmptyState } from '../src/core/state';
import { auditProjectLayout, defineEntryPoint } from '../src/core/layout';
import { EXTENDED_LEVELS } from '../src/levels/extended-levels';

describe('src/ layout & [project.scripts] (P2.4)', () => {
  beforeEach(() => {
    resetLayoutState();
  });

  it('auditProjectLayout explains src/ isolation vs flat shadowing', () => {
    const src = auditProjectLayout('src');
    expect(src.ok).toBe(true);
    const srcOut = src.lines.join('\n');
    expect(srcOut).toContain('pytest');
    expect(srcOut).toContain('uninstalled');
    expect(srcOut).toContain('INSTALLED');

    const flat = auditProjectLayout('flat');
    expect(flat.ok).toBe(true);
    const flatOut = flat.lines.join('\n');
    expect(flatOut).toContain('pytest');
    expect(flatOut).toContain('SHADOW');
  });

  it('defineEntryPoint renders [project.scripts] and simulates uv run', () => {
    const res = defineEntryPoint('demo-cli', 'demo.cli:main');
    expect(res.ok).toBe(true);
    const out = res.lines.join('\n');
    expect(out).toContain('[project.scripts]');
    expect(out).toContain('demo-cli = "demo.cli:main"');
    expect(out).toContain('uv run demo-cli');
  });

  it('defineEntryPoint rejects malformed module:func targets', () => {
    const res = defineEntryPoint('demo-cli', 'demo.cli');
    expect(res.ok).toBe(false);
    expect(res.lines.join('\n')).toContain('module:func');
  });

  it('layout check handles --src/--flat and errors on missing or contradictory flags', () => {
    const state = createEmptyState();

    const src = runExtendedCommand('layout check --src', state);
    expect(src.handled).toBe(true);
    expect(src.ok).toBe(true);

    const flat = runExtendedCommand('layout check --flat', state);
    expect(flat.handled).toBe(true);
    expect(flat.ok).toBe(true);

    const none = runExtendedCommand('layout check', state);
    expect(none.handled).toBe(true);
    expect(none.ok).toBe(false);

    const both = runExtendedCommand('layout check --src --flat', state);
    expect(both.handled).toBe(true);
    expect(both.ok).toBe(false);
  });

  it('script add registers entry points and accumulates them in session state', () => {
    const state = createEmptyState();

    const add = runExtendedCommand('script add demo-cli demo.cli:main', state);
    expect(add.handled).toBe(true);
    expect(add.ok).toBe(true);
    expect(add.lines.join('\n')).toContain('demo-cli = "demo.cli:main"');

    const add2 = runExtendedCommand('script add admin-cli demo.admin:main', state);
    expect(add2.ok).toBe(true);
    const out = add2.lines.join('\n');
    // The cumulative [project.scripts] table shows both entry points.
    expect(out).toContain('demo-cli = "demo.cli:main"');
    expect(out).toContain('admin-cli = "demo.admin:main"');

    const bad = runExtendedCommand('script add demo-cli', state);
    expect(bad.handled).toBe(true);
    expect(bad.ok).toBe(false);
  });

  it('layout-01 level solution completes end-to-end', () => {
    const level = EXTENDED_LEVELS.find((l) => l.id === 'layout-01');
    expect(level).toBeDefined();
    expect(level!.series).toBe('advanced');
    expect(level!.difficulty).toBe(2);
    expect(level!.par).toBe(2);

    const state = createEmptyState();
    for (const cmd of level!.solution ?? []) {
      const res = runExtendedCommand(cmd, state);
      expect(res.handled, `"${cmd}" should be handled`).toBe(true);
      expect(res.ok, `"${cmd}" should succeed`).toBe(true);
    }
  });
});