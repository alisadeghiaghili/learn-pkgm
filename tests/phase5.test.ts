/**
 * Phase-5 suite (TDD — written RED first, per AGENTS.md): breadth items.
 *  - `uv python list` / `uv python install` (the managed-interpreter shelf)
 *  - conda channel recording (`-c` flag and `channel::pkg` syntax) + goal checks
 *  - `python -m venv --system-site-packages`
 * See docs/ENGINE-FIDELITY.md.
 */
import { describe, expect, it } from 'vitest';
import { parseCommand } from '../src/commands/parse';
import { execute } from '../src/commands/exec';
import { getActiveEnv, stateFromStart } from '../src/core/state';
import { compareGoal } from '../src/core/compare';
import type { ProjectState } from '../src/core/types';
import { emptyState } from './helpers';

function run(state: ProjectState, line: string) {
  const cmd = parseCommand(line);
  if (!cmd) throw new Error(`unparsed: ${line}`);
  return execute(state, cmd);
}

describe('uv python list / install (Phase 5)', () => {
  it('uv python list shows the managed shelf', () => {
    const out = run(emptyState(), 'uv python list');
    expect(out.result.ok).toBe(true);
    expect(out.result.lines.join('\n')).toMatch(/3\.11/);
  });

  it('uv python install fetches a known version', () => {
    const out = run(emptyState(), 'uv python install 3.11');
    expect(out.result.ok).toBe(true);
    expect(out.result.lines.join('\n')).toMatch(/Installed Python 3\.11/);
  });

  it('uv python install refuses unknown versions', () => {
    const out = run(emptyState(), 'uv python install 9.9');
    expect(out.result.ok).toBe(false);
  });

  it('uv python install needs a version', () => {
    const out = run(emptyState(), 'uv python install');
    expect(out.result.ok).toBe(false);
  });
});

describe('conda channels (Phase 5)', () => {
  const condaState = (): ProjectState =>
    stateFromStart({
      envs: [{ name: 'geo', kind: 'conda', python: '3.11' }],
      activeEnv: 'geo',
    });

  it('-c records the channel on installed packages', () => {
    const out = run(condaState(), 'conda install -c conda-forge gdal');
    expect(out.result.ok).toBe(true);
    expect(getActiveEnv(out.state)?.packages['gdal']?.channel).toBe('conda-forge');
  });

  it('channel::pkg syntax records the channel too', () => {
    const out = run(condaState(), 'conda install conda-forge::gdal');
    expect(out.result.ok).toBe(true);
    expect(getActiveEnv(out.state)?.packages['gdal']?.channel).toBe('conda-forge');
  });

  it('plain install gets the default channel label in conda list', () => {
    const s = run(condaState(), 'conda install gdal').state;
    const out = run(s, 'conda list');
    expect(out.result.lines.join('\n')).toMatch(/defaults/);
  });

  it('compareGoal can require a channel', () => {
    const good = run(condaState(), 'conda install -c conda-forge gdal').state;
    const bad = run(condaState(), 'conda install gdal').state;
    const goal = {
      envs: [
        {
          name: 'geo',
          kind: 'conda' as const,
          python: '3.11',
          packages: [{ name: 'gdal', version: '3.8.5', channel: 'conda-forge' }],
        },
      ],
    };
    expect(compareGoal(good, goal).solved).toBe(true);
    expect(compareGoal(bad, goal).solved).toBe(false);
  });
});

describe('venv --system-site-packages (Phase 5)', () => {
  it('the flag is recorded on the env', () => {
    const out = run(
      emptyState(),
      'python -m venv .venv --system-site-packages',
    );
    expect(out.result.ok).toBe(true);
    expect(out.state.envs[0].systemSite).toBe(true);
    expect(out.result.lines.join('\n')).toMatch(/system site packages/i);
  });

  it('a plain venv does not see system packages', () => {
    const out = run(emptyState(), 'python -m venv .venv');
    expect(out.state.envs[0].systemSite).toBeFalsy();
  });

  it('compareGoal can require system-site-packages', () => {
    const s = run(
      emptyState(),
      'python -m venv .venv --system-site-packages',
    ).state;
    const goal = {
      envs: [
        { name: '.venv', kind: 'venv' as const, python: '3.12', systemSite: true, packages: [] },
      ],
    };
    expect(compareGoal(s, goal).solved).toBe(true);
  });
});