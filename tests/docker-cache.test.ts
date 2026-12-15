import { describe, expect, it } from 'vitest';
import { runExtendedCommand } from '../src/commands/extended';
import { createEmptyState } from '../src/core/state';
import { auditDockerCache } from '../src/core/docker';
import { EXTENDED_LEVELS } from '../src/levels/extended-levels';

describe('Docker layer-cache auditor (P5.3)', () => {
  it('naive mode diagnoses COPY . . cache-busting', () => {
    const res = auditDockerCache('naive');
    expect(res.ok).toBe(true);
    const out = res.lines.join('\n');
    expect(out).toContain('COPY . .');
    expect(out).toContain('uv sync');
    expect(out).toContain('cache');
  });

  it('optimized mode shows the two-step cache-safe pattern', () => {
    const res = auditDockerCache('optimized');
    expect(res.ok).toBe(true);
    const out = res.lines.join('\n');
    expect(out).toContain('COPY pyproject.toml uv.lock ./');
    expect(out).toContain('--mount=type=cache,target=/root/.cache/uv');
    expect(out).toContain('--no-install-project');
    expect(out).toContain('COPY src/ ./src/');
  });

  it('auditDockerCache rejects unknown modes', () => {
    const res = auditDockerCache('weird' as 'naive');
    expect(res.ok).toBe(false);
  });

  it('docker audit-cache routes both modes and rejects bad flag usage', () => {
    const state = createEmptyState();

    const naive = runExtendedCommand('docker audit-cache --naive', state);
    expect(naive.handled).toBe(true);
    expect(naive.ok).toBe(true);

    const opt = runExtendedCommand('docker audit-cache --optimized', state);
    expect(opt.handled).toBe(true);
    expect(opt.ok).toBe(true);

    const none = runExtendedCommand('docker audit-cache', state);
    expect(none.handled).toBe(true);
    expect(none.ok).toBe(false);

    const both = runExtendedCommand('docker audit-cache --naive --optimized', state);
    expect(both.handled).toBe(true);
    expect(both.ok).toBe(false);
  });

  it('docker-02 level solution completes end-to-end', () => {
    const level = EXTENDED_LEVELS.find((l) => l.id === 'docker-02');
    expect(level).toBeDefined();
    expect(level!.series).toBe('uv');
    expect(level!.difficulty).toBe(3);
    expect(level!.par).toBe(2);

    const state = createEmptyState();
    for (const cmd of level!.solution ?? []) {
      const res = runExtendedCommand(cmd, state);
      expect(res.handled, `"${cmd}" should be handled`).toBe(true);
      expect(res.ok, `"${cmd}" should succeed`).toBe(true);
    }
  });
});