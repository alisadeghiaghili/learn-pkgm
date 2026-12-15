# Changelog

All notable changes to LearnPkgM are documented here. Versioning follows
[semver](https://semver.org/); pushing to `main` deploys to GitHub Pages
(see `.github/workflows/pages.yml`).

## v1.19.1 — 2026-12-15

### Changed

- **`?` UI guide documents the nav buttons** (`src/ui/ui-guide.ts`): the
  toolbar region now names every drawer action in en/fa/de — including
  **Inspect** (artifact diff of your last command plus the "Run for real"
  export), **OS**, and **Extended Lab** — and mentions that typing `diff`,
  `inspect` or `export` in the terminal opens the same Inspector. Covered by
  `tests/ui-guide.test.ts`.

### Removed

- **Inspector "Backtrack" tab** (`src/ui/inspector-modal.ts`): no production
  command path ever fed it — every resolution is greedy by design (the levels
  teach *manual* backtracking), so the tab could only show its empty state.
  The resolver's `resolveWithBacktracking` / `backtrackTrace` engine and its
  core tests stay; the tab can return when a command surfaces a real trace.

## v1.19.0 — 2026-12-15

### Removed

- **Concepts & Quiz nav-drawer button** (`src/ui/concept-quiz-modal.ts`,
  `src/main.ts`): the `#btn-concept-quizzes` entry no longer sits in the top
  menu. Concept lessons stay woven into the curriculum as dashed rows inside
  the Levels modal (`concept-inline.ts`), where clicking one opens the same
  lesson + quiz modal; solved progress, celebrations, and unified progress
  counts are unchanged. Covered by `tests/concept-nav-removal.test.ts`.

## v1.18.0 — 2026-12-15

### Added

- **PEP 735 dependency groups & PEP 723 inline scripts (P2.3)**
  (`src/core/pep-standards.ts`, levels `pep735-01` / `pep723-01`):
  `uv add --group <group> <pkg>` renders the `[dependency-groups]` TOML and
  explains why groups stay separate from `[project.optional-dependencies]`;
  `uv sync --group <group>` installs base + the requested group.
  `uv add --script <file.py> <pkg>` / `uv init --script` write PEP 723
  `# /// script` metadata blocks, and `uv run --script` builds an ephemeral,
  isolated environment from them. en/fa/de copy for both levels.
- **src/ layout audit & `[project.scripts]` (P2.4)** (`src/core/layout.ts`,
  level `layout-01`): `layout check --src|--flat` explains why `src/` prevents
  accidental imports of uninstalled local code during pytest while flat
  layouts can shadow installed wheels; `script add <cliName> <module:func>`
  writes `[project.scripts]` and simulates `uv run <cliName>`.
- **Library-vs-app & binary-only policy gates (P2.5)** (`src/core/policy.ts`,
  level `policy-01`): `policy check --library` flags over-constrained `==`
  pins in published metadata and recommends bounded ranges (`>=2.32.3,<3`);
  `policy check --app` flags unpinned deps without a lockfile (recommends
  exact lock + `uv sync --frozen`); `policy binary-only <pkg>` explains how
  `--only-binary=:all:` blocks arbitrary `setup.py` code execution from sdists
  in CI.
- **PEP 751 pylock.toml (P2.6)** (`src/core/pylock.ts`, level `pylock-01`):
  `uv export --format pylock.toml` generates a standards-compliant PEP 751
  lockfile (`lock-version = "1.0"`, `created-by`, `[[packages]]` with wheels
  and sha256 hashes); `pylock verify` validates the document.
- **CycloneDX SBOM (P3)** (`src/core/sbom.ts`, level `sbom-01`):
  `sbom generate --format cyclonedx` emits a CycloneDX 1.5 JSON SBOM with
  `pkg:pypi` PURLs and SHA-256 hashes for every dependency.
- **Persistent Extended Lab progress (P3)** (`src/ui/extended-progress.ts`,
  `src/ui/extended-lab-modal.ts`): solved level IDs persist in localStorage
  (`learn-pkgm:extended-solved`); the launcher button shows a live
  `Extended Lab (X/18)` badge; solved cards carry ✓ checkmarks. A level is
  marked solved via "Run solution" or by typing all of its solution commands
  into the lab input (whitespace-normalized matching). The modal was extracted
  from `extended-launcher.ts` into `extended-lab-modal.ts`.
- **README "0-to-100 Curriculum Coverage" table**: every track (venv → pip →
  pip-tools → uv → Poetry → Conda/Pixi → workspaces → PEP 723/735/751 →
  wheels/Alpine → air-gapped → SBOM → supply-chain → Docker → capstone)
  mapped to its levels and engine files.
- The extended pack grows to **18 levels** (pep735-01, pep723-01, layout-01,
  policy-01, pylock-01, sbom-01 join the pack), all with en/fa/de copy and
  machine-replayed solutions.

### Fixed

- `uv sync --package=<member>` (equals form) is accepted alongside
  `--package <member>`.
- Extended Lab solution matching normalizes internal whitespace —
  `sbom  generate   --format cyclonedx` counts toward `sbom-01`.
- Mobile & RTL polish (P4 QA): drawer buttons (`#btn-inspect`,
  `#btn-extended-lab`) wrap cleanly without horizontal overflow (explicit
  `min-width: 0` / `overflow-wrap`), `.extended-lab-modal` gets
  `box-sizing: border-box`, and the lab input/output render as LTR islands
  under `dir="rtl"` (Persian UI, English commands).
- German `policy-01` phrasing corrected; policy recommendations now use
  spaced `->` arrows.

## v1.17.0 — 2026-12-15

### Added

- **Extended Lab & Inspector Live Launcher (Phase 20)**
  (`src/ui/extended-launcher.ts`, mounted from `main.ts`): an in-app
  "Extended Lab" button in the nav drawer opens a modal with an interactive
  extended-command input and a grid of every extended level with
  Run-solution and Inspector/Export actions, in all three locales. The button
  now survives language switches (closes #8), and the InspectorModal
  (Diff / Backtrack / Export) is wired into the app shell (closes #7).
- **Concept & Quiz lessons, Batches 1–3** (`src/levels/concept-*.ts`,
  `src/ui/concept-*.ts`): deep trilingual mini-lessons — Batch 1 (venv,
  wheel/sdist, twine/OIDC), Batch 2 (PEPs 621/723/735/751, dependency
  confusion, modern tool matrix), Batch 3 (`src/` layout & CLI, pip-audit/SBOM,
  legacy migration & pip-tools) — woven into the levels modal, with
  auto-opening lesson dialogs, shuffled quiz options, confetti celebrations,
  a brass ta-da fanfare, and one unified curriculum progress across concepts
  and levels.
- **Air-gapped offline engine + `offline-01`** (`src/core/offline.ts`):
  simulates the two-stage wheelhouse flow — `pip download -d wheelhouse`
  (with `--only-binary`) on the online host, then
  `pip install --no-index --find-links` on the offline target — backed by a
  session-scoped wheelhouse. Level `offline-01` with en/fa/de copy.
- **Production capstone `cap-final`** (`src/levels/extended-levels.ts`):
  the 0-to-100 graduation drill chaining `audit-policy` → `uv build` →
  `twine check` → `pip download` → `docker init-uv`, with en/fa/de copy and
  a replay test.
- **pip-tools engine + `piptools-01` (P2.1)** (`src/core/pip-tools.ts`):
  `pip-compile` separates `requirements.in` from a pinned `requirements.txt`
  with `# via` provenance and optional `--generate-hashes`; `pip-sync`
  exact-syncs the env and prunes orphans. Session locks are resettable via
  `resetPipToolsState()`; level `piptools-01` with en/fa/de copy.
- **uv workspace CLI commands + `ws-01` (P2.2)** (`src/core/workspace.ts`,
  `src/commands/extended.ts`): `uv workspace init <root> --members m1,m2`
  renders the root `[tool.uv.workspace]` TOML where every member shares one
  `uv.lock`, and `uv sync --package <member>` resolves a single member against
  that shared lockfile — with honest errors for unknown members and for
  syncing before init. Session state is resettable via `resetWorkspaceState()`
  for unit tests. Level `ws-01` (difficulty 3, par 2) with en/fa/de copy
  brings the extended pack to 12 levels.
- **Mobile quick-insert command bar** (`src/ui/mobile-quickbar.ts`):
  horizontal command & symbol chips above the terminal input on phones,
  targeting `#term-input` and persisting across locale switches.

### Fixed

- **RTL & graph rendering**: the `#viz` SVG graph forces LTR direction so
  Persian mode never scrambles labels; DAG node height/padding increased so
  version text never overlaps the bottom border; the initial terminal welcome
  now shows venv creation/activation before `pip install flask`.
- **Mobile drawer & overlays**: centered `?` help button with matching
  visitor-stat size, responsive overlay/z-index/code-wrap styles for
  InspectorModal and Extended Lab, and the Extended Lab button placed inside
  `#nav-drawer` with native toolbar styling.
- **Test hygiene**: extended-pack count tests are dynamic (a floor, never a
  fixed count) so the pack can grow without test churn.

## v1.16.0 — 2026-12-14

### Added

- **Extended Level Pack (Phase 18)** (`src/levels/extended-levels.ts`,
  `tests/extended-levels.test.ts`): 8 real-world packaging drills —
  `build-01`, `build-02`, `wheel-01`, `pixi-01`, `docker-01`, `ops-01`,
  `advise-01`, and `sec-08` — with automated solution replay through
  `runExtendedCommand`.
- **Trilingual Extended Level Localization (Phase 19)**
  (`src/i18n/extended-levels.ts`, `tests/extended-i18n.test.ts`): full
  English, Persian (`fa`), and German (`de`) names, instructions, and hints
  for all 8 extended levels.

### Fixed

- **TypeScript strictness**: aligned `ProjectState`, `createEmptyState`, and
  `Os` imports across `src/commands/extended.ts`, `src/core/wheels.ts`,
  `src/core/export-shell.ts`, and `src/ui/inspector-modal.ts`.

## v1.15.0 — 2026-12-14

### Added

- **Interactive Extended Command Router** (`src/commands/extended.ts`,
  `tests/extended-commands.test.ts`): bridges the v1.14 packaging engines to
  7 terminal command families — `uv build`, `twine check`, `uv publish`
  (`--testpypi`, `--oidc`, `--token`), `wheel check` (`--alpine`, `--macos`,
  `--windows`), `pixi init/add`, `docker init-uv`, `diagnose`, `advise`, and
  `audit-policy`.

## v1.14.0 — 2026-12-14

### Added

- **PEP 440 `!=` & wildcard (`==1.2.*`) specifiers + DFS backtracking resolver**
  (`src/core/registry.ts`, `src/core/resolver.ts`): optional backtracking mode
  with step-by-step `backtrackTrace` (`try`, `conflict`, `backtrack`, `accept`)
  so conflict drills can explain *why* a version was rejected.
- **File Diff Engine & 3-Tab Inspector Modal** (`src/core/diff.ts`,
  `src/ui/inspector-modal.ts`): unified line diffs across `pyproject.toml`,
  `requirements.txt`, `uv.lock`, `poetry.lock`, and `environment.yml`, plus a
  reusable Inspector modal (Diff, Backtrack Trace, Export).
- **Real-Shell & Devcontainer Export** (`src/core/export-shell.ts`): export any
  level solution to a runnable Bash or PowerShell script, or a
  `.devcontainer/devcontainer.json` config.
- **Package Build & Publish Engine** (`src/core/publish.ts`): PEP 621
  validation, sdist + wheel generation (`hatchling`, `uv_build`, `setuptools`),
  `twine check`, and TestPyPI/PyPI publishing with Trusted Publishing (OIDC)
  vs API token guidance.
- **PEP 425 Wheel ABI & Platform Compatibility Engine** (`src/core/wheels.ts`):
  parses wheel filenames and explains `manylinux` (`glibc`) vs Alpine
  `musllinux` fallbacks to compiling from `sdist`.
- **Pixi Cross-Ecosystem Engine** (`src/core/pixi.ts`): unified `conda-forge` +
  PyPI `pixi.toml` manifest rendering and multi-platform `pixi.lock` summaries.
- **uv Workspaces & Monorepo Engine** (`src/core/workspace.ts`):
  `[tool.uv.workspace]` + `[tool.uv.sources]` rendering, topological build
  ordering, and circular dependency detection.
- **Python Dockerfile Linter & Multi-Stage `uv` Builder** (`src/core/docker.ts`):
  diagnoses layer-cache busting, Alpine `musl`, unfrozen installs, and root
  execution, and generates clean multi-stage `uv` Dockerfiles.
- **Real-World Troubleshooting Engine** (`src/core/troubleshoot.ts`): diagnoses
  PEP 668 (`externally-managed-environment`), Jupyter kernel mismatches,
  wrong-env `ModuleNotFoundError`, and corporate proxy SSL errors.
- **Packaging Tool Decision Advisor** (`src/core/advisor.ts`): maps project
  constraints to `uv`, `pixi`, `conda`, or `pip+venv` with starter commands and
  tradeoffs.
- **Supply-Chain Security Policy Engine** (`src/core/supply-chain.ts`):
  Levenshtein typosquatting detection, `--extra-index-url` dependency confusion
  warnings, hash-pinning checks, and frozen CI checks.

### Fixed

- **Documentation accuracy**: corrected PDM/PEP 582 deferral note, synced
  `docs/GRADUATE-CHECKLIST.md`, `DESIGN.md` font notes, `README.md`, and
  bumped `package.json` to `1.14.0`.

## v1.13.2 — 2026-12-14

### Changed

- **OS button moved to the dialect button's exact slot** — learn-sql's nav
  drawer order is levels · practice · **dialect** · lesson · goal · …, so the
  OS picker now sits right after levels and directly before lesson (it was
  after solution). Position-asserted in `tests/app-smoke.test.ts`. DESIGN.md
  layout note synced.

## v1.13.1 — 2026-12-14

### Fixed

- **Post-release audit of commands & hints (TDD: `tests/os-hints.test.ts`
  written red first)** — the OS picker exposed three gaps:
  - **Next-command hint stuck on the unix form:** solution progress matched
    solution lines literally, so a learner activating with
    `.venv\Scripts\activate` (or the short `activate X`) never advanced the
    terminal hint. Every real activation form now canonicalizes to
    `activate:<env>` — the hint follows the learner's form, matching the
    parser's separator-tolerant philosophy.
  - **Hints ignored the OS pick:** the next-command hint, the `hint` meta
    command, and the revealed reference solution now display activation in
    the picked OS's form (`X\Scripts\activate` under Windows).
  - **Tab completion never offered the poetry track** (shipped in v1.10),
    `uv python` / `uv tool`, `pip-audit`, or `python -c` — the built-in
    vocabulary covers them now.
- **Audit net:** all level solutions replay under every OS pick
  (windows/macos/linux) in `tests/levels.test.ts`; suite: 488 tests.

## v1.13.0 — 2026-12-14

### Added

- **OS picker (learn-sql dialect-modal parity, TDD: `tests/os.test.ts` +
  `tests/os-engine.test.ts` written red first)** — path addressing differs by
  operating system, so the nav drawer gains an **OS** button (beside solution)
  that opens a picker modal: Windows / macOS / Linux radio rows, each with its
  own activation-path note, the current pick marked. The choice persists in
  `localStorage` (`learn-pkgm-os`) and defaults to a user-agent guess on first
  visit. The pick shapes the engine output: activation hints after
  `python -m venv` / `uv venv`, the no-active-env hint, `sys.executable` from
  `python -c`, and `pip show` Location (`Lib\site-packages` on Windows vs
  `lib/pythonX.Y/site-packages` on unix — venv and conda). Every activation
  form keeps parsing regardless of the pick — the choice only shapes what the
  simulator shows. Full fa/de copies for the new strings. Suite: 467 tests.
- **Docs:** README gained an "OS picker" section; DESIGN.md layout + delivery
  notes synced; ENGINE-FIDELITY rows updated (per-OS displayed paths,
  separator-tolerant parsing unchanged).

## v1.12.0 — 2026-12-14

### Added

- **Mobile-friendly workspace (learn-sql parity, TDD: `tests/mobile.test.ts`
  written red first)** — the phone layout is now an app-style tabbed workspace:
  a ≤720px tab bar swaps **terminal ↔ graph**, the terminal tab carries a red
  dot while the last command errored, the graph tab shows a live
  package-count badge, and starting a level snaps back to the terminal. The
  UI guide's Highlight now switches the phone tab so it never points at a
  hidden panel. Touch ergonomics: 16px terminal input on touch/narrow devices
  (no iOS auto-zoom), `touch-action: manipulation`, no tap highlight,
  `overscroll-behavior` containment, `100dvh` height, and safe-area insets on
  the toolbar, tab bar, status bar and modals. ≤600px modals go full-width
  with a 92dvh cap and 42px footer buttons; a ≤500px-tall phone hides the
  panel headers and status bar while the soft keyboard is open. Full fa/de
  copies for the new tab strings. Suite: 445 tests.
- **Docs:** README gained a "Mobile & tablets" section and its architecture
  tree now matches the shipped shell; DESIGN.md layout notes synced (the level
  rail removal + the responsive breakpoints).

## v1.11.0 — 2026-12-14

### Added

- **x-05 "Migrate the legacy project — poetry path"** (Phase 5b): the poetry
  counterpart of x-04 — same destination, different tool. Job story J10 fully
  closed (🟢 9 / 🟡 1 / 🔴 0; J6's only remaining gap is the deferred pdm
  track). Full fa/de copy. Suite: 433 tests.
- **Docs**: README/DESIGN synced to 74 levels (cross-tool now 5);
  ENRICHMENT-ROADMAP marked COMPLETE with the pdm deferral rationale.

## v1.10.0 — 2026-12-14

### Added

- **Phase 5 — breadth** (3 new levels, TDD: `tests/phase5.test.ts` written red
  first): uv-15 "The interpreter shelf" (`uv python list/install`), conda-08
  "Channels" (`-c conda-forge` / `conda-forge::gdal`, channel recorded and
  goal-checkable), pip-11 "Seeing the system" (`venv --system-site-packages`).
  Full fa/de copies.
- **Engine**: `uv python list/install` (managed shelf); conda channel recording
  (`-c` flag + `channel::pkg` syntax, shown in `conda list`);
  `--system-site-packages` recorded on the env; `GoalPackage.channel` and
  `GoalEnv.systemSite` goal checks.
- **Docs**: PKG-SYLLABUS-COVERAGE — J1 and J8 fully closed (🟢 8 / 🟡 2 / 🔴 0),
  73/73 replay, 430 tests; ENGINE-FIDELITY Phase 5 table incl. the pdm
  deferral rationale (PEP 582 `__pypackages__` ≠ venv model).
- **Phase 6 — capstone series** (3 graduation drills, auto replay-verified):
  cap-01 "The fresh machine" (legacy requirements.txt → venv → install →
  freeze round-trip), cap-02 "One lock, two worlds" (`uv sync` dev +
  `uv sync --no-dev` prod from one lock), cap-03 "The hardened migration"
  (uv init → pinned add → `uv tool install` → `uv sync --locked` CI gate).
  Full fa/de copies + localized series title/blurb.
- **`docs/GRADUATE-CHECKLIST.md`** — the public job-story contract with honest
  statuses and the honesty boundary.
- **Docs**: PKG-SYLLABUS-COVERAGE — J5 fully closed (🟢 6 / 🟡 4 / 🔴 0),
  70/70 replay, 410 tests.

### Changed

- **License** — now Apache License 2.0 (matching learn-sql): LICENSE file
  added, `package.json` license field and README badge/section updated.
- **Docs** — README + DESIGN synced with the shipped course (all nine series
  incl. poetry & capstone; tool surface extended: poetry, `uv tool`/`uvx`,
  `pip-audit`, pipx, `conda env remove`); ENGINE-FIDELITY corrected to the
  lesson modal's real command-prefix family (`Command:`/`Commands:` …) and its
  vertical-list rendering; roadmap status banner added.

### Fixed

- **Lesson instructions render as vertical lists** (#3):
  `lessonStepsFromInstructions` now splits each blank-line block into
  individual lines before rendering, so numbered/bulleted steps appear one
  `<li>` per step instead of a single run-on paragraph. Regression:
  `tests/lesson-modal.test.ts`. (e5ed8a2)
- **Visualization containers auto-size** (#2): env cards now grow to fit
  their package chips — chips and the "+N more" line always stay inside the
  card — and the SVG canvas height is computed from the card rows plus the
  dependency DAG, so nothing overflows or gets clipped. Regression:
  `tests/viz-graph.test.ts`. (e5ed8a2)
- **Dependency packages get their own color** (#1): transitive packages
  render in violet (DAG nodes and env-card chips) against the amber
  requested accent, with a requested/dependency legend in the DAG.
  Regression: `tests/viz-graph.test.ts`. (e5ed8a2)

## v1.9.0 — 2026-12-14

### Added

- **Phase 4 — security layer 2** (3 new levels, TDD: `tests/phase4.test.ts`
  written red first): sec-05 "What does the index have?" (`pip index versions`
  + dependency-confusion narrative), sec-06 "The audit cycle" (`pip-audit` →
  upgrade → re-audit; teaches "latest ≠ patched"), sec-07 "The tampered
  attestation" (`--require-attestations` atomic refusal). Full fa/de copies.
- **Engine**: `pip index versions PKG`; `pip-audit` shell tool backed by
  `src/core/advisories.ts` + `tests/fixtures/advisories.json` (5 requests
  advisories verified 2026-12-14 via the GitHub Advisories API; parity test
  enforces fixture ↔ module); `pip install --require-attestations` with an
  `attestations` ledger (missing/mismatched record refuses the whole
  transaction); `--extra-index-url` spliced + dependency-confusion warning.
- **Docs**: ENGINE-FIDELITY Phase 4 table incl. the sec-06 design deviation
  (registry ceiling 2.32.3 → audit cycle ends on fix-availability tracking,
  not a fake clean ending); PKG-SYLLABUS-COVERAGE — stories J7 and J9 fully
  closed (🟢 5 / 🟡 5 / 🔴 0), 67/67 replay.

## v1.8.0 — 2026-12-14

### Added

- **Phase 3b — uv consolidation** (5 new levels, TDD: `tests/phase3b.test.ts`
  written red first): uv-12 "The 3.9 server" (requires-python gate +
  `uv sync --python` interpreter fetch), uv-13 "The CI idiom"
  (`--frozen` / `--locked` / default auto re-lock), uv-14 "Dev deps stay out
  of prod" (`uv sync --no-dev` prune), x-04 "Migrate the legacy project"
  (requirements.txt → uv project), adv-09 "pipx vs uv tool". Full fa/de
  copies.
- **Engine**: `uv tool install/list/run` + `uvx` sugar (pipx-successor
  isolated tool envs); `uv add --dev` (dev dependency groups, lock includes
  dev); `uv sync --no-dev` (exact prune to the runtime set); `uv sync
  --frozen/--locked` + default auto re-lock with staleness detection;
  `requires-python` honored by `uv sync` (gate before lock semantics);
  `uv sync --python X` managed-interpreter switch; `devDependencies` +
  `requiresPython` in the pyproject slot.
- **Docs**: ENGINE-FIDELITY gains the Phase 3b semantics table;
  PKG-SYLLABUS-COVERAGE — stories J3 fully closed (🟢 3 / 🟡 7 / 🔴 0),
  64/64 replay.

## v1.7.0 — 2026-12-14

### Added

- **Phase 3a — poetry track** (7 new levels): p-01 "poetry new", p-02
  "poetry add", p-03 "Refresh the lock", p-04 "poetry install" (exact lock
  replay — locked versions, not newest), p-05 "poetry remove", p-06 "poetry
  show" (+ `--tree`), x-03 "poetry.lock vs freeze". Full fa/de copies and
  localized series title/blurb.
- **Poetry engine**: `poetry new/init/add/install/lock/remove/show` with
  `PKG@spec` syntax, `poetry.lock` file slot (subset-checkable in goals),
  `.venv` project env so pip freeze/list introspection works, poetry-style
  install output ("Extracting archive", "Writing lock file").
- **Docs**: ENGINE-FIDELITY gains the poetry simplification table (project
  root instead of subdirectory, pip-style pins instead of caret constraints,
  implicit lock on install, one-level tree), PKG-SYLLABUS-COVERAGE updated
  (poetry.lock 🟢, 59/59 replay).
- **Tests**: `tests/phase3a.test.ts` (13 engine tests); app-smoke series count
  made dynamic (was hardcoded 7).

## v1.6.0 — 2026-12-14

### Added

- **Phase 2 — five new levels** (hygiene, build layer & mental models):
  deps-11 "When the resolver gives up" (manual backtracking — with the honest
  disclosure that this simulator's resolver is greedy), uv-11 "Prune the
  orphans" (exact-sync cleanup), pip-10 "Which env am I in?" (sys.executable
  verification), adv-10 "Build your package" (`pip install .`), adv-11
  "Editable vs regular" (the editable flag is gradeable now). Job story J4
  (diagnose & repair) is fully closed.
- **Engine**: `uv sync` prunes extraneous packages (exact sync, with a
  "Removed N extraneous package(s)" line); `pip install .` builds and
  installs the local project non-editable (wheel narrative); `python -c`
  prints the simulated `sys.executable` of the active env (system python
  when none); `GoalPackage.editable` is honored by goal comparison.
- **Docs**: PKG-SYLLABUS-COVERAGE updated (J4 fully closed; 52/52 replay),
  ENGINE-FIDELITY (exact-sync caveat pinned: astral docs unreachable at
  implementation time — re-verify against current uv docs).

## v1.5.0 — 2026-12-14

### Added

- **Solution gate (learn-sql parity)**: the Solution nav button and the typed
  `solution` command stay locked until the learner's first failed attempt in
  the current level — a command error or a run that misses the goal. Starting
  or resetting a level re-locks; the locked button carries the explanatory
  title ("The solution unlocks after your first failed attempt", en/fa/de).
  Anti-laziness: no peeking at the reference solution before trying.
- **Goal engine**: `GoalPackage` can now assert the `editable` flag — a goal
  can distinguish `pip install -e .` (editable) from a regular local build.
  Groundwork for the editable-install levels; no level goal uses it yet.
- **Phase 1 — seven new levels** (habits & introspection): deps-10 "The
  downgrade drill", uv-07 "uv run", uv-08 "uv pip freeze", conda-07 "Inventory
  and cleanup", adv-08 "pipx housekeeping", pip-08 "The mirror", pip-09
  "Upkeep" — each with full fa/de copies. Job story J2 (install/pin/upgrade/
  downgrade) is now fully closed.
- **Engine micro-adds**, each with dedicated tests (`tests/phase1.test.ts`):
  - `pip list --outdated` — installed vs newest in the index.
  - `conda env remove -n NAME` (alias `delete`) — refuses the active env,
    like real conda.
  - `-i` / `--index-url` mirror echo in the install banner — the URL is no
    longer parsed as a requirement (it rode in args like the `-r` filename).
- **Docs**: PKG-SYLLABUS-COVERAGE updated (J2 fully closed; 8 topics closed
  in Phase 1; honest story recount), ENGINE-FIDELITY (Phase 1 rows marked
  implemented).

### Changed

- Series blurb: pip basics now includes mirror & upkeep.

## v1.4.0 — 2026-12-14

### Added

- **Phase 0 — fidelity foundation** (ENRICHMENT-ROADMAP v2.1): the engine now
  behaves like the real tools where it used to diverge silently.
  - Real activation forms accepted: `source .venv/bin/activate`,
    `.venv\Scripts\activate(.bat)`, `.\.venv\Scripts\Activate.ps1`,
    `dir/bin/activate`. pip-01/pip-06/adv-06 teach the real per-OS forms
    (en/fa/de); reference solutions no longer use the simulator-only
    `activate X` shortcut (still accepted, disclosed as convenience).
  - `python -m pip …` routes to pip — previously a silent no-op for the most
    common real invocation form.
  - `pip show` prints a `Location:` line — "an env is a directory" made visible.
  - New suite `tests/phase0.test.ts` (20 tests).
- **Four new levels** (enrichment batch 1): deps-08 "The upgrade dance",
  deps-09 "Compatible releases" (`~=`), uv-06 "The stale lock",
  sec-04 "The missing hash" — each with full fa/de copies.
- **`?` help tour**: learn-sql-style UI guide with highlight tour.
- **Docs**: `ENRICHMENT-ROADMAP` (v2.1 — six phases around ten graduation
  job stories), `PKG-SYLLABUS-COVERAGE` (job-story-first checklist,
  re-audited per phase), `ENGINE-FIDELITY` (real-vs-simulated ledger with
  the standing disclosure rule).

### Changed

- **Bare `pip install pkg` no longer upgrades** (fidelity gate): with the
  package already installed it prints "Requirement already satisfied" and
  changes nothing — exactly like real pip. In-place version changes require
  `-U`/`--upgrade` or an explicit spec. conda/uv semantics unchanged.
- **Welcome page now matches the learn-sql / learn-dvc suite**: the old
  first-run-only English onboarding overlay is replaced by the suite landing
  card (`ui/welcome.ts` — learn-sql `WelcomeDialog` / learn-dvc `showModal`
  parity): fully localized (en/fa/de, RTL-aware) product map with the
  Terminal → Environment-graph board description, tool tracks (pip & PyPI,
  venv, conda, uv), meta commands, level count, "What is LearnPkgM?",
  publisher block, GitHub link, and the support row (Buy Me a Coffee +
  CoffeeBede). Footer actions mirror the suite: sandbox (dismiss) + open
  levels (primary). Shown on boot unless the URL carries `?NODEMO` — the
  suite-wide behaviour; it appears once per page load and never re-opens on
  language switch. Escape and backdrop click also dismiss it.

## v1.3.0 — 2026-12-14

### Added

- **Lesson dialog** (learn-sql DialogModal parity): the `lesson` button /
  `lesson` command opens a stepped dialog — back / next / start with a
  "Step X of Y" counter — that renders the level brief with a markdown-ish
  grammar: headings, warning / tip callouts, lists, code blocks and inline
  emphasis, instead of dumping the brief into the terminal.
- **Boot splash** (learn-sql style): a pkgm-themed terminal splash paints
  before the JS bundle and fonts arrive, carries the app version (injected
  from `package.json` at build time so it can never drift), and dismisses on
  mount behind a minimum-visible budget with a hard fallback timer.

### Fixed

- **Sandbox button keeps its raised fill while a level is active**: the ghost
  treatment (transparent background, learn-sql parity) left it as the only
  unfilled nav button, so the *enabled* button read as disabled next to its
  seven filled siblings — the same complaint `ea64d60` (v1.2.1) addressed for
  the muted text alone. The button now keeps the standard raised fill; sandbox
  mode is still carried entirely by the red `is-active` "you are here" glow.

## v1.2.2 — 2026-12-14

### Fixed

- `counter.json` is baked from a GitHub traffic relay so visitors behind
  filtered networks still see a fresh fallback visitor count.

## v1.2.1 — 2026-12-12

### Added

- **Levels modal** (learn-sql LevelsModal parity): series blocks, difficulty
  dots, ideal-command previews and solved chips — levels are picked from the
  modal instead of the removed rail.

### Changed

- **Right-hand rail panel removed**: terminal + visualization only. Goal,
  hint and solution live as terminal meta commands.

### Fixed

- Sandbox button no longer reads as disabled while a level is active
  (muted text restored to normal ink).

## v1.2.0 — 2026-12-12

### Added

- Self-hosted webfonts (IBM Plex Sans / Mono + Vazirmatn) via `@fontsource` —
  no external font requests, matching learn-sql.

## v1.1.0 — 2026-12-12

### Added

- learn-sql toolbar parity: unique visitor counter (seed 11), support
  dropdown, drawer grouping.

## v1.0.0 — 2026-12-12

### Added

- First release: the interactive pip / conda / uv packaging tutorial —
  sandbox, level series with goal-tree compare, undo / reset, command golf,
  live environment & dependency-graph visualization, and trilingual UI
  (en / fa / de).
