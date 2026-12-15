/**
 * Package build & publish simulation engine (Phase 9a).
 *
 * Pure domain module (no DOM) covering the second half of Python packaging:
 * PEP 621 validation, sdist + wheel artifact generation (`uv build` /
 * `python -m build`), `twine check dist/*`, and TestPyPI/PyPI publishing
 * with Trusted Publishing (OIDC) vs API token guidance.
 */

import { simulatedHash } from './hashes';
import { normalizeName } from './registry';
import type { ProjectFiles } from './types';

export type BuildBackend = 'hatchling' | 'uv_build' | 'setuptools';
export type PublishTarget = 'testpypi' | 'pypi';
export type PublishAuth = 'oidc' | 'token' | 'none';

export interface BuiltArtifact {
  kind: 'sdist' | 'wheel';
  filename: string;
  packageName: string;
  version: string;
  sha256: string;
  backend: BuildBackend;
  /** Rendered README content type, when the project declares one. */
  readme?: string;
  /** SPDX license identifier, when the project declares one. */
  license?: string;
}

export interface BuildResult {
  ok: boolean;
  artifacts: BuiltArtifact[];
  lines: string[];
}

export interface CheckResult {
  ok: boolean;
  lines: string[];
}

export interface PublishResult {
  ok: boolean;
  url?: string;
  lines: string[];
}

/** Validate PEP 621 pyproject.toml metadata before building. */
export function validatePyproject(files: ProjectFiles): { ok: boolean; errors: string[] } {
  const errors: string[] = [];
  const p = files.pyprojectToml;
  if (!p) {
    return { ok: false, errors: ['Missing pyproject.toml — run `uv init` or create a [project] table first.'] };
  }
  if (!p.name || !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(p.name)) {
    errors.push(`Invalid PEP 508 project name: "${p.name ?? ''}"`);
  }
  return { ok: errors.length === 0, errors };
}

/** Simulate `uv build` / `python -m build` producing an sdist and a pure-Python wheel. */
export function buildArtifacts(
  files: ProjectFiles,
  opts: {
    version?: string;
    backend?: BuildBackend;
    readme?: string;
    license?: string;
  } = {},
): BuildResult {
  const check = validatePyproject(files);
  if (!check.ok) {
    return { ok: false, artifacts: [], lines: check.errors };
  }

  const pkg = files.pyprojectToml!;
  const version = opts.version ?? '0.1.0';
  const backend: BuildBackend = opts.backend ?? 'hatchling';
  const distName = normalizeName(pkg.name).replace(/-/g, '_');

  const sdistName = `${distName}-${version}.tar.gz`;
  const wheelName = `${distName}-${version}-py3-none-any.whl`;

  const artifacts: BuiltArtifact[] = [
    {
      kind: 'sdist',
      filename: sdistName,
      packageName: normalizeName(pkg.name),
      version,
      sha256: simulatedHash(sdistName, version),
      backend,
      ...(opts.readme ? { readme: opts.readme } : {}),
      ...(opts.license ? { license: opts.license } : {}),
    },
    {
      kind: 'wheel',
      filename: wheelName,
      packageName: normalizeName(pkg.name),
      version,
      sha256: simulatedHash(wheelName, version),
      backend,
      ...(opts.readme ? { readme: opts.readme } : {}),
      ...(opts.license ? { license: opts.license } : {}),
    },
  ];

  return {
    ok: true,
    artifacts,
    lines: [
      `Building source distribution (backend: ${backend})...`,
      `Successfully built dist/${sdistName}`,
      `Building wheel from source distribution (backend: ${backend})...`,
      `Successfully built dist/${wheelName}`,
    ],
  };
}

/**
 * Simulate `twine check dist/*` on built artifacts. With `{ strict: true }`
 * (twine's `--strict`), README/license metadata warnings become hard failures
 * instead of loose-mode warnings (P5.4).
 */
export function checkDistributions(
  artifacts: readonly BuiltArtifact[],
  opts: { strict?: boolean } = {},
): CheckResult {
  if (artifacts.length === 0) {
    return {
      ok: false,
      lines: ['ERROR: No distribution files found in dist/. Run `uv build` or `python -m build` first.'],
    };
  }

  const strict = opts.strict === true;
  const lines: string[] = [];
  let allOk = true;

  for (const art of artifacts) {
    const validExt =
      (art.kind === 'sdist' && art.filename.endsWith('.tar.gz')) ||
      (art.kind === 'wheel' && art.filename.endsWith('.whl'));
    const metadataOk = validExt && art.sha256.startsWith('sha256:');
    if (!metadataOk) {
      allOk = false;
      lines.push(`Checking dist/${art.filename}: FAILED (invalid artifact metadata)`);
      continue;
    }

    // README/license metadata warnings — warnings in loose mode, hard
    // failures with `twine check --strict` (P5.4).
    const warnings: string[] = [];
    if (!art.readme) {
      warnings.push(
        'README metadata missing — long_description not declared, PyPI will show plain text',
      );
    }
    if (!art.license) {
      warnings.push('license metadata missing — no SPDX license field declared');
    }

    if (warnings.length === 0) {
      lines.push(`Checking dist/${art.filename}: PASSED`);
      continue;
    }

    for (const w of warnings) {
      lines.push(`  WARN: ${w}`);
    }
    if (strict) {
      allOk = false;
      lines.push(
        `Checking dist/${art.filename}: FAILED (strict mode — ${warnings.length} warning(s) above are hard failures)`,
      );
    } else {
      lines.push(
        `Checking dist/${art.filename}: PASSED (${warnings.length} warning(s); re-run with --strict to fail on them)`,
      );
    }
  }

  return { ok: allOk, lines };
}

export interface OidcWorkflowResult {
  ok: boolean;
  lines: string[];
  /** Generated GitHub Actions workflow YAML; present when ok. */
  yaml?: string;
}

/**
 * Generate a complete `.github/workflows/publish.yml` snippet using PyPI
 * Trusted Publishing (OIDC, P5.4): `permissions: id-token: write`,
 * `environment: pypi`, `uv build`, and `pypa/gh-action-pypi-publish@release/v1`
 * — zero stored API tokens.
 */
export function generateOidcPublishWorkflow(projectName: string): OidcWorkflowResult {
  const name = projectName.trim();
  if (!name) {
    return {
      ok: false,
      lines: [
        'error: a project name is required.',
        'Usage: publish init-oidc [projectName]',
      ],
    };
  }

  const yaml = [
    `# .github/workflows/publish.yml — ${name}`,
    '# PyPI Trusted Publishing (OIDC): zero stored API tokens.',
    'name: publish',
    '',
    'on:',
    '  release:',
    '    types: [published]',
    '',
    'jobs:',
    '  build-and-publish:',
    '    runs-on: ubuntu-latest',
    '    environment: pypi',
    '    permissions:',
    '      contents: read',
    '      id-token: write   # OIDC: PyPI exchanges this for a short-lived token',
    '',
    '    steps:',
    '      - uses: actions/checkout@v4',
    '      - name: Install uv',
    '        uses: astral-sh/setup-uv@v5',
    '        with:',
    '          enable-cache: true',
    '      - name: Build sdist + wheel',
    '        run: uv build',
    '      - name: Publish to PyPI (Trusted Publishing)',
    '        uses: pypa/gh-action-pypi-publish@release/v1',
    '        # No password / API token needed — id-token: write does the work.',
    '',
  ].join('\n');

  const lines: string[] = [
    `Generating .github/workflows/publish.yml for "${name}"...`,
    '',
    ...yaml.split('\n'),
    '',
    'Workflow written: releases publish via PyPI Trusted Publishing (OIDC).',
    'No API tokens to store or rotate — PyPI trusts the repo + environment identity.',
    'Prereq: configure the Trusted Publisher on pypi.org (this repo + the "pypi" environment).',
  ];
  return { ok: true, lines, yaml };
}

/** Simulate `uv publish` / `twine upload` to TestPyPI or PyPI. */
export function simulatePublish(
  artifacts: readonly BuiltArtifact[],
  opts: { target: PublishTarget; auth: PublishAuth },
): PublishResult {
  const check = checkDistributions(artifacts);
  if (!check.ok) {
    return { ok: false, lines: check.lines };
  }

  if (opts.auth === 'none') {
    return {
      ok: false,
      lines: [
        `ERROR: Authentication required to publish to ${opts.target}.`,
        'Use Trusted Publishing (OIDC) in CI or pass a scoped API token (--token).',
      ],
    };
  }

  const baseUrl =
    opts.target === 'testpypi'
      ? 'https://test.pypi.org/project'
      : 'https://pypi.org/project';
  const pkg = artifacts[0].packageName;
  const ver = artifacts[0].version;
  const url = `${baseUrl}/${pkg}/${ver}/`;

  const lines = [
    `Publishing ${artifacts.length} file(s) to ${opts.target} via ${opts.auth === 'oidc' ? 'Trusted Publishing (OIDC)' : 'API token'}...`,
    ...artifacts.map((a) => `  Uploading dist/${a.filename} (${a.sha256.slice(0, 19)}...)`),
    `Published ${pkg} ${ver}: ${url}`,
  ];
  if (opts.auth === 'token') {
    lines.push('Tip: Prefer PyPI Trusted Publishing (OIDC) in CI to avoid storing long-lived API tokens.');
  }

  return { ok: true, url, lines };
}
