// @vitest-environment jsdom
/**
 * Repro: lesson 1 (pip-01) flow — `python -m venv .venv` then activate.
 * The user reports the lesson "gets stuck on python -m venv .venv".
 */
import { describe, expect, it } from 'vitest';
import { stateFromStart } from '../src/core/state';
import { execute } from '../src/commands/exec';
import { parseCommand } from '../src/commands/parse';
import { compareGoal } from '../src/core/compare';
import { getLevel } from '../src/levels/levels';

function run(line: string) {
  const lv = getLevel('pip-01')!;
  let state = stateFromStart(lv.start);
  const out = execute(state, parseCommand(line)!);
  state = out.state;
  return { state, out, lv };
}

describe('pip-01 engine flow', () => {
  it('creates the .venv environment', () => {
    const { state, out } = run('python -m venv .venv');
    expect(out.result.error ?? null).toBeNull();
    expect(state.envs.map((e) => e.name)).toContain('.venv');
  });

  it('activating completes the goal', () => {
    const lv = getLevel('pip-01')!;
    let state = stateFromStart(lv.start);
    state = execute(state, parseCommand('python -m venv .venv')!).state;
    state = execute(state, parseCommand('source .venv/bin/activate')!).state;
    const result = compareGoal(state, lv.goal);
    const report = result.checks.map((c) => `${c.ok ? '✓' : '✗'} ${c.label}${c.detail ? ` (${c.detail})` : ''}`);
    expect(report.filter((r) => r.startsWith('✗'))).toEqual([]);
    expect(result.solved).toBe(true);
  });
});