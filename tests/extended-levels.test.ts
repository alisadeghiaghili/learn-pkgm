import { describe, expect, it } from 'vitest';
import { runExtendedCommand } from '../src/commands/extended';
import { stateFromStart } from '../src/core/state';
import { EXTENDED_LEVELS } from '../src/levels/extended-levels';

describe('Extended Level Pack (Phase 18)', () => {
  it('defines unique levels with valid metadata and solutions', () => {
    // The pack grows with every phase (offline-01, cap-final, piptools-01…);
    // assert a floor, never a fixed count.
    expect(EXTENDED_LEVELS.length).toBeGreaterThanOrEqual(8);
    const ids = new Set(EXTENDED_LEVELS.map((l) => l.id));
    expect(ids.size).toBe(EXTENDED_LEVELS.length);

    for (const level of EXTENDED_LEVELS) {
      expect(level.solution && level.solution.length > 0).toBe(true);
      expect(level.difficulty).toBeGreaterThanOrEqual(1);
      expect(level.difficulty).toBeLessThanOrEqual(5);
    }
  });

  it('every level solution is handled by runExtendedCommand', () => {
    for (const level of EXTENDED_LEVELS) {
      const state = stateFromStart(level.start);
      for (const cmd of level.solution ?? []) {
        const res = runExtendedCommand(cmd, state);
        expect(res.handled, `Level ${level.id} command "${cmd}" should be handled`).toBe(true);
        expect(res.lines.length, `Level ${level.id} command "${cmd}" should produce output`).toBeGreaterThan(0);
      }
    }
  });
});
