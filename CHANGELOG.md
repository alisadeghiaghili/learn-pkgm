# Changelog

All notable changes to LearnPkgM are documented here. Versioning follows
[semver](https://semver.org/); pushing to `main` deploys to GitHub Pages
(see `.github/workflows/pages.yml`).

## Unreleased

### Changed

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