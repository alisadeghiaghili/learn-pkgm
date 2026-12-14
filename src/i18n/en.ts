import type { Catalog } from './types';

export const en: Catalog = {
  dir: 'ltr',
  // English is the base language: level prose lives in levels.ts and is never
  // overridden here (no duplication → no drift).
  levels: {},
  ui: {
    sandbox: 'sandbox',
    levels: 'levels',
    lesson: 'lesson',
    goal: 'goal',
    hint: 'hint',
    solution: 'solution',
    undo: 'undo',
    reset: 'reset',
    sandboxBtn: 'sandbox',
    help: 'help',
    language: 'Language',
    menuLabel: 'Menu',
    support: 'Support',
    githubTitle: 'GitHub repository',
    supportTitle: 'Support this project',
    buymeacoffeeTitle: 'Buy Me a Coffee',
    coffeebedeTitle: 'Support in Rials via CoffeeBede',
    visitorsTitle: 'Unique visitors',
    visitorsLabel: 'Unique visitors',
    sandboxNoGoal: 'Not available in the sandbox',
    undoNothing: 'Nothing to undo yet',
    solutionLocked: 'The solution unlocks after your first failed attempt',
    idealCmds: 'ideal commands',
    par: 'par',
    solved: 'solved',
    inProgress: 'in progress',
    ready: 'ready',
    statEnv: 'env',
    statCmds: 'cmds',
    welcome1: 'LearnPkgM — package & environment golf',
    welcome2: 'sandbox mode · type `help` · `levels` to start learning',
    welcomeTry: 'Try: pip install flask==3.0.3',
    noLevelLesson: 'No level active — start one from the levels list first.',
    welcomeTitle: 'Welcome to Learn PkgM',
    welcomeTitleHtml: 'Welcome to Learn <span>PkgM</span>',
    welcomeIntro:
      'Interactive **package management** tutorial — sandbox + guided levels. Nothing here can break your real machine.',
    welcomeBoard:
      'The board shows **Terminal → Environment graph**: you type real-shaped `pip` / `conda` / `uv` commands and watch envs and packages move on the right.',
    welcomeTracks:
      '- pip & PyPI: `pip install`, pins, dependency graphs, `pip check`\n' +
      '- venv: `python -m venv`, `activate` — isolation per project\n' +
      '- conda: `conda create`, `conda install` — envs and non-Python binaries\n' +
      '- uv: `uv venv`, `uv add`, `uv lock`, `uv sync` — the modern toolkit',
    welcomeMeta:
      'Meta: `levels`, `lesson`, `goal`, `hint`, `solution`, `undo`, `reset`, `sandbox`, `clear`.',
    welcomeLevelsCount: (n) =>
      `**${n}** levels included. Open Levels to begin, or stay in sandbox.`,
    welcomeWhat: '**What is LearnPkgM?**',
    welcomeWhatBody:
      'A browser lab bench for package management: you type real-shaped `pip` / `conda` / `uv` commands and watch environments, dependency trees, and locks move. No install required for the tutorial core.',
    welcomePublisher: '**Publisher**',
    welcomePublisherBody:
      'Published and maintained by **Ali Sadeghi Aghili** — programmer, data engineer / scientist, ML engineer. [linktr.ee/aliaghili](https://linktr.ee/aliaghili)',
    welcomeGithub: '- [GitHub — source & issues](https://github.com/alisadeghiaghili/learn-pkgm)',
    welcomeCoffee: 'Buy Me a Coffee (supports the publisher):',
    welcomeSandboxBtn: 'Sandbox',
    welcomeOpenLevels: 'Open levels',
    allLevelsTitle: 'Course curriculum & levels',
    pickChallenge: 'Pick a challenge. Solved levels persist in this browser.',
    howToRead: 'HOW TO READ A LEVEL ROW',
    difficultyTerm: 'Difficulty',
    difficultyDesc: '— 1 to 5 dots; more filled = harder (more tools & concepts combined).',
    idealTerm: 'Ideal command count',
    idealDesc: '— clean solution length (ideal target, not a hard limit).',
    solvedTerm: 'Solved',
    solvedDesc: '— you cleared it; the number is your best command count.',
    solvedLabel: 'solved',
    difficultyOf: 'Difficulty {n} of 5',
    close: 'Close',
    stepOf: 'Step',
    of: 'of',
    back: 'Back',
    next: 'Next',
    start: 'Start Challenge',
    uiGuideTitle: 'UI Guide',
    uiGuideIntro:
      'See what each part of the screen does and how to use it. Use Highlight to point it out on the page.',
    uiGuideHighlight: 'Highlight',
    uiGuideHowTo: 'How to use:',
  },
};
