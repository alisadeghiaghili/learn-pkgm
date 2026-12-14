import { describe, expect, it, afterEach } from 'vitest';
import { compareGoal } from '../src/core/compare';
import { parseCommand } from '../src/commands/parse';
import { execute } from '../src/commands/exec';
import { LEVELS } from '../src/levels/levels';
import { stateFromStart, cloneState } from '../src/core/state';
import { OSES, resetOs, setOs } from '../src/core/os';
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

describe('level solutions solve their goals', () => {
  for (const level of LEVELS) {
    it(`${level.id}: ${level.name}`, () => {
      const start = stateFromStart(level.start);
      const solved = runAll(start, level.solution ?? []);
      const result = compareGoal(solved, level.goal);
      if (!result.solved) {
        const bad = result.checks.filter((c) => !c.ok);
        throw new Error(
          `${level.id} failed:\n` + bad.map((c) => `  ${c.label}: ${c.detail ?? ''}`).join('\n'),
        );
      }
      expect(result.solved).toBe(true);
    });
  }
});

describe('solutions replay under every OS pick (audit 2026-12-14)', () => {
  afterEach(() => resetOs());

  it.each(OSES)('all level solutions still solve their goals with OS=%s', (os) => {
    setOs(os);
    for (const level of LEVELS) {
      const start = stateFromStart(level.start);
      const solved = runAll(start, level.solution ?? []);
      const result = compareGoal(solved, level.goal);
      if (!result.solved) {
        const bad = result.checks.filter((c) => !c.ok);
        throw new Error(
          `${level.id} failed under ${os}:\n` +
            bad.map((c) => `  ${c.label}: ${c.detail ?? ''}`).join('\n'),
        );
      }
      expect(result.solved, `${level.id} under ${os}`).toBe(true);
    }
  });
});

describe('compareGoal', () => {
  it('fails when env missing', () => {
    const s = stateFromStart({ envs: [], activeEnv: null });
    const r = compareGoal(s, {
      envs: [{ name: 'x', kind: 'venv', packages: [] }],
    });
    expect(r.solved).toBe(false);
  });

  it('detects version mismatch', () => {
    const s = stateFromStart({
      envs: [
        {
          name: '.venv',
          kind: 'venv',
          python: '3.12',
          packages: [{ name: 'requests', version: '2.31.0', requested: true }],
        },
      ],
    });
    const r = compareGoal(s, {
      envs: [
        {
          name: '.venv',
          kind: 'venv',
          packages: [{ name: 'requests', version: '2.32.3' }],
        },
      ],
    });
    expect(r.solved).toBe(false);
    expect(r.checks.some((c) => c.detail?.includes('2.31.0'))).toBe(true);
  });
});

describe('cloneState', () => {
  it('is deep and independent', () => {
    const a = stateFromStart({
      envs: [{ name: 'e', kind: 'venv', python: '3.12' }],
    });
    const b = cloneState(a);
    b.envs[0].python = '3.11';
    expect(a.envs[0].python).toBe('3.12');
  });
});
