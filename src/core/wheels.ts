/**
 * PEP 425 wheel tag parser & platform compatibility engine (Phase 9b).
 *
 * Pure domain module (no DOM): parses wheel filenames into
 * (distribution, version, python, abi, platform) tags and diagnoses
 * whether a binary wheel matches a target runtime (including glibc/manylinux
 * vs Alpine musllinux fallbacks to sdist compilation).
 */

import type { HostOS } from './os';

export interface WheelTags {
  filename: string;
  distribution: string;
  version: string;
  pythonTag: string;
  abiTag: string;
  platformTag: string;
  isPurePython: boolean;
}

export interface TargetRuntime {
  python: string;
  os: HostOS;
  arch?: 'x86_64' | 'arm64';
  libc?: 'glibc' | 'musl';
}

export interface WheelMatchResult {
  compatible: boolean;
  fallbackToSdist: boolean;
  reason: string;
}

/** Parse a PEP 427/425 wheel filename into its tag components, or null if invalid. */
export function parseWheelFilename(filename: string): WheelTags | null {
  const trimmed = filename.trim();
  if (!trimmed.endsWith('.whl')) return null;
  const stem = trimmed.slice(0, -4);
  const parts = stem.split('-');
  if (parts.length < 5) return null;

  const [distribution, version] = parts;
  const platformTag = parts[parts.length - 1];
  const abiTag = parts[parts.length - 2];
  const pythonTag = parts[parts.length - 3];

  if (!distribution || !version || !pythonTag || !abiTag || !platformTag) {
    return null;
  }

  return {
    filename: trimmed,
    distribution,
    version,
    pythonTag,
    abiTag,
    platformTag,
    isPurePython: abiTag === 'none' && platformTag === 'any',
  };
}

/** Evaluate whether a wheel can be installed on the target runtime without compiling. */
export function checkWheelCompatibility(
  wheel: WheelTags,
  target: TargetRuntime,
): WheelMatchResult {
  const pyCompact = 'cp' + target.python.replace('.', '');
  const arch = target.arch ?? 'x86_64';
  const libc = target.libc ?? 'glibc';

  // Python tag check
  const pyOk =
    wheel.pythonTag === 'py3' ||
    wheel.pythonTag === 'py2.py3' ||
    wheel.pythonTag === pyCompact;
  if (!pyOk) {
    return {
      compatible: false,
      fallbackToSdist: true,
      reason: `Wheel targets ${wheel.pythonTag}, but runtime is Python ${target.python} (${pyCompact}).`,
    };
  }

  // Pure-Python universal wheel
  if (wheel.isPurePython) {
    return {
      compatible: true,
      fallbackToSdist: false,
      reason: 'Pure-Python wheel (none-any) works on every OS and architecture.',
    };
  }

  // ABI check
  const abiOk = wheel.abiTag === 'abi3' || wheel.abiTag === 'none' || wheel.abiTag === pyCompact;
  if (!abiOk) {
    return {
      compatible: false,
      fallbackToSdist: true,
      reason: `Wheel ABI ${wheel.abiTag} does not match ${pyCompact}.`,
    };
  }

  // Platform check
  const plat = wheel.platformTag;
  if (target.os === 'windows') {
    const winOk = plat === 'win_amd64' || plat === 'win_arm64' || plat === 'win32';
    return winOk
      ? { compatible: true, fallbackToSdist: false, reason: `Matched Windows wheel (${plat}).` }
      : {
          compatible: false,
          fallbackToSdist: true,
          reason: `Wheel platform ${plat} is not compatible with Windows.`,
        };
  }

  if (target.os === 'macos') {
    const macOk = plat.startsWith('macosx_') && (plat.includes(arch) || plat.includes('universal2'));
    return macOk
      ? { compatible: true, fallbackToSdist: false, reason: `Matched macOS wheel (${plat}).` }
      : {
          compatible: false,
          fallbackToSdist: true,
          reason: `Wheel platform ${plat} does not match macOS ${arch}.`,
        };
  }

  // Linux: glibc (manylinux) vs Alpine (musllinux)
  if (libc === 'musl' && plat.startsWith('manylinux')) {
    return {
      compatible: false,
      fallbackToSdist: true,
      reason: `manylinux wheel (${plat}) requires glibc, but Alpine uses musl — pip will fall back to compiling sdist.`,
    };
  }
  if (libc === 'glibc' && plat.startsWith('musllinux')) {
    return {
      compatible: false,
      fallbackToSdist: true,
      reason: `musllinux wheel (${plat}) targets musl, not glibc.`,
    };
  }

  const linuxOk =
    (plat.startsWith('manylinux') || plat.startsWith('musllinux') || plat.startsWith('linux_')) &&
    plat.includes(arch);

  return linuxOk
    ? { compatible: true, fallbackToSdist: false, reason: `Matched Linux wheel (${plat}).` }
    : {
        compatible: false,
        fallbackToSdist: true,
        reason: `Wheel platform ${plat} does not match Linux ${arch} (${libc}).`,
      };
}
