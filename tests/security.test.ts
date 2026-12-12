/**
 * WP-H security series: simulated hashes, --require-hashes enforcement,
 * typosquat heuristics, boolean long-flag parsing.
 */
import { describe, expect, it } from 'vitest';
import { simulatedHash, parseHashes } from '../src/core/hashes';
import { levenshtein, typosquatHint, typosquatWarning } from '../src/core/typosquat';
import { parseCommand } from '../src/commands/parse';
import { execute } from '../src/commands/exec';
import { getActiveEnv, stateFromStart } from '../src/core/state';
import type { ProjectFiles, ProjectState } from '../src/core/types';

function run(state: ProjectState, line: string) {
  const cmd = parseCommand(line);
  if (!cmd) throw new Error(`unparsed: ${line}`);
  return execute(state, cmd);
}

function venvState(files: ProjectFiles = {}): ProjectState {
  return stateFromStart({
    envs: [{ name: '.venv', kind: 'venv', python: '3.12' }],
    activeEnv: '.venv',
    files,
  });
}

describe('simulatedHash', () => {
  it('is deterministic and well-formed', () => {
    const h = simulatedHash('requests', '2.32.3');
    expect(h).toMatch(/^sha256:[0-9a-f]{64}$/);
    expect(h).toBe(simulatedHash('requests', '2.32.3'));
    expect(h).not.toBe(simulatedHash('requests', '2.31.0'));
    expect(h).not.toBe(simulatedHash('rich', '13.9.4'));
  });
});

describe('parseHashes', () => {
  it('extracts --hash tokens and keeps the requirement', () => {
    const { req, hashes } = parseHashes('requests==2.32.3 --hash=sha256:abc123');
    expect(req).toBe('requests==2.32.3');
    expect(hashes).toEqual(['sha256:abc123']);
  });
});

describe('--require-hashes enforcement', () => {
  it('installs when every hash matches', () => {
    const s = venvState({
      requirementsIn: [
        `requests==2.32.3 --hash=${simulatedHash('requests', '2.32.3')}`,
        `rich==13.9.4 --hash=${simulatedHash('rich', '13.9.4')}`,
      ],
    });
    const out = run(s, 'pip install --require-hashes -r requirements.txt');
    expect(out.result.ok).toBe(true);
    const env = getActiveEnv(out.state)!;
    expect(env.packages['requests']?.version).toBe('2.32.3');
    expect(env.packages['rich']?.version).toBe('13.9.4');
  });

  it('fails the whole transaction when one hash is wrong (nothing installed)', () => {
    const bad = `sha256:${'0'.repeat(64)}`;
    expect(bad).not.toBe(simulatedHash('rich', '13.9.4'));
    const s = venvState({
      requirementsIn: [
        `requests==2.32.3 --hash=${simulatedHash('requests', '2.32.3')}`,
        `rich==13.9.4 --hash=${bad}`,
      ],
    });
    const out = run(s, 'pip install --require-hashes -r requirements.txt');
    expect(out.result.ok).toBe(false);
    expect(out.result.lines.join('\n')).toMatch(/DO NOT MATCH THE HASHES/);
    expect(out.state.envs[0].packages['requests']).toBeUndefined();
    expect(out.state.envs[0].packages['rich']).toBeUndefined();
  });

  it('requires hashes on every line in --require-hashes mode', () => {
    const s = venvState({ requirementsIn: ['requests==2.32.3'] });
    const out = run(s, 'pip install --require-hashes -r requirements.txt');
    expect(out.result.ok).toBe(false);
    expect(out.result.lines.join('\n')).toMatch(/must have attached hashes/);
  });
});

describe('typosquat heuristics', () => {
  it('levenshtein sanity', () => {
    expect(levenshtein('requests', 'requests')).toBe(0);
    expect(levenshtein('requezts', 'requests')).toBeLessThanOrEqual(2);
    expect(levenshtein('kitten', 'sitting')).toBe(3);
  });

  it('warns on near-miss names, stays silent for famous/exact names', () => {
    expect(typosquatHint('requests')).toBeNull();
    expect(typosquatHint('requezts')).toBe('requests');
    expect(typosquatWarning('requezts')).toMatch(/possible typosquatting/);
    expect(typosquatWarning('requests')).toBeNull();
  });

  it('pip install of a typosquat prints the warning but still installs', () => {
    const s = venvState();
    const out = run(s, 'pip install requezts==1.0.0');
    expect(out.result.ok).toBe(true);
    expect(out.result.lines.join('\n')).toMatch(/possible typosquatting/);
    expect(getActiveEnv(out.state)?.packages['requezts']).toBeDefined();
  });
});

describe('boolean long flags', () => {
  it('--require-hashes does not swallow the following -r flag', () => {
    const cmd = parseCommand('pip install --require-hashes -r requirements.txt');
    expect(cmd?.flags['require-hashes']).toBe(true);
    expect(cmd?.flags['requirement']).toBe('requirements.txt');
  });
});
