/**
 * Audit 2026-12-14 (post OS-picker): hints must follow the activation forms
 * the learner actually types. Two contracts:
 *
 * 1. solutionProgress equivalence — every real activation form (`source
 *    X/bin/activate`, `X\Scripts\activate`, `X/Scripts/activate.bat`,
 *    `.\X\Scripts\Activate.ps1`, short `activate X`) completes the same
 *    solution step, so the terminal "next command" hint never sticks.
 * 2. adaptCommandDisplay — hint/solution display rewrites unix activation
 *    forms into the picked OS's form (Windows pick shows Scripts\activate).
 */
import { describe, expect, it } from 'vitest';
import { solutionProgress } from '../src/core/solution';
import { adaptCommandDisplay, canonicalActivation } from '../src/core/os';
import { stateFromStart } from '../src/core/state';

function stateWithHistory(lines: string[]) {
  const s = stateFromStart({ envs: [], activeEnv: null });
  s.history.push(...lines);
  return s;
}

describe('canonicalActivation', () => {
  it('collapses every real activation form to activate:<env>', () => {
    expect(canonicalActivation('source .venv/bin/activate')).toBe('activate:.venv');
    expect(canonicalActivation('.venv\\Scripts\\activate')).toBe('activate:.venv');
    expect(canonicalActivation('.venv/Scripts/activate.bat')).toBe('activate:.venv');
    expect(canonicalActivation('.\\.venv\\Scripts\\Activate.ps1')).toBe('activate:.venv');
    expect(canonicalActivation('activate .venv')).toBe('activate:.venv');
    expect(canonicalActivation('source prod/bin/activate')).toBe('activate:prod');
    expect(canonicalActivation('SOURCE DEV/BIN/ACTIVATE')).toBe('activate:dev');
  });

  it('leaves non-activation commands alone', () => {
    expect(canonicalActivation('pip install requests')).toBeNull();
    expect(canonicalActivation('deactivate')).toBeNull();
    expect(canonicalActivation('conda activate demo')).toBeNull();
    expect(canonicalActivation('python -m venv .venv')).toBeNull();
  });
});

describe('solutionProgress — activation equivalence', () => {
  const solution = ['source .venv/bin/activate'];

  it.each([
    ['unix form', 'source .venv/bin/activate'],
    ['windows cmd form', '.venv\\Scripts\\activate'],
    ['windows bat form', '.venv/Scripts/activate.bat'],
    ['powershell form', '.\\.venv\\Scripts\\Activate.ps1'],
    ['short form', 'activate .venv'],
  ])('marks the step done when history holds the %s', (_label, typed) => {
    const state = stateWithHistory([typed]);
    expect(solutionProgress(state, solution)[0].done, typed).toBe(true);
  });

  it('does not mark the step done for unrelated commands', () => {
    const state = stateWithHistory(['pip install requests', 'deactivate']);
    expect(solutionProgress(state, solution)[0].done).toBe(false);
  });

  it('marks a different env activation as NOT done', () => {
    const state = stateWithHistory(['activate dev']);
    expect(solutionProgress(state, solution)[0].done).toBe(false);
  });

  it('non-activation steps keep exact (normalized) matching', () => {
    const s = ['pip freeze'];
    expect(solutionProgress(stateWithHistory(['pip  FREEZE ']), s)[0].done).toBe(true);
    expect(solutionProgress(stateWithHistory(['pip list']), s)[0].done).toBe(false);
  });
});

describe('adaptCommandDisplay', () => {
  it('rewrites unix activation into the Windows form', () => {
    expect(adaptCommandDisplay('source .venv/bin/activate', 'windows')).toBe(
      '.venv\\Scripts\\activate',
    );
    expect(adaptCommandDisplay('source prod/bin/activate', 'windows')).toBe(
      'prod\\Scripts\\activate',
    );
  });

  it('rewrites inside ·-separated hint lines but leaves other commands alone', () => {
    expect(
      adaptCommandDisplay('python -m venv .venv  ·  source .venv/bin/activate', 'windows'),
    ).toBe('python -m venv .venv  ·  .venv\\Scripts\\activate');
  });

  it('is identity on unix picks and on already-windows forms', () => {
    expect(adaptCommandDisplay('source .venv/bin/activate', 'linux')).toBe(
      'source .venv/bin/activate',
    );
    expect(adaptCommandDisplay('source .venv/bin/activate', 'macos')).toBe(
      'source .venv/bin/activate',
    );
    expect(adaptCommandDisplay('.venv\\Scripts\\activate', 'windows')).toBe(
      '.venv\\Scripts\\activate',
    );
  });
});
