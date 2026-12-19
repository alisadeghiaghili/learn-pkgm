/**
 * Typosquatting heuristics (WP-H). The simulator warns when an install names
 * a package that is a near-miss of a well-known one — the classic
 * supply-chain attack vector. The warning never blocks: real pip installs
 * whatever you asked for; the lesson is reading the warning.
 *
 * P1-4: this module is the SINGLE source of typosquat detection — the
 * canonical popular-packages list (`POPULAR_PACKAGES`), the shared distance
 * metric (`damerauLevenshtein`, which counts an adjacent-character
 * transposition like `reqeusts` → `requests` as ONE edit), and the shared
 * predicate (`findTyposquat`). `core/supply-chain.ts` reuses all three so
 * the install-time warning and the `audit-policy` finding can never drift.
 */

/** Curated "famous" names a typosquatter would imitate — canonical list. */
export const POPULAR_PACKAGES: readonly string[] = [
  'requests',
  'flask',
  'numpy',
  'pandas',
  'rich',
  'django',
  'pytest',
  'click',
  'jinja2',
  'urllib3',
  'fastapi',
  'pydantic',
  'scipy',
  'httpx',
  'sqlalchemy',
];

/**
 * Maximum distance still considered a near-miss. Damerau-Levenshtein keeps
 * adjacent transpositions (the most common typo class) at distance 1, so a
 * small threshold stays tight.
 */
export const TYPOSQUAT_MAX_DISTANCE = 2;

/** Plain Levenshtein edit distance. */
export function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  const curr = new Array<number>(n + 1);
  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    prev = [...curr];
  }
  return prev[n];
}

/**
 * Damerau-Levenshtein distance (optimal string alignment): insertion,
 * deletion, substitution, and — unlike plain Levenshtein — one adjacent
 * transposition counted as a single edit. `reqeusts` → `requests` is the
 * textbook case: 1 here, 2 with plain Levenshtein.
 */
export function damerauLevenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i]![0] = i;
  for (let j = 0; j <= n; j++) dp[0]![j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let best = Math.min(dp[i - 1]![j]! + 1, dp[i]![j - 1]! + 1, dp[i - 1]![j - 1]! + cost);
      // Adjacent transposition: a[i-1]a[i-2] ↔ b[j-1]b[j-2].
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        best = Math.min(best, dp[i - 2]![j - 2]! + 1);
      }
      dp[i]![j] = best;
    }
  }
  return dp[m]![n]!;
}

/**
 * Canonical near-miss predicate: if `name` is not itself famous but is
 * within `TYPOSQUAT_MAX_DISTANCE` Damerau edits of a famous name, return
 * that famous name; otherwise null. Shared by the install-time warning and
 * the supply-chain audit.
 */
export function findTyposquat(name: string): string | null {
  if (POPULAR_PACKAGES.includes(name)) return null;
  for (const p of POPULAR_PACKAGES) {
    if (damerauLevenshtein(name, p) <= TYPOSQUAT_MAX_DISTANCE) return p;
  }
  return null;
}

/**
 * If `name` is not itself famous but is a near-miss of a famous name, return
 * that famous name; otherwise null.
 */
export function typosquatHint(name: string): string | null {
  return findTyposquat(name);
}

/** Warning line shown at install time (pip-style, educational). */
export function typosquatWarning(name: string): string | null {
  const near = typosquatHint(name);
  if (!near) return null;
  return `WARNING: '${name}' is similar to '${near}' — possible typosquatting. Verify the package name on pypi.org before trusting it.`;
}