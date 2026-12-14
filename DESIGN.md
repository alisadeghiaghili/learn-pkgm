# LearnPkgM — Design Notes

Internal design contract for the interactive package/env management tutorial,
modeled on learnGitBranching (sandbox + levels + live state visualization).

## Product

- **Name:** LearnPkgM
- **Tagline:** Interactive package & environment management tutorial for pip, conda, uv, and poetry
- **Parallels to LGB:** sandbox by default, level series, goal-tree compare, undo/reset,
  command golf, shareable command boot, client-only SPA

## Style anchor

Retro terminal RPG × modern IDE chrome. Feels like Ghostty/iTerm crossed with a
Linear-style game shell — not a docs site, not a marketing page.

## Palette

| Token       | Hex       | Use                          |
|-------------|-----------|------------------------------|
| bg          | `#0F1419` | app background               |
| surface     | `#1A2128` | panels, env cards            |
| surface-2   | `#24303A` | nested chips, inputs         |
| ink         | `#E7ECF1` | primary text                 |
| muted       | `#8B9AAB` | secondary text               |
| accent      | `#F5A524` | packages / primary CTA       |
| uv          | `#5B8DEF` | uv tooling / active env      |
| conda       | `#3DDC97` | conda tooling / success      |
| dep         | `#A78BFA` | dependency (transitive) packages — chips + DAG nodes (fill `#2B2844`) |
| danger      | `#FF6B6B` | errors / missing goal        |
| border      | `#2C3844` | hairlines                    |

## Typography

- UI: `"IBM Plex Sans", "Segoe UI", system-ui, sans-serif`
- Mono: `"IBM Plex Mono", "JetBrains Mono", ui-monospace, monospace`
- Display: mono 28–32px / 600 for brand and level titles
- Body: 13–14px sans; terminal 13px mono
- Scale contrast: display vs terminal is intentionally loud (game HUD)

## Layout

- 12-column mental grid, 16px rhythm
- Top HUD: brand · level title · language menu · hamburger nav drawer (the
  learn-sql grouping — level actions live in the drawer, not the HUD; the OS
  picker button holds the slot the dialect button holds in learn-sql: right
  after the top-level nav, before lesson)
- Body: terminal | viz canvas (the level rail was removed — goal/hint/solution
  are terminal meta commands and the levels modal)
- Dense but breathable; max one primary action per panel
- **Responsive (learn-sql mobile parity):** toolbar collapses to a hamburger
  drawer ≤1080px; the body stacks terminal-over-viz ≤1100px; ≤720px becomes an
  app-style tabbed workspace (terminal ↔ graph tab bar with an error dot +
  live package-count badge), the terminal input jumps to 16px on touch/narrow
  (no iOS auto-zoom), chrome honours `env(safe-area-inset-*)`, panels use
  `100dvh` + `overscroll-behavior: contain`, and ≤600px modals go full-width
  (92dvh cap) with roomy footer buttons. A short landscape phone (≤500px
  tall) hides the panel headers and status bar so the soft keyboard leaves
  the terminal usable.

## Signature moments

1. Package nodes drop into the active env with a short bounce; dependency edges draw.
2. Lock/export success stamps a seal onto the env card.
3. Goal checklist fills live as the learner meets constraints.

## Level series (worlds)

1. **pip basics** — venv, install, list, uninstall, metadata, env switching
2. **pip deps** — transitive deps, pins, requirements.txt, conflicts, resolver honesty
3. **conda** — create env, install, environment.yml, pip mixing
4. **uv** — venv, add/lock/sync, pyproject.toml, tool/uvx
5. **poetry** — poetry projects, lock cycle, show/remove
6. **cross-tool** — when to pick which; lock vs freeze; legacy migration (uv + poetry)
7. **advanced** — extras, editable installs, constraints, pipx, python versions, build-your-own
8. **security** — hashes, tampering, typosquatting, audit cycle, attestations
9. **capstone** — graduation drills (fresh machine, dev+prod from one lock, hardened migration)

## Visualization model

- Env cards (kind badge: venv / conda / uv)
- Package chips inside cards (requested = accent outline + fill, transitive = violet `dep`
  outline; cards auto-size to their chip rows so chips never overflow — issue #2)
- Dependency DAG for the active env (requested vs dependency colors + legend — issue #1)
- Project file ledger (requirements.txt, environment.yml, pyproject.toml, uv.lock)

## Win condition

State compare (like LGB TreeCompare) against a goal blob: env names, kinds,
python versions, package sets (name@version, requested flags), project files,
optionally active env and lock state. Extra envs/packages usually allowed unless
the level says `strictCleanup`.

## Delivery notes (post-audit, 2026-12-12)

- **Fonts:** the Google Fonts `<link>` was removed — it is blocked/slow for the
  primary (Iranian) audience. Fonts are now self-hosted and bundled directly via
  `@fontsource/ibm-plex-mono`, `@fontsource/ibm-plex-sans`, and
  `@fontsource/vazirmatn` in `package.json` for zero external font requests.
- **Signature moments:** env cards and package chips animate in
  (`card-in` / `chip-drop`, `prefers-reduced-motion` aware). Per-package bounce
  for the *newest* package only would require engine-side diffing of installs —
  deliberately not built; the global drop-in is the honest compromise.
- **Sandbox:** starts empty (a pre-created `.venv` contradicted level pip-01).
- **Toolbar:** house style shared with learn-dvc / learn-sql (brand · level
  title · lang menu · nav drawer with the action buttons, visitor counter,
  help, GitHub and the support dropdown — the same grouping as learn-sql).
- **Visitor counter:** abacus.jasoncameron.dev backend (key
  `learn-pkgm-unique-visitors`), counted once per browser per local day and
  displayed with a seed offset so it starts at 11; when the live service is
  unreachable it degrades to a `counter.json` baked at deploy time (the deploy
  workflow re-bakes it daily) and to the local cached floor.

## Delivery notes (enrichment program, 2026-12-14)

- **36 → 74 levels** across nine series, driven by `docs/ENRICHMENT-ROADMAP.md`
  (six phases around ten graduation job stories; the public contract is
  `docs/GRADUATE-CHECKLIST.md` — currently 🟢 7 / 🟡 3 / 🔴 0, with J1, J6,
  and J8 remaining 🟡 for narrative-only interpreter fetching and deferred
  pdm/pipenv/pixi tracks).
- **Fidelity foundation:** real per-OS activation forms, `python -m pip`
  routing, the bare-install upgrade gate, `pip show` Location — all tracked in
  `docs/ENGINE-FIDELITY.md`, which doubles as the disclosure ledger: every
  simulated simplification is listed there and disclosed in the level prose
  that uses it.
- **Security layer with real data:** the pip-audit advisory fixture carries
  five requests advisories verified against the GitHub Advisories API; a
  parity test keeps module and fixture in sync.
- **Poetry + uv consolidation + capstones:** full poetry track, `uv tool`/
  dev-groups/CI-sync modes/requires-python, and three graduation drills.
- **OS picker (v1.13.0):** nav-drawer button + radio-row modal (Windows /
  macOS / Linux, each with its activation-path note). The pick persists
  (`learn-pkgm-os`, user-agent default) and shapes engine output — activation
  hints, `sys.executable`, site-packages layout (`Lib\site-packages` on
  Windows). Parsing stays separator-tolerant: the choice only changes what the
  terminal prints, never which forms work.
