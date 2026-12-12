/**
 * Typosquatting heuristics (WP-H). The simulator warns when an install names
 * a package that is a near-miss of a well-known one — the classic
 * supply-chain attack vector. The warning never blocks: real pip installs
 * whatever you asked for; the lesson is reading the warning.
 */

/** Curated "famous" names a typosquatter would imitate. */
const POPULAR = [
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
];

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
 * If `name` is not itself famous but is within edit distance 2 of a famous
 * name, return that famous name; otherwise null.
 */
export function typosquatHint(name: string): string | null {
  if (POPULAR.includes(name)) return null;
  for (const p of POPULAR) {
    if (levenshtein(name, p) <= 2) return p;
  }
  return null;
}

/** Warning line shown at install time (pip-style, educational). */
export function typosquatWarning(name: string): string | null {
  const near = typosquatHint(name);
  if (!near) return null;
  return `WARNING: '${name}' is similar to '${near}' — possible typosquatting. Verify the package name on pypi.org before trusting it.`;
}
