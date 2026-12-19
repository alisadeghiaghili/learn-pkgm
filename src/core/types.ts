/**
 * Core domain types for LearnPkgM package / environment simulation.
 *
 * Pure data shapes — no DOM, no side effects. Command layer mutates a
 * ProjectState clone; UI reads snapshots.
 */

import type { WheelhouseEntry } from './offline';
import type { CompiledPin } from './pip-tools';
import type { WorkspaceCliState } from './workspace';
import type { InlineScript } from './pep-standards';
import type { MigratedProject } from './pyproject-audit';
import type { PixiManifest } from './pixi';

export type ToolKind = 'pip' | 'conda' | 'uv' | 'poetry';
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
  /**
   * PEP 508 extras: extra name -> dependency constraints it pulls in
   * (e.g. requests[socks] -> pysocks). Only curated, real extras are shipped.
   */
  readonly extras?: Readonly<Record<string, Readonly<Record<string, string>>>>;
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
  /** True for `pip install -e .` editable (development-mode) installs. */
  editable?: boolean;
  /** Conda channel recorded at install time (`-c` / `channel::pkg`). */
  channel?: string;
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
    /** Dev dependency groups (`uv add --dev`). */
    devDependencies?: string[];
    /** PEP 621 requires-python, honored by `uv sync`. */
    requiresPython?: string;
  };
  uvLock?: {
    packages: Array<{ name: string; version: string }>;
  };
  /** poetry.lock — resolver output, same shape as uvLock. */
  poetryLock?: {
    packages: Array<{ name: string; version: string }>;
  };
  requirementsIn?: string[];
  /** Constraints file for `pip install -c` (ceilings, not roots). */
  constraintsTxt?: string[];
  /** Supply-chain attestation records checked by `--require-attestations` (Phase 4). */
  attestations?: Array<{ package: string; version: string; digest: string }>;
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
  /** True for `python -m venv --system-site-packages`. */
  systemSite?: boolean;
}

/**
 * Session-scoped state for the Extended Lab command router (P0-3).
 *
 * These used to be seven module-level mutable singletons in
 * `commands/extended.ts`, leaking across undo/reset/level switches. Attaching
 * them to ProjectState makes them ride the existing state lifecycle:
 * `cloneState()` (structuredClone) snapshots them for undo, and
 * `stateFromStart()` leaves them unset so a fresh level starts clean.
 */
export interface ExtendedState {
  /** Simulated wheelhouses keyed by normalized directory name (`pip download`). */
  wheelhouses: Map<string, WheelhouseEntry[]>;
  /** Compiled requirements keyed by output filename (`pip-compile`). */
  compiledLocks: Map<string, CompiledPin[]>;
  /** uv workspace created by `uv workspace init` (P2.2). */
  workspace: WorkspaceCliState | null;
  /** PEP 735 dependency groups (group -> packages). */
  dependencyGroups: Map<string, string[]>;
  /** PEP 723 inline script metadata (filename -> metadata). */
  scriptMetadata: Map<string, InlineScript>;
  /** [project.scripts] entry points (cliName -> module:func). */
  projectScripts: Map<string, string>;
  /** PEP 751 pylock.toml document (P2.6). */
  pylockToml: string | null;
  /** Working pyproject from `pyproject migrate-setup` (P5.1). */
  workingPyproject: MigratedProject | null;
  /** Pixi manifest for the task/lock/run workflow (P5.2). */
  pixi: PixiManifest;
}

export interface ProjectState {
  envs: Environment[];
  activeEnvId: string | null;
  files: ProjectFiles;
  /** Pseudo-cwd for the sandbox. */
  cwd: string;
  /** Soft history for undo (managed by the command loop, not the engine). */
  commandCount: number;
  /** Raw lines of every engine command executed in this state (for goal asserts). */
  history: string[];
  /** Extended Lab session state — attached lazily by the extended router (P0-3). */
  extended?: ExtendedState;
}

export interface GoalPackage {
  name: string;
  version?: string;
  requested?: boolean;
  /** When true, the package must NOT be installed (negative check). */
  absent?: boolean;
  /** When defined, the installed package's editable flag must match (pip install -e .). */
  editable?: boolean;
  /** When defined, the installed package's conda channel must match. */
  channel?: string;
}

export interface GoalEnv {
  name: string;
  kind: EnvKind;
  python?: string;
  packages: GoalPackage[];
  locked?: boolean;
  /** When defined, the env's system-site-packages flag must match. */
  systemSite?: boolean;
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
  series:
    | 'pip-basics'
    | 'pip-deps'
    | 'conda'
    | 'uv'
    | 'poetry'
    | 'cross-tool'
    | 'advanced'
    | 'security'
    | 'capstone';
  name: string;
  /** Markdown-ish plain text shown in the terminal level brief. */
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
  /** Difficulty 1–5 (WP-D): explicit ramp, shown as dots in the levels modal. */
  difficulty: number;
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
