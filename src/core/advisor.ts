/**
 * Python packaging tool decision matrix & migration advisor (Phase 15).
 *
 * Pure domain module (no DOM): maps real-world project constraints
 * (native/CUDA libs, monorepo workspaces, library publishing, legacy
 * requirements.txt) to a concrete tool recommendation (`uv`, `pixi`,
 * `poetry`, `conda`, or `pip+venv`) with starter commands and tradeoffs.
 */

export type RecommendedTool = 'uv' | 'pixi' | 'poetry' | 'conda' | 'pip-venv';

export interface ProjectProfile {
  needsNonPythonLibs?: boolean;
  teamUsesConda?: boolean;
  isLibrary?: boolean;
  monorepo?: boolean;
  hasLegacyRequirements?: boolean;
  minimalZeroInstall?: boolean;
}

export interface ToolRecommendation {
  tool: RecommendedTool;
  summary: string;
  starterCommands: string[];
  tradeoff: string;
}

/** Recommend the best-fit Python packaging tool for a given project profile. */
export function recommendTool(profile: ProjectProfile): ToolRecommendation {
  if (profile.needsNonPythonLibs && !profile.teamUsesConda) {
    return {
      tool: 'pixi',
      summary:
        'Use Pixi to lock both conda-forge native binaries (CUDA, GDAL, C/C++) and PyPI packages in one cross-platform pixi.lock.',
      starterCommands: [
        'pixi init',
        'pixi add python numpy gdal',
        'pixi add --pypi fastapi',
      ],
      tradeoff: 'Requires installing the Pixi binary; newer ecosystem than classic conda.',
    };
  }

  if (profile.needsNonPythonLibs && profile.teamUsesConda) {
    return {
      tool: 'conda',
      summary:
        'Stick with conda (with conda-forge + libmamba solver) to stay aligned with your team’s existing environment.yml workflows.',
      starterCommands: [
        'conda create -n app -c conda-forge python=3.12 gdal',
        'conda activate app',
        'conda env export --from-history > environment.yml',
      ],
      tradeoff: 'environment.yml is not a strict cross-platform lockfile like pixi.lock.',
    };
  }

  if (profile.minimalZeroInstall) {
    return {
      tool: 'pip-venv',
      summary:
        'Use stdlib venv + pip when you cannot install third-party package managers (restricted servers or minimal CI runners).',
      starterCommands: [
        'python -m venv .venv',
        'source .venv/bin/activate',
        'python -m pip install -r requirements.txt',
      ],
      tradeoff: 'No built-in cross-platform lockfile or managed Python interpreter shelf.',
    };
  }

  if (profile.monorepo) {
    return {
      tool: 'uv',
      summary:
        'Use uv Workspaces for multi-package Python monorepos with a single shared uv.lock and fast Rust resolution.',
      starterCommands: [
        'uv init --workspace',
        'uv sync --frozen',
      ],
      tradeoff: 'Workspace members share one unified resolution and Python version floor.',
    };
  }

  if (profile.hasLegacyRequirements) {
    return {
      tool: 'uv',
      summary:
        'Migrate from requirements.txt to uv to gain a universal uv.lock, managed Python versions, and drop-in `uv pip` compatibility.',
      starterCommands: [
        'uv init',
        'uv add -r requirements.txt',
        'uv sync --locked',
      ],
      tradeoff: 'Team members need uv installed (or CI can use `astral-sh/setup-uv`).',
    };
  }

  if (profile.isLibrary) {
    return {
      tool: 'uv',
      summary:
        'Use uv with a PEP 621 pyproject.toml (hatchling or uv_build backend) for fast local dev, reproducible lockfiles, and `uv build` / `uv publish`.',
      starterCommands: [
        'uv init --lib',
        'uv build',
        'uv publish',
      ],
      tradeoff: 'Remember to keep [project].dependencies broad for libraries; uv.lock is for dev/CI.',
    };
  }

  return {
    tool: 'uv',
    summary:
      'Default to uv for modern Python applications: single binary, managed Python versions, universal uv.lock, and strict CI sync.',
    starterCommands: [
      'uv init',
      'uv add requests',
      'uv sync --locked',
    ],
    tradeoff: 'For pure conda-forge native stacks (GDAL/CUDA), pair with or switch to Pixi.',
  };
}
