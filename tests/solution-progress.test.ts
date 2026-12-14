/**
 * solutionProgress (learn-dvc parity): each solution command counts as done
 * when an equivalent line (case/whitespace-insensitive) appears in the
 * level's executed-command history. Powers the terminal "next command" hint.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyState } from '../src/core/state';
import { solutionProgress } from '../src/core/solution';
import type { ProjectState } from '../src/core/types';

function stateWithHistory(history: string[]): ProjectState {
  const s = createEmptyState();
  s.history.push(...history);
  return s;
}

describe('solutionProgress', () => {
  it('marks nothing done on an empty history', () => {
    const steps = solutionProgress(stateWithHistory([]), ['python -m venv .venv', 'pip list']);
    expect(steps).toEqual([
      { command: 'python -m venv .venv', done: false },
      { command: 'pip list', done: false },
    ]);
  });

  it('marks an exact history line as done', () => {
    const steps = solutionProgress(stateWithHistory(['python -m venv .venv']), [
      'python -m venv .venv',
      'source .venv/bin/activate',
    ]);
    expect(steps[0]!.done).toBe(true);
    expect(steps[1]!.done).toBe(false);
  });

  it('normalizes case and whitespace before matching', () => {
    const steps = solutionProgress(stateWithHistory(['PIP   Install  Requests ']), [
      'pip install requests',
    ]);
    expect(steps[0]!.done).toBe(true);
  });

  it('keeps solution order and does not mark similar-but-different lines', () => {
    const steps = solutionProgress(stateWithHistory(['pip install requests2']), [
      'pip install requests',
    ]);
    expect(steps[0]!.done).toBe(false);
  });
});