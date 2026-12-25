/**
 * Daily-operations command simulations across conda, uv, pip, and poetry.
 *
 * Pure domain module (no DOM, no side effects): models high-frequency
 * maintenance and inspection commands used in real Python engineering
 * workflows.
 */

import { getPackage, normalizeName } from './registry';

export interface DailyOpsResult {
  ok: boolean;
  lines: string[];
}

export interface PoetryExportOptions {
  /** Omit `--hash=sha256:...` lines from exported requirements.txt. */
  withoutHashes?: boolean;
}

/**
 * Simulate `conda env export --from-history` and contrast it with plain
 * `conda env export`.
 *
 * Cross-OS portability comes from exporting only explicitly requested specs
 * without platform-specific build hashes or local `prefix:` paths.
 */
export function simulateCondaEnvExportFromHistory(envName: string): DailyOpsResult {
  const name = envName.trim();
  if (!name) {
    return {
      ok: false,
      lines: [
        'error: no active conda environment name provided.',
        'Usage: conda env export --from-history',
      ],
    };
  }

  return {
    ok: true,
    lines: [
      `# conda env export --from-history (cross-OS portable)`,
      `name: ${name}`,
      'channels:',
      '  - conda-forge',
      '  - nodefaults',
      'dependencies:',
      '  - python=3.12',
      '  - numpy',
      '  - pandas',
      '',
      '# Why --from-history matters:',
      '#   - --from-history: only explicitly requested specs, no OS-locked build strings',
      '#     (safe to share across Linux, macOS, and Windows).',
      '#   - plain `conda env export`: pins every transitive dep + build hash',
      '#     (e.g. numpy=2.1.3=py312h5801431_0) and local `prefix:`, locking to one OS.',
    ],
  };
}

/**
 * Simulate `conda env list` output.
 */
export function simulateCondaEnvList(envs: string[]): DailyOpsResult {
  const unique = Array.from(
    new Set(envs.map((e) => e.trim()).filter((e) => e.length > 0)),
  );
  const allEnvs = unique.includes('base') ? unique : ['base', ...unique];

  const lines = ['# conda environments:', '#'];
  for (const name of allEnvs) {
    const marker = name === (unique[0] ?? 'base') ? '*' : ' ';
    const envPath =
      name === 'base'
        ? '~/miniconda3'
        : `~/miniconda3/envs/${name}`;
    lines.push(`${name.padEnd(20)} ${marker}  ${envPath}`);
  }

  return { ok: true, lines };
}

/**
 * Simulate `conda env remove -n <name>`.
 */
export function simulateCondaEnvRemove(envName: string): DailyOpsResult {
  const name = envName.trim();
  if (!name) {
    return {
      ok: false,
      lines: [
        'error: `conda env remove` requires an environment name.',
        'Usage: conda env remove -n <name>',
      ],
    };
  }

  if (name === 'base') {
    return {
      ok: false,
      lines: [
        'CondaEnvironmentError: cannot remove current or base environment.',
        'Choose a named environment, e.g.: conda env remove -n old-lab',
      ],
    };
  }

  return {
    ok: true,
    lines: [
      `Remove all packages in environment ~/miniconda3/envs/${name}:`,
      '',
      'Everything found within the environment (~/miniconda3/envs/' + name + '),',
      'including any conda environment configurations and any non-conda files,',
      'will be deleted.',
      `Removed environment: ${name}`,
    ],
  };
}

/**
 * Simulate `conda clean --all` cache cleanup and report reclaimed space.
 */
export function simulateCondaClean(): DailyOpsResult {
  return {
    ok: true,
    lines: [
      'Will remove 14 index cache(s) (48.2 MB).',
      'Will remove 92 tarball(s) (1.14 GB).',
      'Will remove 37 unused package(s) (624.8 MB).',
      'Will remove 1 temporary file(s) (4.0 KB).',
      'Total reclaimed space: 1.81 GB.',
    ],
  };
}

/**
 * Render an ASCII dependency tree for `uv tree`.
 */
export function simulateUvTree(deps: string[]): DailyOpsResult {
  const roots = deps
    .map((d) => normalizeName(d.split(/[<>=!~]/)[0] ?? ''))
    .filter((d) => d.length > 0);

  if (roots.length === 0) {
    return {
      ok: true,
      lines: [
        'Resolved 0 packages in 1ms',
        'project v0.1.0',
        '└── (no dependencies declared)',
      ],
    };
  }

  const lines: string[] = [
    `Resolved dependencies for ${roots.length} root package(s) in 6ms`,
    'project v0.1.0',
  ];

  const renderNode = (
    pkgName: string,
    prefix: string,
    isLast: boolean,
    visited: Set<string>,
  ): void => {
    const connector = isLast ? '└── ' : '├── ';
    const reg = getPackage(pkgName);
    const version = reg?.versions[0] ?? '0.1.0';
    lines.push(`${prefix}${connector}${pkgName} v${version}`);

    if (!reg || visited.has(pkgName)) return;
    const nextVisited = new Set(visited);
    nextVisited.add(pkgName);

    const depMap = reg.deps[version] ?? {};
    const children = Object.keys(depMap).map((c) => normalizeName(c));
    const childPrefix = prefix + (isLast ? '    ' : '│   ');

    children.forEach((child, idx) => {
      renderNode(child, childPrefix, idx === children.length - 1, nextVisited);
    });
  };

  roots.forEach((root, idx) => {
    renderNode(root, '', idx === roots.length - 1, new Set());
  });

  return { ok: true, lines };
}

/**
 * Simulate `uv lock --upgrade-package <pkg>` for targeted single-package
 * upgrades without churning unrelated entries in `uv.lock`.
 */
export function simulateUvUpgradePackage(pkg: string): DailyOpsResult {
  const name = normalizeName(pkg);
  if (!name) {
    return {
      ok: false,
      lines: [
        'error: `uv lock --upgrade-package` requires a package name.',
        'Usage: uv lock --upgrade-package <pkg>',
      ],
    };
  }

  const reg = getPackage(name);
  const targetVersion = reg?.versions[0] ?? '2.0.0';
  const previousVersion = reg?.versions[1] ?? '1.9.0';

  return {
    ok: true,
    lines: [
      `Resolved 1 package in 14ms`,
      `Updated ${name} v${previousVersion} -> v${targetVersion}`,
      'Unrelated packages in uv.lock were left unchanged (no lockfile churn).',
      'Next: run `uv sync` to apply the updated lockfile to .venv.',
    ],
  };
}

/**
 * Simulate common `pip` maintenance commands:
 * - `outdated`: `pip list --outdated`
 * - `cache-purge`: `pip cache purge`
 * - `debug`: `pip debug --verbose` (PEP 425 compatible tags)
 */
export function simulatePipMaintenance(
  sub: 'outdated' | 'cache-purge' | 'debug',
): DailyOpsResult {
  if (sub === 'outdated') {
    return {
      ok: true,
      lines: [
        'Package   Version Latest  Type',
        '--------- ------- ------- -----',
        'requests  2.31.0  2.32.3  wheel',
        'urllib3   2.0.7   2.2.3   wheel',
        'certifi   2024.2.2 2024.8.30 wheel',
        'click     8.0.4   8.1.7   wheel',
      ],
    };
  }

  if (sub === 'cache-purge') {
    return {
      ok: true,
      lines: [
        'Files removed: 128 (342.6 MB)',
        'Directory: ~/.cache/pip/http-v2',
        'Wheel cache purged cleanly.',
      ],
    };
  }

  return {
    ok: true,
    lines: [
      'pip version: pip 24.3.1',
      'sys.version: 3.12.7 (main, Linux x86_64)',
      'platform: Linux-6.8.0-x86_64-with-glibc2.39',
      'Compatible tags: 126 (showing top PEP 425 tags)',
      '  cp312-cp312-manylinux_2_39_x86_64',
      '  cp312-cp312-manylinux_2_17_x86_64',
      '  cp312-abi3-manylinux_2_17_x86_64',
      '  cp312-none-any',
      '  py312-none-any',
      '  py3-none-any',
    ],
  };
}

/**
 * Simulate `poetry check` and `poetry export -f requirements.txt`.
 */
export function simulatePoetryOps(
  sub: 'check' | 'export',
  opts: PoetryExportOptions = {},
): DailyOpsResult {
  if (sub === 'check') {
    return {
      ok: true,
      lines: [
        'Checking pyproject.toml: valid',
        'Checking poetry.lock: consistent with pyproject.toml',
        'All set!',
      ],
    };
  }

  const lines = opts.withoutHashes
    ? [
        'certifi==2024.8.30 ; python_version >= "3.11"',
        'charset-normalizer==3.4.0 ; python_version >= "3.11"',
        'idna==3.10 ; python_version >= "3.11"',
        'requests==2.32.3 ; python_version >= "3.11"',
        'urllib3==2.2.3 ; python_version >= "3.11"',
      ]
    : [
        'certifi==2024.8.30 ; python_version >= "3.11" \\',
        '    --hash=sha256:bec941d2aa8195e248a60b31ff9f0558284cf01a52591ceda73ea9afffd69fd9',
        'charset-normalizer==3.4.0 ; python_version >= "3.11" \\',
        '    --hash=sha256:16b9846a64c23f6b763858a7b4f7775f2e91f167f684e5776670a67c5385c4e2',
        'idna==3.10 ; python_version >= "3.11" \\',
        '    --hash=sha256:946d195a0d259cbba61165e88e65941f16e9b36ea6ddb97f00452bae8b1287d3',
        'requests==2.32.3 ; python_version >= "3.11" \\',
        '    --hash=sha256:70761cfe03c773ceb22aa2f671b4757976145175cdfca038c02654d061d6dcc6',
        'urllib3==2.2.3 ; python_version >= "3.11" \\',
        '    --hash=sha256:ca899ca043dcb1bafa3e262d73aa25c465bfb49e0bd9dd5d59f1d0acba2f8fac',
      ];

  return {
    ok: true,
    lines: [
      '# Exported by poetry export -f requirements.txt',
      ...lines,
    ],
  };
}
