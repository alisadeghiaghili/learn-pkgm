/**
 * Dependency & Binary-Only Policy Engine (P2.5).
 *
 * Pure domain module (no DOM) simulating two real-world policy gates:
 * - Library vs app dependency policy: published libraries must not over-constrain
 *   with exact `==` pins (consumers resolve them), while apps must be reproducible
 *   via an exact lockfile + `--frozen` deployment.
 * - `--only-binary=:all:`: refusing sdists in CI, because building from an sdist
 *   executes arbitrary `setup.py` code with the runner's credentials and network.
 */

export interface PolicyFinding {
  spec: string;
  message: string;
  fix: string;
}

export interface PolicyAuditResult {
  ok: boolean;
  lines: string[];
  findings: PolicyFinding[];
}

export interface BinaryPolicyResult {
  ok: boolean;
  lines: string[];
}

export type PolicyKind = 'library' | 'app';

/**
 * Normalized names of packages that ship installable wheels in the simulated
 * index. `legacy-sdist-pkg` is deliberately absent (sdist-only, cf. offline.ts).
 */
const WHEEL_SHIPPING: ReadonlySet<string> = new Set([
  'requests',
  'flask',
  'httpx',
  'ruff',
  'numpy',
  'click',
  'jinja2',
  'werkzeug',
  'certifi',
  'idna',
  'urllib3',
  'charset-normalizer',
]);

function norm(spec: string): string {
  return spec.split(/[=<>!~]/)[0]!.trim().toLowerCase();
}

/** True when the simulated index has a wheel for the package. */
export function shipsBinary(pkg: string): boolean {
  return WHEEL_SHIPPING.has(norm(pkg));
}

/** Derive a resolver-friendly lower-bound recommendation from an exact pin. */
function lowerBoundRecommendation(spec: string): string {
  const m = spec.match(/^([A-Za-z0-9._-]+)\s*==\s*(\d+)(?:\.(\d+))?(?:\.(\d+))?/);
  if (m) {
    const [, name, major, minor, patch] = m;
    const ver = [major, minor ?? '0', patch ?? '0'].join('.');
    return `${name} -> >=${ver},<${Number(major) + 1}`;
  }
  return `${spec} -> declare a bounded range, e.g. >=2.0,<3`;
}

/**
 * Audit dependency specs against the library-vs-app policy:
 * - `library`: published metadata must not over-constrain with exact `==` pins.
 * - `app`: without a lockfile, unpinned deps are a reproducibility risk.
 */
export function auditDependencyPolicy(
  kind: PolicyKind,
  specs: string[],
  opts: { hasLockfile?: boolean } = {},
): PolicyAuditResult {
  if (kind !== 'library' && kind !== 'app') {
    return {
      ok: false,
      lines: [`error: unknown policy kind "${kind}".`, 'Usage: auditDependencyPolicy("library" | "app", specs)'],
      findings: [],
    };
  }

  const hasLockfile = opts.hasLockfile === true;
  const lines: string[] = [];
  const findings: PolicyFinding[] = [];

  if (kind === 'library') {
    lines.push('Dependency policy audit: LIBRARY — pyproject.toml is published, consumers resolve it');
  } else {
    lines.push('Dependency policy audit: APP — deployment reproducibility is the goal');
  }
  lines.push(`Specs: ${specs.join(', ') || '(none)'}`);

  for (const spec of specs) {
    const trimmed = spec.trim();
    if (!trimmed) continue;

    if (kind === 'library') {
      if (/==/.test(trimmed)) {
        findings.push({
          spec: trimmed,
          message: 'exact pin in published library metadata (over-constrained)',
          fix: lowerBoundRecommendation(trimmed),
        });
        lines.push(
          `[ERROR] ${trimmed} — exact pin in published library metadata (over-constrained).`,
          '        == forces every downstream consumer onto this exact version and blocks',
          '        security patches; libraries must leave the resolver room.',
          `        Fix: ${lowerBoundRecommendation(trimmed)}`,
          "             (pin exact versions only in your application's lockfile).",
        );
      } else {
        lines.push(`[OK] ${trimmed} — acceptable for a library (prefer a bounded range like >=2.0,<3).`);
      }
      continue;
    }

    // app policy
    const pinned = /==/.test(trimmed);
    if (!pinned && !hasLockfile) {
      findings.push({
        spec: trimmed,
        message: 'unpinned dependency with no lockfile in the project',
        fix: 'commit an exact lockfile and deploy frozen',
      });
      lines.push(
        `[ERROR] ${trimmed} — unpinned dependency with no lockfile in the project.`,
        '        Two installs of the same app can resolve different dependency trees.',
        '        Fix: commit an exact lockfile (uv lock / pip freeze with hashes) and',
        '        deploy with `uv sync --frozen` (or pip-sync).',
      );
    } else if (pinned) {
      lines.push(
        `[OK] ${trimmed} — exact pin (reproducible; a lockfile with hashes is still recommended).`,
      );
    } else {
      lines.push(
        `[OK] ${trimmed} — covered by the project lockfile (deploy with \`uv sync --frozen\`).`,
      );
    }
  }

  const ok = findings.length === 0;
  if (kind === 'library') {
    lines.push(
      '',
      ok
        ? 'Policy: PASS — no over-constrained specs; the resolver keeps room to breathe.'
        : `Policy: FAIL — ${findings.length} over-constrained spec(s), ${specs.length - findings.length} clean.`,
    );
  } else {
    lines.push(
      '',
      ok
        ? hasLockfile
          ? 'Policy: PASS — the lockfile pins the full graph; deploy with `uv sync --frozen`.'
          : 'Policy: PASS — every spec is exactly pinned.'
        : `Policy: FAIL — ${findings.length} unpinned spec(s) without a lockfile.`,
    );
  }

  return { ok, lines, findings };
}

/**
 * Explain the `--only-binary=:all:` policy for a package: with a wheel available
 * the flag is a CI hardening measure; without one the flag refuses the package —
 * which is exactly the point, since sdist installs execute arbitrary setup.py.
 */
export function checkBinaryOnlyPolicy(pkg: string, hasWheel: boolean): BinaryPolicyResult {
  const name = pkg.trim();
  if (!name) {
    return {
      ok: false,
      lines: ['error: a package name is required.', 'Usage: policy binary-only <pkg>'],
    };
  }

  if (hasWheel) {
    const lines = [
      `Binary-only policy check for "${name}"...`,
      `✓ ${name} ships a wheel in the simulated index.`,
      `\`uv pip install --only-binary=:all: ${name}\` installs the pre-built wheel ONLY.`,
      'Why this matters in CI: building from an sdist runs its setup.py with your',
      'credentials and network access — arbitrary code execution at install time.',
      '`--only-binary=:all:` turns that silent risk into a loud, early failure:',
      'packages without a wheel are refused instead of compiled.',
      'Policy: PASS — safe to enforce --only-binary=:all: in CI.',
    ];
    return { ok: true, lines };
  }

  const lines = [
    `Binary-only policy check for "${name}"...`,
    `✗ ${name} has no wheel in the simulated index (sdist only).`,
    `\`uv pip install --only-binary=:all: ${name}\` would FAIL — and that is the`,
    'policy working: an sdist install executes arbitrary setup.py code in your CI',
    '(credential + network exposure), so the flag refuses it up front.',
    'Options: ask the publisher for a wheel, vendor a built wheel, or drop the flag',
    'for this one package (and accept the code-execution risk).',
    'Policy: FAIL — --only-binary=:all: blocks this package by design.',
  ];
  return { ok: false, lines };
}