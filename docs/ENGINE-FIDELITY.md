# LearnPkgM — Engine Fidelity Ledger

**Purpose:** every place where the simulator intentionally diverges from real tool behavior is
listed here, with the disclosure that must appear in the level prose which uses it.

**Standing rules:**
1. Every simplification is disclosed **in the level that uses it** (the course already does this —
   e.g. conda-05's orphan note, sec-01's "simulated digests"). This ledger tracks them.
2. Version/advisory facts are verified against primary sources (PyPI JSON, GitHub Advisories API,
   official docs) at implementation time — never from memory.
3. Engine behavior changes land with engine tests in the same phase.

## Command surface — real vs simulated

| Area | Real behavior | Simulated behavior | Disclosure / status |
|---|---|---|---|
| Activation | `source .venv/bin/activate` (bash/zsh) · `.venv\Scripts\activate` (cmd) · `.\.venv\Scripts\Activate.ps1` (PowerShell) | All real forms accepted since Phase 0b; `activate X` short form also accepted as simulator convenience | Short form is convenience, never taught as the way; level solutions use real forms |
| `python -m pip …` | Routes to pip | Routed since Phase 0b (previously silent no-op) | — |
| `pip install pkg` (bare, installed) | "Requirement already satisfied" — **never upgrades** | Same since Phase 0c fidelity gate | Gate enforces the real rule; `-U`/`--upgrade` or explicit spec required to change versions |
| `pip install -U pkg` | Upgrade to newest satisfying | Same | deps-08 teaches |
| Version resolution | Backtracking constraint solver | **Greedy newest-first, no backtracking.** Real pip succeeds where the simulator conflicts (e.g. `flask werkzeug==2.3.8`: real → flask 2.3.3; sim → conflict) | Disclosed in deps-11 instructions + this row. Backtracking scheduled for Phase 8 (v2.0) |
| Version specifiers | `==, >=, <=, >, <, ~=, !=, *` (including `==X.Y.*`, `!=X.Y.*`) | Same — verified and unit-tested in `tests/registry-specifiers.test.ts` (Phase 7b-1) | Registry matcher: registry.ts `matchVersion` |
| Dependency metadata | Live PyPI | Curated registry fixture (tests/fixtures/registry-metadata.json, pypi-json:2026-12-12); PEP 508 marker-conditional deps excluded by policy | registry-parity test enforces fixture drift |
| Hashes | Real PyPI sha256 | `simulatedHash()` deterministic stand-ins | Disclosed in sec-01/02/04 prose |
| `pip uninstall` | Removes named package only; orphans remain | Same (orphan lesson) | Disclosed in pip-04 |
| `conda remove` | Solver often prunes now-unneeded deps | Removes only what you name | Disclosed in conda-05 |
| conda channels | `-c`/`::` channel selection, channel priority, repodata | One channel per command (`-c` or `channel::pkg`), recorded on installed packages and shown in `conda list`; no repodata/priority model | Implemented Phase 5 (conda-08) — see the Breadth (Phase 5) table below |
| `uv sync` | Installs exact lock set; modern uv prunes extraneous packages (semantics changed across versions) | **Exact-sync pruning implemented Phase 2**: extraneous packages are removed and reported ("Removed N extraneous package(s)"). **Caveat:** astral docs were unreachable from this network at implementation time; uv's extraneous-handling default changed across releases — modeled as exact sync per uv's stated design ("exactly synced"). Re-verify against current docs. | Disclosed in uv-11 instructions |
| `uv run` | Executes in project env | Simulated output line | No execution claimed |
| `pipx` / `uv tool` | Isolated venv per tool (~/.local/share/pipx/…) | `tool-<pkg>` env in the same virtual state | Isolation *concept* is the lesson; paths simplified |
| `pip show` Location | Real site-packages path | Simulated path, per the OS picker (v1.13.0): venv `<cwd>/<env>/lib/pythonX.Y/site-packages` (unix) / `<cwd>\<env>\Lib\site-packages` (Windows); conda `~/miniconda3/envs/…` likewise | Added Phase 0d; OS-aware since v1.13.0 — seeds "an env is a directory" |
| `pip list --outdated` | Compares against index | Registry compare — **implemented Phase 1** | `pip list --outdated` prints installed vs `versions[0]` |
| `conda env remove -n` | Removes env; refuses the active one | **Implemented Phase 1** (active-env refusal modeled) | — |
| Indexes / mirrors | `pypi.org/simple`, `-i`, `pip config`, `UV_DEFAULT_INDEX` | `-i`/`--index-url` echoed in the install banner — **implemented Phase 1**; resolution unaffected; `pip config` not modeled | Teaching the command form, not real fetching |
| Network | Real downloads, failures, retries | None simulated | Honesty boundary (roadmap) |
| Env vars | VIRTUAL_ENV/PATH affect tool choice | Not modeled; `activate`/`deactivate` manage state | pip-10 teaches verification instead |
| pip versions / self-upgrade | `python -m pip install -U pip` | pip@registry versions exist; self-upgrade narrated | pip-09 (Phase 1) |
| Windows specifics | `py` launcher, path separators, execution policy | Separator-tolerant activation parsing (unchanged); the OS picker (v1.13.0) renders Windows-style paths when Windows is selected; no launcher model | Fidelity note only |
| Lesson modal steps | — (UI, not tool) | Instructions split into steps per blank-line block; each block is rendered line-by-line, so numbered/bulleted steps appear as vertical lists (issue #3 fix, `tests/lesson-modal.test.ts`). A trailing block merges into the previous step **only** if it starts with `Command:`/`Commands:` (en), `Befehl:`/`Befehle:` (de), or `دستور:`/`دستورها:` (fa) | Level-writing contract: keep briefs to intro + mission + `Commands:`-prefixed trailing note (2 steps), or accept 3 steps. app-smoke asserts pip-01's 2-step structure |

## Known fidelity debts (tracked, not yet paid)

| Debt | Phase | Note |
|---|---|---|
| Resolver backtracking | 8 | scheduled for v2.0; currently deps-11 teaches manual backtracking |
| `uv sync` extraneous pruning | 2 | verify current uv semantics first |
| conda channel model | 5 | until then, no channel-dependent goals |
| `pip install git+…` / direct URLs | 9 | disclose; optional pseudo-package sim |

## Poetry engine (Phase 3a) — simplifications, disclosed in level prose

| Area | Real poetry | Simulated | Disclosure |
|---|---|---|---|
| Project file | `poetry new NAME` creates a subdirectory with pyproject + src layout | pyproject.toml written into the project root (no subdirectory) | p-01 instructions |
| Dependency constraints | pyproject stores caret/range constraints (`^2.3`, `>=2.0,<3`) | pins stored pip-style (`flask==2.3.3`); `PKG@X.Y.Z` syntax normalized to pins | Engine note; constraints vs pins taught in deps series |
| `poetry install` without lock | poetry locks implicitly then installs | resolves from pyproject, writes lock, installs — one step | install output line says so |
| `poetry show --tree` | full recursive tree with version constraints | one-level dependency indent from registry metadata | Engine note |
| Lock shape | poetry.lock TOML with hashes, markers, extras | `{packages: [{name, version}]}` — same shape as uv.lock | compare supports subset checks |
| Env | poetry manages `.venv` (or custom path) | `.venv` kind `venv`; pip freeze/list work on it | design decision 3.2 |
| Mixed state | — | no level mixes poetry + uv project state in one goal | locked decision 3.2 |

## uv consolidation (Phase 3b) — semantics & simplifications

| Area | Real uv | Simulated | Disclosure |
|---|---|---|---|
| `uv sync` (default) | installs the lock; re-locks automatically when pyproject changed | re-locks automatically when the declared graph (runtime + dev) disagrees with the lock — announced in the output banner | uv-13 instructions teach the three modes |
| `uv sync --frozen` | never touch the lockfile; install exactly what is written | same | uv-13 |
| `uv sync --locked` | refuse when the lockfile is outdated | same (stale = re-resolution disagrees) | uv-13 |
| Staleness check | full graph re-resolution | runtime + dev deps re-resolved; version-per-package equality; length equality | Engine note |
| `requires-python` | honored at lock/sync time against the target interpreter | enforced in `uv sync` only (not `uv lock`), against the project env's python | uv-12; gate fires before lock semantics |
| `uv sync --python X` | fetches a managed CPython if missing | env python switched + "Downloading CPython" banner (simulated) | uv-12 |
| `uv tool install` | isolated env per tool (`~/.local/share/uv/tools`) | `tool-<pkg>` venv, named package only (pipx parity — deps not installed) | adv-09; matches the pipx simulation |
| `uvx` / `uv tool run` | ephemeral/installed tool execution | simulated output line only | Engine note |
| `uv tool upgrade/uninstall` | exist | refused with an honest "not simulated" message | Engine note |
| Dev groups (`uv add --dev`) | `[dependency-groups]` in pyproject; lock includes dev | `devDependencies` slot; lock includes dev packages; `uv sync` default installs them | uv-14 |
| `uv sync --no-dev` | install runtime graph only, prune dev-only packages | same, via exact prune to the re-resolved runtime set | uv-14 |

## Security layer 2 (Phase 4) — simplifications & design deviations

| Area | Real tooling | Simulated | Disclosure |
|---|---|---|---|
| `pip index versions` | experimental pip command, live index | registry versions + INSTALLED/LATEST | sec-05 instructions ("the habit is the lesson") |
| `pip-audit` | separate tool, live advisory DB (PyPI/GHSA) | 5 verified requests advisories (fixture + parity test); findings make the command FAIL (red gate, like broken `pip check`) | sec-06; fixture provenance in `tests/fixtures/advisories.json` |
| Fix availability | pip-audit reports the patched version from PyPI | `fixed` version marked "(not in index)" when absent from the simulated registry | sec-06 teaches "latest ≠ patched" (tracked for Phase 7b full green-cycle upgrade) |
| Advisory DB scope | every ecosystem package | requests only (the course's audit subject); extend via fixture + ADVISORIES together | Engine note |
| Attestations | sigstore verification of real artifacts | `files.attestations` ledger; digest = `simulatedHash` stand-in; `--require-attestations` refuses the whole transaction on a missing/mismatched record | sec-07; flag name/model simplified — scheduled for Phase 7b alignment with real CLI |
| `--extra-index-url` | merges indexes, real resolution | URL spliced out of requirements + dependency-confusion warning; no index merging | sec-05 narrative |

**Design deviation (sec-06):** the roadmap originally sketched "audit → upgrade → clean".
The registry ceiling is requests 2.32.3, while CVE-2024-47081 needs 2.32.4 and
CVE-2026-25645 needs 2.33.0 — so no upgrade available in the simulator currently reaches
a clean audit. Phase 7b will add 2.32.4/2.33.0 and update affected tests so learners
complete a full red → upgrade → clean remediation cycle.

## Breadth (Phase 5) — simplifications & deferrals

| Area | Real tooling | Simulated | Disclosure |
|---|---|---|---|
| `uv python list/install` | real managed-interpreter shelf (downloads CPython builds) | fixed shelf (3.9–3.13), install = output only; uv auto-download on `uv venv --python` is the real behavior and already modeled | uv-15 instructions |
| conda channels | per-package channel tracking, full repodata, channel priority | ONE channel per command (`-c` or `channel::pkg`), recorded on installed packages; `conda list` shows it; no repodata/priority | conda-08 instructions |
| `-c` flag collision | conda: channel; pip: constraints file | parser maps both short `-c` to one flag; each tool reads it its own way (conda install reads it as channel; pip install as constraints) | Engine note |
| `--system-site-packages` | venv sees system site-packages via PATH | flag recorded on the env + goal-checkable; PATH visibility itself not modeled yet | pip-11 instructions |
| pdm/pipenv | modern PDM (2.x+) defaults to `.venv` (PEP 582 was rejected in 2023 and is opt-in only) | DEFERRED on scope/market priority — `uv` and `poetry` already cover modern PEP 621 lockfile workflows; PDM planned for Phase 9 | J6 stays 🟡 until Phase 9 |
| uv workspaces | `[tool.uv.workspace]` monorepos | **Implemented** — core engine (member registration, topological order, cycle detection, TOML render) + CLI simulation (`uv workspace init`, `uv sync --package`); see the Extended Lab engines table below | ws-01 instructions |
| `pip install git+…` | direct references | disclose-only (planned for Phase 9) | — |

## Extended Lab engines (v1.16.0–v1.17.0) — CLI simulation simplifications

Session-scoped simulators behind the Extended Lab command router; none of them
touch real environments, and every simplification is disclosed in the level
prose that uses it.

| Area | Real tooling | Simulated | Disclosure |
|---|---|---|---|
| `uv workspace init` / `uv sync --package` | multi-package resolution against PyPI with one shared `uv.lock` per `[tool.uv.workspace]` | session state only: members are directory paths (matched case-insensitively), no package resolution or lockfile parsing; the shared `uv.lock` is narrated, not modeled | ws-01 instructions — "one lock for all members" is the lesson |
| `pip-compile` / `pip-sync` | live PyPI resolution, real wheel hashes, env-wide exact sync | curated pin catalog with static sha256 stand-ins; `# via` provenance from the fixture dependency graph; `pip-sync` prunes one fixed orphan package | piptools-01 instructions |
| `pip download` / `pip install --no-index` | real wheel fetching from an index into a wheelhouse | session wheelhouse keyed by destination dir; offline install resolves only against staged entries; `--only-binary` gates sdist-only fixtures | offline-01 instructions |
| `uv build` / `twine check` / `uv publish` | real sdist+wheel build, metadata validation, index upload | PEP 621 validation + deterministic artifact names; OIDC vs token guidance is narrative | build-01/build-02 instructions |

## Extended Lab engines (v1.18.0) — CLI simulation simplifications

Continuation of the table above: the P2.3–P3 engines. Same rules — session
state only, no real environments, simplifications disclosed in the level prose.

| Area | Real tooling | Simulated | Disclosure |
|---|---|---|---|
| `uv add --group` / `uv sync --group` (PEP 735) | writes `[dependency-groups]` to pyproject.toml, locks and installs per group | session map of group → package names; TOML render is illustrative; sync installs "base + group" narratively | pep735-01 instructions — the groups-vs-extras separation is the lesson |
| `uv init/add/run --script` (PEP 723) | inline `# /// script` metadata + ephemeral isolated env | session map of filename → deps; `# /// script` block rendered for teaching; run = narrated ephemeral env + exit code 0 | pep723-01 instructions |
| `layout check --src\|--flat` | no real tool — layout guidance from packaging docs | pure explanatory audit; verdicts reflect the src/-vs-flat shadowing tradeoff | layout-01 instructions |
| `script add <cli> <module:func>` | `[project.scripts]` in pyproject.toml + console-script shims | session map rendered as TOML; `uv run <cli>` is a simulated one-line execution | layout-01 instructions |
| `policy check --library/--app`, `policy binary-only` | pip/uv resolution + real index wheel availability | curated `WHEEL_SHIPPING` set (unknown packages have no verified wheel); findings are rule-based on specifiers/lockfile presence | policy-01 instructions |
| `uv export --format pylock.toml` / `pylock verify` (PEP 751) | real resolver output with real digests | static catalog (versions + sha256 stand-ins shared with pip-tools/pylock); document shape follows PEP 751's example layout | pylock-01 instructions |
| `sbom generate --format cyclonedx` | real SBOM tooling over the resolved graph | CycloneDX 1.5 shape with the same catalog stand-ins; PURLs are normalized `pkg:pypi/<name>@<version>` | sbom-01 instructions |
