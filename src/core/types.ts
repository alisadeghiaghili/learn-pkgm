/**
 * Core domain types for LearnPkgM package / environment simulation.
 *
 * Pure data shapes — no DOM, no side effects. Command layer mutates a
 * ProjectState clone; UI reads snapshots.
 */

export type ToolKind = 'pip' | 'conda' | 'uv';
export type EnvKind = 'venv' | 'conda' | 'uv';
export type SourceTool = ToolKind;

export interface RegistryPackage {
  /** Canonical distribution name (lowercase, PEP 503). */
  readonly name: string;
  /** Human display name. */
  readonly display: string;
  /** Available versions, newest first. */
  readonly versions: readonly string[];
  /**
   * Dependency constraints for each version: depName -> version spec.
   * Empty object means leaf package.
   */
  readonly deps: Readonly<Record<string, Readonly<Record<string, string>>>>;
  /**
   * Conda-only (or primarily conda) non-pip packages (e.g. gdal, libstdcxx-ng).
   * `pip install` of these fails; `conda install` works.
   */
  readonly condaOnly?: boolean;
  /** Brief one-liner used in help / tooltips. */
  readonly blurb?: string;
}

export type VersionSpec = string;

export interface InstalledPackage {
  name: string;
  version: string;
  /** True when the user asked for this package directly. */
  requested: boolean;
  source: SourceTool;
  /** Direct dependency names that pulled this in (empty if requested). */
  pulledBy: string[];
}

export interface ProjectFiles {
  requirementsTxt?: string[];
  environmentYml?: {
    name: string;
    dependencies: string[];
  };
  pyprojectToml?: {
    name: string;
    dependencies: string[];
  };
  uvLock?: {
    packages: Array<{ name: string; version: string }>;
  };
  requirementsIn?: string[];
}

export interface Environment {
  id: string;
  name: string;
  kind: EnvKind;
  python: string;
  packages: Record<string, InstalledPackage>;
  locked: boolean;
  /** uv project env (created by `uv init` / `uv add`) */
  isProject: boolean;
}

export interface ProjectState {
  envs: Environment[];
  activeEnvId: string | null;
  files: ProjectFiles;
  /** Pseudo-cwd for the sandbox. */
  cwd: string;
  /** Soft history for undo (managed by the command loop, not the engine). */
  commandCount: number;
}

export interface GoalPackage {
  name: string;
  version?: string;
  requested?: boolean;
}

export interface GoalEnv {
  name: string;
  kind: EnvKind;
  python?: string;
  packages: GoalPackage[];
  locked?: boolean;
}

export type GoalFileKey = keyof ProjectFiles;

export interface LevelGoal {
  envs: GoalEnv[];
  /** If true, learner must not leave extra envs behind. */
  strictCleanup?: boolean;
  /** If set, this env must be active at win time. */
  activeEnv?: string | null;
  files?: Partial<Record<GoalFileKey, unknown>>;
  /** Free-form predicates over the final state (evaluated in compare). */
  asserts?: Array<(state: ProjectState) => boolean>;
}

export interface LevelDefinition {
  id: string;
  series: 'pip-basics' | 'pip-deps' | 'conda' | 'uv' | 'cross-tool';
  name: string;
  /** Markdown-ish plain text shown in the level rail. */
  instructions: string;
  /** Starting project state factory input. */
  start: {
    envs?: Array<{
      name: string;
      kind: EnvKind;
      python: string;
      packages?: Array<{ name: string; version: string; requested?: boolean }>;
    }>;
    files?: ProjectFiles;
    activeEnv?: string | null;
  };
  goal: LevelGoal;
  /** Optional optimal command count for "golf". */
  par?: number;
  hint?: string;
  solution?: string[];
}

export interface CommandResult {
  ok: boolean;
  lines: string[];
  /** Optional state mutation already applied to the working state. */
  error?: boolean;
}

export interface ParsedCommand {
  raw: string;
  tool: ToolKind | 'shell';
  action: string;
  args: string[];
  flags: Record<string, string | boolean>;
}
