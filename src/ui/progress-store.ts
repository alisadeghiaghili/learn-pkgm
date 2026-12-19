/**
 * Canonical progress persistence (P0-1) — the single source of truth for
 * what the learner has solved.
 *
 * Before this module the app read solved levels from two different keys
 * (`learn-pkgm-best`, an object map written on every win, and
 * `learn-pkgm-solved`, a JSON array) and stored extended-drill progress under
 * a different naming convention (`learn-pkgm:extended-solved`), so the two
 * progress readouts could disagree and legacy users could appear to lose
 * progress. This store owns all three progress domains:
 *
 * - core levels:   `learn-pkgm-solved`       (JSON array of level ids)
 * - concept lessons: `learn-pkgm-concepts-solved` (JSON array of lesson ids)
 * - extended drills: `learn-pkgm-extended-solved` (JSON array of level ids)
 *
 * Backwards compatibility: solved levels merge the legacy `learn-pkgm-best`
 * object-map keys (every key is a solved level) and extended drills fall back
 * to the legacy `learn-pkgm:extended-solved` key; merges are persisted to the
 * canonical keys on read so the migration happens once. Best command counts
 * stay under `learn-pkgm-best` (they are a score map, not a solved set).
 */

const LEVELS_KEY = 'learn-pkgm-solved';
const BEST_KEY = 'learn-pkgm-best';
const CONCEPTS_KEY = 'learn-pkgm-concepts-solved';
const EXTENDED_KEY = 'learn-pkgm-extended-solved';
/** Legacy naming convention — read as a fallback, migrated on first read. */
const LEGACY_EXTENDED_KEY = 'learn-pkgm:extended-solved';

function storage(): Storage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null; // privacy modes can throw on access
  }
}

function readIdArray(key: string): string[] {
  const ls = storage();
  if (!ls) return [];
  try {
    const raw = ls.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((x): x is string => typeof x === 'string');
  } catch {
    return [];
  }
}

function writeIdArray(key: string, ids: Iterable<string>): void {
  const ls = storage();
  if (!ls) return;
  try {
    ls.setItem(key, JSON.stringify([...ids]));
  } catch {
    /* storage full/blocked — progress is best-effort */
  }
}

/** Legacy best-command map: `{ levelId: bestCmdCount }`. */
function readBestMap(): Record<string, number> {
  const ls = storage();
  if (!ls) return {};
  try {
    const raw = ls.getItem(BEST_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, number>;
    }
    return {};
  } catch {
    return {};
  }
}

// ── Core levels ─────────────────────────────────────────────────────────────

/**
 * Solved core level ids. Merges the legacy `learn-pkgm-best` map keys into
 * the canonical `learn-pkgm-solved` list (and persists the merge) so users
 * from before the unified key never lose their solved levels.
 */
export function loadSolvedLevels(): Set<string> {
  const canonical = new Set(readIdArray(LEVELS_KEY));
  const legacy = Object.keys(readBestMap());
  if (legacy.length === 0) return canonical;
  let merged = false;
  for (const id of legacy) {
    if (!canonical.has(id)) {
      canonical.add(id);
      merged = true;
    }
  }
  if (merged) writeIdArray(LEVELS_KEY, canonical);
  return canonical;
}

/** Persist the solved core level ids under the canonical key. */
export function saveSolvedLevels(ids: Iterable<string>): void {
  writeIdArray(LEVELS_KEY, ids);
}

/** Best (lowest) command count per solved level — the levels-modal chip. */
export function loadBestCounts(): Record<string, number> {
  return readBestMap();
}

export function saveBestCounts(best: Record<string, number>): void {
  const ls = storage();
  if (!ls) return;
  try {
    ls.setItem(BEST_KEY, JSON.stringify(best));
  } catch {
    /* ignore quota */
  }
}

// ── Concept lessons ─────────────────────────────────────────────────────────

export function loadSolvedConcepts(): Set<string> {
  return new Set(readIdArray(CONCEPTS_KEY));
}

export function saveSolvedConcepts(ids: Iterable<string>): void {
  writeIdArray(CONCEPTS_KEY, ids);
}

// ── Extended drills ─────────────────────────────────────────────────────────

/**
 * Solved extended drill ids. Falls back to the legacy `learn-pkgm:extended-solved`
 * key when the canonical one is absent and migrates the records forward.
 */
export function loadSolvedExtended(): Set<string> {
  const canonical = new Set(readIdArray(EXTENDED_KEY));
  if (canonical.size > 0) return canonical;
  const legacy = readIdArray(LEGACY_EXTENDED_KEY);
  if (legacy.length > 0) {
    writeIdArray(EXTENDED_KEY, legacy);
    return new Set(legacy);
  }
  return canonical;
}

export function saveSolvedExtended(ids: Iterable<string>): void {
  writeIdArray(EXTENDED_KEY, ids);
}