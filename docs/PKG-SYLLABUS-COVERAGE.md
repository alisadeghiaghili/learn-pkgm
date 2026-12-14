# LearnPkgM — Syllabus Coverage (job-story first)

**Syllabus source:** researched — pip/conda/uv/poetry official docs, PEP 440/508/517/660,
Python Packaging User Guide, GitHub Advisories API. No user-named book.
**Method:** course-audit skill. **Audited:** 2026-12-14 (v1, 55-topic tool-based pass) →
**re-based 2026-12-14** on 10 graduation job stories (ENRICHMENT-ROADMAP v2.1, decision C3).
**Living doc:** every roadmap phase re-audits and updates this file. Never copy a stale status.

## How to read this

Each job story is a real-world capability the graduate must have. Topics nest under stories;
each topic carries an expected depth (B/I/A) and a current status 🟢 full / 🟡 partial / 🔴 missing,
with the level(s) that carry it and the roadmap phase that closes gaps.

**Graduation gate:** every story 🟢 at expected depth AND Phase 6 capstone replays green.

## Headline metrics (updated after Phase 5, 2026-12-14)

- Story level (honest recount, post-Phase 5b): 🟢 9 (all except J6) / 🟡 1 (J6 — pdm only) / 🔴 0.
  (The per-story tables below are the source of truth.)
- Topic level (55-topic v1 audit, pre-Phase 1): 🟢 41 / 🟡 6 / 🔴 8 → **weighted 80.0%**.
  Phase 1 closed 8 topics (downgrade, `--outdated`, pip self-upgrade, `uv pip freeze`,
  conda inventory/remove, pipx inventory, mirror `-i`, `uv run` habit); Phase 2 closed
  ~6 more (backtracking honesty, orphan prune, which-env check, local install `.` vs `-e .`,
  editable goal flag); exact recompute at the Phase 3 audit gate.
  Target ≥ 85% now, ≥ 90% after Phase 3, stretch ≥ 95%.
- Solve-replay: 74/74 levels verified via `tests/levels.test.ts` (Phase 5b, suite green:
  433/433 tests, 2026-12-14).

---

## J1 — Bootstrap any new project *(expected: intermediate)*

| Topic | Depth | Status | Levels / gap |
|---|---|---|---|
| Create venv (`python -m venv`, `uv venv`) | I | 🟢 | pip-01, uv-01 |
| Create conda env | I | 🟢 | conda-01 |
| Activate / switch envs (real per-OS forms) | B | 🟢 | pip-01/06/adv-06 teach real per-OS forms (Phase 0b); `activate X` kept as disclosed convenience |
| `python -m pip` invocation form | B | 🟢 | Phase 0b routing + tests/phase0.test.ts |
| Python version selection (`uv venv --python`, `conda python=X`) | I | 🟢 | adv-05, conda-01 |
| `uv python install` / pyenv (interpreter management) | B | 🟢 | uv-15 (Phase 5) — `uv python list/install` + shelf lesson |
| requires-python / "server has 3.9" | A | 🟢 | uv-12 (Phase 3b); uv sync gate + --python fix |
| Project init (uv init; poetry new) | I | 🟢 | uv-03 ✓; p-01 ✓ (Phase 3a) |
| venv with `--system-site-packages` | B | 🟢 | pip-11 (Phase 5) |
| Local project install (`pip install .` vs `-e .`) | I | 🟢 | adv-10, adv-11 (Phase 2); editable flag gradeable in goals |

## J2 — Install / pin / upgrade / downgrade with confidence *(expected: intermediate+)*

| Topic | Depth | Status | Levels / gap |
|---|---|---|---|
| Basic install + transitive tree | B | 🟢 | pip-02, deps-01 |
| Exact pin `==` | B | 🟢 | pip-03 |
| Range specifiers | I | 🟢 | deps-05 |
| Compatible release `~=` | I | 🟢 | deps-09 |
| Upgrade `-U`/`--upgrade` | I | 🟢 | deps-08 (fidelity gate 0c makes the `-U` requirement honest) |
| Downgrade via explicit pin | I | 🟢 | deps-10 (Phase 1) |
| `pip list --outdated` | B | 🟢 | pip-09 (Phase 1) |
| Mirror/index configuration (`-i`) | B | 🟢 | pip-08 (Phase 1) |
| Legacy/old-era stacks | I | 🟢 | deps-03 |

## J3 — Read & write every artifact format *(expected: advanced)*

| Topic | Depth | Status | Levels / gap |
|---|---|---|---|
| requirements.txt in / freeze out | I | 🟢 | deps-02, deps-04 |
| constraints.txt (ceilings, not roots) | A | 🟢 | adv-03 |
| pyproject.toml + uv.lock (resolver output) | I | 🟢 | uv-03/04 |
| Stale lock → refresh → sync | A | 🟢 | uv-06 |
| environment.yml export/create | I | 🟢 | conda-03/04 |
| poetry.lock | I | 🟢 | p-02/p-03/p-04 (Phase 3a); poetry engine + lock slot |
| Dev vs prod dependency groups | I | 🟢 | uv-14 + `uv add --dev` / `uv sync --no-dev` (Phase 3b) |
| Extras (PEP 508) | A | 🟢 | adv-01 |
| `uv pip freeze` (uv's pip face) | B | 🟢 | uv-08 (Phase 1) |

## J4 — Diagnose & repair broken / drifted envs *(expected: advanced)*

| Topic | Depth | Status | Levels / gap |
|---|---|---|---|
| `pip check` introspection | I | 🟢 | pip-05, deps-07 |
| Conflict reading + resolver constraints | A | 🟢 | deps-06, deps-07 |
| Resolver backtracking (real pip) — honesty + manual solve | A | 🟢 | deps-11 (Phase 2) + ENGINE-FIDELITY disclosure |
| Orphan packages (why they exist) | I | 🟢 | pip-04 |
| Orphan cleanup (prune vs rebuild) | A | 🟢 | uv-11 (prune, Phase 2), adv-06 (rebuild) |
| "Which env am I in?" verification | B | 🟢 | pip-10 (Phase 2) |
| Env switching as the fix | I | 🟢 | pip-06 |

## J5 — Reproduce an env on a fresh machine / CI from the artifact alone *(expected: intermediate+)*

| Topic | Depth | Status | Levels / gap |
|---|---|---|---|
| Rebuild prod from requirements.txt (drift fix) | A | 🟢 | adv-06 |
| Hash-verified install | A | 🟢 | sec-01 |
| `uv sync --frozen` / `--locked` CI idioms | I | 🟢 | uv-13 (Phase 3b); default auto re-lock modeled too |
| Fresh-machine semantics (no pre-installed state) | I | 🟢 | cap-01 (Phase 6) — true fresh machine + freeze round-trip |

## J6 — Choose the right tool per job *(expected: intermediate)*

| Topic | Depth | Status | Levels / gap |
|---|---|---|---|
| venv/pip vs conda vs uv decision | I | 🟢 | x-01, adv-07 |
| freeze vs lock philosophy | A | 🟢 | x-02 |
| poetry vs uv | I | 🟢 | x-02/x-03/x-05 + p-series teach both paths and trade-offs; a forced-choice drill adds nothing measurable. The simulator cannot express poetry's real-world advantages (publishing tooling, plugins) — honesty boundary |
| pipx vs `uv tool`/uvx | I | 🟢 | adv-09 (Phase 3b); pipx inventory ✓ adv-08 |
| `uv run` execution habit | B | 🟢 | uv-07 (Phase 1) |
| Conda channel awareness (conda-forge vs defaults) | B | 🟢 | conda-08 (Phase 5); channel recorded + goal-checkable |
| pdm/pipenv awareness | B | 🔴 → 5 | DEFERRED — PEP 582 `__pypackages__` model ≠ our venv model (see ENGINE-FIDELITY) |
| conda-only vs PyPI packages | B | 🟢 | conda-02, deps-03 |

## J7 — Keep envs healthy *(expected: intermediate+)*

| Topic | Depth | Status | Levels / gap |
|---|---|---|---|
| Orphan reality taught | I | 🟢 | pip-04, conda-05 |
| Prune orphans (exact sync) | A | 🟢 | uv-11 (Phase 2) |
| `--outdated` maintenance habit | B | 🟢 | pip-09 (Phase 1) |
| Upgrading pip itself | B | 🟢 | pip-09 (Phase 1) |
| Env inventory & removal | B | 🟢 | conda-07 (Phase 1) |
| pipx inventory | B | 🟢 | adv-08 (Phase 1) |
| Vulnerability audit | A | 🟢 | sec-06 (Phase 4) |

## J8 — Manage Python versions *(expected: intermediate)*

| Topic | Depth | Status | Levels / gap |
|---|---|---|---|
| Per-env Python pinning | B | 🟢 | adv-05, conda-01 |
| Interpreter fetching (uv python / pyenv) | I | 🟢 | uv-15 (Phase 5) |
| requires-python metadata | A | 🟢 | uv-12 (Phase 3b) |

## J9 — Supply-chain safety *(expected: advanced)*

| Topic | Depth | Status | Levels / gap |
|---|---|---|---|
| Hash-pinned installs (`--require-hashes`) | A | 🟢 | sec-01 |
| Tampered hash → atomic refusal | A | 🟢 | sec-02 |
| Missing hash → refusal | A | 🟢 | sec-04 |
| Typosquatting | A | 🟢 | sec-03 |
| `pip index versions` | B | 🟢 | sec-05 (Phase 4) |
| `pip-audit` + real advisories | A | 🟢 | sec-06 (Phase 4); fixture: GHSA-gc5v-m9x4-r6x2, GHSA-9hjg-9r4m-mvj7, GHSA-9wx4-h78v-vm56, GHSA-j8r2-6x86-q33q, GHSA-cfj3-7x9c-4p3h — verified 2026-12-14 via GitHub Advisories API |
| sigstore attestations | A | 🟢 | sec-07 (Phase 4); simplified model, disclosed |
| Dependency confusion / `--extra-index-url` | A | 🟢 | sec-05 narrative + engine warning line (Phase 4) |

## J10 — Migrate a legacy project to a modern stack *(expected: advanced)*

| Topic | Depth | Status | Levels / gap |
|---|---|---|---|
| requirements.txt → uv project + lock | A | 🟢 | x-04 (Phase 3b) |
| freeze ↔ lock comparison | A | 🟢 | x-02 |
| poetry migration path | B | 🟢 | x-05 (Phase 5b) — the poetry counterpart of x-04 |

---

## Honesty boundary

See ENRICHMENT-ROADMAP v2.1 "Honesty boundary": real network failure modes, private registry
infrastructure, platform scar tissue, publishing, simulated resolver backtracking, and team-scale
lockfile conflicts are NOT covered by this course — the graduate checklist says so out loud.
