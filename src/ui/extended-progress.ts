/**
 * Extended Lab progress persistence (P3).
 *
 * Stores the IDs of extended levels the learner has completed through the
 * canonical progress store (`learn-pkgm-extended-solved`, with a backwards-
 * compatible fallback for the legacy `learn-pkgm:extended-solved` key) and
 * notifies listeners when the set changes, so the launcher badge
 * (`Extended Lab (3/18)`) and the lab modal checkmarks stay in sync across
 * sessions.
 */

import {
  loadSolvedExtended as readSolvedExtended,
  saveSolvedExtended,
} from './progress-store';

type Listener = (solved: ReadonlySet<string>) => void;
const listeners = new Set<Listener>();

/** Read the solved extended level IDs (best-effort, via the progress store). */
export function loadSolvedExtended(): ReadonlySet<string> {
  return readSolvedExtended();
}

/** Mark an extended level as solved (idempotent); notifies listeners on change. */
export function markExtendedSolved(levelId: string): void {
  const solved = new Set(readSolvedExtended());
  if (solved.has(levelId)) return;
  solved.add(levelId);
  saveSolvedExtended(solved);
  for (const cb of [...listeners]) cb(solved);
}

/** Notify subscribers after an external update (e.g., progress import). */
export function notifyExtendedProgressChanged(): void {
  const solved = new Set(readSolvedExtended());
  for (const cb of [...listeners]) cb(solved);
}

/** Subscribe to progress changes; returns an unsubscribe function. */
export function onExtendedProgressChange(cb: Listener): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}