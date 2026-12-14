/**
 * Python supply-chain security policy & typosquatting engine (Phase 16).
 *
 * Pure domain module (no DOM): audits package lists and install flags for
 * real-world supply-chain risks — typosquatting (edit-distance <= 1 against
 * popular PyPI packages), dependency confusion (`--extra-index-url`),
 * missing hash verification, and unfrozen CI installs.
 */

import { normalizeName } from './registry';

export interface SupplyChainFinding {
  id: 'typosquat' | 'dependency-confusion' | 'missing-hashes' | 'unfrozen-ci';
  severity: 'warn' | 'error';
  message: string;
}

const POPULAR_PYPI_PACKAGES = [
  'requests',
  'numpy',
  'pandas',
  'flask',
  'django',
  'fastapi',
  'pydantic',
  'scipy',
  'pytest',
  'urllib3',
  'httpx',
  'sqlalchemy',
];

/** Compute Levenshtein edit distance between two normalized strings. */
export function editDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

/** Check whether a package name is within edit distance 1 of a popular PyPI package. */
export function detectTyposquat(pkg: string): string | null {
  const norm = normalizeName(pkg);
  if (POPULAR_PYPI_PACKAGES.includes(norm)) return null;
  for (const popular of POPULAR_PYPI_PACKAGES) {
    if (editDistance(norm, popular) === 1) {
      return popular;
    }
  }
  return null;
}

/** Audit a set of packages and install flags against supply-chain best practices. */
export function auditSupplyChain(input: {
  packages: string[];
  usesExtraIndexUrl?: boolean;
  requireHashes?: boolean;
  frozenCi?: boolean;
}): SupplyChainFinding[] {
  const findings: SupplyChainFinding[] = [];

  for (const pkg of input.packages) {
    const match = detectTyposquat(pkg);
    if (match) {
      findings.push({
        id: 'typosquat',
        severity: 'error',
        message: `Possible typosquat: "${pkg}" is 1 edit away from popular package "${match}".`,
      });
    }
  }

  if (input.usesExtraIndexUrl) {
    findings.push({
      id: 'dependency-confusion',
      severity: 'error',
      message:
        '`--extra-index-url` merges a private index with public PyPI; an attacker can register a higher version of your internal package on PyPI. Use `--index-url` or scoped index routing.',
    });
  }

  if (input.requireHashes === false) {
    findings.push({
      id: 'missing-hashes',
      severity: 'warn',
      message:
        'Hash verification is disabled — use `--require-hashes` or a lockfile (`uv.lock` / `poetry.lock`) to pin artifact SHA-256 digests.',
    });
  }

  if (input.frozenCi === false) {
    findings.push({
      id: 'unfrozen-ci',
      severity: 'warn',
      message:
        'CI install is not locked — pass `--locked` or `--frozen` so CI fails if the lockfile is stale.',
    });
  }

  return findings;
}
