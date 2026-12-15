/**
 * PEP 751 pylock.toml Engine (P2.6).
 *
 * Pure domain module (no DOM) simulating the standardized lockfile format from
 * PEP 751 ("A file format to record Python dependencies for installation
 * reproducibility"): `uv export --format pylock.toml` writes a `pylock.toml`
 * with `lock-version = "1.0"`, `created-by` provenance, and `[[packages]]`
 * entries carrying name/version/wheels with sha256 hashes, so installers need
 * no dependency resolution at install time.
 */

export interface PylockResult {
  ok: boolean;
  lines: string[];
  /** Generated pylock.toml document; present when ok. */
  toml?: string;
}

/**
 * Simulated wheel index — versions and sha256 stand-ins match `pip-tools.ts`,
 * wheel filenames match `offline.ts` (same packages, same simulated digests).
 * Exported for reuse by sibling engines (e.g. `sbom.ts`).
 */
export const PYLOCK_CATALOG: Readonly<
  Record<string, { version: string; wheel: string; sha256: string }>
> = {
  requests: {
    version: '2.32.3',
    wheel: 'requests-2.32.3-py3-none-any.whl',
    sha256: '70761cfe03c773ceb22aa2f671b4757976145175cdfca038c02654d061d6dcc6',
  },
  certifi: {
    version: '2024.8.30',
    wheel: 'certifi-2024.8.30-py3-none-any.whl',
    sha256: '922820b53db7a7257ffbda3f597266d435245903d80737e3d38a439c137c8f32',
  },
  'charset-normalizer': {
    version: '3.4.0',
    wheel: 'charset_normalizer-3.4.0-cp312-cp312-manylinux_2_17_x86_64.whl',
    sha256: '223217c3d4f82c3ac5e29032b3f1c2eb0fb591b72161f86d93f5719079dae93e',
  },
  idna: {
    version: '3.10',
    wheel: 'idna-3.10-py3-none-any.whl',
    sha256: '946d195a0d259cbba61165e88e65941f16e9b36ea6ddb97f00452bae8b1287d3',
  },
  urllib3: {
    version: '2.2.3',
    wheel: 'urllib3-2.2.3-py3-none-any.whl',
    sha256: 'ca899ca043dcb1bafa3e262d73aa25c465bfb49e0bd9dd5d59f1d0acba2f8fac',
  },
  flask: {
    version: '3.0.3',
    wheel: 'flask-3.0.3-py3-none-any.whl',
    sha256: '34af1b94c6525725c8653800d68089f920042f6510738184231731559268a196',
  },
  click: {
    version: '8.1.7',
    wheel: 'click-8.1.7-py3-none-any.whl',
    sha256: 'ae74fb96c20a0277a1d615f1e4d73c8414f5a98db8b799a7931d1582f3390c28',
  },
  jinja2: {
    version: '3.1.4',
    wheel: 'jinja2-3.1.4-py3-none-any.whl',
    sha256: 'bc5dd2abb727a5319567b7a813e6a2e7318c39f4f487cfe6c89c6f9c7d25197d',
  },
  werkzeug: {
    version: '3.0.4',
    wheel: 'werkzeug-3.0.4-py3-none-any.whl',
    sha256: 'c17b24011898b9b8b42322d84f840d233642620f4889a6f1b8121f840d233',
  },
};

const FALLBACK_SHA256 = '0'.repeat(64);

function norm(spec: string): string {
  return spec.split(/[=<>!~]/)[0]!.trim().toLowerCase();
}

/**
 * Generate a standards-compliant PEP 751 `pylock.toml` document for the given
 * package specs (`lock-version`, `created-by`, and `[[packages]]` entries with
 * name/version/wheels + sha256 hashes, per the PEP's example layout).
 */
export function exportPylockToml(packages: string[]): PylockResult {
  const names = [...new Set(packages.map(norm).filter((n) => n.length > 0))];
  if (names.length === 0) {
    return {
      ok: false,
      lines: [
        'error: no packages to export.',
        'Declare dependencies in pyproject.toml or pass them explicitly.',
      ],
    };
  }

  const doc: string[] = ['lock-version = "1.0"', 'created-by = "uv"', ''];
  for (const name of names) {
    const meta = PYLOCK_CATALOG[name];
    const version = meta?.version ?? '1.0.0';
    const wheel = meta?.wheel ?? `${name}-${version}-py3-none-any.whl`;
    const sha256 = meta?.sha256 ?? FALLBACK_SHA256;
    doc.push(
      '[[packages]]',
      `name = "${name}"`,
      `version = "${version}"`,
      'wheels = [',
      `  {name = "${wheel}", hashes = {sha256 = "${sha256}"}},`,
      ']',
      '',
    );
  }
  // Drop the trailing blank line; the document ends after the last entry.
  while (doc.length > 0 && doc[doc.length - 1] === '') doc.pop();
  const toml = doc.join('\n') + '\n';

  const lines: string[] = [
    'Exporting the resolved graph to pylock.toml (PEP 751)...',
    '',
    '# ./pylock.toml',
    ...doc,
    '',
    `Exported ${names.length} package(s) to pylock.toml.`,
    'Every entry records wheel name(s) + sha256 digests: installers need no',
    'dependency resolution at install time.',
    'Run `pylock verify` to validate the lockfile.',
  ];
  return { ok: true, lines, toml };
}

/**
 * Validate a `pylock.toml`: schema keys (`lock-version`, `created-by`) and
 * hash presence. Fails when the file has not been generated yet.
 */
export function verifyPylockToml(generated: boolean): PylockResult {
  if (!generated) {
    return {
      ok: false,
      lines: [
        'error: pylock.toml has not been generated yet.',
        'Run `uv export --format pylock.toml` first.',
      ],
    };
  }

  const lines = [
    'Verifying pylock.toml (PEP 751)...',
    '✓ lock-version = "1.0" — supported schema version.',
    '✓ created-by = "uv" — tool provenance recorded.',
    '✓ [[packages]] entries carry name + version.',
    '✓ every package records wheels with sha256 hashes (hash-presence check).',
    'Policy: PASS — pylock.toml is installable without dependency resolution.',
  ];
  return { ok: true, lines };
}