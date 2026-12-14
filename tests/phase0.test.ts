/**
 * Phase-0 suite (ENRICHMENT-ROADMAP v2.1):
 *  0b — real activation forms + `python -m pip` routing
 *  0c — upgrade fidelity gate (bare install never upgrades)
 *  0d — `pip show` Location
 * See docs/ENGINE-FIDELITY.md for the real-vs-simulated contract.
 */
import { describe, expect, it } from 'vitest';
import { parseCommand } from '../src/commands/parse';
import { execute } from '../src/commands/exec';
import { getActiveEnv } from '../src/core/state';
import type { ProjectState } from '../src/core/types';
import { emptyState, venv } from './helpers';

function run(state: ProjectState, line: string) {
  const cmd = parseCommand(line);
  if (!cmd) throw new Error(`unparsed: ${line}`);
  return execute(state, cmd);
}

describe('real activation forms (0b)', () => {
  const forms = [
    '.venv\\Scripts\\activate',
    '.venv/Scripts/activate',
    '.venv\\Scripts\\activate.bat',
    '.\\.venv\\Scripts\\Activate.ps1',
    '.venv/bin/activate',
    'source .venv/bin/activate',
  ];
  for (const form of forms) {
    it(`activates via: ${form}`, () => {
      let s = emptyState();
      s = run(s, 'python -m venv .venv').state;
      s = run(s, form).state;
      expect(getActiveEnv(s)?.name).toBe('.venv');
    });
  }

  it('activate X short form still works (simulator convenience, disclosed)', () => {
    let s = emptyState();
    s = run(s, 'python -m venv .venv').state;
    s = run(s, 'activate .venv').state;
    expect(getActiveEnv(s)?.name).toBe('.venv');
  });

  it('activation path names the right env (not a guess)', () => {
    let s = emptyState();
    s = run(s, 'python -m venv dev').state;
    s = run(s, 'python -m venv prod').state;
    s = run(s, 'dev\\Scripts\\activate').state;
    expect(getActiveEnv(s)?.name).toBe('dev');
  });
});

describe('python -m pip routing (0b)', () => {
  it('installs into the active env', () => {
    const s = venv('app');
    const out = run(s, 'python -m pip install requests');
    expect(out.result.ok).toBe(true);
    expect(getActiveEnv(out.state)?.packages['requests']?.version).toBe('2.32.3');
  });

  it('routes non-install subcommands too (check)', () => {
    const s = venv('app');
    const out = run(s, 'python -m pip check');
    expect(out.result.ok).toBe(true);
    expect(out.result.lines.join('\n')).toMatch(/No broken requirements/);
  });

  it('keeps the raw line for history asserts', () => {
    const s = venv('app');
    const out = run(s, 'python -m pip check');
    expect(out.state.history).toContain('python -m pip check');
  });

  it('freeze writes requirements.txt', () => {
    let s = venv('app');
    s = run(s, 'python -m pip install rich==13.9.4').state;
    const out = run(s, 'python -m pip freeze');
    expect(out.state.files.requirementsTxt).toContain('rich==13.9.4');
  });
});

describe('upgrade fidelity gate (0c)', () => {
  it('bare install over an installed DIFFERENT version changes nothing', () => {
    let s = venv('app');
    s = run(s, 'pip install requests==2.31.0').state;
    const out = run(s, 'pip install requests');
    expect(out.result.ok).toBe(true);
    expect(out.result.lines.some((l) => l.includes('Requirement already satisfied'))).toBe(true);
    expect(getActiveEnv(out.state)?.packages['requests']?.version).toBe('2.31.0');
  });

  it('-U upgrades', () => {
    let s = venv('app');
    s = run(s, 'pip install requests==2.31.0').state;
    const out = run(s, 'pip install -U requests');
    expect(getActiveEnv(out.state)?.packages['requests']?.version).toBe('2.32.3');
  });

  it('--upgrade upgrades', () => {
    let s = venv('app');
    s = run(s, 'pip install requests==2.31.0').state;
    const out = run(s, 'pip install --upgrade requests');
    expect(getActiveEnv(out.state)?.packages['requests']?.version).toBe('2.32.3');
  });

  it('explicit spec changes the version (downgrade works)', () => {
    let s = venv('app');
    s = run(s, 'pip install requests==2.32.3').state;
    const out = run(s, 'pip install requests==2.31.0');
    expect(getActiveEnv(out.state)?.packages['requests']?.version).toBe('2.31.0');
  });

  it('bare install when the package is absent still installs', () => {
    const s = venv('app');
    const out = run(s, 'pip install requests');
    expect(getActiveEnv(out.state)?.packages['requests']?.version).toBe('2.32.3');
  });

  it('mixed command: satisfied package stays, new one installs', () => {
    let s = venv('app');
    s = run(s, 'pip install requests==2.31.0').state;
    const out = run(s, 'pip install requests rich==13.9.4');
    const env = getActiveEnv(out.state)!;
    expect(env.packages['requests']?.version).toBe('2.31.0');
    expect(env.packages['rich']?.version).toBe('13.9.4');
    expect(out.result.lines.some((l) => l.includes('Requirement already satisfied'))).toBe(true);
  });

  it('does not gate uv (different tool semantics)', () => {
    let s = venv('app');
    s = run(s, 'uv pip install requests==2.31.0').state;
    const out = run(s, 'uv pip install requests');
    expect(out.result.ok).toBe(true);
  });
});

describe('pip show Location (0d)', () => {
  it('shows the simulated site-packages path', () => {
    let s = venv('app');
    s = run(s, 'pip install flask==2.3.3').state;
    const out = run(s, 'pip show flask');
    expect(
      out.result.lines.some(
        (l) => l.startsWith('Location:') && l.includes('site-packages') && l.includes('app'),
      ),
    ).toBe(true);
  });
});