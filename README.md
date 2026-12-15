# LearnPkgM

Interactive package & environment management tutorial for **pip**, **conda**, **uv**, and **poetry** (plus **pipx** and **pip-audit**).

[![License](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](./LICENSE)

Inspired by [learnGitBranching](https://github.com/pcottle/learnGitBranching): a
sandbox, level series, live state visualization, undo/reset, and command golf —
but the state is Python environments and dependency graphs instead of commits.

> **Privacy note — unique-visitor counter.** The toolbar shows a course visitor
> count backed by the third-party [abacus.jasoncameron.dev](https://abacus.jasoncameron.dev)
> service (`alisadeghiaghili.github.io/learn-pkgm-unique-visitors`). On the first
> visit from a browser each day, the app bumps the counter once with a `HIT`;
> subsequent loads on the same day read the shared number with a read-only
> `GET`. No personal data is collected or stored by LearnPkgM, and if the live
> service is blocked or unreachable (e.g. by an ad-blocker, when offline, or
> when Cloudflare — which fronts abacus — is filtered on the visitor's network),
> the counter degrades gracefully to a build-time snapshot (`counter.json`) and
> the locally cached count. The snapshot is baked by the deploy workflow as the
> strongest of three signals: the live abacus count read from CI, the
> repository's GitHub Pages traffic stats (unique visitors in a 14-day window —
> the only source that sees visitors whose networks cannot reach abacus), and
> the previously baked value so the fallback never drops.

## Why

Git branching is invisible until you draw it. Packaging is the same problem:
venvs, transitive wheels, lockfiles, conda envs, and project metadata only click
when you *see* the graph change under each command.

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # engine + level solutions
npm run build    # static bundle in dist/
```

## Modes

- **Sandbox** (default) — free exploration. `undo`, `reset`, `help`.
- **Levels** — type `levels` or `level pip-01`. Goal checklist fills live;
  solve at or under the ideal command count for golf credit.

## Tool surface (simulated)

| Tool | Commands |
|------|----------|
| venv | `python -m venv NAME` (`--system-site-packages`), `activate NAME`, `deactivate` |
| pip | `install` (pins, `-U`, `-i`, `--require-hashes`, `--require-attestations`), `install -r`, `uninstall`, `list` (`--outdated`), `freeze`, `show`, `check`, `index versions` |
| conda | `create -n`, `install` (channel `-c` / `channel::pkg`), `remove`, `list`, `env list`, `env export`, `env create -f`, `env remove -n` |
| uv | `venv`, `python list/install`, `pip install/list/freeze/uninstall`, `init`, `add` (`--dev`), `remove`, `lock`, `sync` (`--frozen`/`--locked`/`--no-dev`/`--python`), `run`, `tool`/`uvx` |
| poetry | `new`, `add`, `install`, `lock`, `remove`, `show` (pyproject.toml + poetry.lock) |
| shell | `pip-audit`, `pipx`, `python -c` (simulated interpreter check), `echo`, `clear` |
| extended | `uv build`, `twine check`, `uv publish --testpypi --oidc`, `wheel check`, `pixi init/add`, `docker init-uv`, `diagnose`, `advise`, `audit-policy`, `pip download` / `pip install --no-index --find-links`, `pip-compile`, `pip-sync`, `uv workspace init`, `uv sync --package` (`src/commands/extended.ts`) |
| meta | `levels`, `level <id>`, `goal`, `hint`, `solution`, `undo`, `reset`, `clear`, `sandbox` |

`pip freeze` writes `requirements.txt` (same effect as `pip freeze > requirements.txt`).
`conda env export` writes `environment.yml` and locks the env.
`uv add` / `uv lock` / `uv sync` maintain `pyproject.toml` + `uv.lock`.
`poetry add` / `poetry lock` maintain `pyproject.toml` + `poetry.lock`.

## Level series

1. **pip basics** (10) — venv, install, pin, uninstall (and the orphan truth), metadata, env switching, mirror, upkeep, which-env, system site-packages
2. **pip deps** (11) — transitive trees, requirements.txt in/out, legacy stacks, freeze, range specifiers, real conflicts, diagnosis, upgrade/downgrade drills, resolver honesty
3. **conda** (8) — create, channels, non-Python stacks (GDAL), environment.yml out and back in, removal, pip mixing, inventory
4. **uv** (13) — venv, pip interface, interpreter shelf, project mode, lock & sync, remove, stale locks, run, prune, requires-python, CI idiom, dev deps
5. **poetry** (6) — poetry new/add/install/remove/show and the lock-refresh cycle
6. **cross-tool** (5) — when to pick which; freeze vs lock; poetry.lock vs freeze; legacy migration (uv path + poetry path)
7. **advanced** (11) — extras, editable installs, constraints files, pipx, python versions, build-your-own package, reproducibility
8. **security** (7) — `--require-hashes` verified installs, tamper detection, typosquatting, index versions, the audit cycle, attestations
9. **capstone** (3) — graduation drills: fresh-machine reproduction, one lock for dev + prod, the hardened migration (contract: `docs/GRADUATE-CHECKLIST.md`)

74 levels, difficulty 1–5, every level's goal machine-verified (solutions replay 74/74 in
`tests/`, and no level is solvable without doing its lesson — see `tests/goal-quality.test.ts`).

## 0-to-100 Curriculum Coverage

From first venv to production hardening, in learning order: 74 core levels
(`src/levels/levels.ts`) + 18 Extended Lab drills (`src/levels/extended-levels.ts`,
en/fa/de copy, machine-replayed solutions, persistent progress in the Extended Lab).

| Track | What you master | Levels | Engine |
|---|---|---|---|
| venv & isolation | venv lifecycle, per-OS activation, system site-packages | pip series (core) | `src/commands/exec.ts` |
| pip fundamentals & deps | pins, transitive trees, requirements in/out, specifiers, resolver honesty | pip + deps series (21) | `src/core/resolver.ts` |
| pip-tools | `pip-compile` locks with `# via` + hashes; `pip-sync` exact prune | `piptools-01` | `src/core/pip-tools.ts` |
| uv | project mode, lock & sync idioms, interpreter shelf, dev deps, `--frozen` CI | uv series (13) | `src/commands/exec.ts` |
| Poetry | new/add/install/remove/show, lock-refresh cycle | p series (6) | `src/commands/exec.ts` |
| Conda & Pixi | channels, non-Python stacks (GDAL), environment.yml; hybrid conda-forge+PyPI | conda series (8), `pixi-01` | `src/core/pixi.ts` |
| Workspaces & monorepo | `[tool.uv.workspace]`, shared `uv.lock`, member-scoped sync | `ws-01` | `src/core/workspace.ts` |
| PEP 723 / 735 / 751 | inline script metadata, dependency groups, standardized `pylock.toml` | `pep723-01`, `pep735-01`, `pylock-01` | `src/core/pep-standards.ts`, `src/core/pylock.ts` |
| Wheels & Alpine | PEP 425 tags, manylinux vs musl sdist fallbacks | `wheel-01` | `src/core/wheels.ts` |
| Air-gapped offline | `pip download` wheelhouse + `--no-index --find-links` install | `offline-01` | `src/core/offline.ts` |
| SBOM | CycloneDX 1.5 with `pkg:pypi` PURLs + SHA-256 hashes | `sbom-01` | `src/core/sbom.ts` |
| Supply-chain security | hashes, typosquatting, dependency confusion, library-vs-app & binary-only policy, audit cycle | sec series (7), `sec-08`, `policy-01` | `src/core/supply-chain.ts`, `src/core/policy.ts` |
| Docker | multi-stage `uv` Dockerfiles, cache-safe builds | `docker-01` | `src/core/docker.ts` |
| Build & publish | sdist+wheel, `twine check`, OIDC Trusted Publishing | `build-01`, `build-02` | `src/core/publish.ts` |
| Production capstone | 0-to-100: policy → build → publish → air-gap → Docker | `cap-final` | `src/commands/extended.ts` |

Around the tracks: `ops-01` (PEP 668 diagnosis), `advise-01` (tool advisor),
`layout-01` (src/ layout & `[project.scripts]`), and the cross-tool migration
drills (x series, 5) tie the stories together.

## Languages

UI chrome and all level prose: **English / فارسی / Deutsch**, switchable from the
toolbar; Persian renders RTL. English is the single source of truth for level text,
with per-locale overrides (`src/i18n/*-levels.ts`) guarded by a parity test.

## Mobile & tablets

The workspace adapts to the screen (learn-sql parity): the toolbar collapses to a
hamburger drawer ≤1080px, the terminal stacks over the graph ≤1100px, and phones
(≤720px) get an app-style tab bar — **Terminal ↔ Graph** — with an error dot and
a live package-count badge. Touch devices type into a 16px terminal input (no
iOS auto-zoom), the chrome honours safe-area insets, modals go full-width on
small phones, and a short landscape screen hides the decorative chrome so the
soft keyboard leaves the terminal usable.

## OS picker

Activation paths differ by OS, so the nav drawer has an **OS** button
(learn-sql dialect-modal parity): pick **Windows / macOS / Linux** and the
simulator shows that system's commands — `.venv\Scripts\activate` vs
`source .venv/bin/activate`, `Scripts\python.exe` vs `bin/python`,
`Lib\site-packages` vs `lib/pythonX.Y/site-packages`. The choice persists in
the browser and is guessed from the user agent on first visit. Every activation
form is accepted regardless of the pick — it only shapes what the terminal
shows.

## Architecture

```
src/
  core/       pure domain: types, registry, resolver, state, compare, os,
              diff, export-shell, publish, wheels, pixi, workspace, docker,
              troubleshoot, advisor, supply-chain
  commands/   parse + execute (pip / conda / uv / shell / extended)
  levels/     level definitions (start + goal + solution)
  viz/        SVG environment cards + dependency DAG
  ui/         app shell: terminal, toolbar, modals, inspector-modal, completion, confetti
tests/        vitest — engine, extended modules, 74 level solutions + 18 extended drills
```

- **No DOM in `core/`** — the engine is unit-testable headlessly.
- **Goal compare** mirrors LGB's TreeCompare: env kinds, python, package sets,
  project files, lock state, optional asserts.
- **Resolver** supports PEP 440 specifiers (including `!=` and wildcard `==1.2.*`)
  and optional DFS backtracking with step-by-step `backtrackTrace` over a curated
  mock index so conflict drills work offline.

## Extended Packaging Engines (v1.14.0–v1.18.0)

Pure TypeScript domain modules shipped in `src/core/` and `src/commands/extended.ts` with full Vitest coverage, played through the in-app **Extended Lab** (nav-drawer button with a persistent `Extended Lab (X/18)` progress badge → interactive command input + level grid + Inspector):

- **Extended Command Router (`src/commands/extended.ts`)** — routes `uv build`, `twine check`, `uv publish`, `wheel check`, `pixi init/add`, `docker init-uv`, `diagnose`, `advise`, `audit-policy`, `pip download` / `pip install --no-index`, `pip-compile` / `pip-sync`, `uv workspace init` / `uv sync --package`, `uv add --group` / `uv sync --group`, `uv init/add/run --script`, `layout check`, `script add`, `policy check` / `policy binary-only`, `uv export --format pylock.toml` / `pylock verify`, and `sbom generate`.
- **File Diff & Inspector (`src/core/diff.ts`, `src/ui/inspector-modal.ts`)** — unified line diffs for `pyproject.toml`, `requirements.txt`, `uv.lock`, `poetry.lock`, and `environment.yml`, plus a 3-tab Inspector modal (Diff, Backtrack Trace, Export).
- **Real-Shell Export (`src/core/export-shell.ts`)** — exports any level's solution as a runnable Bash or PowerShell script, or a `.devcontainer/devcontainer.json` config.
- **Build & Publish (`src/core/publish.ts`)** — PEP 621 validation, sdist + wheel generation (`hatchling`, `uv_build`, `setuptools`), `twine check`, and TestPyPI/PyPI publishing with Trusted Publishing (OIDC) vs API token guidance.
- **Wheel ABI & Platform Compatibility (`src/core/wheels.ts`)** — PEP 425 wheel tag parser and runtime matcher explaining `manylinux` (`glibc`) vs Alpine `musllinux` sdist fallbacks.
- **Pixi Cross-Ecosystem (`src/core/pixi.ts`)** — unified `conda-forge` + PyPI `pixi.toml` manifest rendering and multi-platform `pixi.lock` summaries.
- **uv Workspaces & Monorepo (`src/core/workspace.ts`)** — `[tool.uv.workspace]` + `[tool.uv.sources]` rendering, topological build ordering, and cycle detection; plus CLI simulation: `uv workspace init <root> --members m1,m2` (shared `uv.lock`) and `uv sync --package <member>` against it.
- **Air-gapped Offline Install (`src/core/offline.ts`)** — two-stage wheelhouse flow: `pip download -d wheelhouse` (with `--only-binary`) on the online host, strict `pip install --no-index --find-links` on the offline target, backed by a session wheelhouse.
- **pip-tools (`src/core/pip-tools.ts`)** — `pip-compile` (pinned `requirements.txt` with `# via` provenance and `--generate-hashes`) and `pip-sync` (exact sync with orphan pruning).
- **PEP 735 & PEP 723 (`src/core/pep-standards.ts`)** — `[dependency-groups]` add/sync with the separation rationale, and PEP 723 `# /// script` inline metadata init/add/run in an ephemeral isolated env.
- **Project Layout & Entry Points (`src/core/layout.ts`)** — `src/` vs flat layout import-shadowing audit, and `[project.scripts]` console entry-point generation with a simulated `uv run`.
- **Dependency & Binary-Only Policy (`src/core/policy.ts`)** — library-vs-app dependency policy gates (over-constrained `==` pins vs unpinned deps without a lockfile) and `--only-binary=:all:` sdist code-execution enforcement.
- **PEP 751 pylock.toml (`src/core/pylock.ts`)** — standardized lockfile export (`lock-version`, `created-by`, `[[packages]]` with wheels + sha256) and verification.
- **CycloneDX SBOM (`src/core/sbom.ts`)** — CycloneDX 1.5 JSON generation with `pkg:pypi` PURLs and SHA-256 hashes for supply-chain audits.
- **Docker Linter & Multi-Stage Builder (`src/core/docker.ts`)** — diagnoses Python container pitfalls (layer-cache busting, Alpine `musl`, unfrozen installs, root user) and generates cache-friendly multi-stage `uv` Dockerfiles.
- **Real-World Troubleshooting (`src/core/troubleshoot.ts`)** — diagnoses PEP 668 (`externally-managed-environment`), Jupyter kernel mismatches, wrong-env `ModuleNotFoundError`, and corporate proxy SSL errors.
- **Tool Decision Advisor (`src/core/advisor.ts`)** — maps project constraints to `uv`, `pixi`, `conda`, or `pip+venv` with starter commands and tradeoffs.
- **Supply-Chain Security Policy (`src/core/supply-chain.ts`)** — detects typosquatting (Levenshtein edit distance 1), `--extra-index-url` dependency confusion, missing hashes, and unfrozen CI installs.

## Teaching model

| Concept | Where it lands |
|---------|----------------|
| isolation | venv / conda env / uv venv cards |
| transitive deps | dependency DAG |
| pins vs ranges | `==`, `!=`, `>=`, `~=`, `.*` resolution |
| freeze vs lock | requirements.txt vs uv.lock |
| conda vs pip | `gdal` refuses pip, accepts conda |
| project metadata | pyproject.toml + uv add/remove |

## Acknowledgments

A big thank you to everyone who opened issues and helped make LearnPkgM
better:

- [**Melika Bahmanabadi**](https://github.com/MelikaBahmanabadi) for three
  precise, reproducible reports that sharpened the course: dependency
  packages now get their own colors in the visualization (#1), environment
  cards and the SVG canvas resize to fit their packages instead of letting
  chips overflow (#2), and lesson instructions render as vertical bullet
  lists instead of run-on lines (#3). Every fix ships with a regression
  test.

## License

Released under the [Apache License 2.0](./LICENSE).
