# LearnPkgM — Graduate Checklist

**Public contract of the course.** Each item is a real-world capability ("job story").
A graduate can do all 🟢 items hands-on in the simulator — and knows exactly where the
simulator stops (see the honesty boundary at the bottom). Statuses are re-audited per
roadmap phase in `docs/PKG-SYLLABUS-COVERAGE.md`; this page mirrors them.

| # | Job story | Carried by | Status |
|---|-----------|-----------|--------|
| J1 | Bootstrap any new project (choose tool, env, Python version) | pip-01, uv-01/03, conda-01, adv-05, p-01 | 🟡 — `uv python install`/pyenv and poetry-init are narrative only |
| J2 | Install / pin / upgrade / downgrade with confidence | pip-02/03, deps-05/08/09/10, pip-08/09 | 🟢 |
| J3 | Read & write every artifact format (requirements.txt, pyproject, uv.lock, poetry.lock, environment.yml, dev groups) | deps-02/04, adv-01/03, uv-03/04/06/08, conda-03/04, p-02/03/04, uv-14 | 🟢 |
| J4 | Diagnose & repair broken / drifted envs | pip-05, deps-06/07/11, uv-11, pip-10, adv-06 | 🟢 |
| J5 | Reproduce an env on a fresh machine / CI from the artifact alone | adv-06, sec-01, uv-13, cap-01 | 🟢 |
| J6 | Choose the right tool per job (venv/pip, conda, uv, poetry, pipx/uv tool) | x-01/02/03/05, adv-07/09, p-series, cap-03 | 🟡 — poetry vs uv taught (x-02/x-03/x-05); pdm/pipenv/pixi deferred on scope priority |
| J7 | Keep envs healthy (orphans, outdated, upkeep, audits) | pip-04/09, conda-05/07, adv-08/11, uv-11/14, sec-06 | 🟢 |
| J8 | Manage Python versions | adv-05, conda-01, uv-12 | 🟡 — interpreter fetching narrative only |
| J9 | Supply-chain safety (hashes, typosquat, audit, attestations, confusion) | sec-01..07, pip-08 | 🟢 |
| J10 | Migrate a legacy project to a modern stack | x-02/04/05, cap-01/03 | 🟢 — both paths: uv (x-04) and poetry (x-05) |

**Capstone series** (the graduation drills): cap-01 "The fresh machine" (J1+J5+J2),
cap-02 "One lock, two worlds" (J3+J5+J7), cap-03 "The hardened migration" (J6+J10+CI gate).
All replay-verified like every other level.

## Honesty boundary — what the simulator will NOT teach you

Read this before calling yourself a graduate of the *real world*:

- **Real network failure modes** — timeouts, partial downloads, registry outages, retries.
- **Private registry infrastructure** — devpi/Nexus/Artifactory, auth, enterprise proxies.
- **Platform scar tissue** — OS-specific activation quirks beyond the taught three forms,
  wheel ABI/platform tags, musl vs glibc, Windows `py` launcher edge cases.
- **Publishing** — twine/build/upload/PyPI trust (deliberate scope boundary; planned for
  Phase 9).
- **Resolver backtracking** — currently taught *by hand* (deps-11); engine backtracking
  planned for Phase 8.
- **Concurrent/multi-user environments** and team-scale lockfile merge conflicts.

A simulator gets you to ~90% of daily package-management work fluently. The last 10% is
real-environment scar tissue — nothing replaces it except real environments. This checklist
says so out loud on purpose: trust is the product.
