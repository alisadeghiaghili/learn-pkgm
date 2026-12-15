/**
 * PEP 425 wheel tag parser & platform compatibility engine (Phase 9b).
 *
 * Pure domain module (no DOM): parses wheel filenames into
 * (distribution, version, python, abi, platform) tags and diagnoses
 * whether a binary wheel matches a target runtime (including glibc/manylinux
 * vs Alpine musllinux fallbacks to sdist compilation).
 */

import type { Os } from './os';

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
  os: Os;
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

export interface WheelInspectResult {
  ok: boolean;
  lines: string[];
  /** Parsed tags; present when the filename is valid. */
  tags?: WheelTags;
}

/**
 * Deep PEP 425 breakdown of a wheel filename (P5.5): distribution & version,
 * Python/ABI/platform tag semantics (cp312 vs py3 universal, cp312 C-API vs
 * abi3 Limited API vs none pure Python, manylinux glibc vs musllinux musl vs
 * any), and the C-compiler fallback risk when no matching wheel exists and
 * pip compiles the sdist.
 */
export function inspectWheelTags(filename: string): WheelInspectResult {
  const wheel = parseWheelFilename(filename);
  if (!wheel) {
    return {
      ok: false,
      lines: [
        `Invalid wheel filename: "${filename.trim() || '(empty)'}"`,
        'Expected PEP 425 format: {distribution}-{version}(-{build})?-{python}-{abi}-{platform}.whl',
        'Example: numpy-2.1.3-cp312-cp312-manylinux_2_17_x86_64.whl',
      ],
    };
  }

  const dotted = (tag: string): string => {
    const digits = tag.replace(/^cp/, '');
    return `${digits[0] ?? ''}.${digits.slice(1)}`;
  };

  const lines: string[] = [
    `Inspecting wheel: ${wheel.filename}`,
    '',
    `Distribution: ${wheel.distribution} (version ${wheel.version})`,
  ];

  // Python tag semantics.
  if (wheel.pythonTag === 'py3' || wheel.pythonTag === 'py2.py3') {
    lines.push(
      `Python tag: ${wheel.pythonTag} — universal wheel, works on any Python 3 interpreter.`,
    );
  } else if (/^py3\d+$/.test(wheel.pythonTag)) {
    lines.push(
      `Python tag: ${wheel.pythonTag} — Python 3.${wheel.pythonTag.slice(3)}+ only.`,
    );
  } else if (/^cp\d+$/.test(wheel.pythonTag)) {
    lines.push(
      `Python tag: ${wheel.pythonTag} — CPython ${dotted(wheel.pythonTag)} only (compiled extension, not a universal wheel).`,
    );
  } else {
    lines.push(`Python tag: ${wheel.pythonTag} — interpreter-specific wheel.`);
  }

  // ABI tag semantics.
  if (wheel.abiTag === 'none') {
    lines.push('ABI tag: none — pure Python, no C-ABI dependency.');
  } else if (wheel.abiTag === 'abi3') {
    lines.push(
      'ABI tag: abi3 — CPython Limited API (stable ABI): one wheel runs across CPython versions at or above the build minimum.',
    );
  } else if (/^cp\d+$/.test(wheel.abiTag)) {
    lines.push(
      `ABI tag: ${wheel.abiTag} — exact CPython C-API; matches only CPython ${dotted(wheel.abiTag)} builds.`,
    );
  } else {
    lines.push(`ABI tag: ${wheel.abiTag} — ABI-specific wheel.`);
  }

  // Platform tag semantics.
  const plat = wheel.platformTag;
  if (plat === 'any') {
    lines.push('Platform tag: any — pure Python runs on every OS and architecture.');
  } else if (plat.startsWith('manylinux')) {
    const m = plat.match(/^manylinux_(\d+)_(\d+)_(.+)$/);
    lines.push(
      m
        ? `Platform tag: ${plat} — glibc >= ${m[1]}.${m[2]}, arch ${m[3]}: prebuilt binary for mainstream glibc Linux distros.`
        : `Platform tag: ${plat} — manylinux (glibc) binary wheel.`,
    );
  } else if (plat.startsWith('musllinux')) {
    lines.push(
      `Platform tag: ${plat} — musl (Alpine) binary wheel: NOT compatible with glibc distros, and vice versa.`,
    );
  } else if (plat.startsWith('win')) {
    lines.push(`Platform tag: ${plat} — Windows binary wheel.`);
  } else if (plat.startsWith('macosx')) {
    lines.push(`Platform tag: ${plat} — macOS binary wheel.`);
  } else {
    lines.push(`Platform tag: ${plat} — platform-specific wheel.`);
  }

  // C-compiler fallback risk.
  lines.push('');
  if (wheel.isPurePython) {
    lines.push(
      'Compiler risk: none — pure-Python wheel, pip never compiles anything.',
    );
  } else {
    lines.push(
      'Compiler fallback risk: if no wheel matches the target runtime (Python version, ABI, OS/libc/arch),',
      'pip falls back to the sdist and compiles from source — this FAILS on systems without a C',
      'compiler and headers (missing gcc / build-essential; Alpine needs musl-dev + python3-dev).',
      'Enforce `--only-binary=:all:` in CI to surface missing wheels as loud failures instead.',
    );
  }

  return { ok: true, lines, tags: wheel };
}
