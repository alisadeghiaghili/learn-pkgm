# LearnPkgM — Enrichment Roadmap (v2.1, second critical pass)

> **STATUS: COMPLETE (2026-12-14).** Phases 0–6 + 5b shipped (v1.4.0 →
> v1.11.0): 74 levels, 433+ tests, job-story coverage 🟢 9 / 🟡 1 / 🔴 0.
> The single remaining 🟡 (J6) is the deliberately deferred pdm track —
> see the deferral rationale in `docs/ENGINE-FIDELITY.md`. Reopen only on
> real user demand.

**Baseline (2026-12-14):** 40 levels · 7 series · fa/de/en with parity tests · 217 tests green ·
topic-based coverage: 🟢 41 / 🟡 6 / 🔴 8 of 55 → weighted 80.0%.

**Status (2026-12-14, post-Phase 5):** all planned phases (0–6) shipped — 73 levels · 9 series ·
430 tests green. The job-story table below is the planning-time snapshot; live per-story status lives in
PKG-SYLLABUS-COVERAGE.md and the graduation contract in GRADUATE-CHECKLIST.md.

**Goal:** a learner who finishes this app understands package & environment management from zero
to a hundred and uses it in the real world. Every plan decision is re-audited against that bar.

---

## What the second critical pass (v2 → v2.1) found

| # | Finding | Severity | Fix |
|---|---------|----------|-----|
| D1 | **Phase overload.** Phase 0 packed docs + 2 parser changes + the riskiest engine change (upgrade gate) + prose edits to 3 shipped levels into "1 session". Phase 3 packed 11 levels + 4 engine features into "2–3 sessions" — that is 3–5 sessions of entangled work (requires-python touches lock/sync, which Phase 2 also changes). | High | Phase 0 split into 0a/0b/0c by risk class. Phase 3 split into 3a (poetry) and 3b (uv consolidation). |
| D2 | **Phase 1 arithmetic + hidden engine work.** Header said "6 levels", lists 7; and three engine micro-adds (`--outdated`, `conda env remove`, index echo) contradicted the "no engine work" selling point. | Low | Count fixed; Phase 1 honestly labeled "3 engine micro-adds, each with its own test". |
| D3 | **Resolver fidelity hole (missed by both v1 and v2).** The simulator's resolver is greedy newest-first with no backtracking; real pip backtracks. Verified against the registry: `pip install flask werkzeug==2.3.8` — real pip succeeds with flask **2.3.3** (its `werkzeug>=2.3.7` is satisfied by 2.3.8); the simulator reports a conflict. Teaching the simulator's failure as "the answer" would train the wrong mental model. | High | New level `deps-11 "When the resolver gives up"` (d4): the learner reads the conflict and solves it manually (`pip install flask==2.3.3 werkzeug==2.3.8`) — teaching real backtracking *by hand*, which is what the algorithm does. Plus a mandatory disclosure in ENGINE-FIDELITY: "our resolver does not backtrack; real pip would have found flask 2.3.3 here". Backtracking itself stays out of scope (cost) — disclosed, not hidden. |
| D4 | **Dev vs prod dependencies missing.** `uv add --dev`, poetry `group.dev`, "pytest never ships to prod" — core real-world knowledge, absent from J3/J6. | High | Phase 3b: engine dev-group support (pyproject `devDependencies`; `uv add --dev`) + level `uv-14 "Dev deps stay out of prod"` (d3). |
| D5 | **"Which python/pip am I?" drill missing.** The classic day-one bug is installing into the wrong interpreter; the course teaches env *switching* but never env *verification*. | Medium | Phase 2: engine prints a simulated `sys.executable`/env path for `python -c …`; level `pip-10 "Which env am I in?"` (d2, history asserts). |
| D6 | **`uv pip compile` bridge missing** — the real-world path for requirements.txt-centric teams moving to uv. | Low | Phase 3b optional: `uv pip compile requirements.in → requirements.txt` (resolve + write file). |
| D7 | **Local-path / git references undisclosed.** `pip install .` is covered (Phase 2) but `pip install git+https://…` / direct wheel URLs are neither simulated nor disclosed. | Low | Phase 5: disclose in ENGINE-FIDELITY; optional pseudo-package simulation. |
| D8 | **v2 never said what the course will STILL not cover** after all phases — "zero to a hundred" must not become a false promise. | Method | New honesty-boundary section below. |
| D9 | **Graduation undefined.** | Method | Defined: all 10 job stories 🟢 at expected depth + Phase 6 capstone levels replayed green. |
| D10 | **Activation canonical form ambiguous.** v2 said "teach real forms, keep the shortcut" without saying what reference *solutions* use. | Method | Decision locked: engine accepts every form (`activate X`, `source X/bin/activate`, `X\Scripts\activate[.bat/.ps1]`); instructions teach the three real per-OS forms; reference solutions use the real form (`source .venv/bin/activate` canonical, Windows variant noted). No level's solution may contain the fiction again. |

Smaller corrections folded in: adv-09/10/11 land out of numeric order across phases (IDs follow
insertion, not chronology — noted, no action); Phase 1's pip-08/pip-09 remain audience-specific
and habit-level respectively.

---

## خلاصه اجرایی (فارسی)

دور دوم نقادانه روی خودِ v2 انجام شد. مهم‌ترین یافته‌ها:

1. **شکاف وفاداری resolver (نه در v1، نه v2 دیده شده بود):** موتور بدون backtracking کار
   می‌کند؛ pip واقعی با `flask werkzeug==2.3.8` موفق می‌شود (flask 2.3.3 را برمی‌گزیند) ولی
   شبیه‌ساز خطا می‌دهد. level `deps-11` این را به فرصت آموزشی تبدیل می‌کند: «وقتی resolver
   تسلیم شد، خودت حل کن» + افشای اجباری در سند وفاداری.
2. **dev در برابر prod dependencies غایب بود** (`uv add --dev`، گروه‌های poetry) — دانش روزمره‌ی
   واقعی. → فاز ۳b.
3. **«کدام python فعال است؟» تمرین نمی‌شود** — کلاسیک‌ترین باگ روز اول. → فاز ۲ (pip-10).
4. **فازهای ۰ و ۳ بیش از حد فشرده بودند** — شکسته شدند به ۰a/0b/0c و ۳a/۳b بر اساس ریسک.
5. **تصمیم‌ها قفل شدند:** فرم واقعی activation در راه‌حل‌ها؛ مهاجرت registry برای ۲.۳۲.۴ =
   خیر (پیش‌فرض)؛ تعریف «فارغ‌التحصیلی» صریح شد.
6. **مرز صداقت اضافه شد:** حتی بعد از همه‌ی فازها، این اپ شبکه‌ی واقعی، اینفرایست registry
   خصوصی، و خراش‌های پلتفرمی واقعی را نمی‌دهد — صریح نوشته شد تا «صفر تا صد» وعده‌ی الکی نباشد.

## Graduation job stories — current state

| # | Story | Current | Blocking gaps → phase |
|---|-------|---------|------------------------|
| J1 | Bootstrap any new project | 🟡 | python-version depth → 3b |
| J2 | Install / pin / upgrade / downgrade | 🟢→🟢 | deps-10 → 1 |
| J3 | Read & write all artifact formats | 🟡 | poetry.lock → 3a; dev groups → 3b |
| J4 | Diagnose & repair broken/drifted env | 🟢 | backtracking honesty → 2 (deps-11) |
| J5 | Reproduce on fresh machine / CI | 🟡 | `--frozen/--locked` → 3b |
| J6 | Choose the right tool per job | 🟡 | `uv tool`/uvx → 3b; pdm → 5 |
| J7 | Keep envs healthy | 🔴→🟡 | orphan prune → 2; upkeep/outdated → 1 |
| J8 | Manage Python versions | 🟡 | requires-python → 3b |
| J9 | Supply-chain safety | 🟡 | audit/attestation/confusion → 4 |
| J10 | Migrate legacy → modern stack | 🔴 | x-04 → 3b |

## Revised phases (risk-split)

### Phase 0 — Foundations & truth *(1.5–2 sessions; split by risk)*
- **0a docs only (zero risk):** `docs/PKG-SYLLABUS-COVERAGE.md` (job-story-first, 10 stories →
  topics → levels, per-story metrics) · `docs/ENGINE-FIDELITY.md` + standing disclosure rule.
- **0b parser (isolated, test-first):** `python -m pip …` routing · real activation forms
  accepted (`source X/bin/activate`, `X\Scripts\activate`, `.bat`, `.ps1`) · parse + engine tests.
  Prose of pip-01/pip-06/adv-06 updated to real per-OS forms; their solutions switch to the real
  canonical form (decision D10) — replay must stay green.
- **0c fidelity gate (riskiest, lands alone):** bare `pip install pkg` over an installed different
  version → "Requirement already satisfied", no state change; in-place change requires
  `-U`/`--upgrade` or an explicit pin. Audit all 40 levels for implicit-upgrade reliance FIRST
  (deps-06/x-01/x-02/adv-06 suspects; deps-08 already uses `--upgrade`). Engine tests both
  branches before landing.
- 0d (bundled with 0c, trivial): `pip show` gains a `Location:` line → seeds "an env is a
  directory".

### Phase 1 — Habits & introspection *(1 session; 7 levels × 3 langs + 3 engine micro-adds)*
Engine micro-adds (each with its own test, listed honestly): `pip list --outdated` (registry
compare) · `conda env remove -n` · index-URL echo for `-i`.
- deps-10 downgrade drill (d3) · uv-07 `uv run` (d2) · uv-08 `uv pip freeze` (d3) ·
  conda-07 inventory + env remove (d2) · adv-08 pipx housekeeping (d3) ·
  pip-08 "The mirror" `-i` (d3, audience-specific) · pip-09 "Upkeep" `--outdated` +
  `python -m pip install -U pip` (d3).

### Phase 2 — Hygiene, build & mental models *(1.5–2 sessions; engine + 5 levels)*
- Engine: `uv sync` prunes extraneous (verify current uv semantics at implementation, then pin in
  ENGINE-FIDELITY) · `pip install .` non-editable · `editable` honored in compareGoal ·
  `python -c` prints simulated executable path.
- uv-11 "Prune the orphans" (d4, cross-links adv-06 rebuild-vs-prune) ·
  deps-11 "When the resolver gives up" (d4, D3 — conflict → manual backtracking) ·
  pip-10 "Which env am I in?" (d2, D5) ·
  adv-10 "Build your package" (d4) · adv-11 "Editable vs regular" (d4, goal checks `editable`).
- Wheel-vs-sdist narrative only if scope stays cheap; else Phase 5.

### Phase 3a — Poetry track *(2–3 sessions; engine + 7 levels)*
- Engine: `execPoetry` (`poetry new/init/add/install/lock/remove/show`) reusing
  `resolve()`/`applyResolved`; `poetryLock` file slot. Locked decision: poetry reuses
  `pyprojectToml`; no level mixes poetry+uv project state in one goal.
- p-01..p-06 (d1–d3) · x-03 "poetry.lock vs freeze" (d5).

### Phase 3b — uv consolidation *(1.5–2 sessions; engine + 5 levels)*
- Engine: `uv tool install/list` (+`uvx` narrative) reusing the pipx isolated-env shape ·
  `uv sync --frozen/--locked` · `requires-python` honored in lock/sync · dev-dependency groups
  (`uv add --dev`, pyproject `devDependencies`) · optional `uv pip compile`.
- x-04 "Migrate the legacy project" (d5, J10) · adv-09 "pipx vs uv tool" (d4) ·
  uv-12 "The 3.9 server" requires-python (d4) · uv-13 "CI idiom" `--frozen` replay (d4) ·
  uv-14 "Dev deps stay out of prod" (d3, D4).

### Phase 4 — Security & supply chain layer 2 *(~2 sessions; engine + fixture + 3 levels)*
- Engine: `pip index versions` · `pip-audit` shell tool · attestation minimal model ·
  `--extra-index-url` warning line.
- Fixture `tests/fixtures/advisories.json` — verified 2026-12-14 via GitHub Advisories API:
  requests < 2.32.0 → CVE-2024-35195 (GHSA-9wx4-h78v-vm56) ·
  requests < 2.32.4 → CVE-2024-47081 (GHSA-9hjg-9r4m-mvj7) ·
  requests < 2.33.0 → CVE-2026-25645 (GHSA-gc5v-m9x4-r6x2).
  Level flow: 2.31.0 flagged → upgrade → 2.32.3 clears CVE-2024-35195 → instructions teach
  "re-audit after upgrading" (2.32.3 is still < 2.32.4). Registry 2.32.4: **no churn** (locked
  decision; would rewrite deps-08/uv-06 resolve-to-latest goals).
- sec-05 `pip index versions` (d3) · sec-06 pip-audit upgrade cycle (d4) ·
  sec-07 attestation verify/tamper (d5).

### Phase 5 — Breadth *(deferred, optional, one item per session)*
conda channels honest simulation + mamba note · pdm mini-track · Jupyter `ipykernel install`
(data-audience differentiator) · uv workspaces · `--system-site-packages`/`--pre`/yanked ·
wheel-vs-sdist if slipped · git+URL disclosure/optional simulation (D7).

### Phase 6 — Graduation *(1 session)*
Three mega-levels exercising whole stories end-to-end (fresh-machine CI from lock + prune +
audit + migrate) · public "graduate checklist" page mirroring the job stories · final coverage
re-audit. **Graduation defined (D9):** all 10 stories 🟢 at expected depth AND capstone replays green.

## Cross-cutting quality gates (every phase, non-negotiable)

1. Solve-replay green per new level — never assume.
2. goal-quality: empty start unsolved; every proper prefix unsolved.
3. fa + de copies non-empty; parity test green; commands never translated; fa/de prose checked
   for naturalness (translationese is a defect).
4. registry-parity: no package@version without a fixture entry with `source`.
5. Advisory facts verified via API at implementation time — never from memory.
6. Every simulated simplification disclosed in the level prose + logged in ENGINE-FIDELITY.
7. Engine behavior changes ship with new engine tests in the same phase.
8. typecheck + build + app-smoke green; coverage doc updated in-phase (re-audited, never copied).
9. Bilingual report to owner after each phase (course-audit format).

## Sequencing, effort, risk

| Order | Phase | Effort | Topic-weighted after | Main risk |
|---|---|---|---|---|
| 1 | 0a docs | 0.5 session | — | none (docs) |
| 2 | 0b parser | 0.5 session | ~81% | prose edits to 3 shipped levels; replay gate |
| 3 | 0c+0d fidelity | 0.5–1 session | ~82% | gate breaks implicit-upgrade levels → audit first |
| 4 | 1 habits | 1 session | ~85–86% | low; 3 micro-adds need tests |
| 5 | 2 hygiene/models | 1.5–2 sessions | ~88% | prune semantics across uv versions → verify+pin |
| 6 | 3a poetry | 2–3 sessions | ~90% | file-model collision (mitigated: decision locked) |
| 7 | 3b uv consolidation | 1.5–2 sessions | ~91% | dev-groups touch pyproject type |
| 8 | 4 security L2 | ~2 sessions | ~93% | advisories must stay verified |
| 9 | 5 breadth | open | ~95%+ | scope creep — one item per session |
| 10 | 6 graduation | 1 session | final | capstones must replay before publish |

Total: ≈ 10–14 focused sessions.

## Honesty boundary — what this course will STILL not teach (even after Phase 6)

Stated so "zero to a hundred" stays honest:

- **Real network failure modes** — timeouts, partial downloads, registry outages, retries.
- **Private registry infrastructure** — devpi/Nexus/Artifactory, auth, enterprise proxies.
- **Platform scar tissue** — OS-specific activation quirks beyond the taught three forms,
  wheel ABI/platform tags, musl vs glibc, Windows `py` launcher edge cases.
- **Publishing** — twine/build/upload/PyPI trust (deliberate scope boundary; candidate for a
  future separate course).
- **Resolver backtracking** — taught *by hand* (deps-11) but not simulated in the engine.
- **Concurrent/multi-user environments**, lockfile merge conflicts at team scale.

A simulator gets a learner to ~90% of daily work fluently; the last 10% is real-environment scar
tissue. The graduate checklist should say this out loud — trust is the product.

## Scope boundary (declared)

This course covers *consuming* packages and managing project environments. Out of scope:
publishing, Docker, CI systems themselves, monorepo orchestration (workspaces only as optional
Phase 5 exposure).
