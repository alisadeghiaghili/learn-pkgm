# LearnPkgM — Enrichment Roadmap

**Baseline (2026-12-14):** 40 levels · 7 series · fa/de/en with parity tests · 217 tests green ·
coverage: 🟢 41 / 🟡 6 / 🔴 8 of 55 canonical topics → **weighted 80.0%** (target ≥ 85%, stretch ≥ 90%).
Syllabus source: researched standard pkg-mgmt curriculum (pip/conda/uv docs, PEP 440/508/517,
Python Packaging User Guide). Full topic list lands with Phase 0.1 in
`docs/PKG-SYLLABUS-COVERAGE.md` (mirrors the learn-git precedent).

**Target:** zero 🔴 on must-have topics, weighted ≥ 90%, every topic at expected stage depth,
and the interactive niche stays uniquely ours (no level-based pip/conda/uv course exists on GitHub —
see audit report; closest competitors are docs-style: amir-jafari/uv, fmind/mlops-coding-course).

---

## خلاصه اجرایی (فارسی)

نقشه‌ی غنی‌سازی در ۶ فاز است، از ارزان به پرهزینه:

- **فاز ۰ — زیرساخت:** سند syllabus coverage، مسیر `python -m pip` در parser، و گیت وفاداری
  (بدون `-U` ارتقا اتفاق نمی‌افتد، مثل pip واقعی). یک نشست.
- **فاز ۱ — ۵ level جدید بدون تغییر موتور:** downgrade، `uv run`، `uv pip freeze`،
  سرشماری conda، نظافت pipx. با این فاز به هدف ۸۵٪ می‌رسیم (~۸۵.۵٪).
- **فاز ۲ — لایه‌ی build:** `pip install .` غیر-editable، مقایسه‌ی editable/regular،
  روایت wheel vs sdist.
- **فاز ۳ — ترک poetry (بزرگ‌ترین جهش):** موتور ابزار چهارم + ۶ level
  (init/add/lock/install/remove/show + مقایسه‌ی poetry.lock با freeze).
- **فاز ۴ — لایه‌ی امنیتی ۲:** `pip index versions`، `pip-audit` با advisory واقعی (GHSA)،
  sigstore attestations.
- **فاز ۵ — گسترش اکوسیستم (اختیاری):** conda channels واقعی، ترک pdm، uv workspaces،
  `--system-site-packages`، نسخه‌های yanked/pre.

هر فاز با همان دروازه‌های کیفیت تمام می‌شود: replay سبز برای هر level، goal-quality
(start/prefix حل نکنند)، کپی fa+de، parity تست‌ها، typecheck و build.

---

## Phase 0 — Foundations & fidelity *(no new levels; 1 session)*

| # | Task | Files | Detail |
|---|------|-------|--------|
| 0.1 | Coverage doc | `docs/PKG-SYLLABUS-COVERAGE.md` | The canonical 55-topic checklist, per-topic 🟢/🟡/🔴 + expected stage + reached stage, headline metrics, source citation. Re-audited each phase. |
| 0.2 | Route `python -m pip …` | `src/commands/parse.ts` (`parsePython`) | Today only `-m venv` is special-cased; `python -m pip install x` silently no-ops. Map to tool=pip with the remainder re-parsed. Add parse tests + one engine test proving state mutation. |
| 0.3 | Upgrade fidelity gate | `src/core/exec.ts` (`installInto`/`resolve` wiring) | Bare `pip install pkg` on an installed *different* version must print "Requirement already satisfied" and change nothing (real pip behavior). In-place change requires `-U`/`--upgrade` or an explicit version pin. **Audit all 40 existing levels for implicit-upgrade reliance before landing** (deps-06 step 2, x-01/x-02, adv-06 are the suspects; deps-08 already uses `--upgrade`). New engine tests for both branches. |
| 0.4 | Teach the gate | — | Optional micro-level `pip-07 "already satisfied"` (d2, par 1): assert the no-op message via history + unchanged state. Only if 0.3 lands clean. |

**Acceptance:** suite green, typecheck, build; coverage doc committed; no existing level regressed.

## Phase 1 — Level batch 2 *(no engine work; 5 levels × 3 languages)*

| id | series | d | par | Concept | Goal sketch |
|----|--------|---|-----|---------|-------------|
| deps-10 | pip-deps | 3 | 1 | **Downgrade drill** — `pip install requests==2.31.0` over 2.32.3; same resolver mechanism as upgrade, in-place replace | requests@2.31.0 requested |
| uv-07 | uv | 2 | 2 | **uv run** — `uv run pytest` inside the uv env (simulated execution) | pytest installed + history assert `uv run pytest` |
| uv-08 | uv | 3 | 2 | **uv pip freeze** — freeze a uv env to requirements.txt (uv's pip-compatible face) | requirementsTxt file + pinned packages |
| conda-07 | conda | 2 | 2 | **Inventory** — `conda env list` + `conda list` (mirrors pip-05 introspection pattern) | history asserts ×2, env intact |
| adv-08 | advanced | 3 | 2 | **pipx housekeeping** — `pipx install rich` then `pipx list` | tool-rich env + history assert |

Rules per level: solution reaches goal (levels.test) · empty start unsolved · every proper prefix
unsolved (goal-quality) · par = solution length · fa + de copies non-empty (i18n parity) ·
commands stay untranslated, prose translated.

**Projection:** 🟢 46 / 🟡 2 / 🔴 7 → **weighted 85.5% — target 85% met.**

## Phase 2 — Build layer *(engine + 3 levels; 1–2 sessions)*

| # | Task | Detail |
|---|------|--------|
| 2.1 | `pip install .` non-editable | Mirror `installEditable` minus the `editable` flag; build-backend output lines ("Installing build dependencies… Preparing metadata…") double as PEP 517/518 narrative. |
| 2.2 | `editable` in compare | `InstalledPackage.editable` exists but `compareGoal` ignores it — extend compare + a goal flag so "editable vs regular" is gradeable. |
| 2.3 | Optional `pip download` | Writes a `files.wheels` ledger entry + realistic `.whl` output lines. Defer if it bloats scope. |

| id | series | d | par | Concept |
|----|--------|---|-----|---------|
| adv-09 | advanced | 4 | 1 | **Build your package** — `pip install .` of local `mylib` |
| adv-10 | advanced | 4 | 3 | **Editable vs regular** — install regular, uninstall, install `-e .`; goal checks `editable: true` |
| adv-11 | advanced | 4 | 1–2 | **Wheel vs sdist** — narrative level reading build output + (if 2.3 lands) `pip download requests` |

**Projection:** ≈ **88%** (pip-install-`.` 🔴→🟢, wheel/sdist 🔴→🟢, editable depth 🟡→🟢).

## Phase 3 — Poetry track *(the big jump; engine + 6 levels + series; 2–3 sessions)*

| # | Task | Detail |
|---|------|--------|
| 3.1 | Parser + exec | `TOOL_NAMES.poetry`; `execPoetry` for: `poetry new NAME` / `poetry init`, `poetry add PKG[@spec]`, `poetry install`, `poetry lock`, `poetry remove`, `poetry show [--tree]`. Reuse `resolve()` + `applyResolved` — no new resolver logic. |
| 3.2 | File model decision | **Decision: poetry reuses the `pyprojectToml` slot; no level mixes poetry + uv project state in one level.** A `poetryLock` file slot is added for `poetry.lock` artifacts. Cross-tool comparison happens across adjacent levels (x-03), never inside one goal. Documented here so the choice is deliberate, not accidental. |
| 3.3 | Env model | `poetry install` creates/uses `.venv` (kind `venv`, poetry-managed flag) so `pip freeze`/`pip list` introspection works afterwards. |
| 3.4 | Registry | No new packages — reuse requests/flask/rich/pytest. (If a new one is ever needed: fixture entry with `source` annotation first, registry-parity test enforces it.) |

| id | series | d | par | Concept |
|----|--------|---|-----|---------|
| p-01 | poetry | 1 | 1 | `poetry new myapp` → pyproject.toml appears in the ledger |
| p-02 | poetry | 2 | 1 | `poetry add flask` → pyproject dep + poetry.lock + .venv install |
| p-03 | poetry | 3 | 1 | `poetry lock` refresh (stale lock → fresh versions) |
| p-04 | poetry | 3 | 1 | `poetry install` — exact lock replay |
| p-05 | poetry | 2 | 1 | `poetry remove rich` — dep + lock invalidation (mirrors uv-05 lesson) |
| p-06 | poetry | 3 | 2 | `poetry show --tree` introspection (history asserts) |
| x-03 | cross-tool | 5 | 3 | **poetry.lock vs freeze** — `poetry add` → poetry.lock, then `pip freeze` in the same env → requirements.txt; compare the two artifacts in the ledger |

Plus: SERIES entry + blurb, fa/de copies ×7, engine tests (poetry install/lock/remove state),
goal-quality family runs automatically.

**Projection:** ≈ **90–91%** — poetry ecosystem 🔴→🟢, cross-tool depth extended.

## Phase 4 — Security layer 2 *(engine + fixture + 3 levels; ~2 sessions)*

| # | Task | Detail |
|---|------|--------|
| 4.1 | `pip index versions PKG` | Read-only: prints registry versions for the package. Trivial engine add; teaches "what exists" before pinning. |
| 4.2 | `pip-audit` simulation | New shell tool; advisory fixture `tests/fixtures/advisories.json` with **real, cited advisories** (e.g. requests 2.31.0 → CVE-2024-47081, fixed 2.32.0) + parity test extension. Never invent CVE ids. |
| 4.3 | sigstore attestations | Minimal model: `files.attestations` ledger; `pip install --require-attestations` verifies; tampered attestation fails the whole transaction (same atomicity lesson as sec-02). Design finalized at implementation time. |

| id | series | d | par | Concept |
|----|--------|---|-----|---------|
| sec-05 | security | 3 | 1 | `pip index versions requests` → pick and install a middle version |
| sec-06 | security | 4 | 2 | **pip-audit** — audit flags requests 2.31.0, upgrade, audit clean (assert ×2) |
| sec-07 | security | 5 | 1–2 | **Attestation** — verified install passes; tampered digest/attestation refuses everything |

**Projection:** ≈ **93–94%**.

## Phase 5 — Ecosystem breadth *(deferred, optional; open-ended)*

- **conda channels, honestly** — channel field on `InstalledPackage`, viz badge, `conda install -c conda-forge gdal` recorded; conda-08 level. (Today the engine silently strips channels — cannot teach it as-is.)
- **pdm mini-track** — 3 levels reusing the Phase 3 engine shape (pdm is the third most-asked tool).
- **uv workspaces / monorepo** — advanced uv topic; only after poetry track is stable.
- **`--system-site-packages`, `--pre`, yanked versions** — small fidelity levels.
- **`pip install -e .` vs PEP 660 hooks narrative** — only if 2.1/2.2 prove cheap.

**Projection:** ≈ **96%+** weighted; zero 🔴 on must-haves.

---

## Cross-cutting quality gates (every phase, non-negotiable)

1. `tests/levels.test.ts` solve-replay green **per new level** (never assume).
2. `tests/goal-quality.test.ts`: empty start unsolved; every proper prefix unsolved.
3. i18n: fa + de copies present, non-empty, parity test green; commands untranslated.
4. `tests/registry-parity.test.ts`: no package@version without a fixture entry with a `source` annotation.
5. `npm run typecheck` + `npm run build` + app-smoke green.
6. `docs/PKG-SYLLABUS-COVERAGE.md` updated; metrics recomputed (no stale 🟢 copied).
7. Engine behavior changes ship with new engine tests (0.3, 2.1, 2.2, 3.1, 4.1–4.3).
8. Report to the user bilingual: Persian summary + English evidence (course-audit format).

## Sequencing & risk notes

| Order | Phase | Effort | Coverage after | Main risk |
|---|---|---|---|---|
| 1 | 0 | 1 session | ~82% | 0.3 gate could break a level that implicitly upgrades → audit first, tests second |
| 2 | 1 | 1 session | ~85.5% | low — translation quality is the real cost |
| 3 | 2 | 1–2 sessions | ~88% | compare-goal extension (2.2) touches shared code |
| 4 | 3 | 2–3 sessions | ~90–91% | file-model collision poetry↔uv (mitigated by decision 3.2) |
| 5 | 4 | ~2 sessions | ~93–94% | advisory data must be real and cited; fixture parity |
| 6 | 5 | open | ~96%+ | scope creep — keep each item a standalone session |

**Standing rules:** never add a registry package without a verified fixture entry · never ship a
level whose solution we haven't replayed · never translate commands · keep `par` honest
(command-golf target = reference solution length) · the coverage doc is re-audited, never copied.