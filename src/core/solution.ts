/**
 * Solution-step progress (learn-dvc solutionProgress parity, simplified):
 * each solution command counts as done when an equivalent line — same words,
 * case- and whitespace-insensitive — appears in the level's executed-command
 * history. Activation commands get one extra equivalence class: every real
 * form (`source X/bin/activate`, `X\Scripts\activate`, `X/Scripts/activate.bat`,
 * `.\X\Scripts\Activate.ps1`, short `activate X`) completes the same step —
 * the parser accepts them all (per-OS activation forms), so the "next
 * command" hint must follow the learner's form too (audit 2026-12-14, OS
 * picker). Powers the terminal "next command" hint so guidance advances as
 * the learner completes steps (and rewinds on undo).
 */

import type { ProjectState } from './types';
import { canonicalActivation } from './os';

export interface SolutionStep {
  command: string;
  done: boolean;
}

/** trim + collapse whitespace + lowercase — the history-matching normalization
 *  the level asserts already use (see levels.ts `pip check` probes). */
function normalize(cmd: string): string {
  return cmd.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function solutionProgress(state: ProjectState, solution: string[]): SolutionStep[] {
  const seen = new Set(state.history.map(normalize));
  const seenCanon = new Set(
    state.history.map(canonicalActivation).filter((c): c is string => c !== null),
  );
  return solution.map((command) => {
    const canon = canonicalActivation(command);
    return {
      command,
      done:
        seen.has(normalize(command)) || (canon !== null && seenCanon.has(canon)),
    };
  });
}