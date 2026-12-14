/**
 * Phase-2 suite: hygiene, build layer & mental models.
 *  - `uv sync` exact-sync pruning (extraneous packages removed)
 *  - `pip install .` regular local project install (+ editable contrast)
 *  - `editable` honored by compareGoal
 *  - `python -c` → simulated sys.executable (which-env verification)
 *  - resolver conflict provenance (deps-11 teaching case)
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

const driftState = (): ProjectState =>
  stateFromStart({
    envs: [
      {
        name: '.venv',
        kind: 'uv',
        python: '3.12',
        packages: [
          { name: 'requests', version: '2.31.0', requested: true },
          { name: 'rich', version: '13.9.4', requested: true },
          { name: 'markdown-it-py', version: '3.0.0' },
          { name: 'pygments', version: '2.18.0' },
        ],
      },
    ],
    activeEnv: '.venv',
    files: {
      pyprojectToml: { name: 'app', dependencies: ['requests'] },
      uvLock: {
        packages: [
          { name: 'requests', version: '2.32.3' },
          { name: 'certifi', version: '2024.8.30' },
          { name: 'charset-normalizer', version: '3.4.0' },
          { name: 'idna', version: '3.10' },
          { name: 'urllib3', version: '2.2.3' },
        ],
      },
    },
  });

describe('uv sync exact-sync pruning (Phase 2)', () => {
  it('removes extraneous packages and upgrades stale ones', () => {
    const out = run(driftState(), 'uv sync');
    expect(out.result.ok).toBe(true);
    const env = getActiveEnv(out.state)!;
    expect(env.packages['requests']?.version).toBe('2.32.3');
    expect(env.packages['rich']).toBeUndefined();
    expect(env.packages['pygments']).toBeUndefined();
    expect(env.packages['markdown-it-py']).toBeUndefined();
    // lock-set deps are installed, not pruned
    expect(env.packages['urllib3']?.version).toBe('2.2.3');
    expect(env.locked).toBe(true);
    expect(out.result.lines.join('\n')).toMatch(/Removed 3 extraneous package\(s\)/);
  });

  it('does not invent pruning work when the env already matches the lock', () => {
    let s = emptyState();
    s = run(s, 'uv venv').state;
    s = run(s, 'uv init').state;
    s = run(s, 'uv add requests').state; // env + lock agree
    s.files.uvLock = undefined;
    s = run(s, 'uv lock').state;
    const out = run(s, 'uv sync');
    expect(out.result.ok).toBe(true);
    expect(out.result.lines.join('\n')).not.toMatch(/extraneous/);
  });
});

describe('pip install . — regular local install (Phase 2)', () => {
  const projectState = (): ProjectState =>
    stateFromStart({
      envs: [{ name: '.venv', kind: 'venv', python: '3.12' }],
      activeEnv: '.venv',
      files: { pyprojectToml: { name: 'mylib', dependencies: ['rich'] } },
    });

  it('installs the project (non-editable) plus its deps', () => {
    const out = run(projectState(), 'pip install .');
    expect(out.result.ok).toBe(true);
    const env = getActiveEnv(out.state)!;
    expect(env.packages['mylib']?.version).toBe('0.1.0');
    expect(env.packages['mylib']?.editable).toBe(false);
    expect(env.packages['rich']?.version).toBe('13.9.4');
    expect(out.result.lines.join('\n')).toMatch(/Building wheel for mylib/);
  });

  it('fails clearly without pyproject.toml', () => {
    let s = emptyState();
    s = run(s, 'python -m venv .venv').state;
    s = run(s, 'source .venv/bin/activate').state;
    const out = run(s, 'pip install .');
    expect(out.result.ok).toBe(false);
    expect(out.result.lines.join('\n')).toMatch(/No pyproject\.toml/);
  });

  it('compareGoal distinguishes editable from regular installs', () => {
    const goal = {
      envs: [
        {
          name: '.venv',
          kind: 'venv' as const,
          python: '3.12',
          packages: [{ name: 'mylib', version: '0.1.0', editable: true }],
        },
      ],
    };
    const regular = run(projectState(), 'pip install .').state;
    expect(compareGoal(regular, goal).solved).toBe(false);

    const editable = run(projectState(), 'pip install -e .').state;
    expect(compareGoal(editable, goal).solved).toBe(true);
  });
});

describe('python -c → sys.executable (Phase 2)', () => {
  it('shows the active env executable', () => {
    let s = emptyState();
    s = run(s, 'python -m venv dev').state;
    s = run(s, 'activate dev').state;
    const out = run(s, 'python -c "import sys; print(sys.executable)"');
    expect(out.result.lines.join('\n')).toContain('/project/dev/bin/python');
  });

  it('shows system python when no env is active', () => {
    const s = emptyState();
    const out = run(s, 'python -c "import sys; print(sys.executable)"');
    expect(out.result.lines.join('\n')).toContain('/usr/bin/python');
  });
});

describe('resolver conflict provenance (deps-11 case)', () => {
  it('greedy resolver fails flask+werkzeug==2.3.8, naming both constraints', () => {
    let s = emptyState();
    s = run(s, 'python -m venv .venv').state;
    s = run(s, 'source .venv/bin/activate').state;
    const out = run(s, 'pip install flask werkzeug==2.3.8');
    expect(out.result.ok).toBe(false);
    const text = out.result.lines.join('\n');
    expect(text).toMatch(/werkzeug/);
    expect(text).toMatch(/2\.3\.8/);
    expect(text).toMatch(/3\.0\.0/);
    // nothing installed after a conflict
    expect(getActiveEnv(out.state)?.packages['flask']).toBeUndefined();
  });

  it('manual backtracking (flask 2.3.3 + werkzeug 2.3.8) succeeds', () => {
    let s = emptyState();
    s = run(s, 'python -m venv .venv').state;
    s = run(s, 'source .venv/bin/activate').state;
    s = run(s, 'pip install flask werkzeug==2.3.8').state; // fails, no state change
    const out = run(s, 'pip install flask==2.3.3 werkzeug==2.3.8');
    expect(out.result.ok).toBe(true);
    const env = getActiveEnv(out.state)!;
    expect(env.packages['flask']?.version).toBe('2.3.3');
    expect(env.packages['werkzeug']?.version).toBe('2.3.8');
  });
});