/**
 * Extended Level Pack (Phase 18+).
 *
 * Real-world scenarios powered by the Phase 9–17+ engines:
 * - Build & Publish (uv build, twine check, uv publish --oidc)
 * - Binary Wheels & Alpine musl compatibility (wheel check / wheel inspect)
 * - Pixi hybrid conda-forge + PyPI manifests, tasks & unified lockfile
 * - Multi-stage uv Dockerfiles
 * - Real-world error diagnosis (PEP 668), tool advisor, and supply-chain policy audits
 * - Air-gapped offline installation (pip download + pip install --no-index --find-links)
 * - pip-tools lock & exact sync (pip-compile + pip-sync)
 * - uv Workspaces & Monorepo (uv workspace init + uv sync --package)
 * - PEP 735 dependency groups & PEP 723 inline script metadata
 * - src/ layout audit & [project.scripts] entry points
 * - Library-vs-app dependency policy & binary-only CI enforcement
 * - PEP 751 pylock.toml export & verify
 * - CycloneDX SBOM generation (sbom generate)
 * - PEP 517/621 & setup.py migration (pyproject migrate/backend/audit)
 * - Final 0-to-100 Production Capstone (cap-final)
 */

import type { LevelDefinition } from '../core/types';

export const EXTENDED_LEVELS: readonly LevelDefinition[] = [
  {
    id: 'build-01',
    series: 'advanced',
    name: 'Build & verify sdist + wheel',
    difficulty: 2,
    par: 2,
    instructions:
      'Build both a source distribution (sdist) and a pure-Python wheel from pyproject.toml using `uv build`, then validate the distribution metadata with `twine check`.',
    start: {
      files: {
        pyprojectToml: {
          name: 'demo-pkg',
          dependencies: ['requests'],
          requiresPython: '>=3.11',
        },
      },
    },
    goal: { envs: [] },
    hint: 'Run `uv build` first, then `twine check`.',
    solution: ['uv build', 'twine check'],
  },
  {
    id: 'build-02',
    series: 'advanced',
    name: 'Trusted Publishing to TestPyPI',
    difficulty: 3,
    par: 2,
    instructions:
      'Build your package and publish it to TestPyPI using OIDC Trusted Publishing (no long-lived API tokens).',
    start: {
      files: {
        pyprojectToml: {
          name: 'demo-pkg',
          dependencies: ['requests'],
          requiresPython: '>=3.11',
        },
      },
    },
    goal: { envs: [] },
    hint: 'Use `uv publish --testpypi --oidc` after `uv build`.',
    solution: ['uv build', 'uv publish --testpypi --oidc'],
  },
  {
    id: 'publish-03',
    series: 'advanced',
    name: 'Strict checks & OIDC trusted publishing',
    difficulty: 3,
    par: 2,
    instructions:
      'Harden the release pipeline: run `twine check --strict` — strict mode turns README/license metadata warnings into hard failures, catching gaps that a loose `twine check` waves through — then wire zero-token releases with `publish init-oidc demo-pkg`, which generates a GitHub Actions workflow using PyPI Trusted Publishing (`permissions: id-token: write`, `environment: pypi`, `pypa/gh-action-pypi-publish@release/v1`) instead of stored API tokens.',
    start: {
      files: {
        pyprojectToml: {
          name: 'demo-pkg',
          dependencies: [],
          requiresPython: '>=3.11',
        },
      },
    },
    goal: { envs: [] },
    hint: 'Run `twine check --strict`, then `publish init-oidc demo-pkg`.',
    solution: ['twine check --strict', 'publish init-oidc demo-pkg'],
  },
  {
    id: 'wheel-01',
    series: 'advanced',
    name: 'Why Alpine compiles NumPy from source',
    difficulty: 3,
    par: 1,
    instructions:
      'Check whether `numpy-2.1.3-cp312-cp312-manylinux_2_17_x86_64.whl` is compatible with an Alpine Linux container (`--alpine`, musl libc).',
    start: { files: {} },
    goal: { envs: [] },
    hint: 'Run `wheel check numpy-2.1.3-cp312-cp312-manylinux_2_17_x86_64.whl --alpine`.',
    solution: ['wheel check numpy-2.1.3-cp312-cp312-manylinux_2_17_x86_64.whl --alpine'],
  },
  {
    id: 'wheel-02',
    series: 'advanced',
    name: 'Deep wheel & ABI inspection',
    difficulty: 3,
    par: 1,
    instructions:
      'Decode a binary wheel before shipping it: run `wheel inspect numpy-2.1.3-cp312-cp312-manylinux_2_17_x86_64.whl` for a PEP 425 breakdown — distribution/version, the `cp312` Python tag (CPython 3.12 only), the `cp312` ABI tag (exact C-API, not the stable `abi3` Limited API), the `manylinux_2_17_x86_64` platform tag (glibc >= 2.17), and the C-compiler fallback risk when no matching wheel exists and pip compiles the sdist.',
    start: { files: {} },
    goal: { envs: [] },
    hint: 'Run `wheel inspect numpy-2.1.3-cp312-cp312-manylinux_2_17_x86_64.whl`.',
    solution: ['wheel inspect numpy-2.1.3-cp312-cp312-manylinux_2_17_x86_64.whl'],
  },
  {
    id: 'pixi-01',
    series: 'conda',
    name: 'Hybrid conda-forge + PyPI with Pixi',
    difficulty: 2,
    par: 2,
    instructions:
      'Initialize a Pixi manifest for `sci-lab` and add a PyPI dependency (`fastapi`) alongside conda-forge packages.',
    start: { files: {} },
    goal: { envs: [] },
    hint: 'Use `pixi init sci-lab` and `pixi add fastapi --pypi`.',
    solution: ['pixi init sci-lab', 'pixi add fastapi --pypi'],
  },
  {
    id: 'pixi-02',
    series: 'conda',
    name: 'Pixi tasks & the unified lockfile',
    difficulty: 3,
    par: 3,
    instructions:
      'Drive a Pixi project through its full workflow: define a task with `pixi task add test pytest -q` (written to `[tasks]` in pixi.toml), resolve conda-forge + PyPI together with `pixi lock` (one deterministic pixi.lock for both ecosystems), then execute the task inside the locked environment with `pixi run test`.',
    start: { files: {} },
    goal: { envs: [] },
    hint: 'Run `pixi task add test pytest -q`, then `pixi lock`, then `pixi run test`.',
    solution: ['pixi task add test pytest -q', 'pixi lock', 'pixi run test'],
  },
  {
    id: 'docker-01',
    series: 'uv',
    name: 'Production multi-stage uv Dockerfile',
    difficulty: 2,
    par: 1,
    instructions:
      'Generate a hardened, layer-cached multi-stage Dockerfile for a `uv` project using `python:3.12-slim` and `uv sync --frozen --no-dev`.',
    start: { files: {} },
    goal: { envs: [] },
    hint: 'Run `docker init-uv`.',
    solution: ['docker init-uv'],
  },
  {
    id: 'docker-02',
    series: 'uv',
    name: 'Docker layer-cache auditing',
    difficulty: 3,
    par: 2,
    instructions:
      'See why naive Dockerfiles rebuild slowly: audit the naive pattern with `docker audit-cache --naive` — `COPY . .` before `uv sync` busts the dependency layer cache on every code edit — then compare with the cache-safe two-step pattern via `docker audit-cache --optimized` (copy pyproject.toml + uv.lock first, `--mount=type=cache` + `--no-install-project`, then copy the source).',
    start: { files: {} },
    goal: { envs: [] },
    hint: 'Run `docker audit-cache --naive`, then `docker audit-cache --optimized`.',
    solution: ['docker audit-cache --naive', 'docker audit-cache --optimized'],
  },
  {
    id: 'ops-01',
    series: 'cross-tool',
    name: 'Diagnose PEP 668 externally-managed-environment',
    difficulty: 2,
    par: 1,
    instructions:
      'Debian/Ubuntu refuses `pip install` into system Python with `externally-managed-environment`. Diagnose the safe fix without using `--break-system-packages`.',
    start: { files: {} },
    goal: { envs: [] },
    hint: 'Run `diagnose externally-managed-environment`.',
    solution: ['diagnose externally-managed-environment'],
  },
  {
    id: 'advise-01',
    series: 'cross-tool',
    name: 'Choose the right tool for native C/CUDA stacks',
    difficulty: 1,
    par: 1,
    instructions:
      'Ask the packaging tool advisor which modern manager fits a team that needs non-Python native libraries (C/CUDA/GDAL).',
    start: { files: {} },
    goal: { envs: [] },
    hint: 'Run `advise --native`.',
    solution: ['advise --native'],
  },
  {
    id: 'sec-08',
    series: 'security',
    name: 'Audit supply-chain policy & dependency confusion',
    difficulty: 4,
    par: 1,
    instructions:
      'Run the supply-chain policy auditor on a suspicious install of `request` with `--extra-index-url` to catch both typosquatting and dependency-confusion risk.',
    start: { files: {} },
    goal: { envs: [] },
    hint: 'Run `audit-policy request --extra-index-url`.',
    solution: ['audit-policy request --extra-index-url'],
  },
  {
    id: 'offline-01',
    series: 'advanced',
    name: 'Air-gapped offline install with wheelhouse',
    difficulty: 3,
    par: 2,
    instructions:
      'Prepare an air-gapped deployment: first download `requests` and its transitive wheels into `wheelhouse/` with `pip download -d wheelhouse requests`, then install strictly offline using `pip install --no-index --find-links wheelhouse requests`.',
    start: { files: {} },
    goal: { envs: [] },
    hint: 'Run `pip download -d wheelhouse requests`, then `pip install --no-index --find-links wheelhouse requests`.',
    solution: [
      'pip download -d wheelhouse requests',
      'pip install --no-index --find-links wheelhouse requests',
    ],
  },
  {
    id: 'piptools-01',
    series: 'pip-deps',
    name: 'Lock & exact-sync with pip-tools',
    difficulty: 2,
    par: 2,
    instructions:
      'Separate direct dependencies (`requirements.in`) from the pinned lockfile: run `pip-compile requirements.in --generate-hashes` to produce a hashed `requirements.txt` with `# via` provenance, then run `pip-sync requirements.txt` to sync the env and prune orphans.',
    start: {
      files: {
        requirementsIn: ['requests', 'flask'],
      },
    },
    goal: { envs: [] },
    hint: 'Run `pip-compile requirements.in --generate-hashes`, then `pip-sync requirements.txt`.',
    solution: [
      'pip-compile requirements.in --generate-hashes',
      'pip-sync requirements.txt',
    ],
  },
  {
    id: 'ws-01',
    series: 'uv',
    name: 'uv workspace: monorepo init + member sync',
    difficulty: 3,
    par: 2,
    instructions:
      'Bootstrap a uv monorepo: initialize the `acme-mono` workspace with members `packages/core` and `services/api` via `uv workspace init acme-mono --members packages/core,services/api` (writes the root `[tool.uv.workspace]` TOML; all members share one `uv.lock`), then sync only the `services/api` member against that shared lockfile with `uv sync --package services/api`.',
    start: { files: {} },
    goal: { envs: [] },
    hint: 'Run `uv workspace init acme-mono --members packages/core,services/api`, then `uv sync --package services/api`.',
    solution: [
      'uv workspace init acme-mono --members packages/core,services/api',
      'uv sync --package services/api',
    ],
  },
  {
    id: 'pep735-01',
    series: 'uv',
    name: 'PEP 735 dependency groups with uv',
    difficulty: 3,
    par: 2,
    instructions:
      'PEP 735 adds `[dependency-groups]` to pyproject.toml — dev-team tooling (lint/test) that never ships to users, kept separate from `[project.optional-dependencies]`. Add `ruff` to a new `lint` group with `uv add --group lint ruff`, then install the base project plus that group with `uv sync --group lint`.',
    start: { files: {} },
    goal: { envs: [] },
    hint: 'Run `uv add --group lint ruff`, then `uv sync --group lint`.',
    solution: ['uv add --group lint ruff', 'uv sync --group lint'],
  },
  {
    id: 'pep723-01',
    series: 'uv',
    name: 'PEP 723 inline script metadata',
    difficulty: 3,
    par: 2,
    instructions:
      'PEP 723 stores a script\'s dependencies inside the .py file itself (`# /// script` block), so a single file carries its own environment. Add `httpx` to `report.py` with `uv add --script report.py httpx`, then run the script in an ephemeral, isolated environment with `uv run --script report.py`.',
    start: { files: {} },
    goal: { envs: [] },
    hint: 'Run `uv add --script report.py httpx`, then `uv run --script report.py`.',
    solution: ['uv add --script report.py httpx', 'uv run --script report.py'],
  },
  {
    id: 'layout-01',
    series: 'advanced',
    name: 'src/ layout & [project.scripts] entry points',
    difficulty: 2,
    par: 2,
    instructions:
      'Choose the safe project layout and ship a console command: audit the `src/` layout with `layout check --src` — it keeps the package out of the import path during pytest, so tests can only see the installed wheel (no shadowing of uninstalled local code) — then register a CLI entry point with `script add demo-cli demo.cli:main`, which writes `[project.scripts]` and simulates `uv run demo-cli`.',
    start: { files: {} },
    goal: { envs: [] },
    hint: 'Run `layout check --src`, then `script add demo-cli demo.cli:main`.',
    solution: ['layout check --src', 'script add demo-cli demo.cli:main'],
  },
  {
    id: 'policy-01',
    series: 'security',
    name: 'Library vs app policy & binary-only CI',
    difficulty: 3,
    par: 2,
    instructions:
      'Enforce two policy gates: audit a LIBRARY spec with `policy check --library requests==2.32.3` — exact `==` pins in published pyproject.toml over-constrain downstream resolvers, so libraries should declare bounded ranges (`>=2.32.3,<3`) and pin exactly only in lockfiles — then run `policy binary-only requests`, which shows how `--only-binary=:all:` blocks arbitrary `setup.py` code execution from sdists in CI by refusing sdist-only packages.',
    start: { files: {} },
    goal: { envs: [] },
    hint: 'Run `policy check --library requests==2.32.3`, then `policy binary-only requests`.',
    solution: [
      'policy check --library requests==2.32.3',
      'policy binary-only requests',
    ],
  },
  {
    id: 'pylock-01',
    series: 'uv',
    name: 'PEP 751 pylock.toml export & verify',
    difficulty: 3,
    par: 2,
    instructions:
      'Export the project\'s resolved graph as a standard PEP 751 lockfile with `uv export --format pylock.toml` — pylock.toml records lock-version, tool provenance (created-by), and per-package name/version/wheels/sha256 hashes, so installers need no dependency resolution — then validate the file with `pylock verify`.',
    start: { files: {} },
    goal: { envs: [] },
    hint: 'Run `uv export --format pylock.toml`, then `pylock verify`.',
    solution: ['uv export --format pylock.toml', 'pylock verify'],
  },
  {
    id: 'sbom-01',
    series: 'security',
    name: 'CycloneDX SBOM for supply-chain audits',
    difficulty: 3,
    par: 1,
    instructions:
      'Produce a machine-readable Software Bill of Materials: run `sbom generate --format cyclonedx` to emit a CycloneDX 1.5 JSON document listing every dependency with its `pkg:pypi` PURL and SHA-256 hash — the standard artifact downstream security teams and auditors consume for supply-chain review.',
    start: { files: {} },
    goal: { envs: [] },
    hint: 'Run `sbom generate --format cyclonedx`.',
    solution: ['sbom generate --format cyclonedx'],
  },
  {
    id: 'pep621-01',
    series: 'advanced',
    name: 'setup.py → PEP 517/621 migration & audit',
    difficulty: 2,
    par: 3,
    instructions:
      'Modernize a legacy package: migrate `setup.py` to PEP 517 + PEP 621 with `pyproject migrate-setup legacy-app` (writes the `[build-system]` + `[project]` tables), choose the build backend with `pyproject backend hatchling`, then validate the metadata with `pyproject audit --pep621` — PEP 621 requires `name`, `version`, `requires-python`, and `dependencies` in pyproject.toml.',
    start: { files: {} },
    goal: { envs: [] },
    hint: 'Run `pyproject migrate-setup legacy-app`, `pyproject backend hatchling`, then `pyproject audit --pep621`.',
    solution: [
      'pyproject migrate-setup legacy-app',
      'pyproject backend hatchling',
      'pyproject audit --pep621',
    ],
  },
  {
    id: 'cap-final',
    series: 'security',
    name: '0-to-100 Production Capstone (Security + Build + Air-gap + Docker)',
    difficulty: 5,
    par: 5,
    instructions:
      'Ship a production Python service end-to-end: (1) verify supply-chain policy with `audit-policy requests`, (2) build sdist+wheel with `uv build`, (3) validate metadata with `twine check`, (4) stage an offline wheelhouse with `pip download -d wheelhouse requests`, and (5) generate a hardened multi-stage Dockerfile with `docker init-uv`.',
    start: {
      files: {
        pyprojectToml: {
          name: 'prod-service',
          dependencies: ['requests'],
          requiresPython: '>=3.12',
        },
      },
    },
    goal: { envs: [] },
    hint: 'Run in order: `audit-policy requests`, `uv build`, `twine check`, `pip download -d wheelhouse requests`, `docker init-uv`.',
    solution: [
      'audit-policy requests',
      'uv build',
      'twine check',
      'pip download -d wheelhouse requests',
      'docker init-uv',
    ],
  },
  {
    id: 'conda-ops-01',
    series: 'conda',
    name: 'Conda daily ops: list, portable export & clean',
    difficulty: 2,
    par: 3,
    instructions:
      'Practice daily conda environment hygiene: inspect available environments with `conda env list`, export a cross-OS portable manifest using `conda env export --from-history` (only explicitly requested specs, no OS-locked build hashes), and reclaim disk space with `conda clean --all`.',
    start: {
      envs: [
        {
          name: 'data-lab',
          kind: 'conda',
          python: '3.12',
          packages: [{ name: 'numpy', version: '2.1.3', requested: true }],
        },
      ],
      activeEnv: 'data-lab',
    },
    goal: { envs: [] },
    hint: 'Run `conda env list`, then `conda env export --from-history`, then `conda clean --all`.',
    solution: [
      'conda env list',
      'conda env export --from-history',
      'conda clean --all',
    ],
  },
  {
    id: 'daily-ops-01',
    series: 'cross-tool',
    name: 'Cross-tool daily maintenance: uv, pip & poetry',
    difficulty: 2,
    par: 4,
    instructions:
      'Run routine maintenance across ecosystems: inspect the dependency graph with `uv tree`, perform a targeted single-package upgrade with `uv lock --upgrade-package requests` (avoiding full lockfile churn), clear cached downloads with `pip cache purge`, and verify project metadata consistency with `poetry check`.',
    start: {
      files: {
        pyprojectToml: {
          name: 'ops-demo',
          dependencies: ['requests', 'flask'],
          requiresPython: '>=3.11',
        },
      },
    },
    goal: { envs: [] },
    hint: 'Run `uv tree`, `uv lock --upgrade-package requests`, `pip cache purge`, then `poetry check`.',
    solution: [
      'uv tree',
      'uv lock --upgrade-package requests',
      'pip cache purge',
      'poetry check',
    ],
  },
];
