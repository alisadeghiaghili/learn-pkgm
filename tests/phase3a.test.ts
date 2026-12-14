/**
 * Phase-3a suite: the poetry engine.
 *  - poetry new / init (project bootstrap)
 *  - poetry add (pyproject + .venv + poetry.lock; PKG@spec syntax)
 *  - poetry lock (re-resolve stale lock)
 *  - poetry install (exact lock replay — locked versions, not newest)
 *  - poetry remove (dep + lock invalidation + uninstall)
 *  - poetry show / show --tree
 *  - x-03 flow: poetry add + pip freeze → both artifacts
 * See docs/ENGINE-FIDELITY.md.
 */
import { describe, expect, it } from 'vitest';
import { parseCommand } from '../src/commands/parse';
import { execute } from '../src/commands/exec';
import { getActiveEnv, stateFromStart } from '../src/core/state';
import type { ProjectState } from '../src/core/types';
import { emptyState } from './helpers';

function run(state: ProjectState, line: string) {
  const cmd = parseCommand(line);
  if (!cmd) throw new Error(`unparsed: ${line}`);
  return execute(state, cmd);
}

describe('poetry new / init (Phase 3a)', () => {
  it('poetry new writes pyproject.toml with the given name', () => {
    const out = run(emptyState(), 'poetry new myapp');
    expect(out.result.ok).toBe(true);
    expect(out.state.files.pyprojectToml).toEqual({ name: 'myapp', dependencies: [] });
  });

  it('a second poetry new fails clearly', () => {
    let s = run(emptyState(), 'poetry new myapp').state;
    const out = run(s, 'poetry new other');
    expect(out.result.ok).toBe(false);
    expect(out.result.lines.join('\n')).toMatch(/already exists/);
  });

  it('add without a project fails clearly', () => {
    const out = run(emptyState(), 'poetry add flask');
    expect(out.result.ok).toBe(false);
    expect(out.result.lines.join('\n')).toMatch(/pyproject\.toml/);
  });
});

describe('poetry add (Phase 3a)', () => {
  it('records the dep, installs into .venv, writes the lock', () => {
    let s = run(emptyState(), 'poetry new myapp').state;
    const out = run(s, 'poetry add flask');
    expect(out.result.ok).toBe(true);
    s = out.state;
    expect(s.files.pyprojectToml?.dependencies).toContain('flask');
    const env = getActiveEnv(s)!;
    expect(env.name).toBe('.venv');
    expect(env.packages['flask']?.version).toBe('3.0.3');
    // transitive deps installed too
    expect(env.packages['werkzeug']).toBeDefined();
    expect(s.files.poetryLock?.packages.map((p) => p.name)).toContain('flask');
    expect(out.result.lines.join('\n')).toMatch(/Extracting archive/);
    expect(out.result.lines.join('\n')).toMatch(/Writing lock file/);
  });

  it('supports PKG@spec pin syntax', () => {
    let s = run(emptyState(), 'poetry new myapp').state;
    const out = run(s, 'poetry add rich@13.7.1');
    expect(out.result.ok).toBe(true);
    expect(getActiveEnv(out.state)?.packages['rich']?.version).toBe('13.7.1');
    expect(out.state.files.pyprojectToml?.dependencies).toContain('rich==13.7.1');
  });

  it('adding twice replaces the constraint, does not duplicate', () => {
    let s = run(emptyState(), 'poetry new myapp').state;
    s = run(s, 'poetry add flask').state;
    const out = run(s, 'poetry add flask==2.3.3');
    expect(out.result.ok).toBe(true);
    const deps = out.state.files.pyprojectToml?.dependencies ?? [];
    expect(deps.filter((d) => d.startsWith('flask'))).toEqual(['flask==2.3.3']);
    expect(getActiveEnv(out.state)?.packages['flask']?.version).toBe('2.3.3');
  });
});

describe('poetry lock / install (Phase 3a)', () => {
  it('poetry lock re-resolves a stale lock', () => {
    const s = stateFromStart({
      envs: [],
      activeEnv: null,
      files: {
        pyprojectToml: { name: 'shop', dependencies: ['requests', 'rich'] },
        poetryLock: {
          packages: [
            { name: 'requests', version: '2.31.0' },
            { name: 'rich', version: '13.7.1' },
          ],
        },
      },
    });
    const out = run(s, 'poetry lock');
    expect(out.result.ok).toBe(true);
    const lock = out.state.files.poetryLock?.packages ?? [];
    expect(lock.find((p) => p.name === 'requests')?.version).toBe('2.32.3');
    expect(lock.find((p) => p.name === 'rich')?.version).toBe('13.9.4');
  });

  it('poetry install replays the lock EXACTLY (old versions, not newest)', () => {
    const s = stateFromStart({
      envs: [],
      activeEnv: null,
      files: {
        pyprojectToml: { name: 'shop', dependencies: ['requests', 'rich'] },
        poetryLock: {
          packages: [
            { name: 'requests', version: '2.31.0' },
            { name: 'certifi', version: '2023.11.17' },
            { name: 'charset-normalizer', version: '3.3.2' },
            { name: 'idna', version: '3.7' },
            { name: 'urllib3', version: '2.0.7' },
            { name: 'rich', version: '13.7.1' },
            { name: 'markdown-it-py', version: '2.2.0' },
            { name: 'pygments', version: '2.17.2' },
          ],
        },
      },
    });
    const out = run(s, 'poetry install');
    expect(out.result.ok).toBe(true);
    const env = getActiveEnv(out.state)!;
    expect(env.packages['requests']?.version).toBe('2.31.0'); // locked, NOT 2.32.3
    expect(env.packages['rich']?.version).toBe('13.7.1');
    expect(env.packages['pygments']?.version).toBe('2.17.2');
    expect(out.result.lines.join('\n')).toMatch(/from lock file/);
  });

  it('poetry install without a lock solves from pyproject and writes one', () => {
    let s = run(emptyState(), 'poetry new myapp').state;
    s = run(s, 'poetry add rich==13.7.1').state;
    s.files.poetryLock = undefined; // simulate a lost lock
    const out = run(s, 'poetry install');
    expect(out.result.ok).toBe(true);
    expect(out.state.files.poetryLock).toBeDefined();
    expect(getActiveEnv(out.state)?.packages['rich']?.version).toBe('13.7.1');
  });
});

describe('poetry remove (Phase 3a)', () => {
  it('drops the dep, uninstalls, invalidates the lock', () => {
    const s = stateFromStart({
      envs: [
        {
          name: '.venv',
          kind: 'venv',
          python: '3.12',
          packages: [
            { name: 'requests', version: '2.32.3', requested: true },
            { name: 'rich', version: '13.9.4', requested: true },
          ],
        },
      ],
      activeEnv: '.venv',
      files: {
        pyprojectToml: { name: 'shop', dependencies: ['requests', 'rich'] },
        poetryLock: {
          packages: [
            { name: 'requests', version: '2.32.3' },
            { name: 'rich', version: '13.9.4' },
          ],
        },
      },
    });
    const out = run(s, 'poetry remove rich');
    expect(out.result.ok).toBe(true);
    expect(out.state.files.pyprojectToml?.dependencies).toEqual(['requests']);
    expect(out.state.files.poetryLock).toBeUndefined();
    expect(getActiveEnv(out.state)?.packages['rich']).toBeUndefined();
    expect(getActiveEnv(out.state)?.packages['requests']).toBeDefined();
  });
});

describe('poetry show (Phase 3a)', () => {
  const flaskState = (): ProjectState =>
    stateFromStart({
      envs: [
        {
          name: '.venv',
          kind: 'venv',
          python: '3.12',
          packages: [
            { name: 'flask', version: '3.0.3', requested: true },
            { name: 'blinker', version: '1.8.2' },
            { name: 'click', version: '8.1.7' },
            { name: 'itsdangerous', version: '2.2.0' },
            { name: 'jinja2', version: '3.1.4' },
            { name: 'markupsafe', version: '2.1.5' },
            { name: 'werkzeug', version: '3.0.4' },
          ],
        },
      ],
      activeEnv: '.venv',
      files: { pyprojectToml: { name: 'myapp', dependencies: ['flask'] } },
    });

  it('show lists the env packages', () => {
    const out = run(flaskState(), 'poetry show');
    expect(out.result.ok).toBe(true);
    const text = out.result.lines.join('\n');
    expect(text).toMatch(/flask\s+3\.0\.3/);
    expect(text).toMatch(/werkzeug\s+3\.0\.4/);
  });

  it('show --tree indents dependencies under their parent', () => {
    const out = run(flaskState(), 'poetry show --tree');
    expect(out.result.ok).toBe(true);
    const text = out.result.lines.join('\n');
    expect(text).toMatch(/flask 3\.0\.3/);
    expect(text).toMatch(/\n  jinja2 3\.1\.4/);
    expect(text).toMatch(/\n  werkzeug 3\.0\.4/);
  });
});

describe('x-03 flow: poetry add + pip freeze (Phase 3a)', () => {
  it('produces poetry.lock AND requirements.txt from one stack', () => {
    let s = run(emptyState(), 'poetry new shop').state;
    s = run(s, 'poetry add requests').state;
    const out = run(s, 'pip freeze');
    expect(out.result.ok).toBe(true);
    expect(out.state.files.requirementsTxt).toContain('requests==2.32.3');
    expect(out.state.files.poetryLock?.packages.map((p) => p.name)).toContain('requests');
  });
});