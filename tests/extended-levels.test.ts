import { describe, expect, it } from 'vitest';
import { runExtendedCommand } from '../src/commands/extended';
import { stateFromStart } from '../src/core/state';
import { EXTENDED_LEVELS } from '../src/levels/extended-levels';

describe('Extended Level Pack (Phase 18)', () => {
  it('defines 10 unique levels with valid metadata and solutions', () => {
    // offline-01 (8a074da) and cap-final (c95dd18) joined the pack after the
    // original 8 — keep the count in sync when levels are added.
    expect(EXTENDED_LEVELS).toHaveLength(10);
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
