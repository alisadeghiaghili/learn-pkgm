/**
 * Typed lifecycle hooks App exposes for UI satellites (P0-2).
 *
 * These replace the permanent `MutationObserver`s the satellites used to run
 * against `document.body` / the app root (scraping terminal lines, monkey-
 * patching modals, re-injecting drawer buttons). Each hook fires at the exact
 * moment a satellite used to detect via DOM mutation:
 *
 * - `level:start`        — a level began (levels modal, `level <id>`, next-level).
 * - `level:complete`     — the celebration modal opened for a solved level.
 * - `levels:render`      — the levels modal backdrop was appended to the DOM.
 * - `shell:render`       — the app shell finished mounting / re-rendering
 *                          (boot and language switches rebuild `root.innerHTML`).
 *
 * Every `on*` method returns an unsubscribe function. Satellites that mount
 * before any App exists may subscribe later; the initial shell render is not
 * replayed, so those satellites keep doing their first injection directly.
 */

import type { LevelDefinition } from '../core/types';

export interface LevelCompleteInfo {
  level: LevelDefinition;
  /** True when this is the level's first solve (newly persisted progress). */
  firstSolve: boolean;
}

export interface AppEvents {
  onLevelStart(cb: (level: LevelDefinition) => void): () => void;
  onLevelComplete(cb: (info: LevelCompleteInfo) => void): () => void;
  onLevelsModalRender(cb: (backdrop: HTMLElement) => void): () => void;
  onShellRender(cb: (root: HTMLElement) => void): () => void;
}