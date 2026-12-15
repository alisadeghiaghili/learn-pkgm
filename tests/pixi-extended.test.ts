import { beforeEach, describe, expect, it } from 'vitest';
import { resetPixiState, runExtendedCommand } from '../src/commands/extended';
import { createEmptyState } from '../src/core/state';
import {
  addPixiTask,
  initPixiManifest,
  simulatePixiLock,
  simulatePixiRun,
} from '../src/core/pixi';
import { EXTENDED_LEVELS } from '../src/levels/extended-levels';

describe('Pixi tasks & lockfile (P5.2)', () => {
  beforeEach(() => {
    resetPixiState();
  });

  it('addPixiTask writes a [tasks] entry and renders pixi.toml', () => {
    const m = initPixiManifest('sci-app');
    const res = addPixiTask(m, 'test', 'pytest -q');
    expect(res.ok).toBe(true);
    expect(res.manifest!.tasks).toEqual({ test: 'pytest -q' });
    const out = res.lines.join('\n');
    expect(out).toContain('[tasks]');
    expect(out).toContain('test = "pytest -q"');
  });

  it('addPixiTask errors without a task name or command', () => {
    const m = initPixiManifest('sci-app');
    expect(addPixiTask(m, '', 'pytest -q').ok).toBe(false);
    expect(addPixiTask(m, 'test', '').ok).toBe(false);
  });

  it('simulatePixiLock pins both ecosystems deterministically', () => {
    const m = {
      ...initPixiManifest('sci-app'),
      pypiDependencies: { fastapi: '>=0.115' },
    };
    const a = simulatePixiLock(m);
    const b = simulatePixiLock(m);
    expect(a.ok).toBe(true);
    expect(a.digest).toBe(b.digest); // deterministic lockfile
    const out = a.lines.join('\n');
    expect(out).toContain('pixi.lock');
    expect(out).toContain('conda-forge');
    expect(out).toContain('PyPI');
  });

  it('simulatePixiRun executes a defined task and errors on unknown tasks', () => {
    const tasks = { test: 'pytest -q' };

    const ok = simulatePixiRun('test', tasks);
    expect(ok.ok).toBe(true);
    expect(ok.lines.join('\n')).toContain('pytest -q');

    const bad = simulatePixiRun('lint', tasks);
    expect(bad.ok).toBe(false);
    expect(bad.lines.join('\n')).toContain('not defined');
  });

  it('router: task add → lock → run works end-to-end', () => {
    const state = createEmptyState();

    const add = runExtendedCommand('pixi task add test pytest -q', state);
    expect(add.handled).toBe(true);
    expect(add.ok).toBe(true);

    const lock = runExtendedCommand('pixi lock', state);
    expect(lock.handled).toBe(true);
    expect(lock.ok).toBe(true);

    const run = runExtendedCommand('pixi run test', state);
    expect(run.handled).toBe(true);
    expect(run.ok).toBe(true);
    expect(run.lines.join('\n')).toContain('pytest -q');
  });

  it('router: pixi run errors cleanly for an undefined task', () => {
    const state = createEmptyState();
    const run = runExtendedCommand('pixi run nope', state);
    expect(run.handled).toBe(true);
    expect(run.ok).toBe(false);
    expect(run.lines.join('\n')).toContain('not defined');
  });

  it('router: task add requires a name and a command', () => {
    const state = createEmptyState();

    const noName = runExtendedCommand('pixi task add', state);
    expect(noName.handled).toBe(true);
    expect(noName.ok).toBe(false);

    const noCmd = runExtendedCommand('pixi task add test', state);
    expect(noCmd.handled).toBe(true);
    expect(noCmd.ok).toBe(false);
  });

  it('pixi-02 level solution completes end-to-end', () => {
    const level = EXTENDED_LEVELS.find((l) => l.id === 'pixi-02');
    expect(level).toBeDefined();
    expect(level!.series).toBe('conda');
    expect(level!.difficulty).toBe(3);
    expect(level!.par).toBe(3);

    const state = createEmptyState();
    for (const cmd of level!.solution ?? []) {
      const res = runExtendedCommand(cmd, state);
      expect(res.handled, `"${cmd}" should be handled`).toBe(true);
      expect(res.ok, `"${cmd}" should succeed`).toBe(true);
    }
  });
});