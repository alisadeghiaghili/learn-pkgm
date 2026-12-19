/**
 * P0-3: extended-command session state lives on ProjectState.
 *
 * The seven module-level mutable singletons in commands/extended.ts (wheel-
 * houses, pip-tools locks, workspace, PEP-735 groups, PEP-723 scripts, entry
 * points, pylock.toml, pyproject migration, pixi manifest) leaked across
 * undo/reset/level switches and forced manual `reset*` calls in tests. They
 * are now attached to `ProjectState.extended`, cloned by `cloneState()` (so
 * undo restores them) and rebuilt fresh by `stateFromStart()` (so level
 * reset clears them) — zero global leakage.
 */
import { describe, expect, it } from 'vitest';
import { runExtendedCommand } from '../src/commands/extended';
import { createEmptyState, cloneState, stateFromStart } from '../src/core/state';
import type { ProjectState } from '../src/core/types';

function wheelhouseNames(state: ProjectState, dir = 'wheelhouse'): string[] {
  return (state.extended?.wheelhouses.get(dir) ?? []).map((w) => w.name).sort();
}

describe('Extended command state on ProjectState (P0-3)', () => {
  it('records simulated wheelhouses on the state instead of a module global', () => {
    const state = createEmptyState();
    const dl = runExtendedCommand('pip download -d wheelhouse requests', state);
    expect(dl.ok).toBe(true);
    expect(wheelhouseNames(state)).toContain('requests');
  });

  it('does not leak between independent states', () => {
    const a = createEmptyState();
    runExtendedCommand('pip download -d wheelhouse requests', a);
    // A second, unrelated state (a fresh level, another lab session) must not
    // see the first state's wheelhouse.
    const b = createEmptyState();
    const inst = runExtendedCommand(
      'pip install --no-index --find-links wheelhouse requests',
      b,
    );
    expect(inst.ok).toBe(false);
    expect(inst.lines.join('\n')).toContain('No matching distribution found');
  });

  it('cloneState deep-clones extended state so undo restores it', () => {
    const state = createEmptyState();
    runExtendedCommand('pip download -d wheelhouse requests', state);
    const undoSnapshot = cloneState(state); // what the undo stack holds
    // A later command mutates the live state only…
    runExtendedCommand('pip download -d wheelhouse flask', state);
    expect(wheelhouseNames(state)).toContain('flask');
    // …while the snapshot keeps the pre-command extended state.
    expect(wheelhouseNames(undoSnapshot)).not.toContain('flask');
    expect(wheelhouseNames(undoSnapshot)).toContain('requests');
  });

  it('a fresh level start carries no extended state (reset clears it)', () => {
    const dirty = createEmptyState();
    runExtendedCommand('pip download -d wheelhouse requests', dirty);
    expect(dirty.extended).toBeDefined();
    const fresh = stateFromStart({ envs: [] });
    expect(fresh.extended).toBeUndefined();
  });

  it('pylock / pixi / workspace / script session state also lives on the state', () => {
    const state = createEmptyState();
    state.files.pyprojectToml = { name: 'demo-pkg', dependencies: ['requests'] };

    expect(runExtendedCommand('uv export --format pylock.toml', state).ok).toBe(true);
    expect(state.extended?.pylockToml).toContain('lock-version');

    runExtendedCommand('pixi task add test pytest -q', state);
    expect(state.extended?.pixi.tasks.test).toBe('pytest -q');

    runExtendedCommand('uv workspace init mono --members api,web', state);
    expect(state.extended?.workspace).not.toBeNull();

    runExtendedCommand('uv add --script report.py httpx', state);
    expect(state.extended?.scriptMetadata.has('report.py')).toBe(true);

    runExtendedCommand('script add demo-cli demo.cli:main', state);
    expect(state.extended?.projectScripts.get('demo-cli')).toBe('demo.cli:main');
  });
});