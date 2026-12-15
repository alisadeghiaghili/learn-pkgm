import { describe, expect, it } from 'vitest';
import { runExtendedCommand } from '../src/commands/extended';
import { createEmptyState } from '../src/core/state';
import {
  auditDependencyPolicy,
  checkBinaryOnlyPolicy,
  shipsBinary,
} from '../src/core/policy';
import { EXTENDED_LEVELS } from '../src/levels/extended-levels';

describe('Dependency & binary-only policy (P2.5)', () => {
  it('auditDependencyPolicy flags over-constrained == pins for libraries', () => {
    const res = auditDependencyPolicy('library', ['requests==2.32.3', 'flask>=3.0,<4']);
    expect(res.ok).toBe(false);
    expect(res.findings).toHaveLength(1);
    const out = res.lines.join('\n');
    expect(out).toContain('requests==2.32.3');
    expect(out).toContain('>=2.32.3,<3'); // lower-bound recommendation
  });

  it('auditDependencyPolicy passes clean library ranges', () => {
    const res = auditDependencyPolicy('library', ['flask>=3.0,<4']);
    expect(res.ok).toBe(true);
    expect(res.findings).toHaveLength(0);
  });

  it('auditDependencyPolicy flags unpinned app deps without a lockfile', () => {
    const res = auditDependencyPolicy('app', ['flask', 'click']);
    expect(res.ok).toBe(false);
    expect(res.findings).toHaveLength(2);
    const out = res.lines.join('\n');
    expect(out).toContain('--frozen'); // lockfile + frozen deployment advice
    expect(out).toContain('lockfile');
  });

  it('auditDependencyPolicy accepts a locked app even with ranges', () => {
    const res = auditDependencyPolicy('app', ['flask'], { hasLockfile: true });
    expect(res.ok).toBe(true);
    expect(res.findings).toHaveLength(0);
  });

  it('checkBinaryOnlyPolicy explains the sdist code-execution risk', () => {
    const ok = checkBinaryOnlyPolicy('requests', true);
    expect(ok.ok).toBe(true);
    const okOut = ok.lines.join('\n');
    expect(okOut).toContain('setup.py');
    expect(okOut).toContain('--only-binary=:all:');

    const bad = checkBinaryOnlyPolicy('legacy-sdist-pkg', false);
    expect(bad.ok).toBe(false);
    expect(bad.lines.join('\n')).toContain('setup.py');
  });

  it('shipsBinary knows the simulated wheel index', () => {
    expect(shipsBinary('requests')).toBe(true);
    expect(shipsBinary('legacy-sdist-pkg')).toBe(false);
  });

  it('policy check --library / --app route and reject bad mode usage', () => {
    const state = createEmptyState();

    const lib = runExtendedCommand('policy check --library requests==2.32.3', state);
    expect(lib.handled).toBe(true);
    expect(lib.lines.join('\n')).toContain('LIBRARY');

    const app = runExtendedCommand('policy check --app flask', state);
    expect(app.handled).toBe(true);
    expect(app.ok).toBe(false);

    const both = runExtendedCommand('policy check --library --app flask', state);
    expect(both.handled).toBe(true);
    expect(both.ok).toBe(false);

    const none = runExtendedCommand('policy check', state);
    expect(none.handled).toBe(true);
    expect(none.ok).toBe(false);
  });

  it('policy binary-only routes and enforces for sdist-only packages', () => {
    const state = createEmptyState();

    const ok = runExtendedCommand('policy binary-only requests', state);
    expect(ok.handled).toBe(true);
    expect(ok.ok).toBe(true);

    const bad = runExtendedCommand('policy binary-only legacy-sdist-pkg', state);
    expect(bad.handled).toBe(true);
    expect(bad.ok).toBe(false);

    const missing = runExtendedCommand('policy binary-only', state);
    expect(missing.handled).toBe(true);
    expect(missing.ok).toBe(false);
  });

  it('policy-01 level solution completes end-to-end', () => {
    const level = EXTENDED_LEVELS.find((l) => l.id === 'policy-01');
    expect(level).toBeDefined();
    expect(level!.series).toBe('security');
    expect(level!.difficulty).toBe(3);
    expect(level!.par).toBe(2);

    const state = createEmptyState();
    for (const cmd of level!.solution ?? []) {
      const res = runExtendedCommand(cmd, state);
      expect(res.handled, `"${cmd}" should be handled`).toBe(true);
      expect(res.lines.length, `"${cmd}" should produce output`).toBeGreaterThan(0);
    }
  });
});