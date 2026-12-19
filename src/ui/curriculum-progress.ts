import { LEVELS } from '../levels/levels';
import { ALL_CONCEPT_LESSONS } from '../levels/concept-placement';
import { loadSolvedLevels, loadSolvedConcepts } from './progress-store';

export interface Progress {
  solved: number;
  total: number;
}

/** Solved levels = ids persisted by the canonical progress store. */
export function levelProgress(): Progress {
  const ids = loadSolvedLevels();
  const known = new Set(LEVELS.map((l) => l.id));
  return {
    solved: [...ids].filter((id) => known.has(id)).length,
    total: LEVELS.length,
  };
}

export function conceptProgress(): Progress {
  const ids = loadSolvedConcepts();
  const known = new Set(ALL_CONCEPT_LESSONS.map((l) => l.id));
  return {
    solved: [...ids].filter((id) => known.has(id)).length,
    total: ALL_CONCEPT_LESSONS.length,
  };
}

/** One curriculum: every level and every concept lesson counts the same. */
export function curriculumProgress(): Progress {
  const a = levelProgress();
  const b = conceptProgress();
  return { solved: a.solved + b.solved, total: a.total + b.total };
}
