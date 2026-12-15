/**
 * Extended Lab progress persistence (P3).
 *
 * Stores the IDs of extended levels the learner has completed in
 * localStorage (`learn-pkgm:extended-solved`) and notifies listeners when
 * the set changes, so the launcher badge (`Extended Lab (3/18)`) and the
 * lab modal checkmarks stay in sync across sessions.
 */

const STORAGE_KEY = 'learn-pkgm:extended-solved';

type Listener = (solved: ReadonlySet<string>) => void;
const listeners = new Set<Listener>();

function storage(): Storage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null; // privacy modes can throw on access
  }
}

/** Read the solved extended level IDs from localStorage (best-effort). */
export function loadSolvedExtended(): ReadonlySet<string> {
  const ls = storage();
  if (!ls) return new Set();
  try {
    const raw = ls.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((x): x is string => typeof x === 'string'));
  } catch {
    return new Set();
  }
}

function save(solved: ReadonlySet<string>): void {
  const ls = storage();
  if (!ls) return;
  try {
    ls.setItem(STORAGE_KEY, JSON.stringify([...solved]));
  } catch {
    /* storage full/blocked — progress is best-effort */
  }
}

/** Mark an extended level as solved (idempotent); notifies listeners on change. */
export function markExtendedSolved(levelId: string): void {
  const solved = new Set(loadSolvedExtended());
  if (solved.has(levelId)) return;
  solved.add(levelId);
  save(solved);
  for (const cb of [...listeners]) cb(solved);
}

/** Subscribe to progress changes; returns an unsubscribe function. */
export function onExtendedProgressChange(cb: Listener): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}