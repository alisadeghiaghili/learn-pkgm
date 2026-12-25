/** Locale types for the LearnPkgM UI chrome. Level content i18n arrives in WP-G. */

export const LOCALES = ['en', 'fa', 'de'] as const;
export type Locale = (typeof LOCALES)[number];

/**
 * UI chrome strings: toolbar, nav drawer, status bar, welcome, levels modal.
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
  /** Nav-drawer Inspect button — opens the artifact Inspector modal. */
  inspect: string;
  /** Extended Lab launcher button label (nav drawer, P1-5 i18n). */
  extendedLab: string;
  /** aria-label of the Extended Lab launcher button. */
  extendedLabAria: string;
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
  /** Solution gate (learn-sql parity): locked until the first failed attempt. */
  solutionLocked: string;
  idealCmds: string;
  /** Legacy "par" wording — kept until the idealCmds rename finishes in app.ts. */
  par: string;
  // status bar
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
  // welcome dialog (learn-sql WelcomeDialog / learn-dvc showModal parity —
  // boot landing card: product map, tracks, meta commands, publisher, support)
  welcomeTitle: string;
  welcomeTitleHtml: string;
  welcomeIntro: string;
  welcomeBoard: string;
  welcomeTracks: string;
  welcomeMeta: string;
  welcomeLevelsCount: (n: number) => string;
  welcomeWhat: string;
  welcomeWhatBody: string;
  welcomePublisher: string;
  welcomePublisherBody: string;
  welcomeGithub: string;
  welcomeCoffee: string;
  welcomeSandboxBtn: string;
  welcomeOpenLevels: string;
  // levels modal (learn-sql LevelsModal parity)
  allLevelsTitle: string;
  pickChallenge: string;
  howToRead: string;
  difficultyTerm: string;
  difficultyDesc: string;
  idealTerm: string;
  idealDesc: string;
  solvedTerm: string;
  solvedDesc: string;
  solvedLabel: string;
  difficultyOf: string;
  close: string;
  // lesson dialog (learn-sql DialogModal parity)
  stepOf: string;
  of: string;
  back: string;
  next: string;
  start: string;
  // UI guide (? help button — learn-sql UiGuideModal parity)
  uiGuideTitle: string;
  uiGuideIntro: string;
  uiGuideHighlight: string;
  uiGuideHowTo: string;
  // Mobile workspace tabs (learn-sql mobile-tab parity): the ≤720px phone
  // layout swaps terminal ↔ graph through this tab bar.
  tabTerminal: string;
  tabGraph: string;
  /** aria-label of the mobile tab bar. */
  mobileTabsLabel: string;
  // Level-clear celebration (learn-sql LevelCompleteModal parity)
  completeTitle: string;
  levelClearedBadge: string;
  celebrateCheer1: string;
  celebrateCheer2: string;
  /** "{n}" commands executed, "{par}" the ideal count. */
  statsLine: string;
  /** "{solved}" of "{total}" levels solved. */
  progressKept: string;
  shareTitle: string;
  copyPost: string;
  copyOk: string;
  copyFail: string;
  /** "Next Level: {name}" */
  nextLevelButton: string;
  baskInIt: string;
  browseLevels: string;
  /** Shown in the modal when the whole curriculum is finished. */
  allDoneMessage: string;
  // OS picker (learn-sql dialect-modal parity): activation paths differ per OS
  // — the learner picks Windows / macOS / Linux and the simulator shows that
  // OS's commands. The choice never restricts which forms parse.
  osBtn: string;
  osTitle: string;
  osIntro: string;
  osWhyWindows: string;
  osWhyMacos: string;
  osWhyLinux: string;
  osEngineNote: string;
  /** Terminal confirmation after a pick — "{os}" the OS display label. */
  osSet: string;
  // Theme toggle (light / dark)
  themeToggleLight: string;
  themeToggleDark: string;
  // Progress export / import
  exportProgress: string;
  importProgress: string;
  progressExported: string;
  progressImported: string;
  progressImportError: string;
  // Levels modal progress bar
  levelsProgressLabel: string;
  seriesProgressLabel: string;
}

/** Localized series title/blurb override for the levels modal. */
export interface SeriesCopy {
  title: string;
  blurb: string;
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
  /** Locale series copies; missing ids fall back to the EN base fields. */
  series?: Record<string, SeriesCopy>;
}
