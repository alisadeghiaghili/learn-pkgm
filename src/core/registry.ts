/**
 * Mock package index for pip / PyPI and conda.
 *
 * Versions are curated so dependency resolution teaching works without network.
 * Newest version is first in `versions`.
 *
 * Fidelity policy (see tests/fixtures/registry-metadata.json):
 * - Dependency edges come from real PyPI `requires_dist` metadata (verified
 *   2026-12-12) except where noted below.
 * - PEP 508 environment markers are NOT simulated. Deps that are conditional
 *   on python_version/sys_platform/extra (e.g. flask's importlib-metadata on
 *   py<3.10, rich's typing-extensions on py<3.11, click's colorama on Windows)
 *   are dropped. Deps that are always required but with per-python bounds
 *   (e.g. pandas → numpy) use the most permissive (lowest) bound.
 * - conda edges are pedagogical simplifications: gdal → libgdal (true on
 *   conda-forge); libgdal's deep C-library tree is collapsed.
 */

import type { RegistryPackage } from './types';

const packages: RegistryPackage[] = [
  {
    name: 'certifi',
    display: 'certifi',
    versions: ['2024.8.30', '2024.2.2', '2023.11.17'],
    deps: {
      '2024.8.30': {},
      '2024.2.2': {},
      '2023.11.17': {},
    },
    blurb: 'Mozilla CA bundle for TLS verification.',
  },
  {
    name: 'charset-normalizer',
    display: 'charset-normalizer',
    versions: ['3.4.0', '3.3.2', '2.1.1'],
    deps: {
      '3.4.0': {},
      '3.3.2': {},
      '2.1.1': {},
    },
  },
  {
    name: 'idna',
    display: 'idna',
    versions: ['3.10', '3.7', '2.10'],
    deps: {
      '3.10': {},
      '3.7': {},
      '2.10': {},
    },
  },
  {
    name: 'urllib3',
    display: 'urllib3',
    versions: ['2.2.3', '2.0.7', '1.26.18'],
    deps: {
      '2.2.3': {},
      '2.0.7': {},
      '1.26.18': {},
    },
  },
  {
    name: 'requests',
    display: 'requests',
    versions: ['2.32.3', '2.31.0', '2.25.1'],
    extras: {
      // Real PyPI extra (requests[socks]) — SOCKS proxy support.
      socks: { pysocks: '!=1.5.7,>=1.5.6' },
    },
    deps: {
      '2.32.3': {
        certifi: '>=2017.4.17',
        'charset-normalizer': '>=2,<4',
        idna: '>=2.5,<4',
        urllib3: '>=1.21.1,<3',
      },
      '2.31.0': {
        certifi: '>=2017.4.17',
        'charset-normalizer': '>=2,<4',
        idna: '>=2.5,<4',
        urllib3: '>=1.21.1,<3',
      },
      '2.25.1': {
        certifi: '>=2017.4.17',
        chardet: '>=3.0.2,<5',
        idna: '>=2.5,<3',
        urllib3: '>=1.21.1,<1.27',
      },
    },
    blurb: 'Elegant HTTP library for Python.',
  },
  {
    name: 'chardet',
    display: 'chardet',
    versions: ['4.0.0', '3.0.4'],
    deps: {
      '4.0.0': {},
      '3.0.4': {},
    },
    blurb: 'Legacy charset detector (requests <2.26).',
  },
  {
    name: 'pysocks',
    display: 'PySocks',
    versions: ['1.7.1'],
    deps: {
      '1.7.1': {},
    },
    blurb: 'SOCKS proxy socket wrapper — pulled by requests[socks].',
  },
  {
    // WP-H teaching prop: a typosquatted name imitating `requests`.
    name: 'requezts',
    display: 'requezts',
    versions: ['1.0.0'],
    deps: {
      '1.0.0': {},
    },
    blurb: 'Typosquatting placeholder — imitates requests. Never install.',
  },
  {
    name: 'click',
    display: 'click',
    versions: ['8.1.7', '8.0.4', '7.1.2'],
    deps: {
      '8.1.7': {},
      '8.0.4': {},
      '7.1.2': {},
    },
    blurb: 'Composable command line interface toolkit.',
  },
  {
    name: 'itsdangerous',
    display: 'itsdangerous',
    versions: ['2.2.0', '2.1.2', '1.1.0'],
    deps: {
      '2.2.0': {},
      '2.1.2': {},
      '1.1.0': {},
    },
  },
  {
    name: 'jinja2',
    display: 'Jinja2',
    versions: ['3.1.4', '3.0.3', '2.11.3'],
    deps: {
      '3.1.4': { markupsafe: '>=2.0' },
      '3.0.3': { markupsafe: '>=2.0' },
      '2.11.3': { markupsafe: '>=0.23' },
    },
  },
  {
    name: 'markupsafe',
    display: 'MarkupSafe',
    versions: ['2.1.5', '2.0.1'],
    deps: {
      '2.1.5': {},
      '2.0.1': {},
    },
  },
  {
    name: 'werkzeug',
    display: 'Werkzeug',
    versions: ['3.0.4', '2.3.8', '1.0.1'],
    deps: {
      '3.0.4': { markupsafe: '>=2.1.1' },
      '2.3.8': { markupsafe: '>=2.1.1' },
      '1.0.1': {},
    },
  },
  {
    name: 'blinker',
    display: 'blinker',
    versions: ['1.8.2', '1.6.3'],
    deps: {
      '1.8.2': {},
      '1.6.3': {},
    },
  },
  {
    name: 'flask',
    display: 'Flask',
    versions: ['3.0.3', '2.3.3', '1.1.4'],
    deps: {
      '3.0.3': {
        blinker: '>=1.6.2',
        click: '>=8.1.3',
        itsdangerous: '>=2.1.2',
        jinja2: '>=3.1.2',
        werkzeug: '>=3.0.0',
      },
      '2.3.3': {
        blinker: '>=1.6.2',
        click: '>=8.1.3',
        itsdangerous: '>=2.1.2',
        jinja2: '>=3.1.2',
        werkzeug: '>=2.3.7',
      },
      '1.1.4': {
        click: '>=5.1,<8.0',
        itsdangerous: '>=0.24,<2.0',
        jinja2: '>=2.10.1,<3.0',
        werkzeug: '>=0.15,<2.0',
      },
    },
    blurb: 'Lightweight WSGI web application framework.',
  },
  {
    name: 'numpy',
    display: 'numpy',
    versions: ['2.1.3', '1.26.4', '1.24.4'],
    deps: {
      '2.1.3': {},
      '1.26.4': {},
      '1.24.4': {},
    },
    blurb: 'Fundamental package for array computing.',
  },
  {
    name: 'pandas',
    display: 'pandas',
    versions: ['2.2.3', '2.0.3', '1.5.3'],
    deps: {
      // numpy bounds are per-python in reality (1.22.4 / 1.23.2 / 1.26.0 for
      // pandas 2.2.x); most-permissive bound used — see fidelity policy above.
      '2.2.3': {
        numpy: '>=1.22.4',
        python_dateutil: '>=2.8.2',
        pytz: '>=2020.1',
        tzdata: '>=2022.7',
      },
      '2.0.3': {
        numpy: '>=1.20.3',
        python_dateutil: '>=2.8.2',
        pytz: '>=2020.1',
        tzdata: '>=2022.1',
      },
      '1.5.3': {
        numpy: '>=1.20.3',
        python_dateutil: '>=2.8.1',
        pytz: '>=2020.1',
      },
    },
  },
  {
    name: 'python-dateutil',
    display: 'python-dateutil',
    versions: ['2.9.0', '2.8.2'],
    deps: {
      '2.9.0': { six: '>=1.5' },
      '2.8.2': { six: '>=1.5' },
    },
  },
  {
    name: 'pytz',
    display: 'pytz',
    versions: ['2024.2', '2023.3'],
    deps: {
      '2024.2': {},
      '2023.3': {},
    },
  },
  {
    name: 'tzdata',
    display: 'tzdata',
    versions: ['2024.2', '2024.1'],
    deps: {
      '2024.2': {},
      '2024.1': {},
    },
  },
  {
    name: 'six',
    display: 'six',
    versions: ['1.16.0', '1.15.0'],
    deps: {
      '1.16.0': {},
      '1.15.0': {},
    },
  },
  {
    name: 'rich',
    display: 'rich',
    // rich has never depended on click. typing-extensions is python_version
    // -conditional in every rich release, so it is dropped (see policy above).
    versions: ['13.9.4', '13.7.1', '12.6.0'],
    deps: {
      '13.9.4': {
        markdown_it_py: '>=2.2.0',
        pygments: '>=2.13.0,<3.0.0',
      },
      '13.7.1': {
        markdown_it_py: '>=2.2.0',
        pygments: '>=2.13.0,<3.0.0',
      },
      '12.6.0': {
        commonmark: '>=0.9.0,<0.10.0',
        pygments: '>=2.6.0,<3.0.0',
      },
    },
  },
  {
    name: 'markdown-it-py',
    display: 'markdown-it-py',
    versions: ['3.0.0', '2.2.0'],
    deps: {
      '3.0.0': { mdurl: '~=0.1' },
      '2.2.0': { mdurl: '~=0.1' },
    },
  },
  {
    name: 'mdurl',
    display: 'mdurl',
    versions: ['0.1.2'],
    deps: { '0.1.2': {} },
  },
  {
    name: 'pygments',
    display: 'Pygments',
    versions: ['2.18.0', '2.17.2'],
    deps: {
      '2.18.0': {},
      '2.17.2': {},
    },
  },
  {
    name: 'typing-extensions',
    display: 'typing_extensions',
    versions: ['4.12.2', '4.10.0'],
    deps: {
      '4.12.2': {},
      '4.10.0': {},
    },
  },
  {
    name: 'commonmark',
    display: 'commonmark',
    versions: ['0.9.1'],
    deps: { '0.9.1': {} },
    blurb: 'Legacy markdown parser (rich <13).',
  },
  {
    name: 'pip',
    display: 'pip',
    versions: ['24.3.1', '24.0', '23.3.2'],
    deps: {
      '24.3.1': {},
      '24.0': {},
      '23.3.2': {},
    },
  },
  {
    name: 'setuptools',
    display: 'setuptools',
    versions: ['75.6.0', '75.2.0', '69.5.1'],
    deps: {
      '75.6.0': {},
      '75.2.0': {},
      '69.5.1': {},
    },
  },
  {
    name: 'wheel',
    display: 'wheel',
    versions: ['0.45.1', '0.42.0'],
    deps: {
      '0.45.1': {},
      '0.42.0': {},
    },
  },
  {
    name: 'gdal',
    display: 'GDAL',
    versions: ['3.8.5', '3.6.4'],
    deps: {
      '3.8.5': { libgdal: '>=3.8.5' },
      '3.6.4': { libgdal: '>=3.6.4' },
    },
    condaOnly: true,
    blurb: 'Geospatial Data Abstraction Library — conda / non-Python binding.',
  },
  {
    name: 'libgdal',
    display: 'libgdal',
    versions: ['3.8.5', '3.6.4'],
    // Real conda-forge libgdal pulls a deep C-library tree (geos, proj,
    // hdf5, ...); collapsed to no deps for the simulator — pedagogical
    // simplification, see fidelity policy at the top of this file.
    deps: {
      '3.8.5': {},
      '3.6.4': {},
    },
    condaOnly: true,
  },
  {
    name: 'libstdcxx-ng',
    display: 'libstdcxx-ng',
    versions: ['14.1.0', '12.3.0'],
    deps: {
      '14.1.0': {},
      '12.3.0': {},
    },
    condaOnly: true,
    blurb: 'C++ runtime shipped by conda-forge.',
  },
  {
    name: 'pytest',
    display: 'pytest',
    versions: ['8.3.3', '7.4.4'],
    deps: {
      '8.3.3': {
        iniconfig: '*',
        packaging: '*',
        pluggy: '>=1.5,<2',
      },
      '7.4.4': {
        iniconfig: '*',
        packaging: '*',
        pluggy: '>=0.12,<2',
      },
    },
    blurb: 'Simple powerful testing with Python.',
  },
  {
    name: 'iniconfig',
    display: 'iniconfig',
    versions: ['2.0.0', '1.1.1'],
    deps: {
      '2.0.0': {},
      '1.1.1': {},
    },
  },
  {
    name: 'packaging',
    display: 'packaging',
    versions: ['24.1', '23.2'],
    deps: {
      '24.1': {},
      '23.2': {},
    },
  },
  {
    name: 'pluggy',
    display: 'pluggy',
    versions: ['1.5.0', '1.3.0'],
    deps: {
      '1.5.0': {},
      '1.3.0': {},
    },
  },
];

const byName = new Map<string, RegistryPackage>(
  packages.map((p) => [p.name, p]),
);

/** Normalize a requirement name per PEP 503 (lowercase, hyphens). */
export function normalizeName(name: string): string {
  return name.trim().toLowerCase().replace(/_/g, '-').replace(/\./g, '-');
}

export function getPackage(name: string): RegistryPackage | undefined {
  return byName.get(normalizeName(name));
}

export function listPackages(): RegistryPackage[] {
  return [...packages];
}

/**
 * Resolve a version spec against available versions (newest first).
 *
 * Supported specs: `==` (including `==X.Y.*`), `!=` (including `!=X.Y.*`),
 * `>=`, `<=`, `>`, `<`, `~=`, `*`, and bare version pins.
 * Returns the newest matching version, or null.
 *
 * Args:
 *   available: versions newest-first
 *   spec: constraint string
 *
 * Returns:
 *   Matching version string, or null when nothing fits.
 *
 * Raises:
 *   Never — invalid specs fall through to null match.
 */
export function matchVersion(available: readonly string[], spec: string): string | null {
  const s = spec.trim();
  if (!s || s === '*' || s.toLowerCase() === 'latest') {
    return available[0] ?? null;
  }

  const cmp = (a: string, b: string): number => {
    const pa = a.split('.').map((x) => parseInt(x, 10) || 0);
    const pb = b.split('.').map((x) => parseInt(x, 10) || 0);
    const n = Math.max(pa.length, pb.length);
    for (let i = 0; i < n; i++) {
      const da = pa[i] ?? 0;
      const db = pb[i] ?? 0;
      if (da !== db) return da - db;
    }
    return 0;
  };

  const matchesPattern = (ver: string, target: string): boolean => {
    if (target.endsWith('.*')) {
      const prefix = target.slice(0, -2);
      return ver === prefix || ver.startsWith(prefix + '.');
    }
    return ver === target;
  };

  const satisfies = (ver: string): boolean => {
    if (s.startsWith('==')) return matchesPattern(ver, s.slice(2).trim());
    if (s.startsWith('>=')) return cmp(ver, s.slice(2).trim()) >= 0;
    if (s.startsWith('<=')) return cmp(ver, s.slice(2).trim()) <= 0;
    if (s.startsWith('!=')) return !matchesPattern(ver, s.slice(2).trim());
    if (s.startsWith('>')) return cmp(ver, s.slice(1).trim()) > 0;
    if (s.startsWith('<')) return cmp(ver, s.slice(1).trim()) < 0;
    if (s.startsWith('~=')) {
      // Compatible release: ~=X.Y means >=X.Y, ==X.*
      const base = s.slice(2).trim();
      const parts = base.split('.');
      if (parts.length < 2) return ver.startsWith(base);
      const prefix = parts.slice(0, -1).join('.');
      return ver === base || (ver.startsWith(prefix + '.') && cmp(ver, base) >= 0);
    }
    // bare version pin
    return ver === s;
  };

  for (const ver of available) {
    if (satisfies(ver)) return ver;
  }
  return null;
}

/**
 * Parse a requirement string into name + optional spec + PEP 508 extras.
 *
 * Examples: `requests`, `requests==2.32.3`, `requests!=2.32.*`, `flask>=2.3,<3`,
 * `requests[socks]`.
 * Multi-constraints are AND-ed (split into atomic specs by the caller via
 * splitSpecs when they arrive as one comma string from the registry).
 */
export function parseRequirement(
  raw: string,
): { name: string; specs: string[]; extras: string[] } {
  const cleaned = raw.trim().replace(/\s+/g, '');
  // PEP 508 extras: name[extra1,extra2]
  let base = cleaned;
  const extras: string[] = [];
  const exMatch = /^([A-Za-z0-9][A-Za-z0-9._-]*)\[([^\]]*)\]/.exec(cleaned);
  if (exMatch) {
    base = exMatch[1];
    for (const ex of exMatch[2].split(',')) {
      const t = ex.trim().toLowerCase();
      if (t) extras.push(t);
    }
  }
  const nameMatch = /^([A-Za-z0-9][A-Za-z0-9._-]*)/.exec(base);
  if (!nameMatch) {
    return { name: normalizeName(base), specs: [], extras };
  }
  const name = normalizeName(nameMatch[1]);
  const rest = base.slice(nameMatch[1].length);
  const specs: string[] = [];
  const re = /([=<>!~]+)([0-9][0-9a-zA-Z._*-]*)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(rest))) {
    // Conda uses a single `=` for pins; normalize to PEP 440 `==`.
    let op = m[1];
    if (op === '=') op = '==';
    specs.push(op + m[2]);
  }
  return { name, specs, extras };
}

/** Merge multiple constraints; return a single version that satisfies all. */
export function resolveVersion(
  name: string,
  constraints: string[],
): string | null {
  const pkg = getPackage(name);
  if (!pkg) return null;
  let candidates = [...pkg.versions];
  for (const spec of constraints) {
    candidates = candidates.filter((v) => matchVersion([v], spec) === v);
  }
  return candidates[0] ?? null;
}

export function versionSatisfies(ver: string, spec: string): boolean {
  const s = spec.trim();
  if (!s || s === '*') return true;
  return matchVersion([ver], s) === ver;
}

/**
 * Split a PEP 508 specifier set into individual specs.
 *
 * Registry dep specs are comma-separated sets like `>=1.21.1,<1.27`; before
 * WP-A they were accumulated as one opaque string and only the first operator
 * was ever evaluated (upper bounds silently ignored). Split here so every
 * consumer sees atomic specs.
 */
export function splitSpecs(spec: string): string[] {
  return spec
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

// Public alias — resolver and tests refer to the matcher as matchVersionExact.
export { matchVersion as matchVersionExact };
