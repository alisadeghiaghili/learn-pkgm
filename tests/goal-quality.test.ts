/**
 * WP-B goal-quality suite: a level's goal must FAIL when the learner skips
 * the point of the level. Two automatic families cover every level:
 *
 *  1. Empty start must not solve the level (catches vacuous goals — the
 *     pip-04/x-02 bug family from the 2026-12-12 audit).
 *  2. Every proper prefix of the reference solution must not solve it
 *     (catches goals that only check the final artifact of the last command
 *     while ignoring the lesson's earlier steps).
 *
 * Plus targeted wrong-solution tests for the levels the audit broke.
 */
import { describe, expect, it } from 'vitest';
import { compareGoal } from '../src/core/compare';
import { parseCommand } from '../src/commands/parse';
import { execute } from '../src/commands/exec';
import { stateFromStart } from '../src/core/state';
import { LEVELS, getLevel } from '../src/levels/levels';
import type { ProjectState } from '../src/core/types';

function runAll(state: ProjectState, lines: string[]): ProjectState {
  let s = state;
  for (const line of lines) {
    const cmd = parseCommand(line);
    if (!cmd) continue;
    s = execute(s, cmd).state;
  }
  return s;
}

describe('goal quality: start state never solves a level', () => {
  for (const level of LEVELS) {
    it(`${level.id}: unsolved at start`, () => {
      const start = stateFromStart(level.start);
      expect(compareGoal(start, level.goal).solved).toBe(false);
    });
  }
});

describe('goal quality: solution prefixes never solve', () => {
  for (const level of LEVELS) {
    const sol = level.solution ?? [];
    if (sol.length < 2) continue; // single-command levels covered by the empty test
    it(`${level.id}: solution minus last command does not solve`, () => {
      const start = stateFromStart(level.start);
      const s = runAll(start, sol.slice(0, -1));
      expect(compareGoal(s, level.goal).solved).toBe(false);
    });
  }
});

describe('goal quality: targeted wrong solutions', () => {
  it('pip-04: uninstalling click instead of rich fails', () => {
    const lv = getLevel('pip-04')!;
    const s = runAll(stateFromStart(lv.start), ['pip uninstall click']);
    expect(compareGoal(s, lv.goal).solved).toBe(false);
  });

  it('pip-04: doing nothing fails (regression: was solvable with zero commands)', () => {
    const lv = getLevel('pip-04')!;
    const s = stateFromStart(lv.start);
    expect(compareGoal(s, lv.goal).solved).toBe(false);
  });

  it('x-02: freeze without the uv half fails (regression: uv side was unchecked)', () => {
    const lv = getLevel('x-02')!;
    const s = runAll(stateFromStart(lv.start), [
      'pip install requests==2.32.3 rich==13.9.4',
      'pip freeze',
    ]);
    expect(compareGoal(s, lv.goal).solved).toBe(false);
  });

  it('deps-02: installing by hand without -r and without freeze fails', () => {
    const lv = getLevel('deps-02')!;
    const s = runAll(stateFromStart(lv.start), [
      'pip install requests==2.32.3 rich==13.9.4',
    ]);
    expect(compareGoal(s, lv.goal).solved).toBe(false);
  });

  it('deps-03: installing modern requests does not satisfy the legacy goal', () => {
    const lv = getLevel('deps-03')!;
    const s = runAll(stateFromStart(lv.start), ['pip install requests']);
    expect(compareGoal(s, lv.goal).solved).toBe(false);
  });
});
