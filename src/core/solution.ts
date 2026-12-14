/**
 * Solution-step progress (learn-dvc solutionProgress parity, simplified):
 * each solution command counts as done when an equivalent line — same words,
 * case- and whitespace-insensitive — appears in the level's executed-command
 * history. Powers the terminal "next command" hint so guidance advances as
 * the learner completes steps (and rewinds on undo).
 */

import type { ProjectState } from './types';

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
  return solution.map((command) => ({ command, done: seen.has(normalize(command)) }));
}