import { describe, expect, it } from 'vitest';
import {
  checkWheelCompatibility,
  parseWheelFilename,
} from '../src/core/wheels';

describe('PEP 425 wheel tag parser & compatibility engine (Phase 9b)', () => {
  it('parses pure-Python and binary wheel filenames', () => {
    const pure = parseWheelFilename('requests-2.32.3-py3-none-any.whl');
    expect(pure).not.toBeNull();
    expect(pure!.isPurePython).toBe(true);
    expect(pure!.distribution).toBe('requests');

    const bin = parseWheelFilename('numpy-2.1.3-cp312-cp312-manylinux_2_17_x86_64.whl');
    expect(bin).not.toBeNull();
    expect(bin!.isPurePython).toBe(false);
    expect(bin!.pythonTag).toBe('cp312');
    expect(bin!.platformTag).toBe('manylinux_2_17_x86_64');

    expect(parseWheelFilename('not-a-wheel.tar.gz')).toBeNull();
  });

  it('explains why manylinux wheels fall back to sdist on Alpine (musl)', () => {
    const wheel = parseWheelFilename('numpy-2.1.3-cp312-cp312-manylinux_2_17_x86_64.whl')!;

    const ubuntu = checkWheelCompatibility(wheel, {
      python: '3.12',
      os: 'linux',
      arch: 'x86_64',
      libc: 'glibc',
    });
    expect(ubuntu.compatible).toBe(true);
    expect(ubuntu.fallbackToSdist).toBe(false);

    const alpine = checkWheelCompatibility(wheel, {
      python: '3.12',
      os: 'linux',
      arch: 'x86_64',
      libc: 'musl',
    });
    expect(alpine.compatible).toBe(false);
    expect(alpine.fallbackToSdist).toBe(true);
    expect(alpine.reason).toContain('musl');
  });

  it('accepts pure-Python wheels on every OS', () => {
    const wheel = parseWheelFilename('requests-2.32.3-py3-none-any.whl')!;
    for (const os of ['linux', 'macos', 'windows'] as const) {
      const res = checkWheelCompatibility(wheel, { python: '3.12', os });
      expect(res.compatible).toBe(true);
    }
  });
});
