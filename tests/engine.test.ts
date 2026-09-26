import { describe, expect, it } from 'vitest';
import { parseCommand } from '../src/commands/parse';
import { execute } from '../src/commands/exec';
import { getActiveEnv, listInstalled, stateFromStart } from '../src/core/state';
import { resolve } from '../src/core/resolver';
import { venv, emptyState } from './helpers';

function run(state: ReturnType<typeof stateFromStart>, line: string) {
  const cmd = parseCommand(line);
  if (!cmd) throw new Error(`unparsed: ${line}`);
  return execute(state, cmd);
}

describe('resolver', () => {
  it('pulls transitive deps for requests', () => {
    const r = resolve({ roots: ['requests'], existing: {}, tool: 'pip' });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const names = r.packages.map((p) => p.name).sort();
    expect(names).toContain('requests');
    expect(names).toContain('certifi');
    expect(names).toContain('urllib3');
    const req = r.packages.find((p) => p.name === 'requests');
    expect(req?.version).toBe('2.32.3');
    expect(req?.requested).toBe(true);
  });

  it('honors exact pins', () => {
    const r = resolve({ roots: ['flask==2.3.3'], existing: {}, tool: 'pip' });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const flask = r.packages.find((p) => p.name === 'flask');
    expect(flask?.version).toBe('2.3.3');
  });

  it('refuses conda-only on pip', () => {
    const r = resolve({ roots: ['gdal'], existing: {}, tool: 'pip' });
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.message).toMatch(/conda-only/);
  });
});

describe('pip commands', () => {
  it('creates venv and installs', () => {
    let s = emptyState();
    let out = run(s, 'python -m venv .venv');
    expect(out.result.ok).toBe(true);
    s = out.state;
    out = run(s, 'activate .venv');
    s = out.state;
    out = run(s, 'pip install flask==3.0.3');
    expect(out.result.ok).toBe(true);
    s = out.state;
    const env = getActiveEnv(s)!;
    expect(env.packages['flask']?.version).toBe('3.0.3');
    expect(env.packages['jinja2']).toBeDefined();
  });

  it('freezes pins', () => {
    let s = venv('app');
    let out = run(s, 'pip install requests');
    s = out.state;
    out = run(s, 'pip freeze');
    expect(out.result.lines).toContain('requests==2.32.3');
  });

  it('requires active env', () => {
    const s = emptyState();
    const out = run(s, 'pip install requests');
    expect(out.result.ok).toBe(false);
  });
});

describe('conda commands', () => {
  it('creates env with python version', () => {
    let s = emptyState();
    const out = run(s, 'conda create -n geo python=3.11');
    s = out.state;
    const env = s.envs.find((e) => e.name === 'geo');
    expect(env?.kind).toBe('conda');
    expect(env?.python).toBe('3.11');
    expect(s.activeEnvId).toBe(env?.id);
  });

  it('installs conda-only gdal', () => {
    let s = stateFromStart({
      envs: [{ name: 'geo', kind: 'conda', python: '3.11' }],
      activeEnv: 'geo',
    });
    const out = run(s, 'conda install gdal');
    s = out.state;
    expect(getActiveEnv(s)?.packages['gdal']?.version).toBe('3.8.5');
  });

  it('exports environment.yml', () => {
    let s = stateFromStart({
      envs: [
        {
          name: 'geo',
          kind: 'conda',
          python: '3.11',
          packages: [{ name: 'gdal', version: '3.8.5' }],
        },
      ],
      activeEnv: 'geo',
    });
    const out = run(s, 'conda env export');
    s = out.state;
    expect(s.files.environmentYml?.name).toBe('geo');
    expect(s.envs[0].locked).toBe(true);
  });
});

describe('uv commands', () => {
  it('uv venv creates uv env and activates', () => {
    let s = emptyState();
    const out = run(s, 'uv venv');
    s = out.state;
    const env = s.envs[0];
    expect(env.kind).toBe('uv');
    expect(env.name).toBe('.venv');
    expect(s.activeEnvId).toBe(env.id);
  });

  it('uv add writes pyproject and lock', () => {
    let s = emptyState();
    let out = run(s, 'uv venv');
    s = out.state;
    out = run(s, 'uv add flask');
    s = out.state;
    expect(s.files.pyprojectToml?.dependencies).toContain('flask');
    expect(s.files.uvLock).toBeDefined();
    expect(getActiveEnv(s)?.packages['flask']).toBeDefined();
  });

  it('uv lock then sync', () => {
    let s = emptyState();
    let out = run(s, 'uv venv');
    s = out.state;
    out = run(s, 'uv init');
    s = out.state;
    out = run(s, 'uv add requests');
    s = out.state;
    // clear lock to force explicit lock+sync path
    s.files.uvLock = undefined;
    out = run(s, 'uv lock');
    s = out.state;
    expect(s.files.uvLock).toBeDefined();
    out = run(s, 'uv sync');
    s = out.state;
    expect(s.envs[0].locked).toBe(true);
    expect(listInstalled(s.envs[0]).map((p) => p.name)).toContain('requests');
  });
});
