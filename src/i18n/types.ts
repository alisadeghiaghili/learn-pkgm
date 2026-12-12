/** Locale types for the LearnPkgM UI chrome. Level content i18n arrives in WP-G. */

export const LOCALES = ['en', 'fa', 'de'] as const;
export type Locale = (typeof LOCALES)[number];

/**
 * UI chrome strings: toolbar, nav drawer, rail headers, status bar, welcome.
 * Engine output (terminal command results, level content) stays untranslated
 * until WP-G.
 */
export interface UiCopy {
  // toolbar
  sandbox: string;
  levels: string;
  lesson: string;
  goal: string;
  hint: string;
  solution: string;
  undo: string;
  reset: string;
  sandboxBtn: string;
  help: string;
  language: string;
  menuLabel: string;
  support: string;
  githubTitle: string;
  supportTitle: string;
  buymeacoffeeTitle: string;
  coffeebedeTitle: string;
  visitorsTitle: string;
  visitorsLabel: string;
  sandboxNoGoal: string;
  undoNothing: string;
  par: string;
  // rail + status
  railLevels: string;
  railLevel: string;
  railHelp: string;
  goalChecklist: string;
  solved: string;
  inProgress: string;
  ready: string;
  statEnv: string;
  statCmds: string;
  // terminal chrome
  welcome1: string;
  welcome2: string;
  welcomeTry: string;
  noLevelLesson: string;
}

/**
 * Per-level prose override (WP-G). English is the single source of truth in
 * `src/levels/levels.ts`; locales override name/instructions/hint per level
 * id. Commands inside prose stay untranslated (they are code).
 */
export interface LevelCopy {
  name: string;
  instructions: string;
  hint: string;
}

export interface Catalog {
  dir: 'ltr' | 'rtl';
  ui: UiCopy;
  /** Locale level copies; missing ids fall back to the EN base fields. */
  levels: Record<string, LevelCopy>;
}
