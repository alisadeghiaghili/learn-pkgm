import { beforeEach, describe, expect, it } from 'vitest';
import { resetPipToolsState, runExtendedCommand } from '../src/commands/extended';
import { createEmptyState, stateFromStart } from '../src/core/state';
import { EXTENDED_LEVELS } from '../src/levels/extended-levels';

describe('pip-tools workflow (P2.1)', () => {
  beforeEach(() => {
    resetPipToolsState();
  });

  it('compiles requirements.in with hashes and syncs strictly', () => {
    const level = EXTENDED_LEVELS.find((l) => l.id === 'piptools-01')!;
    const state = stateFromStart(level.start);

    const comp = runExtendedCommand('pip-compile requirements.in --generate-hashes', state);
    expect(comp.handled).toBe(true);
    expect(comp.ok).toBe(true);
    expect(comp.lines.join('\n')).toContain('--hash=sha256:');
    expect(comp.lines.join('\n')).toContain('# via');

    const sync = runExtendedCommand('pip-sync requirements.txt', state);
    expect(sync.handled).toBe(true);
    expect(sync.ok).toBe(true);
    expect(sync.lines.join('\n')).toContain('orphan(s) pruned');
  });

  it('fails pip-sync when requirements.txt has not been compiled yet', () => {
    const state = createEmptyState();
    const sync = runExtendedCommand('pip-sync requirements.txt', state);
    expect(sync.handled).toBe(true);
    expect(sync.ok).toBe(false);
    expect(sync.lines.join('\n')).toContain('has not been compiled yet');
  });
});
