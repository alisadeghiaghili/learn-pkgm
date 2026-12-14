/**
 * WP-A engine correctness tests: compound specs, existing-package constraints,
 * uv venv --python, pip check, uninstall semantics, level par/solution meta.
 */
import { describe, expect, it } from 'vitest';
import { parseCommand } from '../src/commands/parse';
import { execute } from '../src/commands/exec';
import { getActiveEnv, stateFromStart } from '../src/core/state';
import { resolve } from '../src/core/resolver';
import { splitSpecs } from '../src/core/registry';
import { LEVELS } from '../src/levels/levels';
import type { ProjectState } from '../src/core/types';

function run(state: ProjectState, line: string) {
  const cmd = parseCommand(line);
  if (!cmd) throw new Error(`unparsed: ${line}`);
  return execute(state, cmd);
}

function envWith(packages: Array<{ name: string; version: string }>): ProjectState {
  return stateFromStart({
    envs: [
      {
        name: '.venv',
        kind: 'venv',
        python: '3.12',
        packages: packages.map((p) => ({ ...p, requested: true })),
      },
    ],
    activeEnv: '.venv',
  });
}

describe('splitSpecs', () => {
  it('splits comma-separated specifier sets into atomic specs', () => {
    expect(splitSpecs('>=1.21.1,<1.27')).toEqual(['>=1.21.1', '<1.27']);
    expect(splitSpecs('>=2,<4')).toEqual(['>=2', '<4']);
    expect(splitSpecs('==2.3.3')).toEqual(['==2.3.3']);
    expect(splitSpecs('')).toEqual([]);
  });
});

describe('compound specs enforce upper bounds (WP-A bug fix)', () => {
  it('requests 2.25.1 pulls urllib3 <1.27 and idna <3', () => {
    const r = resolve({ roots: ['requests==2.25.1'], existing: {}, tool: 'pip' });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const byName = Object.fromEntries(r.packages.map((p) => [p.name, p.version]));
    expect(byName['urllib3']).toBe('1.26.18');
    expect(byName['idna']).toBe('2.10');
    expect(byName['chardet']).toBe('4.0.0');
  });

  it('requests 2.32.3 still pulls the modern stack', () => {
    const r = resolve({ roots: ['requests'], existing: {}, tool: 'pip' });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const byName = Object.fromEntries(r.packages.map((p) => [p.name, p.version]));
    expect(byName['urllib3']).toBe('2.2.3');
    expect(byName['charset-normalizer']).toBe('3.4.0');
  });
});

describe('installed packages constrain the transaction (real pip semantics)', () => {
  it('pin contradicting an installed stack fails with a provenance conflict', () => {
    const s = envWith([{ name: 'flask', version: '3.0.3' }]);
    const out = run(s, 'pip install jinja2==2.11.3');
    expect(out.result.ok).toBe(false);
    expect(out.result.lines.join('\n')).toMatch(/conflicting constraints/);
    expect(out.result.lines.join('\n')).toMatch(/flask/);
  });

  it('compatible downgrade over an installed stack is allowed', () => {
    const s = envWith([{ name: 'requests', version: '2.32.3' }]);
    const out = run(s, 'pip install urllib3==2.0.7');
    expect(out.result.ok).toBe(true);
    expect(getActiveEnv(out.state)?.packages['urllib3']?.version).toBe('2.0.7');
  });

  it('reinstalling the same version stays satisfied', () => {
    const s = envWith([{ name: 'requests', version: '2.32.3' }]);
    const out = run(s, 'pip install requests==2.32.3');
    expect(out.result.ok).toBe(true);
    expect(out.result.lines.join('\n')).toMatch(/Requirement already satisfied: requests/);
  });
});

describe('uv venv --python (WP-A bug fix)', () => {
  it('does not name the env after the version flag and reports the real version', () => {
    const s = stateFromStart({ envs: [], activeEnv: null });
    const out = run(s, 'uv venv --python 3.11');
    expect(out.result.ok).toBe(true);
    const env = out.state.envs[0];
    expect(env.name).toBe('.venv');
    expect(env.python).toBe('3.11');
    expect(out.result.lines.join('\n')).toContain('Using CPython 3.11');
  });

  it('uv venv myenv --python 3.10 keeps the positional name', () => {
    const s = stateFromStart({ envs: [], activeEnv: null });
    const out = run(s, 'uv venv myenv --python 3.10');
    expect(out.state.envs[0].name).toBe('myenv');
    expect(out.state.envs[0].python).toBe('3.10');
  });
});

describe('pip check is a real check (WP-A)', () => {
  it('passes on a consistent env', () => {
    // Install into an empty env (real pip: a bare install over an existing
    // package is a no-op — it does NOT repair missing deps; fidelity gate 0c).
    const s = envWith([]);
    const installed = run(s, 'pip install requests').state;
    const out = run(installed, 'pip check');
    expect(out.result.ok).toBe(true);
    expect(out.result.lines.join('\n')).toContain('No broken requirements found.');
  });

  it('detects a broken dependency version', () => {
    // flask 3.0.3 installed but jinja2 downgraded to 3.0.3 (violates >=3.1.2)
    const s = envWith([
      { name: 'flask', version: '3.0.3' },
      { name: 'jinja2', version: '3.0.3' },
    ]);
    const out = run(s, 'pip check');
    expect(out.result.ok).toBe(false);
    expect(out.result.lines.join('\n')).toMatch(/flask 3\.0\.3 requires jinja2/);
  });
});

describe('pip uninstall leaves orphans (real pip semantics, WP-A)', () => {
  it('removes only the named package', () => {
    const s = stateFromStart({
      envs: [
        {
          name: '.venv',
          kind: 'venv',
          python: '3.12',
          packages: [
            { name: 'rich', version: '13.9.4', requested: true },
            { name: 'markdown-it-py', version: '3.0.0', requested: false },
            { name: 'pygments', version: '2.18.0', requested: false },
          ],
        },
      ],
      activeEnv: '.venv',
    });
    const out = run(s, 'pip uninstall rich');
    expect(out.result.ok).toBe(true);
    const env = getActiveEnv(out.state)!;
    expect(env.packages['rich']).toBeUndefined();
    expect(env.packages['markdown-it-py']).toBeDefined();
    expect(env.packages['pygments']).toBeDefined();
  });
});

describe('pip install -r (WP-B regression: filename was parsed as a requirement)', () => {
  it('installs the requirements from the file, not the filename', () => {
    const s = stateFromStart({
      envs: [{ name: 'app', kind: 'venv', python: '3.12' }],
      activeEnv: 'app',
      files: { requirementsIn: ['requests==2.32.3', 'rich==13.9.4'] },
    });
    const out = run(s, 'pip install -r requirements.txt');
    expect(out.result.ok).toBe(true);
    const env = getActiveEnv(out.state)!;
    expect(env.packages['requests']?.version).toBe('2.32.3');
    expect(env.packages['rich']?.version).toBe('13.9.4');
  });

  it('fails clearly when the file does not exist', () => {
    const s = envWith([]);
    const out = run(s, 'pip install -r requirements.txt');
    expect(out.result.ok).toBe(false);
    expect(out.result.lines.join('\n')).toMatch(/Could not open requirements file/);
  });
});

describe('PEP 508 extras (WP-E)', () => {
  it('requests[socks] pulls pysocks as a dependency', () => {
    const r = resolve({ roots: ['requests[socks]'], existing: {}, tool: 'pip' });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const sock = r.packages.find((p) => p.name === 'pysocks');
    expect(sock?.version).toBe('1.7.1');
    expect(sock?.requested).toBe(false);
    expect(sock?.pulledBy).toContain('requests');
  });

  it('unknown extra fails and lists the available ones', () => {
    const r = resolve({ roots: ['requests[bogus]'], existing: {}, tool: 'pip' });
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.message).toMatch(/no extra 'bogus'/);
    expect(r.message).toMatch(/socks/);
  });
});

describe('editable installs (WP-E)', () => {
  it('pip install -e . installs the local project + its deps', () => {
    const s = stateFromStart({
      envs: [{ name: '.venv', kind: 'venv', python: '3.12' }],
      activeEnv: '.venv',
      files: { pyprojectToml: { name: 'mylib', dependencies: ['rich'] } },
    });
    const out = run(s, 'pip install -e .');
    expect(out.result.ok).toBe(true);
    const env = getActiveEnv(out.state)!;
    expect(env.packages['mylib']?.editable).toBe(true);
    expect(env.packages['rich']?.version).toBe('13.9.4');
  });

  it('fails clearly without pyproject.toml', () => {
    const s = envWith([]);
    const out = run(s, 'pip install -e .');
    expect(out.result.ok).toBe(false);
    expect(out.result.lines.join('\n')).toMatch(/No pyproject.toml/);
  });
});

describe('constraints files (WP-E)', () => {
  it('-c caps the version without installing the constraint itself', () => {
    const s = stateFromStart({
      envs: [{ name: '.venv', kind: 'venv', python: '3.12' }],
      activeEnv: '.venv',
      files: { constraintsTxt: ['rich<13.0'] },
    });
    const out = run(s, 'pip install -c constraints.txt rich');
    expect(out.result.ok).toBe(true);
    const env = getActiveEnv(out.state)!;
    expect(env.packages['rich']?.version).toBe('12.6.0');
    expect(env.packages['commonmark']?.version).toBe('0.9.1');
  });
});

describe('pipx (WP-E)', () => {
  it('installs a tool into an isolated env', () => {
    const s = envWith([]);
    const out = run(s, 'pipx install rich');
    expect(out.result.ok).toBe(true);
    const toolEnv = out.state.envs.find((e) => e.name === 'tool-rich');
    expect(toolEnv?.packages['rich']?.version).toBe('13.9.4');
  });

  it('refuses conda-only packages', () => {
    const s = envWith([]);
    const out = run(s, 'pipx install gdal');
    expect(out.result.ok).toBe(false);
  });
});

describe('level meta: par vs reference solution (WP-A)', () => {
  it('every level has a non-empty solution no longer than par', () => {
    const bad: string[] = [];
    for (const lv of LEVELS) {
      if (!lv.solution || lv.solution.length === 0) {
        bad.push(`${lv.id}: missing solution`);
      } else if (lv.par != null && lv.solution.length > lv.par) {
        bad.push(`${lv.id}: solution ${lv.solution.length} > par ${lv.par}`);
      }
    }
    expect(bad).toEqual([]);
  });
});
