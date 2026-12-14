/**
 * Phase-1 suite: the three engine micro-adds that the new habit levels depend on.
 *  - `pip list --outdated` (installed vs newest in the index)
 *  - `conda env remove -n NAME` (refuses the active env, like real conda)
 *  - `-i / --index-url` mirror echo (URL spliced out of requirements)
 * See docs/ENGINE-FIDELITY.md.
 */
import { describe, expect, it } from 'vitest';
import { parseCommand } from '../src/commands/parse';
import { execute } from '../src/commands/exec';
import { getActiveEnv } from '../src/core/state';
import type { ProjectState } from '../src/core/types';
import { stateFromStart } from '../src/core/state';
import { emptyState } from './helpers';

function run(state: ProjectState, line: string) {
  const cmd = parseCommand(line);
  if (!cmd) throw new Error(`unparsed: ${line}`);
  return execute(state, cmd);
}

describe('pip list --outdated (Phase 1)', () => {
  it('lists outdated packages with their latest versions', () => {
    let s = stateFromStart({
      envs: [
        {
          name: '.venv',
          kind: 'venv',
          python: '3.12',
          packages: [
            { name: 'requests', version: '2.31.0', requested: true },
            { name: 'certifi', version: '2023.11.17' },
          ],
        },
      ],
      activeEnv: '.venv',
    });
    const out = run(s, 'pip list --outdated');
    expect(out.result.ok).toBe(true);
    const text = out.result.lines.join('\n');
    expect(text).toContain('Latest');
    expect(text).toMatch(/requests\s+2\.31\.0\s+2\.32\.3/);
    expect(text).toMatch(/certifi\s+2023\.11\.17\s+2024\.8\.30/);
  });

  it('prints an empty table when nothing is outdated', () => {
    let s = stateFromStart({
      envs: [
        {
          name: '.venv',
          kind: 'venv',
          python: '3.12',
          packages: [{ name: 'requests', version: '2.32.3', requested: true }],
        },
      ],
      activeEnv: '.venv',
    });
    s = run(s, 'pip install rich==13.9.4').state; // brings rich to latest
    const rich = getActiveEnv(s)!.packages['rich'];
    expect(rich?.version).toBe('13.9.4');
    const out = run(s, 'pip list --outdated');
    // requests@2.32.3 is latest; rich@13.9.4 is latest; only the deps of rich
    // (markdown-it-py, pygments) may appear — none of them are outdated.
    const rows = out.result.lines.filter((l) => !l.startsWith('Package') && !l.startsWith('---'));
    expect(rows).toHaveLength(0);
  });
});

describe('conda env remove (Phase 1)', () => {
  function twoEnvs(): ProjectState {
    return stateFromStart({
      envs: [
        { name: 'geo', kind: 'conda', python: '3.11' },
        { name: 'scratch', kind: 'conda', python: '3.12', packages: [] },
      ],
      activeEnv: 'geo',
    });
  }

  it('removes a non-active env', () => {
    const out = run(twoEnvs(), 'conda env remove -n scratch');
    expect(out.result.ok).toBe(true);
    expect(out.state.envs.map((e) => e.name)).toEqual(['geo']);
  });

  it('refuses to remove the active env (real conda behavior)', () => {
    const out = run(twoEnvs(), 'conda env remove -n geo');
    expect(out.result.ok).toBe(false);
    expect(out.result.lines.join('\n')).toMatch(/CondaActiveEnvironmentError/);
    expect(out.state.envs).toHaveLength(2);
  });

  it('fails clearly on an unknown env', () => {
    const out = run(twoEnvs(), 'conda env remove -n nope');
    expect(out.result.ok).toBe(false);
    expect(out.result.lines.join('\n')).toMatch(/environment not found/);
  });

  it('accepts the delete alias', () => {
    const out = run(twoEnvs(), 'conda env delete -n scratch');
    expect(out.result.ok).toBe(true);
    expect(out.state.envs.map((e) => e.name)).toEqual(['geo']);
  });
});

describe('-i / --index-url mirror echo (Phase 1)', () => {
  it('short -i: URL is not treated as a requirement and is echoed', () => {
    let s = emptyState();
    s = run(s, 'python -m venv .venv').state;
    s = run(s, 'source .venv/bin/activate').state;
    const out = run(s, 'pip install -i https://mirror.example.com/simple requests');
    expect(out.result.ok).toBe(true);
    expect(out.result.lines.join('\n')).toContain('Looking in indexes: https://mirror.example.com/simple');
    expect(getActiveEnv(out.state)?.packages['requests']?.version).toBe('2.32.3');
  });

  it('long --index-url works the same', () => {
    let s = emptyState();
    s = run(s, 'python -m venv .venv').state;
    s = run(s, 'source .venv/bin/activate').state;
    const out = run(s, 'pip install --index-url https://mirror.example.com/simple requests');
    expect(out.result.ok).toBe(true);
    expect(out.result.lines.join('\n')).toContain('Looking in indexes: https://mirror.example.com/simple');
  });

  it('default banner still shows pypi.org', () => {
    let s = emptyState();
    s = run(s, 'python -m venv .venv').state;
    s = run(s, 'source .venv/bin/activate').state;
    const out = run(s, 'pip install requests');
    expect(out.result.lines.join('\n')).toContain('Looking in indexes: https://pypi.org/simple');
  });
});