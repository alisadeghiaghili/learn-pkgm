import type { Catalog } from './types';
import { deLevels } from './de-levels';

export const de: Catalog = {
  dir: 'ltr',
  levels: deLevels,
  ui: {
    sandbox: 'Sandbox',
    levels: 'Level',
    lesson: 'Lektion',
    goal: 'Ziel',
    hint: 'Hinweis',
    solution: 'Lösung',
    undo: 'Rückgängig',
    reset: 'Zurücksetzen',
    sandboxBtn: 'Sandbox',
    help: 'Hilfe',
    language: 'Sprache',
    menuLabel: 'Menü',
    support: 'Unterstützen',
    githubTitle: 'GitHub-Repository',
    supportTitle: 'Dieses Projekt unterstützen',
    buymeacoffeeTitle: 'Buy Me a Coffee',
    coffeebedeTitle: 'Projekt mit Rial über CoffeeBede unterstützen',
    visitorsTitle: 'Eindeutige Besucher',
    visitorsLabel: 'Einzigartige Besucher',
    sandboxNoGoal: 'Nicht im Sandkasten verfügbar',
    undoNothing: 'Noch nichts rückgängig zu machen',
    solutionLocked: 'Die Lösung wird nach dem ersten fehlgeschlagenen Versuch freigeschaltet',
    idealCmds: 'Ideale Befehle',
    par: 'Par',
    solved: 'gelöst',
    inProgress: 'in Bearbeitung',
    ready: 'bereit',
    statEnv: 'Umgebung',
    statCmds: 'Befehle',
    welcome1: 'LearnPkgM — Paket- & Umgebungsgolf',
    welcome2: 'Sandbox-Modus · tippe `help` · `levels` zum Starten',
    welcomeTry: 'Probier es: pip install flask==3.0.3',
    noLevelLesson: 'Kein Level aktiv — starte zuerst eines aus der Level-Liste.',
    welcomeTitle: 'Welcome to Learn PkgM',
    welcomeTitleHtml: 'Welcome to Learn <span>PkgM</span>',
    welcomeIntro:
      'Interaktives **Paketmanagement**-Tutorial — Sandbox + geführte Levels. Nichts hier kann deinen echten Rechner beschädigen.',
    welcomeBoard:
      'Das Board zeigt **Terminal → Umgebungsgraph**: du tippst echte `pip` / `conda` / `uv`-Befehle und siehst rechts, wie Umgebungen und Pakete sich bewegen.',
    welcomeTracks:
      '- pip & PyPI: `pip install`, Pins, Abhängigkeitsgraphen, `pip check`\n' +
      '- venv: `python -m venv`, `activate` — Isolation pro Projekt\n' +
      '- conda: `conda create`, `conda install` — Umgebungen und Nicht-Python-Binaries\n' +
      '- uv: `uv venv`, `uv add`, `uv lock`, `uv sync` — das moderne Toolkit',
    welcomeMeta:
      'Meta: `levels`, `lesson`, `goal`, `hint`, `solution`, `undo`, `reset`, `sandbox`, `clear`.',
    welcomeLevelsCount: (n) =>
      `**${n}** Levels enthalten. Öffne Levels zum Starten oder bleib in der Sandbox.`,
    welcomeWhat: '**Was ist LearnPkgM?**',
    welcomeWhatBody:
      'Eine Browser-Laborbank für Paketmanagement: du tippst echte `pip` / `conda` / `uv`-Befehle und siehst, wie Umgebungen, Abhängigkeitsbäume und Locks sich bewegen. Kein Install für den Tutorial-Kern nötig.',
    welcomePublisher: '**Publisher**',
    welcomePublisherBody:
      'Veröffentlicht und gepflegt von **Ali Sadeghi Aghili** — Programmer, Data Engineer / Scientist, ML Engineer. [linktr.ee/aliaghili](https://linktr.ee/aliaghili)',
    welcomeGithub: '- [GitHub — Quelle & Issues](https://github.com/alisadeghiaghili/learn-pkgm)',
    welcomeCoffee: 'Buy Me a Coffee (unterstützt den Publisher):',
    welcomeSandboxBtn: 'Sandbox',
    welcomeOpenLevels: 'Levels öffnen',
    allLevelsTitle: 'Lehrplan & Level-Übersicht',
    pickChallenge: 'Wähle eine Challenge. Gelöste Level bleiben in diesem Browser gespeichert.',
    howToRead: 'SO LIEST DU EINE LEVEL-ZEILE',
    difficultyTerm: 'Schwierigkeit',
    difficultyDesc: '— 1 bis 5 Punkte; mehr gefüllt = schwerer (mehrere Werkzeuge & Konzepte kombiniert).',
    idealTerm: 'Ideale Befehlsanzahl',
    idealDesc: '— Länge der sauberen Lösung (ideale Befehle, kein hartes Limit).',
    solvedTerm: 'Gelöst',
    solvedDesc: '— du hast es geschafft; die Zahl ist deine beste Befehlsanzahl.',
    solvedLabel: 'gelöst',
    difficultyOf: 'Schwierigkeit {n} von 5',
    close: 'Schließen',
    stepOf: 'Schritt',
    of: 'von',
    back: 'Zurück',
    next: 'Weiter',
    start: 'Herausforderung starten',
    uiGuideTitle: 'UI-Guide',
    uiGuideIntro:
      'Sieh dir an, was jeder Bereich der Oberfläche tut und wie du ihn nutzt. Mit „Hervorheben“ wird der Bereich auf der Seite markiert.',
    uiGuideHighlight: 'Hervorheben',
    uiGuideHowTo: 'So geht’s:',
  },
  series: {
    'pip-basics': {
      title: 'pip-Grundlagen',
      blurb: 'venv, Install, Pinnen, Deinstallieren, Inspektion, Umgebungswahl',
    },
    'pip-deps': {
      title: 'pip-Abhängigkeiten',
      blurb: 'transitive Bäume, freeze, Bereichsangaben, echte Konflikte, Diagnose',
    },
    conda: {
      title: 'conda',
      blurb: 'Umgebungen, Nicht-Python-Stacks, environment.yml, Entfernen, pip-Mischung',
    },
    uv: {
      title: 'uv',
      blurb: 'venv, Projektmodus, lock & sync, Entfernen',
    },
    'cross-tool': {
      title: 'werkzeugübergreifend',
      blurb: 'welches Werkzeug wann; freeze vs. lock',
    },
    advanced: {
      title: 'fortgeschritten',
      blurb: 'extras, editable installs, constraints, pipx, Reproduzierbarkeit',
    },
    security: {
      title: 'Sicherheit',
      blurb: 'hashes, tampering, typosquatting',
    },
  },
};
