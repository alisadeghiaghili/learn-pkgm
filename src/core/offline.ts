/**
 * Air-gapped / Offline Wheelhouse Engine (P1.1).
 *
 * Simulates two-stage air-gapped deployment:
 *   1. Online build host: `pip download -d wheelhouse/ <pkgs>` (with optional
 *      `--only-binary=:all:` to block arbitrary setup.py execution).
 *   2. Offline target host: `pip install --no-index --find-links wheelhouse/ <pkgs>`.
 */

export interface WheelhouseEntry {
  name: string;
  version: string;
  filename: string;
  isBinaryWheel: boolean;
}

export interface OfflineResult {
  ok: boolean;
  lines: string[];
  downloaded?: WheelhouseEntry[];
}

const KNOWN_WHEELS: Readonly<Record<string, { version: string; wheel: string; deps?: string[] }>> = {
  requests: {
    version: '2.32.3',
    wheel: 'requests-2.32.3-py3-none-any.whl',
    deps: ['certifi', 'charset-normalizer', 'idna', 'urllib3'],
  },
  certifi: { version: '2024.8.30', wheel: 'certifi-2024.8.30-py3-none-any.whl' },
  'charset-normalizer': {
    version: '3.4.0',
    wheel: 'charset_normalizer-3.4.0-cp312-cp312-manylinux_2_17_x86_64.whl',
  },
  idna: { version: '3.10', wheel: 'idna-3.10-py3-none-any.whl' },
  urllib3: { version: '2.2.3', wheel: 'urllib3-2.2.3-py3-none-any.whl' },
  flask: {
    version: '3.0.3',
    wheel: 'flask-3.0.3-py3-none-any.whl',
    deps: ['click', 'jinja2', 'werkzeug'],
  },
  click: { version: '8.1.7', wheel: 'click-8.1.7-py3-none-any.whl' },
  jinja2: { version: '3.1.4', wheel: 'jinja2-3.1.4-py3-none-any.whl' },
  werkzeug: { version: '3.0.4', wheel: 'werkzeug-3.0.4-py3-none-any.whl' },
  numpy: {
    version: '2.1.3',
    wheel: 'numpy-2.1.3-cp312-cp312-manylinux_2_17_x86_64.whl',
  },
  'legacy-sdist-pkg': {
    version: '0.9.0',
    wheel: 'legacy-sdist-pkg-0.9.0.tar.gz',
  },
};

function norm(spec: string): string {
  return spec.split(/[=<>!~]/)[0]!.trim().toLowerCase();
}

/** Simulate `pip download -d <dir> <packages...>`. */
export function simulatePipDownload(
  packages: string[],
  opts: { destDir?: string; onlyBinary?: boolean } = {},
): OfflineResult {
  const dir = (opts.destDir || 'wheelhouse').replace(/\/+$/, '');
  if (packages.length === 0) {
    return {
      ok: false,
      lines: ['ERROR: You must give at least one requirement to download (e.g. pip download -d wheelhouse requests).'],
    };
  }

  const seen = new Set<string>();
  const queue = packages.map(norm);
  const downloaded: WheelhouseEntry[] = [];
  const lines: string[] = [];

  while (queue.length > 0) {
    const pkg = queue.shift()!;
    if (!pkg || seen.has(pkg)) continue;
    seen.add(pkg);

    const meta = KNOWN_WHEELS[pkg];
    if (!meta) {
      const fallbackFile = `${pkg.replace(/-/g, '_')}-1.0.0-py3-none-any.whl`;
      downloaded.push({ name: pkg, version: '1.0.0', filename: fallbackFile, isBinaryWheel: true });
      lines.push(`Collecting ${pkg}`, `  Saved ./${dir}/${fallbackFile}`);
      continue;
    }

    const isWheel = meta.wheel.endsWith('.whl');
    if (opts.onlyBinary && !isWheel) {
      return {
        ok: false,
        lines: [
          ...lines,
          `ERROR: Could not find a binary wheel for ${pkg}==${meta.version} (only sdist ${meta.wheel} available).`,
          'Blocked by --only-binary=:all: — prevents arbitrary setup.py code execution.',
        ],
      };
    }

    downloaded.push({
      name: pkg,
      version: meta.version,
      filename: meta.wheel,
      isBinaryWheel: isWheel,
    });
    lines.push(`Collecting ${pkg}==${meta.version}`, `  Saved ./${dir}/${meta.wheel}`);
    for (const dep of meta.deps ?? []) {
      if (!seen.has(dep)) queue.push(dep);
    }
  }

  lines.push(`Successfully downloaded ${downloaded.map((d) => d.name).join(' ')} into ./${dir}/`);
  return { ok: true, lines, downloaded };
}

/** Simulate `pip install --no-index --find-links <dir> <packages...>`. */
export function simulateOfflineInstall(
  packages: string[],
  wheelhouse: readonly WheelhouseEntry[],
  opts: { findLinks?: string; onlyBinary?: boolean } = {},
): OfflineResult {
  const dir = (opts.findLinks || '').replace(/\/+$/, '');
  if (!dir) {
    return {
      ok: false,
      lines: [
        'ERROR: --no-index disables PyPI, so you must provide --find-links <dir> (or -f <dir>).',
        'Example: pip install --no-index --find-links wheelhouse requests',
      ],
    };
  }
  if (packages.length === 0) {
    return {
      ok: false,
      lines: ['ERROR: You must give at least one requirement to install offline.'],
    };
  }

  const byName = new Map(wheelhouse.map((w) => [w.name, w]));
  const missing: string[] = [];
  const installed: WheelhouseEntry[] = [];

  for (const raw of packages) {
    const name = norm(raw);
    const entry = byName.get(name);
    if (!entry) {
      missing.push(name);
      continue;
    }
    if (opts.onlyBinary && !entry.isBinaryWheel) {
      return {
        ok: false,
        lines: [
          `Looking in links: ./${dir}`,
          `ERROR: ${entry.filename} is a source distribution (sdist), rejected by --only-binary=:all:.`,
        ],
      };
    }
    installed.push(entry);
    // Pull transitive deps if present in wheelhouse
    const meta = KNOWN_WHEELS[name];
    for (const dep of meta?.deps ?? []) {
      const depEntry = byName.get(dep);
      if (depEntry && !installed.some((x) => x.name === depEntry.name)) {
        installed.push(depEntry);
      }
    }
  }

  if (missing.length > 0) {
    return {
      ok: false,
      lines: [
        `Looking in links: ./${dir}`,
        `ERROR: Could not find a version that satisfies the requirement ${missing.join(', ')} (from versions: none)`,
        `ERROR: No matching distribution found in ./${dir}/ — run \`pip download -d ${dir} ${missing.join(' ')}\` on an online host first.`,
      ],
    };
  }

  return {
    ok: true,
    lines: [
      `Looking in links: ./${dir}`,
      'Network access disabled (--no-index): installing strictly from local wheelhouse.',
      ...installed.map((w) => `Processing ./${dir}/${w.filename}`),
      `Successfully installed ${installed.map((w) => `${w.name}-${w.version}`).join(' ')}`,
    ],
  };
}
