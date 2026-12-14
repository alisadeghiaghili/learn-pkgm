import { LEVELS } from '../levels/levels';
import { ALL_CONCEPT_LESSONS } from '../levels/concept-placement';

const BEST_KEY = 'learn-pkgm-best';
const CONCEPTS_KEY = 'learn-pkgm-concepts-solved';

export interface Progress {
  solved: number;
  total: number;
}

/** Solved levels = ids with a best-command record (written on every win). */
export function levelProgress(): Progress {
  let ids: string[] = [];
  try {
    const raw = localStorage.getItem(BEST_KEY);
    const obj = raw ? (JSON.parse(raw) as Record<string, number>) : {};
    ids = Object.keys(obj);
  } catch {
    ids = [];
  }
  const known = new Set(LEVELS.map((l) => l.id));
  return { solved: ids.filter((id) => known.has(id)).length, total: LEVELS.length };
}

export function conceptProgress(): Progress {
  let ids: string[] = [];
  try {
    const raw = localStorage.getItem(CONCEPTS_KEY);
    ids = raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    ids = [];
  }
  const known = new Set(ALL_CONCEPT_LESSONS.map((l) => l.id));
  return {
    solved: ids.filter((id) => known.has(id)).length,
    total: ALL_CONCEPT_LESSONS.length,
  };
}

/** One curriculum: every level and every concept lesson counts the same. */
export function curriculumProgress(): Progress {
  const a = levelProgress();
  const b = conceptProgress();
  return { solved: a.solved + b.solved, total: a.total + b.total };
}
