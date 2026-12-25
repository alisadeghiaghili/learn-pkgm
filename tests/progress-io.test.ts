// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import {
  exportProgressSnapshot,
  importProgressSnapshot,
  PROGRESS_SCHEMA,
  PROGRESS_VERSION,
} from '../src/core/progress-io';
import {
  loadSolvedExtended,
  loadSolvedLevels,
  saveSolvedExtended,
  saveSolvedLevels,
} from '../src/ui/progress-store';

describe('progress export & import', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('exports a valid versioned snapshot including core, extended, and prefs', () => {
    saveSolvedLevels(['pip-01', 'pip-02']);
    saveSolvedExtended(['conda-ops-01']);
    localStorage.setItem('learn-pkgm-locale', 'fa');
    localStorage.setItem('learn-pkgm-os', 'linux');
    localStorage.setItem('learn-pkgm:theme', 'light');

    const snap = exportProgressSnapshot();
    expect(snap.schema).toBe(PROGRESS_SCHEMA);
    expect(snap.version).toBe(PROGRESS_VERSION);
    expect(new Date(snap.exportedAt).toString()).not.toBe('Invalid Date');
    expect(snap.coreSolved).toEqual(['pip-01', 'pip-02']);
    expect(snap.extendedSolved).toEqual(['conda-ops-01']);
    expect(snap.locale).toBe('fa');
    expect(snap.os).toBe('linux');
    expect(snap.theme).toBe('light');
  });

  it('also reads legacy learn-pkgm:extended-solved entries on export', () => {
    localStorage.setItem('learn-pkgm:extended-solved', JSON.stringify(['daily-ops-01']));
    const snap = exportProgressSnapshot();
    expect(snap.extendedSolved).toContain('daily-ops-01');
  });

  it('merges imported core and extended IDs with existing progress', () => {
    saveSolvedLevels(['pip-01']);
    saveSolvedExtended(['build-01']);

    const payload = JSON.stringify({
      schema: PROGRESS_SCHEMA,
      version: PROGRESS_VERSION,
      exportedAt: new Date().toISOString(),
      coreSolved: ['pip-01', 'pip-03'],
      extendedSolved: ['conda-ops-01', 'daily-ops-01'],
      theme: 'light',
    });

    const res = importProgressSnapshot(payload);
    expect(res.ok).toBe(true);
    expect(res.importedCore).toBe(2);
    expect(res.importedExtended).toBe(2);

    expect([...loadSolvedLevels()].sort()).toEqual(['pip-01', 'pip-03']);
    expect([...loadSolvedExtended()].sort()).toEqual([
      'build-01',
      'conda-ops-01',
      'daily-ops-01',
    ]);
    expect(JSON.parse(localStorage.getItem('learn-pkgm:extended-solved') ?? '[]').sort()).toEqual([
      'build-01',
      'conda-ops-01',
      'daily-ops-01',
    ]);
    expect(localStorage.getItem('learn-pkgm:theme')).toBe('light');
  });

  it('rejects malformed JSON safely without throwing or mutating storage', () => {
    saveSolvedLevels(['pip-01']);
    const res = importProgressSnapshot('{not valid json');
    expect(res.ok).toBe(false);
    expect(res.error).toBeTruthy();
    expect([...loadSolvedLevels()]).toEqual(['pip-01']);
  });

  it('rejects wrong schema, wrong version, and invalid array shapes', () => {
    const wrongSchema = importProgressSnapshot(
      JSON.stringify({ schema: 'other', version: 1, coreSolved: [], extendedSolved: [] }),
    );
    expect(wrongSchema.ok).toBe(false);

    const wrongVersion = importProgressSnapshot(
      JSON.stringify({ schema: PROGRESS_SCHEMA, version: 99, coreSolved: [], extendedSolved: [] }),
    );
    expect(wrongVersion.ok).toBe(false);

    const badArrays = importProgressSnapshot(
      JSON.stringify({
        schema: PROGRESS_SCHEMA,
        version: PROGRESS_VERSION,
        coreSolved: [123],
        extendedSolved: [],
      }),
    );
    expect(badArrays.ok).toBe(false);

    const arrayRoot = importProgressSnapshot('[]');
    expect(arrayRoot.ok).toBe(false);
  });
});
