/**
 * Phase-4 suite (TDD — written RED first, per AGENTS.md): security layer 2.
 *  - `pip index versions` (index awareness)
 *  - `pip-audit` with the verified advisory fixture (fix-availability aware)
 *  - `pip install --require-attestations` (supply-chain gate)
 *  - `--extra-index-url` dependency-confusion warning + URL splice
 *  - advisory fixture parity (src/core/advisories.ts ↔ tests/fixtures)
 * See docs/ENGINE-FIDELITY.md.
 */
import { describe, expect, it } from 'vitest';
import { parseCommand } from '../src/commands/parse';
import { execute } from '../src/commands/exec';
import { getActiveEnv, stateFromStart } from '../src/core/state';
import { simulatedHash } from '../src/core/hashes';
import { ADVISORIES } from '../src/core/advisories';
import type { ProjectState } from '../src/core/types';
import advisoryFixture from './fixtures/advisories.json';
import { emptyState } from './helpers';

function run(state: ProjectState, line: string) {
  const cmd = parseCommand(line);
  if (!cmd) throw new Error(`unparsed: ${line}`);
  return execute(state, cmd);
}

function venvWith(packages: Array<{ name: string; version: string; requested?: boolean }>) {
  return stateFromStart({
    envs: [
      {
        name: '.venv',
        kind: 'venv',
        python: '3.12',
        packages: packages.map((p) => ({ ...p, requested: p.requested ?? true })),
      },
    ],
    activeEnv: '.venv',
  });
}

describe('pip index versions (Phase 4)', () => {
  it('lists available versions with INSTALLED/LATEST', () => {
    let s = venvWith([{ name: 'requests', version: '2.31.0' }]);
    const out = run(s, 'pip index versions requests');
    expect(out.result.ok).toBe(true);
    const text = out.result.lines.join('\n');
    expect(text).toMatch(/Available versions: 2\.32\.3/);
    expect(text).toMatch(/INSTALLED: 2\.31\.0/);
    expect(text).toMatch(/LATEST:\s+2\.32\.3/);
  });

  it('works without an active env', () => {
    const out = run(emptyState(), 'pip index versions rich');
    expect(out.result.ok).toBe(true);
    expect(out.result.lines.join('\n')).toMatch(/INSTALLED: not installed/);
  });

  it('unknown package fails clearly', () => {
    const out = run(emptyState(), 'pip index versions nosuchpkg');
    expect(out.result.ok).toBe(false);
  });
});

describe('pip-audit (Phase 4)', () => {
  it('flags requests 2.31.0 with its three advisories, fix availability marked', () => {
    const s = venvWith([{ name: 'requests', version: '2.31.0' }]);
    const out = run(s, 'pip-audit');
    expect(out.result.ok).toBe(false); // a failing gate, like pip check
    const text = out.result.lines.join('\n');
    expect(text).toMatch(/CVE-2024-35195/);
    expect(text).toMatch(/CVE-2024-47081/);
    expect(text).toMatch(/CVE-2026-25645/);
    expect(text).toMatch(/Found 3 known vulnerabilities/);
    // 2.32.0 is in the index → fix available; 2.32.4/2.33.0 are not.
    expect(text).toMatch(/2\.32\.0(?!\d)/);
    expect(text).toMatch(/2\.32\.4 \(not in index\)/);
    expect(text).toMatch(/2\.33\.0 \(not in index\)/);
  });

  it('requests 2.32.3 still flags the two newer advisories (latest ≠ patched)', () => {
    const s = venvWith([{ name: 'requests', version: '2.32.3' }]);
    const out = run(s, 'pip-audit');
    expect(out.result.ok).toBe(false);
    const text = out.result.lines.join('\n');
    expect(text).not.toMatch(/CVE-2024-35195/); // fixed in 2.32.0 ≤ 2.32.3
    expect(text).toMatch(/CVE-2024-47081/);
    expect(text).toMatch(/CVE-2026-25645/);
  });

  it('clean env reports no vulnerabilities', () => {
    const s = venvWith([{ name: 'click', version: '8.1.7' }]);
    const out = run(s, 'pip-audit');
    expect(out.result.ok).toBe(true);
    expect(out.result.lines.join('\n')).toMatch(/No known vulnerabilities found/);
  });

  it('needs an active env', () => {
    const out = run(emptyState(), 'pip-audit');
    expect(out.result.ok).toBe(false);
  });
});

describe('--require-attestations (Phase 4)', () => {
  const attState = (richDigest: string): ProjectState =>
    stateFromStart({
      envs: [{ name: '.venv', kind: 'venv', python: '3.12' }],
      activeEnv: '.venv',
      files: {
        requirementsIn: [
          `requests==2.32.3 --hash=${simulatedHash('requests', '2.32.3')}`,
          `rich==13.9.4 --hash=${simulatedHash('rich', '13.9.4')}`,
        ],
        attestations: [
          {
            package: 'requests',
            version: '2.32.3',
            digest: simulatedHash('requests', '2.32.3'),
          },
          { package: 'rich', version: '13.9.4', digest: richDigest },
        ],
      },
    });

  it('installs when every attestation matches', () => {
    const out = run(attState(simulatedHash('rich', '13.9.4')),
      'pip install --require-attestations -r requirements.txt');
    expect(out.result.ok).toBe(true);
    const env = getActiveEnv(out.state)!;
    expect(env.packages['requests']?.version).toBe('2.32.3');
    expect(env.packages['rich']?.version).toBe('13.9.4');
  });

  it('refuses the whole transaction when one attestation is tampered', () => {
    const out = run(
      attState(`sha256:${'1'.repeat(64)}`),
      'pip install --require-attestations -r requirements.txt',
    );
    expect(out.result.ok).toBe(false);
    expect(out.result.lines.join('\n')).toMatch(/attestation/i);
    expect(getActiveEnv(out.state)?.packages['requests']).toBeUndefined();
    expect(getActiveEnv(out.state)?.packages['rich']).toBeUndefined();
  });

  it('refuses when an attestation is missing entirely', () => {
    let s = attState(simulatedHash('rich', '13.9.4'));
    s.files.attestations = s.files.attestations?.filter((a) => a.package !== 'rich');
    const out = run(
      s,
      'pip install --require-attestations -r requirements.txt',
    );
    expect(out.result.ok).toBe(false);
    expect(out.result.lines.join('\n')).toMatch(/no attestation found/i);
  });

  it('without the flag, attestations are not required', () => {
    const s = attState(`sha256:${'1'.repeat(64)}`); // tampered, but flag off
    const out = run(s, 'pip install -r requirements.txt');
    expect(out.result.ok).toBe(true);
  });
});

describe('--extra-index-url (Phase 4)', () => {
  it('splices the URL out of requirements and warns about dependency confusion', () => {
    let s = emptyState();
    s = run(s, 'python -m venv .venv').state;
    s = run(s, 'source .venv/bin/activate').state;
    const out = run(
      s,
      'pip install --extra-index-url https://evil.example/simple requests',
    );
    expect(out.result.ok).toBe(true);
    expect(getActiveEnv(out.state)?.packages['requests']).toBeDefined();
    const text = out.result.lines.join('\n');
    expect(text).toMatch(/dependency-confusion/i);
  });
});

describe('advisory fixture parity (Phase 4)', () => {
  it('src/core/advisories.ts matches tests/fixtures/advisories.json', () => {
    expect(ADVISORIES).toEqual(advisoryFixture.advisories);
  });
});
