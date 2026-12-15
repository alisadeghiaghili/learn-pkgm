import { describe, expect, it } from 'vitest';
import { resetOfflineWheelhouses, runExtendedCommand } from '../src/commands/extended';
import { stateFromStart } from '../src/core/state';
import { getExtendedLevelCopy } from '../src/i18n/extended-levels';
import { EXTENDED_LEVELS } from '../src/levels/extended-levels';

describe('Final 0-to-100 Capstone (P1.2)', () => {
  it('replays all 5 steps of cap-final cleanly and has en/fa/de translations', () => {
    resetOfflineWheelhouses();
    const cap = EXTENDED_LEVELS.find((l) => l.id === 'cap-final');
    expect(cap).toBeTruthy();

    const state = stateFromStart(cap!.start);
    for (const cmd of cap!.solution ?? []) {
      const res = runExtendedCommand(cmd, state);
      expect(res.handled, `handled: ${cmd}`).toBe(true);
      expect(res.ok, `ok: ${cmd}`).toBe(true);
    }

    expect(getExtendedLevelCopy('cap-final', 'en')?.name).toBeTruthy();
    expect(getExtendedLevelCopy('cap-final', 'fa')?.name).toContain('کپستون');
    expect(getExtendedLevelCopy('cap-final', 'de')?.name).toContain('Capstone');
  });
});
