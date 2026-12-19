// @vitest-environment jsdom
/**
 * P0-1: single canonical progress store.
 *
 * The legacy layout stored solved levels twice (`learn-pkgm-best` object map
 * read by curriculum-progress, `learn-pkgm-solved` array read by
 * progress-unified) and extended drills under a different naming convention
 * (`learn-pkgm:extended-solved`). The store is now the single source of
 * truth: it reads/writes levels, concepts, and extended drills consistently
 * and migrates legacy records so existing users keep their progress.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import {
  loadSolvedLevels,
  saveSolvedLevels,
  loadBestCounts,
  saveBestCounts,
  loadSolvedConcepts,
  saveSolvedConcepts,
  loadSolvedExtended,
  saveSolvedExtended,
} from '../src/ui/progress-store';
import { curriculumProgress } from '../src/ui/curriculum-progress';
import { unifiedProgress } from '../src/ui/progress-unified';
import { LEVELS } from '../src/levels/levels';
import { ALL_CONCEPT_LESSONS } from '../src/levels/concept-placement';

beforeEach(() => {
  localStorage.clear();
});

describe('progress-store — canonical keys', () => {
  it('round-trips solved level ids under the canonical key', () => {
    saveSolvedLevels(new Set(['pip-01', 'pip-02']));
    expect(loadSolvedLevels()).toEqual(new Set(['pip-01', 'pip-02']));
    expect(JSON.parse(localStorage.getItem('learn-pkgm-solved') ?? 'null')).toEqual([
      'pip-01',
      'pip-02',
    ]);
  });

  it('round-trips concept ids and best command counts', () => {
    saveSolvedConcepts(new Set(['concept-venv', 'concept-wheel-sdist']));
    expect(loadSolvedConcepts()).toEqual(new Set(['concept-venv', 'concept-wheel-sdist']));
    saveBestCounts({ 'pip-01': 2, 'pip-02': 3 });
    expect(loadBestCounts()).toEqual({ 'pip-01': 2, 'pip-02': 3 });
  });
});

describe('progress-store — backwards-compatible migration', () => {
  it('migrates legacy learn-pkgm-best records into the canonical solved list', () => {
    // A legacy user only ever wrote the best-command map.
    localStorage.setItem('learn-pkgm-best', JSON.stringify({ 'pip-01': 2, 'pip-02': 3 }));
    expect(loadSolvedLevels()).toEqual(new Set(['pip-01', 'pip-02']));
    // The merge is persisted so the canonical key becomes the source of truth.
    expect(JSON.parse(localStorage.getItem('learn-pkgm-solved') ?? 'null')).toEqual([
      'pip-01',
      'pip-02',
    ]);
  });

  it('merges legacy best records with an existing canonical solved list', () => {
    localStorage.setItem('learn-pkgm-solved', JSON.stringify(['pip-02']));
    localStorage.setItem('learn-pkgm-best', JSON.stringify({ 'pip-01': 2, 'pip-02': 3 }));
    expect(loadSolvedLevels()).toEqual(new Set(['pip-01', 'pip-02']));
  });

  it('migrates the legacy extended-solved key into the canonical key', () => {
    localStorage.setItem('learn-pkgm:extended-solved', JSON.stringify(['sbom-01']));
    expect(loadSolvedExtended()).toEqual(new Set(['sbom-01']));
    saveSolvedExtended(new Set([...loadSolvedExtended(), 'pixi-01']));
    expect(
      JSON.parse(localStorage.getItem('learn-pkgm-extended-solved') ?? 'null')?.sort(),
    ).toEqual(['pixi-01', 'sbom-01']);
  });
});

describe('progress-store — unified counts', () => {
  it('curriculum and unified progress agree (one source of truth)', () => {
    // Legacy best record + canonical solved entry + one solved concept.
    localStorage.setItem('learn-pkgm-best', JSON.stringify({ [LEVELS[0]!.id]: 1 }));
    localStorage.setItem('learn-pkgm-solved', JSON.stringify([LEVELS[1]!.id]));
    localStorage.setItem(
      'learn-pkgm-concepts-solved',
      JSON.stringify([ALL_CONCEPT_LESSONS[0]!.id]),
    );
    const a = curriculumProgress();
    const b = unifiedProgress();
    expect(a).toEqual(b);
    expect(a.solved).toBe(3);
    expect(a.total).toBe(LEVELS.length + ALL_CONCEPT_LESSONS.length);
  });

  it('progress counts ignore ids that are no longer in the curriculum', () => {
    localStorage.setItem('learn-pkgm-solved', JSON.stringify(['pip-01', 'removed-level']));
    localStorage.setItem(
      'learn-pkgm-concepts-solved',
      JSON.stringify([ALL_CONCEPT_LESSONS[0]!.id, 'removed-concept']),
    );
    const p = curriculumProgress();
    expect(p.solved).toBe(2);
    expect(p.total).toBe(LEVELS.length + ALL_CONCEPT_LESSONS.length);
  });
});