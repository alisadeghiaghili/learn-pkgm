import { beforeEach, describe, expect, it } from 'vitest';
import { resetPyprojectState, runExtendedCommand } from '../src/commands/extended';
import { createEmptyState, stateFromStart } from '../src/core/state';
import {
  auditPep621,
  migrateSetupPy,
  selectBuildBackend,
} from '../src/core/pyproject-audit';
import { EXTENDED_LEVELS } from '../src/levels/extended-levels';

describe('PEP 517/621 & setup.py migration (P5.1)', () => {
  beforeEach(() => {
    resetPyprojectState();
  });

  it('migrateSetupPy renders PEP 517 [build-system] + PEP 621 [project]', () => {
    const res = migrateSetupPy('legacy-app');
    expect(res.ok).toBe(true);
    const out = res.lines.join('\n');
    expect(out).toContain('[build-system]');
    expect(out).toContain('[project]');
    expect(out).toContain('name = "legacy-app"');
    expect(out).toContain('requires-python');
    expect(out).toContain('build-backend');
    expect(res.project).toEqual({
      name: 'legacy-app',
      version: '0.1.0',
      requiresPython: '>=3.11',
      dependencies: [],
    });
  });

  it('migrateSetupPy errors without a project name', () => {
    expect(migrateSetupPy('').ok).toBe(false);
  });

  it('selectBuildBackend renders [build-system] and guidance per backend', () => {
    for (const backend of ['hatchling', 'setuptools', 'flit', 'maturin'] as const) {
      const res = selectBuildBackend(backend);
      expect(res.ok, backend).toBe(true);
      const out = res.lines.join('\n');
      expect(out).toContain('[build-system]');
      expect(out).toContain('build-backend');
      expect(out).toContain('requires');
    }
    expect(selectBuildBackend('hatchling').lines.join('\n')).toContain('hatchling.build');
    expect(selectBuildBackend('setuptools').lines.join('\n')).toContain('setuptools.build_meta');
    expect(selectBuildBackend('flit').lines.join('\n')).toContain('flit_core.buildapi');
    expect(selectBuildBackend('maturin').lines.join('\n')).toContain('maturin');
  });

  it('selectBuildBackend rejects unknown backends', () => {
    const res = selectBuildBackend('pip');
    expect(res.ok).toBe(false);
    expect(res.lines.join('\n')).toContain('hatchling');
  });

  it('auditPep621 PASSes complete projects and FAILs missing fields', () => {
    const pass = auditPep621({
      pyprojectToml: {
        name: 'x',
        version: '1.0.0',
        requiresPython: '>=3.11',
        dependencies: [],
      },
    });
    expect(pass.ok).toBe(true);
    expect(pass.lines.join('\n')).toContain('PASS');

    const fail = auditPep621({ pyprojectToml: { name: 'x' } });
    expect(fail.ok).toBe(false);
    const out = fail.lines.join('\n');
    expect(out).toContain('version');
    expect(out).toContain('requires-python');
    expect(out).toContain('dependencies');
    expect(out).toContain('FAIL');

    // No pyproject.toml at all.
    const none = auditPep621({});
    expect(none.ok).toBe(false);
    expect(none.lines.join('\n')).toContain('no pyproject.toml');
  });

  it('router: migrate → backend → audit passes end-to-end through session state', () => {
    const state = createEmptyState();

    const mig = runExtendedCommand('pyproject migrate-setup legacy-app', state);
    expect(mig.handled).toBe(true);
    expect(mig.ok).toBe(true);

    const backend = runExtendedCommand('pyproject backend hatchling', state);
    expect(backend.handled).toBe(true);
    expect(backend.ok).toBe(true);

    const audit = runExtendedCommand('pyproject audit --pep621', state);
    expect(audit.handled).toBe(true);
    expect(audit.ok).toBe(true);
    expect(audit.lines.join('\n')).toContain('PASS');
  });

  it('router: audit before any migration FAILs honestly (no pyproject)', () => {
    const state = createEmptyState();
    const audit = runExtendedCommand('pyproject audit --pep621', state);
    expect(audit.handled).toBe(true);
    expect(audit.ok).toBe(false);
    expect(audit.lines.join('\n')).toContain('FAIL');
  });

  it('router: unknown backend, missing name, and missing flag are usage errors', () => {
    const state = createEmptyState();

    const badBackend = runExtendedCommand('pyproject backend poetry-core', state);
    expect(badBackend.handled).toBe(true);
    expect(badBackend.ok).toBe(false);

    const noName = runExtendedCommand('pyproject migrate-setup', state);
    expect(noName.handled).toBe(true);
    expect(noName.ok).toBe(false);

    const noFlag = runExtendedCommand('pyproject audit', state);
    expect(noFlag.handled).toBe(true);
    expect(noFlag.ok).toBe(false);
  });

  it('pep621-01 level solution completes end-to-end', () => {
    const level = EXTENDED_LEVELS.find((l) => l.id === 'pep621-01');
    expect(level).toBeDefined();
    expect(level!.series).toBe('advanced');
    expect(level!.difficulty).toBe(2);
    expect(level!.par).toBe(3);

    const state = stateFromStart(level!.start);
    for (const cmd of level!.solution ?? []) {
      const res = runExtendedCommand(cmd, state);
      expect(res.handled, `"${cmd}" should be handled`).toBe(true);
      expect(res.ok, `"${cmd}" should succeed`).toBe(true);
    }
  });
});