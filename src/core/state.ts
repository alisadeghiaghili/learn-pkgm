/**
 * Project state helpers: clone, create envs, activate, install packages.
 * Pure functions — callers own undo stacks.
 */

import type {
  Environment,
  EnvKind,
  InstalledPackage,
  ProjectFiles,
  ProjectState,
  SourceTool,
} from './types';
import { normalizeName } from './registry';
import type { ResolvedPackage } from './resolver';

let envSeq = 0;

export function resetEnvSeq(): void {
  envSeq = 0;
}

export function createEmptyState(): ProjectState {
  return {
    envs: [],
    activeEnvId: null,
    files: {},
    cwd: '/project',
    commandCount: 0,
    history: [],
  };
}

export function cloneState(state: ProjectState): ProjectState {
  return structuredClone(state);
}

export function findEnv(state: ProjectState, name: string): Environment | undefined {
  const n = name.trim();
  return state.envs.find((e) => e.name === n || e.id === n);
}

export function getActiveEnv(state: ProjectState): Environment | undefined {
  return state.envs.find((e) => e.id === state.activeEnvId);
}

export function makeEnv(opts: {
  name: string;
  kind: EnvKind;
  python: string;
}): Environment {
  envSeq += 1;
  return {
    id: `env-${envSeq}`,
    name: opts.name,
    kind: opts.kind,
    python: opts.python,
    packages: {},
    locked: false,
    isProject: opts.kind === 'uv',
  };
}

export function addEnv(state: ProjectState, env: Environment): ProjectState {
  const next = cloneState(state);
  next.envs.push(env);
  return next;
}

export function setActiveEnv(state: ProjectState, name: string | null): ProjectState {
  const next = cloneState(state);
  if (name === null) {
    next.activeEnvId = null;
    return next;
  }
  const env = findEnv(next, name);
  if (!env) return state;
  next.activeEnvId = env.id;
  return next;
}

export function applyResolved(
  state: ProjectState,
  resolved: ResolvedPackage[],
  source: SourceTool,
  channel?: string,
): ProjectState {
  const next = cloneState(state);
  const env = getActiveEnv(next);
  if (!env) return state;
  for (const pkg of resolved) {
    env.packages[pkg.name] = {
      name: pkg.name,
      version: pkg.version,
      requested: pkg.requested,
      source,
      pulledBy: pkg.pulledBy,
      ...(channel ? { channel } : {}),
    };
  }
  // Re-mark: if a package becomes requested later, update flag
  for (const pkg of resolved) {
    if (pkg.requested) {
      const existing = env.packages[pkg.name];
      if (existing) existing.requested = true;
    }
  }
  return next;
}

/**
 * Remove exactly the named package — like real `pip uninstall`, transitive
 * dependencies are left behind (orphan cleanup is a separate concern and is
 * NOT simulated; the WP-B pip-04 lesson teaches the orphan reality).
 */
export function uninstallPackage(
  state: ProjectState,
  name: string,
): { state: ProjectState; removed: string[] } {
  const next = cloneState(state);
  const env = getActiveEnv(next);
  if (!env) return { state, removed: [] };
  const n = normalizeName(name);
  const removed: string[] = [];
  if (env.packages[n]) {
    delete env.packages[n];
    removed.push(n);
  }
  return { state: next, removed };
}

export function listInstalled(env: Environment): InstalledPackage[] {
  return Object.values(env.packages).sort((a, b) => a.name.localeCompare(b.name));
}

export function setFiles(state: ProjectState, files: ProjectFiles): ProjectState {
  const next = cloneState(state);
  next.files = { ...next.files, ...files };
  return next;
}

export function lockEnv(state: ProjectState): ProjectState {
  const next = cloneState(state);
  const env = getActiveEnv(next);
  if (!env) return state;
  env.locked = true;
  return next;
}

/** Build a ProjectState from a level `start` blob. */
export function stateFromStart(start: {
  envs?: Array<{
    name: string;
    kind: EnvKind;
    python: string;
    packages?: Array<{ name: string; version: string; requested?: boolean }>;
  }>;
  files?: ProjectFiles;
  activeEnv?: string | null;
}): ProjectState {
  resetEnvSeq();
  const state = createEmptyState();
  for (const e of start.envs ?? []) {
    const env = makeEnv({ name: e.name, kind: e.kind, python: e.python });
    for (const p of e.packages ?? []) {
      env.packages[normalizeName(p.name)] = {
        name: normalizeName(p.name),
        version: p.version,
        requested: p.requested ?? true,
        source: e.kind === 'conda' ? 'conda' : e.kind === 'uv' ? 'uv' : 'pip',
        pulledBy: [],
      };
    }
    state.envs.push(env);
  }
  if (start.files) {
    state.files = structuredClone(start.files);
  }
  if (start.activeEnv) {
    const env = findEnv(state, start.activeEnv);
    if (env) state.activeEnvId = env.id;
  }
  return state;
}
