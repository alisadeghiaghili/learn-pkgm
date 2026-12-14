/**
 * Advisory database (Phase 4) — mirrors tests/fixtures/advisories.json exactly
 * (the parity test enforces it).
 *
 * PROVENANCE: every entry verified 2026-12-14 via the GitHub Advisories API
 * (api.github.com/advisories?affects=requests). NEVER add an advisory from
 * memory — cite the GHSA id and re-verify via the API (AGENTS.md honesty rule).
 */
import { getPackage, normalizeName, versionSatisfies } from './registry';

export interface Advisory {
  id: string;
  cve: string;
  package: string;
  /** Vulnerable range, PEP 508-style specs, comma-separated. */
  vulnerable: string;
  /** First patched version. */
  fixed: string;
  summary: string;
  severity: string;
}

export const ADVISORIES: Advisory[] = [
  {
    id: 'GHSA-gc5v-m9x4-r6x2',
    cve: 'CVE-2026-25645',
    package: 'requests',
    vulnerable: '<2.33.0',
    fixed: '2.33.0',
    summary: 'Insecure temporary file reuse in extract_zipped_paths()',
    severity: 'medium',
  },
  {
    id: 'GHSA-9hjg-9r4m-mvj7',
    cve: 'CVE-2024-47081',
    package: 'requests',
    vulnerable: '<2.32.4',
    fixed: '2.32.4',
    summary: '.netrc credentials leak via malicious URLs',
    severity: 'medium',
  },
  {
    id: 'GHSA-9wx4-h78v-vm56',
    cve: 'CVE-2024-35195',
    package: 'requests',
    vulnerable: '<2.32.0',
    fixed: '2.32.0',
    summary: 'Session does not verify requests after the first request with verify=False',
    severity: 'medium',
  },
  {
    id: 'GHSA-j8r2-6x86-q33q',
    cve: 'CVE-2023-32681',
    package: 'requests',
    vulnerable: '>=2.3.0,<2.31.0',
    fixed: '2.31.0',
    summary: 'Unintended leak of Proxy-Authorization header on redirects',
    severity: 'medium',
  },
  {
    id: 'GHSA-cfj3-7x9c-4p3h',
    cve: 'CVE-2014-1829',
    package: 'requests',
    vulnerable: '<2.3.0',
    fixed: '2.3.0',
    summary: 'netrc password exposure via redirected Authorization header',
    severity: 'medium',
  },
];

export interface AuditFinding {
  advisory: Advisory;
  version: string;
  /** True when the first patched version exists in the simulated index. */
  fixInIndex: boolean;
}

/** All advisories affecting name@version (range-aware). */
export function auditPackage(name: string, version: string): AuditFinding[] {
  const n = normalizeName(name);
  return ADVISORIES.filter((a) => {
    if (normalizeName(a.package) !== n) return false;
    return a.vulnerable
      .split(',')
      .map((sp) => sp.trim())
      .filter(Boolean)
      .every((sp) => versionSatisfies(version, sp));
  }).map((a) => ({
    advisory: a,
    version,
    fixInIndex: !!getPackage(n)?.versions.includes(a.fixed),
  }));
}