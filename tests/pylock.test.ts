import { beforeEach, describe, expect, it } from 'vitest';
import { resetPylockState, runExtendedCommand } from '../src/commands/extended';
import { createEmptyState } from '../src/core/state';
import { exportPylockToml, verifyPylockToml } from '../src/core/pylock';
import { EXTENDED_LEVELS } from '../src/levels/extended-levels';

describe('PEP 751 pylock.toml (P2.6)', () => {
  beforeEach(() => {
    resetPylockState();
  });

  it('exportPylockToml renders a PEP 751-compliant document', () => {
    const res = exportPylockToml(['requests', 'flask']);
    expect(res.ok).toBe(true);
    const out = res.lines.join('\n');
    expect(out).toContain('lock-version = "1.0"');
    expect(out).toContain('created-by = "uv"');
    expect(out).toContain('[[packages]]');
    expect(out).toContain('name = "requests"');
    expect(out).toContain('version = "2.32.3"');
    expect(out).toContain('name = "flask"');
    // PEP 751 requires wheel hashes (sha256 recommended).
    expect(out).toContain('hashes = {sha256 =');
    expect(res.toml).toContain('lock-version = "1.0"');
  });

  it('verifyPylockToml fails before generation and passes after', () => {
    const before = verifyPylockToml(false);
    expect(before.ok).toBe(false);
    expect(before.lines.join('\n')).toContain('has not been generated yet');

    const after = verifyPylockToml(true);
    expect(after.ok).toBe(true);
    const out = after.lines.join('\n');
    expect(out).toContain('lock-version');
    expect(out).toContain('sha256');
  });

  it('uv export --format pylock.toml + pylock verify work through the router', () => {
    const state = createEmptyState();

    const exp = runExtendedCommand('uv export --format pylock.toml', state);
    expect(exp.handled).toBe(true);
    expect(exp.ok).toBe(true);
    expect(exp.lines.join('\n')).toContain('pylock.toml');

    const ver = runExtendedCommand('pylock verify', state);
    expect(ver.handled).toBe(true);
    expect(ver.ok).toBe(true);
  });

  it('pylock verify errors when nothing was exported yet', () => {
    const state = createEmptyState();
    const ver = runExtendedCommand('pylock verify', state);
    expect(ver.handled).toBe(true);
    expect(ver.ok).toBe(false);
    expect(ver.lines.join('\n')).toContain('uv export --format pylock.toml');
  });

  it('uv export rejects unsupported formats', () => {
    const state = createEmptyState();
    const res = runExtendedCommand('uv export --format requirements-txt', state);
    expect(res.handled).toBe(true);
    expect(res.ok).toBe(false);
    expect(res.lines.join('\n')).toContain('pylock.toml');
  });

  it('pylock-01 level solution completes end-to-end', () => {
    const level = EXTENDED_LEVELS.find((l) => l.id === 'pylock-01');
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