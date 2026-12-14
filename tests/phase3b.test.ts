/**
 * Phase-3b suite (TDD — written RED first, per AGENTS.md): uv consolidation.
 *  - `uv tool install/list/run` + `uvx` (pipx-successor isolated tools)
 *  - `uv add --dev` (dev dependency groups) + `uv sync --no-dev` (exact prune)
 *  - `uv sync --frozen` / `--locked` (CI idioms) + default auto re-lock
 *  - requires-python honored by `uv sync`, fixable via `uv sync --python X`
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

describe('uv tool / uvx (Phase 3b)', () => {
  it('uv tool install creates an isolated tool env', () => {
    const out = run(emptyState(), 'uv tool install rich');
    expect(out.result.ok).toBe(true);
    const env = out.state.envs.find((e) => e.name === 'tool-rich');
    expect(env).toBeDefined();
    expect(env?.packages['rich']?.version).toBe('13.9.4');
    expect(out.state.envs).toHaveLength(1); // nothing else touched
  });

  it('uv tool list inventories installed tools', () => {
    let s = run(emptyState(), 'uv tool install rich').state;
    const out = run(s, 'uv tool list');
    expect(out.result.ok).toBe(true);
    expect(out.result.lines.join('\n')).toContain('rich');
  });

  it('uv tool run simulates execution in the isolated env', () => {
    let s = run(emptyState(), 'uv tool install rich').state;
    const out = run(s, 'uv tool run rich');
    expect(out.result.ok).toBe(true);
    expect(out.result.lines.join('\n')).toMatch(/tool-rich|rich/);
  });

  it('uvx is sugar for uv tool run', () => {
    const out = run(emptyState(), 'uvx rich');
    expect(out.result.ok).toBe(true);
    expect(out.result.lines.join('\n')).toMatch(/rich/);
  });

  it('conda-only packages are refused', () => {
    const out = run(emptyState(), 'uv tool install gdal');
    expect(out.result.ok).toBe(false);
  });
});

describe('uv add --dev + uv sync --no-dev (Phase 3b)', () => {
  const devState = (): ProjectState =>
    stateFromStart({
      envs: [
        {
          name: '.venv',
          kind: 'uv',
          python: '3.12',
          packages: [
            { name: 'requests', version: '2.32.3', requested: true },
            { name: 'pytest', version: '8.3.3', requested: true },
            { name: 'iniconfig', version: '2.0.0' },
            { name: 'packaging', version: '24.1' },
            { name: 'pluggy', version: '1.5.0' },
          ],
        },
      ],
      activeEnv: '.venv',
      files: {
        pyprojectToml: {
          name: 'app',
          dependencies: ['requests'],
          devDependencies: ['pytest'],
        },
        uvLock: {
          packages: [
            { name: 'requests', version: '2.32.3' },
            { name: 'certifi', version: '2024.8.30' },
            { name: 'charset-normalizer', version: '3.4.0' },
            { name: 'idna', version: '3.10' },
            { name: 'urllib3', version: '2.2.3' },
            { name: 'pytest', version: '8.3.3' },
            { name: 'iniconfig', version: '2.0.0' },
            { name: 'packaging', version: '24.1' },
            { name: 'pluggy', version: '1.5.0' },
          ],
        },
      },
    });

  it('uv add --dev puts the package in devDependencies, not dependencies', () => {
    let s = run(emptyState(), 'uv init').state;
    s = run(s, 'uv add requests').state;
    const out = run(s, 'uv add --dev pytest');
    expect(out.result.ok).toBe(true);
    const proj = out.state.files.pyprojectToml;
    expect(proj?.dependencies).toContain('requests');
    expect(proj?.dependencies).not.toContain('pytest');
    expect(proj?.devDependencies).toContain('pytest');
    expect(getActiveEnv(out.state)?.packages['pytest']).toBeDefined();
    expect(out.state.files.uvLock?.packages.map((p) => p.name)).toContain('pytest');
  });

  it('uv sync --no-dev prunes dev packages from an env that had them', () => {
    const out = run(devState(), 'uv sync --no-dev');
    expect(out.result.ok).toBe(true);
    const env = getActiveEnv(out.state)!;
    expect(env.packages['requests']).toBeDefined();
    expect(env.packages['pytest']).toBeUndefined();
    expect(env.packages['pluggy']).toBeUndefined();
    expect(env.locked).toBe(true);
  });

  it('plain uv sync keeps dev packages (lock includes them)', () => {
    const out = run(devState(), 'uv sync');
    expect(out.result.ok).toBe(true);
    const env = getActiveEnv(out.state)!;
    expect(env.packages['pytest']).toBeDefined();
    expect(env.packages['requests']).toBeDefined();
  });
});

describe('uv sync --frozen / --locked / default (Phase 3b)', () => {
  const staleLockState = (): ProjectState =>
    stateFromStart({
      envs: [],
      activeEnv: null,
      files: {
        pyprojectToml: { name: 'ci-app', dependencies: ['requests'] },
        uvLock: {
          packages: [
            { name: 'requests', version: '2.31.0' },
            { name: 'certifi', version: '2023.11.17' },
            { name: 'charset-normalizer', version: '3.3.2' },
            { name: 'idna', version: '3.7' },
            { name: 'urllib3', version: '2.0.7' },
          ],
        },
      },
    });

  it('--frozen installs the stale lock EXACTLY (no re-resolution)', () => {
    const out = run(staleLockState(), 'uv sync --frozen');
    expect(out.result.ok).toBe(true);
    expect(getActiveEnv(out.state)?.packages['requests']?.version).toBe('2.31.0');
    // lock file untouched
    expect(
      out.state.files.uvLock?.packages.find((p) => p.name === 'requests')?.version,
    ).toBe('2.31.0');
  });

  it('--locked REFUSES a stale lock', () => {
    const out = run(staleLockState(), 'uv sync --locked');
    expect(out.result.ok).toBe(false);
    expect(out.result.lines.join('\n')).toMatch(/outdated|stale|lock/i);
  });

  it('--locked passes on a fresh lock', () => {
    let s = run(emptyState(), 'uv init').state;
    s = run(s, 'uv add requests').state; // writes a fresh lock
    const out = run(s, 'uv sync --locked');
    expect(out.result.ok).toBe(true);
    expect(getActiveEnv(out.state)?.packages['requests']?.version).toBe('2.32.3');
  });

  it('default uv sync auto re-locks a stale lockfile', () => {
    const out = run(staleLockState(), 'uv sync');
    expect(out.result.ok).toBe(true);
    expect(getActiveEnv(out.state)?.packages['requests']?.version).toBe('2.32.3');
    expect(out.state.files.uvLock?.packages.find((p) => p.name === 'requests')?.version).toBe(
      '2.32.3',
    );
  });
});

describe('requires-python (Phase 3b)', () => {
  const py39State = (): ProjectState =>
    stateFromStart({
      envs: [{ name: '.venv', kind: 'uv', python: '3.9' }],
      activeEnv: '.venv',
      files: {
        pyprojectToml: {
          name: 'modern-app',
          dependencies: ['requests'],
          requiresPython: '>=3.10',
        },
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

  it('uv sync refuses an interpreter below requires-python', () => {
    const out = run(py39State(), 'uv sync');
    expect(out.result.ok).toBe(false);
    expect(out.result.lines.join('\n')).toMatch(/3\.10|requires-python|Python/i);
  });

  it('uv sync --python 3.11 fetches the interpreter and proceeds', () => {
    const out = run(py39State(), 'uv sync --python 3.11');
    expect(out.result.ok).toBe(true);
    const env = getActiveEnv(out.state)!;
    expect(env.python).toBe('3.11');
    expect(env.packages['requests']).toBeDefined();
  });

  it('the Python gate fires BEFORE lock semantics (--locked staleness check)', () => {
    // Even with a fresh lock, the interpreter error must come first.
    const out = run(py39State(), 'uv sync --locked');
    expect(out.result.ok).toBe(false);
    expect(out.result.lines.join('\n')).toMatch(/Python/i);
  });
});

describe('x-04 migration flow (Phase 3b)', () => {
  it('uv init + pinned uv add reproduces a legacy requirements.txt', () => {
    let s = stateFromStart({
      envs: [],
      activeEnv: null,
      files: { requirementsIn: ['requests==2.32.3', 'rich==13.9.4'] },
    });
    s = run(s, 'uv init').state;
    const out = run(s, 'uv add requests==2.32.3 rich==13.9.4');
    expect(out.result.ok).toBe(true);
    const env = getActiveEnv(out.state)!;
    expect(env.packages['requests']?.version).toBe('2.32.3');
    expect(env.packages['rich']?.version).toBe('13.9.4');
    expect(out.state.files.uvLock).toBeDefined();
    expect(out.state.files.pyprojectToml?.dependencies).toContain('requests==2.32.3');
  });
});