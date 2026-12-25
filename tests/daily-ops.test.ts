import { describe, expect, it } from 'vitest';
import { runExtendedCommand } from '../src/commands/extended';
import {
  simulateCondaClean,
  simulateCondaEnvExportFromHistory,
  simulateCondaEnvList,
  simulateCondaEnvRemove,
  simulatePipMaintenance,
  simulatePoetryOps,
  simulateUvTree,
  simulateUvUpgradePackage,
} from '../src/core/daily-ops';
import { createEmptyState, stateFromStart } from '../src/core/state';
import { EXTENDED_LEVELS } from '../src/levels/extended-levels';

describe('daily-ops pure simulations', () => {
  it('simulateCondaEnvExportFromHistory contrasts portable export with OS-locked export', () => {
    const res = simulateCondaEnvExportFromHistory('data-lab');
    expect(res.ok).toBe(true);
    const out = res.lines.join('\n');
    expect(out).toContain('name: data-lab');
    expect(out).toContain('--from-history');
    expect(out).toContain('OS-locked');

    expect(simulateCondaEnvExportFromHistory('  ').ok).toBe(false);
  });

  it('simulateCondaEnvList, remove, and clean behave as expected', () => {
    const listed = simulateCondaEnvList(['data-lab', 'ml-exp']);
    expect(listed.ok).toBe(true);
    expect(listed.lines.join('\n')).toContain('data-lab');
    expect(listed.lines.join('\n')).toContain('ml-exp');

    const removed = simulateCondaEnvRemove('old-env');
    expect(removed.ok).toBe(true);
    expect(removed.lines.join('\n')).toContain('Removed environment: old-env');

    expect(simulateCondaEnvRemove('').ok).toBe(false);
    expect(simulateCondaEnvRemove('base').ok).toBe(false);

    const cleaned = simulateCondaClean();
    expect(cleaned.ok).toBe(true);
    expect(cleaned.lines.join('\n')).toContain('Total reclaimed space');
  });

  it('simulateUvTree renders ASCII dependency tree and handles empty deps', () => {
    const tree = simulateUvTree(['requests']);
    expect(tree.ok).toBe(true);
    const out = tree.lines.join('\n');
    expect(out).toContain('requests');
    expect(out).toContain('├──');
    expect(out).toContain('└──');

    const empty = simulateUvTree([]);
    expect(empty.ok).toBe(true);
    expect(empty.lines.join('\n')).toContain('no dependencies');
  });

  it('simulateUvUpgradePackage performs targeted upgrade and rejects empty pkg', () => {
    const okRes = simulateUvUpgradePackage('requests');
    expect(okRes.ok).toBe(true);
    expect(okRes.lines.join('\n')).toContain('requests');
    expect(okRes.lines.join('\n')).toContain('Unrelated packages');

    expect(simulateUvUpgradePackage('').ok).toBe(false);
  });

  it('simulatePipMaintenance covers outdated, cache-purge, and debug', () => {
    expect(simulatePipMaintenance('outdated').lines.join('\n')).toContain('Latest');
    expect(simulatePipMaintenance('cache-purge').lines.join('\n')).toContain('Files removed');
    expect(simulatePipMaintenance('debug').lines.join('\n')).toContain('PEP 425');
  });

  it('simulatePoetryOps covers check and export with/without hashes', () => {
    expect(simulatePoetryOps('check').lines.join('\n')).toContain('All set!');

    const withHashes = simulatePoetryOps('export').lines.join('\n');
    expect(withHashes).toContain('--hash=sha256:');

    const withoutHashes = simulatePoetryOps('export', { withoutHashes: true }).lines.join('\n');
    expect(withoutHashes).not.toContain('--hash=sha256:');
    expect(withoutHashes).toContain('requests==2.32.3');
  });
});

describe('daily-ops command routing', () => {
  it('routes conda daily-ops commands and handles error cases', () => {
    const s = stateFromStart({
      envs: [{ name: 'ml-env', kind: 'conda', python: '3.12' }],
      activeEnv: 'ml-env',
    });

    const exp = runExtendedCommand('conda env export --from-history', s);
    expect(exp.handled).toBe(true);
    expect(exp.ok).toBe(true);
    expect(exp.lines.join('\n')).toContain('name: ml-env');

    // Plain `conda env export` stays with core engine
    expect(runExtendedCommand('conda env export', s).handled).toBe(false);

    const list = runExtendedCommand('conda env list', s);
    expect(list.handled).toBe(true);
    expect(list.ok).toBe(true);
    expect(list.lines.join('\n')).toContain('ml-env');

    expect(runExtendedCommand('conda env remove -n old-env', s).ok).toBe(true);
    expect(runExtendedCommand('conda env remove --name old-env', s).ok).toBe(true);
    expect(runExtendedCommand('conda env remove --name=old-env', s).ok).toBe(true);

    const missingName = runExtendedCommand('conda env remove', s);
    expect(missingName.handled).toBe(true);
    expect(missingName.ok).toBe(false);

    const clean = runExtendedCommand('conda clean --all', s);
    expect(clean.handled).toBe(true);
    expect(clean.ok).toBe(true);
    expect(clean.lines.join('\n')).toContain('reclaimed');
  });

  it('routes uv tree and targeted uv lock --upgrade-package', () => {
    const s = createEmptyState();
    s.files.pyprojectToml = { name: 'ops', dependencies: ['requests'] };

    const tree = runExtendedCommand('uv tree', s);
    expect(tree.handled).toBe(true);
    expect(tree.ok).toBe(true);
    expect(tree.lines.join('\n')).toContain('requests');

    const up = runExtendedCommand('uv lock --upgrade-package requests', s);
    expect(up.handled).toBe(true);
    expect(up.ok).toBe(true);
    expect(up.lines.join('\n')).toContain('requests');

    const upEq = runExtendedCommand('uv lock --upgrade-package=flask', s);
    expect(upEq.handled).toBe(true);
    expect(upEq.ok).toBe(true);
    expect(upEq.lines.join('\n')).toContain('flask');

    const missingPkg = runExtendedCommand('uv lock --upgrade-package', s);
    expect(missingPkg.handled).toBe(true);
    expect(missingPkg.ok).toBe(false);

    const emptyPkg = runExtendedCommand('uv lock --upgrade-package=', s);
    expect(emptyPkg.handled).toBe(true);
    expect(emptyPkg.ok).toBe(false);

    // Plain `uv lock` stays with core engine
    expect(runExtendedCommand('uv lock', s).handled).toBe(false);
  });

  it('routes pip maintenance and poetry check/export commands', () => {
    const s = createEmptyState();

    expect(runExtendedCommand('pip list --outdated', s).ok).toBe(true);
    expect(runExtendedCommand('pip list', s).handled).toBe(false);

    expect(runExtendedCommand('pip cache purge', s).ok).toBe(true);

    const dbg = runExtendedCommand('pip debug --verbose', s);
    expect(dbg.handled).toBe(true);
    expect(dbg.ok).toBe(true);
    expect(dbg.lines.join('\n')).toContain('manylinux');

    expect(runExtendedCommand('poetry check', s).ok).toBe(true);

    const pExp = runExtendedCommand('poetry export -f requirements.txt', s);
    expect(pExp.handled).toBe(true);
    expect(pExp.ok).toBe(true);
    expect(pExp.lines.join('\n')).toContain('--hash=sha256:');

    const pExpNoHash = runExtendedCommand(
      'poetry export -f requirements.txt --without-hashes',
      s,
    );
    expect(pExpNoHash.handled).toBe(true);
    expect(pExpNoHash.ok).toBe(true);
    expect(pExpNoHash.lines.join('\n')).not.toContain('--hash=sha256:');

    const badFmt = runExtendedCommand('poetry export -f yaml', s);
    expect(badFmt.handled).toBe(true);
    expect(badFmt.ok).toBe(false);
  });
});

describe('daily-ops extended levels end-to-end replay', () => {
  it.each(['conda-ops-01', 'daily-ops-01'])('replays %s solution cleanly', (id) => {
    const level = EXTENDED_LEVELS.find((l) => l.id === id);
    expect(level).toBeDefined();
    const state = stateFromStart(level!.start);
    for (const cmd of level!.solution ?? []) {
      const res = runExtendedCommand(cmd, state);
      expect(res.handled, `${id}: "${cmd}" not handled`).toBe(true);
      expect(res.ok, `${id}: "${cmd}" failed: ${res.lines.join('\n')}`).toBe(true);
      expect(res.lines.length).toBeGreaterThan(0);
    }
  });
});
