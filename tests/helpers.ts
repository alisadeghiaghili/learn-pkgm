/**
 * Shared test helpers for constructing project states.
 */

import { stateFromStart } from '../src/core/state';
import type { LevelDefinition, ProjectState } from '../src/core/types';

export function emptyState(): ProjectState {
  return stateFromStart({ envs: [], activeEnv: null });
}

export function venv(name: string, python = '3.12'): ProjectState {
  return stateFromStart({
    envs: [{ name, kind: 'venv', python }],
    activeEnv: name,
  });
}

export function fromLevel(level: LevelDefinition): ProjectState {
  return stateFromStart(level.start);
}
