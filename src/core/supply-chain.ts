/**
 * Python supply-chain security policy & typosquatting engine (Phase 16).
 *
 * Pure domain module (no DOM): audits package lists and install flags for
 * real-world supply-chain risks — typosquatting (P1-4: the shared
 * Damerau-Levenshtein engine + canonical package list from `core/typosquat`,
 * so adjacent transpositions like `reqeusts` are caught here exactly as the
 * install-time warning catches them), dependency confusion
 * (`--extra-index-url`), missing hash verification, and unfrozen CI installs.
 */

import { normalizeName } from './registry';
import {
  POPULAR_PACKAGES,
  findTyposquat,
  levenshtein,
} from './typosquat';

export interface SupplyChainFinding {
  id: 'typosquat' | 'dependency-confusion' | 'missing-hashes' | 'unfrozen-ci';
  severity: 'warn' | 'error';
  message: string;
}

/** The canonical popular-PyPI list lives in `core/typosquat` (P1-4). */
export const POPULAR_PYPI_PACKAGES = POPULAR_PACKAGES;

/**
 * Plain Levenshtein edit distance between two normalized strings — kept for
 * callers that need the raw metric; typosquat DETECTION uses the shared
 * `damerauLevenshtein` via `findTyposquat`.
 */
export function editDistance(a: string, b: string): number {
  return levenshtein(a, b);
}

/**
 * Check whether a package name is a near-miss of a popular PyPI package,
 * using the shared canonical engine (`core/typosquat.findTyposquat`).
 */
export function detectTyposquat(pkg: string): string | null {
  return findTyposquat(normalizeName(pkg));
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
        message: `Possible typosquat: "${pkg}" is a near-miss (<=2 Damerau edits) of popular package "${match}".`,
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
