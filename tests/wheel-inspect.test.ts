import { describe, expect, it } from 'vitest';
import { runExtendedCommand } from '../src/commands/extended';
import { createEmptyState } from '../src/core/state';
import { inspectWheelTags } from '../src/core/wheels';
import { EXTENDED_LEVELS } from '../src/levels/extended-levels';

describe('Deep wheel & ABI inspector (P5.5)', () => {
  it('inspects a pure-Python wheel', () => {
    const res = inspectWheelTags('requests-2.32.3-py3-none-any.whl');
    expect(res.ok).toBe(true);
    const out = res.lines.join('\n');
    expect(out).toContain('requests');
    expect(out).toContain('2.32.3');
    expect(out).toContain('py3');
    expect(out.toLowerCase()).toContain('universal');
    expect(out).toContain('none');
    expect(out).toContain('any');
  });

  it('inspects a C-extension manylinux wheel (wheel-02 sample)', () => {
    const res = inspectWheelTags(
      'numpy-2.1.3-cp312-cp312-manylinux_2_17_x86_64.whl',
    );
    expect(res.ok).toBe(true);
    const out = res.lines.join('\n');
    expect(out).toContain('numpy');
    expect(out).toContain('2.1.3');
    expect(out).toContain('cp312'); // python + ABI tags
    expect(out).toContain('manylinux_2_17_x86_64');
    expect(out).toContain('glibc');
    expect(out).toContain('x86_64');
    // C-compiler fallback risk note.
    expect(out).toContain('sdist');
    expect(out.toLowerCase()).toContain('gcc');
  });

  it('explains the abi3 Limited API', () => {
    const res = inspectWheelTags(
      'cryptography-43.0.0-cp39-abi3-manylinux_2_17_x86_64.whl',
    );
    expect(res.ok).toBe(true);
    const out = res.lines.join('\n');
    expect(out).toContain('abi3');
    expect(out.toLowerCase()).toContain('limited api');
  });

  it('rejects invalid wheel filenames', () => {
    const bad = inspectWheelTags('numpy-2.1.3.tar.gz');
    expect(bad.ok).toBe(false);
    expect(bad.lines.join('\n')).toContain('Invalid wheel filename');

    expect(inspectWheelTags('').ok).toBe(false);
  });

  it('router: wheel inspect routes and rejects invalid filenames', () => {
    const state = createEmptyState();

    const ok = runExtendedCommand(
      'wheel inspect numpy-2.1.3-cp312-cp312-manylinux_2_17_x86_64.whl',
      state,
    );
    expect(ok.handled).toBe(true);
    expect(ok.ok).toBe(true);

    const bad = runExtendedCommand('wheel inspect readme.txt', state);
    expect(bad.handled).toBe(true);
    expect(bad.ok).toBe(false);
  });

  it('wheel-02 level solution completes end-to-end', () => {
    const level = EXTENDED_LEVELS.find((l) => l.id === 'wheel-02');
    expect(level).toBeDefined();
    expect(level!.series).toBe('advanced');
    expect(level!.difficulty).toBe(3);
    expect(level!.par).toBe(1);

    const state = createEmptyState();
    for (const cmd of level!.solution ?? []) {
      const res = runExtendedCommand(cmd, state);
      expect(res.handled, `"${cmd}" should be handled`).toBe(true);
      expect(res.ok, `"${cmd}" should succeed`).toBe(true);
    }
  });
});