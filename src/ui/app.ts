/**
 * LearnPkgM application shell: house-style toolbar + terminal + SVG viz.
 * Mirrors the learn-dvc / learn-sql suite pattern (WP-C):
 * brand · level title · language menu · hamburger nav drawer with the nav
 * buttons, visitor counter (between Sandbox and Help), help, GitHub and the
 * support dropdown — the same toolbar grouping as learn-sql.
 * Levels live in the learn-sql-style levels modal; the old right-hand rail
 * panel was removed (goal/hint/solution are terminal meta commands). The
 * lesson button / `lesson` command opens the learn-sql-style stepped lesson
 * dialog (ui/lesson-modal.ts). Engine wiring is unchanged.
 * Boot shows the suite-style welcome landing card (ui/welcome.ts — learn-sql
 * WelcomeDialog / learn-dvc showModal parity) unless the URL carries
 * ?NODEMO, replacing the old first-run-only English onboarding overlay.
 */

import type { LevelDefinition, ProjectState } from '../core/types';
import { cloneState, stateFromStart, getActiveEnv } from '../core/state';
import { compareGoal } from '../core/compare';
import { solutionProgress } from '../core/solution';
import { execute } from '../commands/exec';
import { parseCommand, splitCommands } from '../commands/parse';
import { LEVELS, SERIES, getLevel } from '../levels/levels';
import { renderGraph } from '../viz/graph';
import { diffProjectFiles, type FileDiff } from '../core/diff';
import { LOCALES, getLocale, setLocale, ui, applyDocumentLocale, levelCopyFor, seriesCopyFor } from '../i18n';
import { OS_LABELS, OSES, adaptCommandDisplay, getOs, isOs, setOs, type Os } from '../core/os';
import { loadVisitorCount, readCachedCount, SEED_COUNT } from './visitor-counter';
import { LessonModal, lessonStepsFromInstructions } from './lesson-modal';
import { LevelCompleteModal } from './level-complete-modal';
import { openInspectorModal } from './inspector-modal';
import { launchConfetti, playFanfare } from './confetti';
import { UiGuideModal } from './ui-guide';
import { showWelcomeModal } from './welcome';
import { TabCompleter } from './completion';
import type { AppEvents, LevelCompleteInfo } from './app-events';
import {
  loadSolvedLevels,
  saveSolvedLevels,
  loadBestCounts,
  saveBestCounts,
} from './progress-store';
import {
  exportProgressSnapshot,
  importProgressSnapshot,
} from '../core/progress-io';
import { notifyExtendedProgressChanged } from './extended-progress';
import { getTheme, initTheme, toggleTheme } from './theme';

const GH_URL = 'https://github.com/alisadeghiaghili/learn-pkgm';
const COFFEE_URL = 'https://www.buymeacoffee.com/alisadeghil';
const COFFEEBEDE_URL = 'https://www.coffeebede.com/alisadeghiaghili';
const SESSION_KEY = 'learn-pkgm-session';

// GitHub mark — identical path to learn-dvc / learn-sql toolbars.
const GH_MARK =
  '<svg class="gh-mark" viewBox="0 0 16 16" aria-hidden="true" width="18" height="18"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>';

interface HistoryEntry {
  state: ProjectState;
  commandCount: number;
}

export class App implements AppEvents {
  private state: ProjectState;
  private undoStack: HistoryEntry[] = [];
  private history: string[] = [];
  private historyIdx = -1;
  private level: LevelDefinition | null = null;
  private solvedIds = new Set<string>(loadSolvedLevels());
  /** Best (lowest) command count per solved level — the levels-modal chip. */
  private bestCounts: Record<string, number> = loadBestCounts();
  private sessionRestored = false;
  private globalEventsBound = false;
  private lessonModal: LessonModal | null = null;
  private completeModal: LevelCompleteModal | null = null;
  private uiGuide: UiGuideModal | null = null;
  /** Tab word-completion + ghost overlay on the terminal input (learn-dvc parity). */
  private completer: TabCompleter | null = null;
  /** The welcome card shows once per page load (a locale switch must not re-open it). */
  private welcomeShown = false;
  /**
   * Solution gate (learn-sql parity): at least one failed attempt — a command
   * error or a goal miss — in the current level. Starting or resetting a level
   * re-locks it; a page reload re-locks too (the flag is not persisted, exactly
   * like learn-sql). Anti-laziness: the reference solution is not reachable
   * before the learner has tried.
   */
  private failedOnce = false;
  /**
   * Per-visit win guard (learn-sql `solved` parity): the celebration fires on
   * the unsolved → solved transition of a level visit, not on every command
   * after the goal is met. Reset on level start/reset; a restored session in
   * an already-solved state starts quiet.
   */
  private visitSolved = false;
  /**
   * Mobile workspace tab (learn-sql mobile-tab parity, ≤720px): phones show
   * one panel at a time — terminal or dependency graph. Starting a level
   * snaps back to the terminal so the learner sees the brief (learn-sql
   * resets to the code tab on level start).
   */
  private mobileTab: 'terminal' | 'graph' = 'terminal';
  /** Last engine run errored — drives the red dot on the terminal tab. */
  private lastRunError = false;
  /** Artifact diffs of the most recent engine command (Inspector diff tab). */
  private lastDiffs: FileDiff[] = [];

  /** Typed lifecycle-hook subscribers (P0-2 — replaces DOM-scraping observers). */
  private cbs: {
    levelStart: Set<(level: LevelDefinition) => void>;
    levelComplete: Set<(info: LevelCompleteInfo) => void>;
    levelsModalRender: Set<(backdrop: HTMLElement) => void>;
    shellRender: Set<(root: HTMLElement) => void>;
  } = {
    levelStart: new Set(),
    levelComplete: new Set(),
    levelsModalRender: new Set(),
    shellRender: new Set(),
  };

  constructor(private root: HTMLElement) {
    // Sandbox starts EMPTY (WP-F): pre-creating .venv contradicted pip-01.
    this.state = stateFromStart({ envs: [], activeEnv: null });
    applyDocumentLocale();
    initTheme();
    this.mount();
  }

  // ── Lifecycle hooks (AppEvents) ──────────────────────────────────────────

  onLevelStart(cb: (level: LevelDefinition) => void): () => void {
    this.cbs.levelStart.add(cb);
    return () => this.cbs.levelStart.delete(cb);
  }

  onLevelComplete(cb: (info: LevelCompleteInfo) => void): () => void {
    this.cbs.levelComplete.add(cb);
    return () => this.cbs.levelComplete.delete(cb);
  }

  onLevelsModalRender(cb: (backdrop: HTMLElement) => void): () => void {
    this.cbs.levelsModalRender.add(cb);
    return () => this.cbs.levelsModalRender.delete(cb);
  }

  onShellRender(cb: (root: HTMLElement) => void): () => void {
    this.cbs.shellRender.add(cb);
    return () => this.cbs.shellRender.delete(cb);
  }

  private emitLevelStart(level: LevelDefinition): void {
    for (const cb of [...this.cbs.levelStart]) cb(level);
  }

  private emitLevelComplete(info: LevelCompleteInfo): void {
    for (const cb of [...this.cbs.levelComplete]) cb(info);
  }

  private emitLevelsModalRender(backdrop: HTMLElement): void {
    for (const cb of [...this.cbs.levelsModalRender]) cb(backdrop);
  }

  private emitShellRender(): void {
    for (const cb of [...this.cbs.shellRender]) cb(this.root);
  }

  /** (Re)build the DOM. Called once at start and again on language switch. */
  private mount(): void {
    // mount() wipes root.innerHTML — any open lesson dialog / UI guide goes with it.
    this.lessonModal = null;
    this.completeModal = null;
    this.uiGuide = null;
    this.root.innerHTML = this.shellHtml();
    this.bind();
    if (!this.sessionRestored) {
      this.sessionRestored = true;
      this.restoreSession();
    }
    this.refresh();
    const u = ui();
    this.println(u.welcome1, 'meta');
    this.println(u.welcome2, 'meta');
    this.println('', 'out');
    this.println(u.welcomeTry, 'out');
    this.focusInput();
    this.loadVisitorStat();
    this.maybeShowWelcome();
    // Shell satellites (extended launcher, mobile quickbar) re-inject here —
    // after the DOM is fully built (P0-2, replaces their root observers).
    this.emitShellRender();
  }

  private shellHtml(): string {
    const u = ui();
    const current = getLocale();
    const theme = getTheme();
    const themeLabel = theme === 'dark' ? u.themeToggleLight : u.themeToggleDark;
    const langItems = LOCALES.map(
      (loc) =>
        `<button type="button" class="lang-option${current === loc ? ' on' : ''}" data-lang="${loc}" role="menuitem" aria-checked="${current === loc}">${loc.toUpperCase()}</button>`,
    ).join('');
    const tab = (id: 'terminal' | 'graph', label: string, status: string): string =>
      `<button type="button" role="tab" class="mobile-tab${this.mobileTab === id ? ' active' : ''}" data-mobile-tab="${id}" aria-selected="${this.mobileTab === id}">
              <span>${escapeHtml(label)}</span>
              ${status}
            </button>`;
    return `
      <header class="toolbar">
        <div class="brand"><img class="brand-logo" src="./pkgm.svg" width="22" height="22" alt="" aria-hidden="true" />learn<span class="brand-pkgm">·pkgm</span></div>
        <div class="level-title" id="level-title">${escapeHtml(u.sandbox)}</div>
        <div class="level-meta" id="level-meta"></div>
        <div class="toolbar-actions">
          <div class="lang-menu">
            <button type="button" class="lang-btn" data-action="lang-toggle" aria-haspopup="menu" aria-expanded="false" aria-label="${escapeHtml(u.language)}">
              <span data-lang-label>${current.toUpperCase()}</span>
              <span class="lang-caret" aria-hidden="true"></span>
            </button>
            <div class="lang-dropdown" id="lang-dropdown" role="menu" hidden>
              ${langItems}
            </div>
          </div>
          <button type="button" class="nav-toggle" data-action="nav-toggle" aria-label="${escapeHtml(u.menuLabel)}" aria-expanded="false" aria-controls="nav-drawer">
            <span class="nav-bars" aria-hidden="true"></span>
          </button>
          <div class="nav-drawer" id="nav-drawer" hidden>
            <button type="button" data-action="levels">${escapeHtml(u.levels)}</button>
            <!-- OS picker takes the slot the dialect button holds in learn-sql:
                 right after the top-level nav, before lesson. -->
            <button type="button" data-action="os" id="btn-os">${escapeHtml(u.osBtn)}</button>
            <button type="button" data-action="lesson" id="btn-lesson">${escapeHtml(u.lesson)}</button>
            <button type="button" data-action="goal" id="btn-goal">${escapeHtml(u.goal)}</button>
            <button type="button" data-action="hint" id="btn-hint">${escapeHtml(u.hint)}</button>
            <button type="button" data-action="solution" id="btn-solution">${escapeHtml(u.solution)}</button>
            <button type="button" data-action="inspect" id="btn-inspect">${escapeHtml(u.inspect)}</button>
            <button type="button" class="nav-btn-undo" data-action="undo" id="btn-undo">${escapeHtml(u.undo)}</button>
            <button type="button" data-action="reset">${escapeHtml(u.reset)}</button>
            <button type="button" data-action="sandbox" id="btn-sandbox">${escapeHtml(u.sandboxBtn)}</button>
            <button type="button" data-action="theme-toggle" id="btn-theme" aria-label="${escapeHtml(themeLabel)}" title="${escapeHtml(themeLabel)}">◐</button>
            <!-- Visitor count sits between Sandbox and Help, per the learn-sql
                 product decision — same toolbar grouping as the nav buttons. -->
            <span class="tb-stat visitors" id="visitor-stat" title="${escapeHtml(u.visitorsTitle)}">
              <svg class="visitor-icon" viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M8 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm2-3a2 2 0 1 1-4 0 2 2 0 0 1 4 0zm4 8c0-2.21-2.69-4-6-4s-6 1.79-6 4v1h12v-1zm-1.07 0H3.07C3.56 11.83 5.48 11 8 11s4.44.83 4.93 2z"/></svg>
              <span class="visitor-count" id="visitor-count" dir="ltr"></span>
            </span>
            <button type="button" class="help-btn" data-action="help" title="${escapeHtml(u.uiGuideTitle)}" aria-label="${escapeHtml(u.uiGuideTitle)}">?</button>
            <div class="drawer-meta-links">
              <a class="tb-link gh" href="${GH_URL}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(u.githubTitle)}" aria-label="${escapeHtml(u.githubTitle)}">${GH_MARK}</a>
              <div class="support-menu">
                <button type="button" class="tb-link support support-btn" data-action="support-toggle" aria-haspopup="menu" aria-expanded="false" aria-label="${escapeHtml(u.supportTitle)}">
                  <span>${escapeHtml(u.support)}</span>
                  <span class="lang-caret" aria-hidden="true"></span>
                </button>
                <div class="support-dropdown" id="support-dropdown" role="menu" hidden>
                  <a class="support-option" href="${COFFEE_URL}" target="_blank" rel="noopener noreferrer" role="menuitem" title="${escapeHtml(u.buymeacoffeeTitle)}">☕ ${escapeHtml(u.buymeacoffeeTitle)}</a>
                  <a class="support-option" href="${COFFEEBEDE_URL}" target="_blank" rel="noopener noreferrer" role="menuitem" title="${escapeHtml(u.coffeebedeTitle)}">${escapeHtml(u.coffeebedeTitle)}</a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>
      <nav class="mobile-tabs" role="tablist" aria-label="${escapeHtml(u.mobileTabsLabel)}">
        ${tab('terminal', u.tabTerminal, '<span class="tab-dot" id="tab-terminal-dot" hidden></span>')}
        ${tab('graph', u.tabGraph, '<span class="tab-badge" id="tab-graph-badge">0</span>')}
      </nav>
      <div class="body" data-mobile-tab="${this.mobileTab}">
        <section class="panel terminal" dir="ltr">
          <div class="panel-header"><span class="dot"></span> terminal</div>
          <div class="term-scroll" id="term-scroll"></div>
          <div class="term-hint" id="term-hint" hidden dir="ltr"></div>
          <div class="term-input-row">
            <span class="term-prompt" id="prompt">$</span>
            <div class="term-input-wrap" id="term-input-wrap">
              <div class="term-ghost" id="term-ghost" aria-hidden="true"></div>
              <input class="term-input" id="term-input" spellcheck="false" autocomplete="off" placeholder="pip install requests" dir="ltr" aria-label="Terminal — type a packaging command" />
            </div>
          </div>
        </section>
        <section class="panel">
          <div class="panel-header"><span class="dot"></span> visualization</div>
          <div class="panel-body viz-scroll" id="viz"></div>
        </section>
      </div>
      <footer class="status">
        <span id="stat-env">${escapeHtml(u.statEnv)}: —</span>
        <span id="stat-cmds">${escapeHtml(u.statCmds)}: 0</span>
        <span id="stat-par">${escapeHtml(u.idealCmds)}: —</span>
        <span id="stat-status">${escapeHtml(u.ready)}</span>
      </footer>
    `;
  }

  private bind(): void {
    const input = this.$<HTMLInputElement>('term-input');
    // Tab word-completion + ghost suffix (learn-dvc parity). Candidates:
    // current level's solution first, then the built-in library, then history.
    this.completer = new TabCompleter(
      input,
      this.$('term-ghost'),
      this.$('term-hint'),
      {
        getExtra: () => this.level?.solution ?? [],
        getHistory: () => this.history,
      },
    );
    this.completer.attach();
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const line = input.value;
        input.value = '';
        this.completer?.reset();
        void this.runLine(line);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (this.historyIdx > 0) {
          this.historyIdx--;
          input.value = this.history[this.historyIdx] ?? '';
          this.completer?.reset();
        }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (this.historyIdx < this.history.length - 1) {
          this.historyIdx++;
          input.value = this.history[this.historyIdx] ?? '';
          this.completer?.reset();
        } else {
          this.historyIdx = this.history.length;
          input.value = '';
          this.completer?.reset();
        }
      }
    });

    // Toolbar actions (nav drawer + lang + help + support)
    this.root.querySelectorAll<HTMLButtonElement>('[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.action;
        if (action === 'nav-toggle') {
          this.closeLang();
          this.toggleNav();
          return;
        }
        if (action === 'lang-toggle') {
          this.closeNav();
          this.toggleLang();
          return;
        }
        if (action === 'support-toggle') {
          this.toggleSupport();
          return;
        }
        if (action === 'theme-toggle') {
          const nextTheme = toggleTheme();
          const label = nextTheme === 'dark' ? ui().themeToggleLight : ui().themeToggleDark;
          btn.setAttribute('aria-label', label);
          btn.setAttribute('title', label);
          this.focusInput();
          return;
        }
        this.closeNav();
        this.closeLang();
        this.toolbarAction(action ?? '');
        this.refresh();
        this.focusInput();
      });
    });

    // Support options: opening a link closes the dropdown (learn-sql pattern).
    this.root.querySelectorAll<HTMLAnchorElement>('.support-option').forEach((a) => {
      a.addEventListener('click', () => this.closeSupport());
    });

    // Mobile workspace tabs (learn-sql mobile-tab parity): swap terminal ↔
    // graph on phones. Visibility itself lives in the ≤720px CSS via the
    // data-mobile-tab attribute on .body.
    this.root.querySelectorAll<HTMLButtonElement>('.mobile-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.setMobileTab((btn.dataset.mobileTab ?? 'terminal') as 'terminal' | 'graph');
      });
    });

    // Language options
    this.root.querySelectorAll<HTMLButtonElement>('[data-lang]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const loc = btn.dataset.lang as 'en' | 'fa' | 'de' | undefined;
        if (loc && loc !== getLocale()) {
          setLocale(loc);
          this.closeLang();
          this.mount();
          this.println(`Language: ${loc.toUpperCase()}`, 'meta');
        }
      });
    });

    // Close popovers on outside click / Escape (learn-sql pattern: each menu
    // closes independently when the pointer lands outside of it). Bound once —
    // mount() rebuilds the DOM, the handlers re-query by selector.
    if (!this.globalEventsBound) {
      this.globalEventsBound = true;
      document.addEventListener('pointerdown', (e) => {
        const t = e.target as Node;
        const langMenu = this.root.querySelector('.lang-menu');
        const supportMenu = this.root.querySelector('.support-menu');
        const drawer = this.root.querySelector('#nav-drawer');
        const navToggle = this.root.querySelector('[data-action="nav-toggle"]');
        if (langMenu && !langMenu.contains(t)) this.closeLang();
        if (supportMenu && !supportMenu.contains(t)) this.closeSupport();
        if (drawer && navToggle && !drawer.contains(t) && !navToggle.contains(t)) {
          this.closeNav();
        }
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          this.closeLang();
          this.closeSupport();
          this.closeNav();
          this.closeLevelsModal();
          this.closeLessonModal();
          this.closeCompleteModal();
          this.closeUiGuide();
          this.closeWelcome();
          this.closeOsModal();
        }
      });
    }
  }

  /**
   * Welcome landing card (learn-sql / learn-dvc parity): shown on boot unless
   * the URL carries ?NODEMO — the suite-wide behaviour. Once per page load;
   * `mount()` re-renders on language switch, so the flag keeps it from
   * popping over the learner mid-session.
   */
  private maybeShowWelcome(): void {
    if (this.welcomeShown) return;
    try {
      if (new URLSearchParams(window.location.search).has('NODEMO')) return;
    } catch {
      /* URL API unavailable — show the welcome */
    }
    this.welcomeShown = true;
    showWelcomeModal(this.root, {
      onClose: () => this.focusInput(),
      onOpenLevels: () => this.openLevelsModal(),
    });
  }

  private closeWelcome(): void {
    this.root.querySelector('#welcome-backdrop')?.remove();
  }

  private toolbarAction(action: string): void {
    switch (action) {
      case 'levels':
        this.handleMeta('levels');
        break;
      case 'lesson':
        this.replayLesson();
        break;
      case 'goal':
        this.showGoal();
        break;
      case 'hint':
        this.handleMeta('hint');
        break;
      case 'solution':
        this.handleMeta('solution');
        break;
      case 'inspect':
        this.handleMeta('diff');
        break;
      case 'os':
        // learn-sql dialect-button parity: the OS picker is a setting, always
        // available (also in the sandbox) — it shapes engine output, not goals.
        this.openOsModal();
        break;
      case 'undo':
        this.handleMeta('undo');
        break;
      case 'reset':
        this.handleMeta('reset');
        break;
      case 'sandbox':
        this.handleMeta('sandbox');
        break;
      case 'help':
        // learn-sql parity: the `?` button opens the interactive UI guide
        // modal (region list + highlight tour), not terminal text. The
        // `help` / `?` terminal meta command still prints the command list.
        this.openUiGuide();
        break;
      default:
        break;
    }
  }

  /** Localized level prose with EN fallback (WP-G). */
  private lvCopy(lv: LevelDefinition): { name: string; instructions: string; hint?: string } {
    const c = levelCopyFor(lv.id);
    return {
      name: c?.name ?? lv.name,
      instructions: c?.instructions ?? lv.instructions,
      hint: c?.hint ?? lv.hint,
    };
  }

  private replayLesson(): void {
    if (!this.level) {
      this.println(ui().noLevelLesson, 'meta');
      return;
    }
    const lv = this.level;
    const copy = this.lvCopy(lv);
    // learn-sql DialogModal parity: the lesson is a stepped dialog (back /
    // next / start + step counter), not terminal spam.
    this.closeLessonModal();
    this.lessonModal = new LessonModal(this.root, {
      title: copy.name,
      steps: lessonStepsFromInstructions(copy.instructions),
    });
    this.lessonModal.open();
  }

  private closeLessonModal(): void {
    this.lessonModal?.close();
    this.lessonModal = null;
  }

  /** `?` help button → interactive UI guide (learn-sql UiGuideModal parity). */
  private openUiGuide(): void {
    this.closeUiGuide();
    this.uiGuide = new UiGuideModal(this.root, {
      // Mobile parity (learn-sql openGuide): highlight the panel the guide is
      // talking about — on phones it must be the visible tab first.
      onFocusRegion: (id) => {
        if (id === 'viz') this.setMobileTab('graph');
        else if (id === 'terminal') this.setMobileTab('terminal');
      },
    });
    this.uiGuide.open();
  }

  private closeUiGuide(): void {
    this.uiGuide?.close();
    this.uiGuide = null;
  }

  private toggleNav(): void {
    const drawer = this.$('nav-drawer');
    const btn = this.root.querySelector<HTMLButtonElement>('[data-action="nav-toggle"]');
    const open = drawer.hidden;
    drawer.hidden = !open;
    drawer.classList.toggle('is-open', open);
    btn?.setAttribute('aria-expanded', String(open));
  }

  private closeNav(): void {
    const drawer = this.$('nav-drawer');
    if (!drawer) return;
    drawer.hidden = true;
    drawer.classList.remove('is-open');
    this.root
      .querySelector<HTMLButtonElement>('[data-action="nav-toggle"]')
      ?.setAttribute('aria-expanded', 'false');
  }

  /** Switch the mobile workspace tab (terminal ↔ graph); CSS does the rest. */
  private setMobileTab(tab: 'terminal' | 'graph'): void {
    this.mobileTab = tab;
    this.root.querySelector('.body')?.setAttribute('data-mobile-tab', tab);
    this.root.querySelectorAll<HTMLButtonElement>('.mobile-tab').forEach((btn) => {
      const on = btn.dataset.mobileTab === tab;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-selected', String(on));
    });
  }

  private toggleLang(): void {
    const dd = this.$('lang-dropdown');
    const btn = this.root.querySelector<HTMLButtonElement>('[data-action="lang-toggle"]');
    const open = dd.hidden;
    dd.hidden = !open;
    dd.classList.toggle('is-open', open);
    btn?.setAttribute('aria-expanded', String(open));
  }

  private closeLang(): void {
    const dd = this.$('lang-dropdown');
    if (!dd) return;
    dd.hidden = true;
    dd.classList.remove('is-open');
    this.root
      .querySelector<HTMLButtonElement>('[data-action="lang-toggle"]')
      ?.setAttribute('aria-expanded', 'false');
  }

  private toggleSupport(): void {
    const dd = this.$('support-dropdown');
    const btn = this.root.querySelector<HTMLButtonElement>('[data-action="support-toggle"]');
    const open = dd.hidden;
    dd.hidden = !open;
    dd.classList.toggle('is-open', open);
    btn?.setAttribute('aria-expanded', String(open));
  }

  private closeSupport(): void {
    const dd = this.$('support-dropdown');
    if (!dd) return;
    dd.hidden = true;
    dd.classList.remove('is-open');
    this.root
      .querySelector<HTMLButtonElement>('[data-action="support-toggle"]')
      ?.setAttribute('aria-expanded', 'false');
  }

  private async loadVisitorStat(): Promise<void> {
    // Seed the stat immediately with the last-known count (or SEED_COUNT) so
    // it is never empty or hidden, then refresh from the counter source —
    // the learn-sql VisitorStat pattern.
    this.renderVisitorStat(readCachedCount() ?? SEED_COUNT);
    try {
      this.renderVisitorStat(await loadVisitorCount());
    } catch {
      /* counter is decorative — never block the app */
    }
  }

  private renderVisitorStat(count: number): void {
    const stat = this.$('visitor-stat');
    const countEl = this.$('visitor-count');
    // The DOM may have been rebuilt (language switch) while the fetch ran.
    if (!this.root.contains(stat)) return;
    const label = count.toLocaleString('en-US');
    countEl.textContent = label;
    stat.setAttribute('aria-label', `${ui().visitorsLabel}: ${label}`);
  }

  private focusInput(): void {
    this.$<HTMLInputElement>('term-input').focus();
  }

  /** Enable/disable one nav-drawer button and sync its explanatory title. */
  private setNavButton(selector: string, disabled: boolean, title?: string): void {
    const btn = this.root.querySelector<HTMLButtonElement>(selector);
    if (!btn) return;
    if (disabled) {
      btn.setAttribute('disabled', '');
      if (title) btn.title = title;
    } else {
      btn.removeAttribute('disabled');
      btn.removeAttribute('title');
    }
  }

  private $<T extends HTMLElement>(id: string): T {
    const el = this.root.querySelector(`#${id}`);
    if (!el) throw new Error(`missing #${id}`);
    return el as T;
  }

  private println(text: string, cls: 'out' | 'err' | 'cmd' | 'meta' | 'ok' = 'out'): void {
    const scroll = this.$('term-scroll');
    const div = document.createElement('div');
    div.className = `term-line ${cls}`;
    div.textContent = text;
    scroll.appendChild(div);
    scroll.scrollTop = scroll.scrollHeight;
  }

  private async runLine(line: string): Promise<void> {
    const trimmed = line.trim();
    if (!trimmed) return;
    this.history.push(trimmed);
    this.historyIdx = this.history.length;

    // meta commands first (multi-word)
    const meta = this.handleMeta(trimmed);
    if (meta === 'handled') {
      this.refresh();
      this.focusInput();
      return;
    }

    const parts = splitCommands(trimmed);
    let errored = false;
    for (const part of parts) {
      this.println(`$ ${part}`, 'cmd');
      const cmd = parseCommand(part);
      if (!cmd) continue;
      this.undoStack.push({ state: cloneState(this.state), commandCount: this.state.commandCount });
      if (this.undoStack.length > 50) this.undoStack.shift();
      const out = execute(this.state, cmd);
      this.state = out.state;
      // Inspector diff: the undo-stack top holds the pre-command state, so
      // this diffs what the command just changed (issue #7).
      const prev = this.undoStack[this.undoStack.length - 1]?.state;
      this.lastDiffs = prev ? diffProjectFiles(prev.files, this.state.files) : [];
      // Solution gate (learn-sql): a command error is a failed attempt.
      if (out.result.error) {
        this.failedOnce = true;
        errored = true;
      }
      for (const lineText of out.result.lines) {
        this.println(lineText, out.result.error ? 'err' : 'out');
      }
    }
    // Mobile parity: the terminal tab carries a red dot while the last run
    // errored (learn-sql code-tab error dot).
    this.lastRunError = errored;
    // checkWin before refresh: a goal miss sets the solution-gate flag
    // (failedOnce) so the toolbar refresh below renders the Solution button
    // unlocked in the same keystroke — learn-sql parity.
    this.checkWin();
    this.refresh();
    this.persistSession();
    this.focusInput();
  }

  private handleMeta(line: string): 'handled' | 'pass' {
    const lower = line.toLowerCase();

    if (lower === 'help' || lower === '?') {
      this.println('LearnPkgM commands', 'meta');
      this.println('', 'out');
      this.println('  levels          open the level browser', 'out');
      this.println('  level <id>      start a level (e.g. level pip-01)', 'out');
      this.println('  lesson          open the lesson dialog (same as `objective`)', 'out');
      this.println('  goal            show goal checklist', 'out');
      this.println('  hint            show a hint for the current level', 'out');
      this.println('  solution        reveal the reference solution', 'out');
      this.println('  undo            undo last command', 'out');
      this.println('  reset           reset level / sandbox', 'out');
      this.println('  sandbox        leave the level', 'out');
      this.println('  clear           clear the terminal', 'out');
      this.println('', 'out');
      this.println('  python -m venv NAME     create venv', 'out');
      this.println('  activate NAME           switch env', 'out');
      this.println('  pip install|list|freeze|show|uninstall|check', 'out');
      this.println('  conda create|install|remove|list|env ...', 'out');
      this.println('  uv venv|pip|init|add|remove|lock|sync|run', 'out');
      return 'handled';
    }

    if (lower === 'levels') {
      this.openLevelsModal();
      this.println('Level browser opened →', 'meta');
      return 'handled';
    }

    if (lower === 'lesson' || lower === 'objective') {
      this.replayLesson();
      return 'handled';
    }

    if (lower === 'sandbox') {
      this.level = null;
      this.resetSandbox();
      this.println('Sandbox mode', 'meta');
      return 'handled';
    }

    if (lower.startsWith('level ')) {
      const id = lower.slice(6).trim();
      const lv = getLevel(id);
      if (!lv) {
        this.println(`Unknown level: ${id}`, 'err');
        return 'handled';
      }
      this.startLevel(lv);
      return 'handled';
    }

    if (lower === 'goal') {
      this.showGoal();
      return 'handled';
    }

    if (lower === 'hint') {
      if (this.level) {
        // Localized hint (WP-G): the rail used to render copy.hint — the
        // terminal is its home now. Display adapts to the OS pick.
        const hint = this.lvCopy(this.level).hint;
        if (hint) {
          this.println(`hint: ${adaptCommandDisplay(hint, getOs())}`, 'meta');
        } else {
          this.println('This level has no hint.', 'meta');
        }
      } else {
        this.println('No hint — you are in sandbox or the level has none.', 'meta');
      }
      return 'handled';
    }

    if (lower === 'solution') {
      if (!this.level) {
        this.println('No solution stored.', 'meta');
        return 'handled';
      }
      if (!this.failedOnce) {
        // Same gate as the Solution button (learn-sql): no answer before the
        // learner's first failed attempt.
        this.println(ui().solutionLocked, 'meta');
        return 'handled';
      }
      if (this.level.solution?.length) {
        this.println('Reference solution:', 'meta');
        // Display adapts to the OS pick (audit 2026-12-14).
        for (const s of this.level.solution) {
          this.println(`  ${adaptCommandDisplay(s, getOs())}`, 'ok');
        }
      } else {
        this.println('No solution stored.', 'meta');
      }
      return 'handled';
    }

    if (lower === 'undo') {
      if (this.undoStack.length === 0) {
        this.println('Nothing to undo.', 'meta');
        return 'handled';
      }
      const prev = this.undoStack.pop()!;
      this.state = prev.state;
      // The undone change is no longer "last" — the inspector diff goes empty.
      this.lastDiffs = [];
      this.println('undid last command', 'meta');
      return 'handled';
    }

    if (lower === 'reset') {
      if (this.level) {
        this.startLevel(this.level);
        this.println('Level reset.', 'meta');
      } else {
        this.resetSandbox();
        this.println('Sandbox reset.', 'meta');
      }
      return 'handled';
    }

    if (lower === 'clear') {
      this.$('term-scroll').innerHTML = '';
      return 'handled';
    }

    if (lower === 'diff' || lower === 'export' || lower === 'inspect') {
      openInspectorModal({
        diffs: this.lastDiffs,
        level: this.level,
        os: getOs(),
        initialTab: lower === 'export' ? 'export' : 'diff',
      });
      this.println(`Inspector opened (${lower}) →`, 'meta');
      return 'handled';
    }

    return 'pass';
  }

  private startLevel(lv: LevelDefinition): void {
    this.level = lv;
    this.undoStack = [];
    // A fresh level starts with no pending artifact diff.
    this.lastDiffs = [];
    // Solution gate (learn-sql): a fresh visit starts locked.
    this.failedOnce = false;
    // Celebration guard (learn-sql): every level visit may celebrate once.
    this.visitSolved = false;
    // Mobile parity (learn-sql: level start resets to the code tab) — the
    // learner lands on the terminal where the brief was just printed.
    this.lastRunError = false;
    this.setMobileTab('terminal');
    this.state = stateFromStart(lv.start);
    const copy = this.lvCopy(lv);
    this.println(`— level ${lv.id}: ${copy.name} —`, 'meta');
    this.println('', 'out');
    for (const line of copy.instructions.split('\n')) {
      this.println(line, 'out');
    }
    this.println('', 'out');
    this.println('Type `goal` for checklist · `hint` if stuck · `solution` to peek', 'meta');
    this.refresh();
    this.persistSession();
    this.focusInput();
    // Lesson auto-open and other level-start satellites hook in here
    // (P0-2 — they used to scrape the "— level …" terminal line).
    this.emitLevelStart(lv);
  }

  private resetSandbox(): void {
    this.undoStack = [];
    this.state = stateFromStart({ envs: [], activeEnv: null });
    // Sandbox entry/reset re-arms the state — no pending artifact diff.
    this.lastDiffs = [];
    this.lastRunError = false;
    this.persistSession();
    this.refresh();
  }

  /** In-progress persistence (WP-F): level id + full state across reloads. */
  private persistSession(): void {
    try {
      if (this.level) {
        localStorage.setItem(
          SESSION_KEY,
          JSON.stringify({ levelId: this.level.id, state: this.state }),
        );
      } else {
        localStorage.removeItem(SESSION_KEY);
      }
    } catch {
      /* private mode / quota */
    }
  }

  private restoreSession(): void {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as { levelId?: string; state?: ProjectState };
      const lv = parsed.levelId ? getLevel(parsed.levelId) : undefined;
      const st = parsed.state;
      if (!lv || !st || !Array.isArray(st.envs) || typeof st.files !== 'object' || st === null) {
        return;
      }
      if (!Array.isArray(st.history)) st.history = [];
      this.level = lv;
      this.state = st;
      this.undoStack = [];
      // A restored session that already meets the goal must not pop the
      // celebration on the next keystroke (learn-sql: `solved` on entry).
      this.visitSolved = compareGoal(st, lv.goal).solved;
      this.println(`session restored — level ${lv.id}`, 'meta');
    } catch {
      try {
        localStorage.removeItem(SESSION_KEY);
      } catch {
        /* ignore */
      }
    }
  }

  private nextUnsolvedLevel(): LevelDefinition | null {
    const ordered = SERIES.flatMap((s) => LEVELS.filter((l) => l.series === s.id));
    return ordered.find((l) => !this.solvedIds.has(l.id)) ?? null;
  }

  private showGoal(): void {
    if (!this.level) {
      this.println('Sandbox — no goal. Type `levels` to pick a challenge.', 'meta');
      return;
    }
    const result = compareGoal(this.state, this.level.goal);
    this.println(`Goal · ${this.level.name}`, 'meta');
    for (const c of result.checks) {
      const mark = c.ok ? '✓' : '✗';
      const detail = c.detail ? `  (${c.detail})` : '';
      this.println(`  ${mark} ${c.label}${detail}`, c.ok ? 'ok' : 'err');
    }
  }

  private checkWin(): void {
    if (!this.level) return;
    const result = compareGoal(this.state, this.level.goal);
    if (!result.solved) {
      // Solution gate (learn-sql): a run that misses the goal counts as a
      // failed attempt and unlocks the solution for the rest of this visit.
      this.failedOnce = true;
      return;
    }
    // Celebrate once per visit (learn-sql `solved` transition guard): extra
    // commands after the goal is met must not re-open the modal.
    if (this.visitSolved) return;
    this.visitSolved = true;
    // Best command count improves on every win, even for already-solved levels.
    this.recordBest(this.level.id, this.state.commandCount);
    const firstSolve = !this.solvedIds.has(this.level.id);
    if (firstSolve) {
      this.solvedIds.add(this.level.id);
      saveSolvedLevels(this.solvedIds);
      this.println('', 'out');
      this.println(`★ ${ui().solved} — ${this.lvCopy(this.level).name}`, 'ok');
      const cmds = this.state.commandCount;
      const par = this.level.par;
      if (par) {
        const score =
          cmds <= par
            ? 'under the ideal command count'
            : `${cmds} commands (ideal ${par})`;
        this.println(`  ${score}`, 'ok');
      }
      const next = this.nextUnsolvedLevel();
      this.println(
        next
          ? `  next: level ${next.id} — ${this.lvCopy(next).name} (type: level ${next.id})`
          : '  🎉 all levels solved',
        'meta',
      );
    }
    // Celebration modal + confetti + fanfare (learn-sql LevelCompleteModal parity).
    this.openCompleteModal(firstSolve);
  }

  // ── Level-complete celebration (learn-sql LevelCompleteModal parity) ────

  private openCompleteModal(firstSolve: boolean): void {
    const lv = this.level;
    if (!lv) return;
    this.closeCompleteModal();
    const next = this.nextUnsolvedLevel();
    this.completeModal = new LevelCompleteModal(this.root, {
      levelName: this.lvCopy(lv).name,
      commandsUsed: this.state.commandCount,
      par: lv.par,
      solvedCount: this.solvedIds.size,
      totalLevels: LEVELS.length,
      nextName: next ? this.lvCopy(next).name : null,
      onClose: () => {
        this.closeCompleteModal();
        this.focusInput();
      },
      onNext: () => {
        this.closeCompleteModal();
        if (next) this.startLevel(next);
      },
      onBrowse: () => {
        this.closeCompleteModal();
        this.openLevelsModal();
      },
    });
    this.completeModal.open();
    launchConfetti(4500);
    playFanfare();
    // Unified-progress satellite patches the celebration bar here (P0-2 —
    // it used to watch document.body for #complete-backdrop mutations).
    this.emitLevelComplete({ level: lv, firstSolve });
  }

  private closeCompleteModal(): void {
    this.completeModal?.close();
    this.completeModal = null;
  }

  private refresh(): void {
    // viz
    this.$('viz').innerHTML = renderGraph(this.state);

    // prompt
    const active = getActiveEnv(this.state);
    const prompt = active ? `(${active.name}) $` : '$';
    this.$('prompt').textContent = prompt;

    const u = ui();

    // toolbar level title + ideal-command meta
    if (this.level) {
      this.$('level-title').textContent = this.lvCopy(this.level).name;
      this.$('level-meta').textContent = this.level.par
        ? `${u.idealCmds}: ${this.level.par}`
        : '';
    } else {
      this.$('level-title').textContent = u.sandbox;
      this.$('level-meta').textContent = '';
    }

    // Nav-button enable/disable semantics (learn-sql): level-only actions are
    // disabled in the sandbox with an explanatory title; Undo is disabled
    // while the undo stack is empty; the sandbox button is disabled (and
    // highlighted) while already in the sandbox.
    const inLevel = !!this.level;
    const sandboxOnlyTitle = inLevel ? undefined : u.sandboxNoGoal;
    this.setNavButton('#btn-lesson', !inLevel, sandboxOnlyTitle);
    this.setNavButton('#btn-goal', !inLevel, sandboxOnlyTitle);
    this.setNavButton('#btn-hint', !inLevel, sandboxOnlyTitle);
    // Solution gate (learn-sql): locked in the sandbox, and in a level until
    // the learner's first failed attempt (command error or goal miss).
    const solutionLocked = !inLevel || !this.failedOnce;
    this.setNavButton(
      '#btn-solution',
      solutionLocked,
      inLevel && !this.failedOnce ? u.solutionLocked : sandboxOnlyTitle,
    );
    const canUndo = this.undoStack.length > 0;
    this.setNavButton('#btn-undo', !canUndo, canUndo ? undefined : u.undoNothing);
    const sandboxBtn = this.root.querySelector<HTMLButtonElement>('#btn-sandbox');
    if (sandboxBtn) {
      sandboxBtn.toggleAttribute('disabled', !inLevel);
      sandboxBtn.classList.toggle('is-active', !inLevel);
    }

    // status
    this.$('stat-env').textContent = `${u.statEnv}: ${active ? `${active.name} (${active.kind})` : '—'}`;
    this.$('stat-cmds').textContent = `${u.statCmds}: ${this.state.commandCount}`;
    this.$('stat-par').textContent = this.level?.par
      ? `${u.idealCmds}: ${this.level.par}`
      : `${u.idealCmds}: —`;
    this.$('stat-status').textContent = this.level
      ? compareGoal(this.state, this.level.goal).solved
        ? u.solved
        : u.inProgress
      : u.ready;

    // Terminal "next command" hint (learn-dvc parity): advances as the level's
    // solution steps are executed, rewinds on undo, clears in the sandbox.
    // Display adapts to the OS pick (audit 2026-12-14): a Windows learner sees
    // `X\Scripts\activate`, not `source X/bin/activate`.
    const steps = this.level ? solutionProgress(this.state, this.level.solution ?? []) : [];
    const next = steps.find((s) => !s.done)?.command ?? null;
    this.completer?.setHint(next === null ? null : adaptCommandDisplay(next, getOs()));

    // Mobile tab status (learn-sql parity): red dot on the terminal tab while
    // the last engine run errored; live package-count badge on the graph tab
    // (the ≤720px phone workspace — the elements exist at every width, the
    // tab bar itself is display:none until then).
    const dot = this.root.querySelector('#tab-terminal-dot');
    if (dot) {
      dot.classList.toggle('fail', this.lastRunError);
      (dot as HTMLElement).hidden = !this.lastRunError;
    }
    const badge = this.root.querySelector('#tab-graph-badge');
    if (badge) {
      const total = this.state.envs.reduce(
        (n, env) => n + Object.keys(env.packages).length,
        0,
      );
      badge.textContent = String(total);
    }
  }

  // ── Levels modal (learn-sql LevelsModal parity) ─────────────────────────

  private openLevelsModal(): void {
    this.closeLevelsModal();
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.id = 'levels-backdrop';
    backdrop.setAttribute('role', 'presentation');
    backdrop.innerHTML = this.levelsModalHtml();
    this.root.appendChild(backdrop);
    // Click on the backdrop itself (not the dialog) closes it.
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) this.closeLevelsModal();
    });
    backdrop.querySelectorAll<HTMLElement>('[data-close-levels]').forEach((btn) => {
      btn.addEventListener('click', () => this.closeLevelsModal());
    });
    backdrop.querySelectorAll<HTMLButtonElement>('[data-level]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lv = getLevel(btn.dataset.level ?? '');
        this.closeLevelsModal();
        if (lv) this.startLevel(lv);
      });
    });
    const exportBtn = backdrop.querySelector<HTMLButtonElement>('#btn-export-progress');
    exportBtn?.addEventListener('click', () => {
      this.exportProgressFile();
      this.showProgressToast(ui().progressExported, false);
    });
    const importBtn = backdrop.querySelector<HTMLButtonElement>('#btn-import-progress');
    const importInput = backdrop.querySelector<HTMLInputElement>('#input-import-progress');
    importBtn?.addEventListener('click', () => {
      importInput?.click();
    });
    importInput?.addEventListener('change', async () => {
      const file = importInput.files?.[0];
      if (!file) return;
      const raw = await file.text();
      importInput.value = '';
      const res = importProgressSnapshot(raw);
      if (!res.ok) {
        this.showProgressToast(
          ui().progressImportError.replace('{err}', res.error ?? 'Unknown error'),
          true,
        );
        return;
      }
      this.solvedIds = new Set<string>(loadSolvedLevels());
      notifyExtendedProgressChanged();
      this.refresh();
      const msg = ui().progressImported
        .replace('{core}', String(res.importedCore))
        .replace('{ext}', String(res.importedExtended));
      this.openLevelsModal();
      this.showProgressToast(msg, false);
    });
    backdrop
      .querySelector<HTMLButtonElement>('[data-close-levels]')
      ?.focus();
    // Concept-row satellite weaves its dashed rows in here (P0-2 — it used
    // to watch document.body for .level-row mutations).
    this.emitLevelsModalRender(backdrop);
  }

  private exportProgressFile(): void {
    const snapshot = exportProgressSnapshot();
    const json = JSON.stringify(snapshot, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'learn-pkgm-progress.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  private showProgressToast(message: string, isError: boolean): void {
    this.root.querySelector('#progress-toast')?.remove();
    const toast = document.createElement('div');
    toast.id = 'progress-toast';
    toast.className = `progress-toast${isError ? ' is-error' : ''}`;
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    toast.textContent = message;
    this.root.appendChild(toast);
    window.setTimeout(() => toast.remove(), 3500);
  }

  private closeLevelsModal(): void {
    this.root.querySelector('#levels-backdrop')?.remove();
  }

  // ── OS picker (learn-sql DialectModal parity) ────────────────────────────

  private openOsModal(): void {
    this.closeOsModal();
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.id = 'os-backdrop';
    backdrop.setAttribute('role', 'presentation');
    backdrop.innerHTML = this.osModalHtml();
    this.root.appendChild(backdrop);
    // Click on the backdrop itself (not the dialog) closes it.
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) this.closeOsModal();
    });
    backdrop.querySelectorAll<HTMLElement>('[data-close-os]').forEach((btn) => {
      btn.addEventListener('click', () => this.closeOsModal());
    });
    backdrop.querySelectorAll<HTMLButtonElement>('[data-os]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const os = btn.dataset.os;
        this.closeOsModal();
        if (isOs(os)) {
          setOs(os);
          this.println(ui().osSet.replace('{os}', OS_LABELS[os]), 'meta');
        }
      });
    });
    backdrop.querySelector<HTMLElement>('[data-close-os]')?.focus();
  }

  private closeOsModal(): void {
    this.root.querySelector('#os-backdrop')?.remove();
  }

  /** Radio-group rows (learn-sql DialectModal): label + per-OS activation note. */
  private osModalHtml(): string {
    const u = ui();
    const current = getOs();
    const why: Record<Os, string> = {
      windows: u.osWhyWindows,
      macos: u.osWhyMacos,
      linux: u.osWhyLinux,
    };
    const rows = OSES.map(
      (os) => `
        <button type="button" role="radio" aria-checked="${current === os}" class="level-row os-row${current === os ? ' current' : ''}" data-os="${os}">
          <span class="id">${OS_LABELS[os]}</span>
          <span class="name">${escapeHtml(why[os])}</span>
        </button>`,
    ).join('');
    return `
      <div class="modal levels-modal os-modal" role="dialog" aria-modal="true" aria-label="${escapeHtml(u.osTitle)}">
        <div class="modal-header">
          <h2>${escapeHtml(u.osTitle)}</h2>
          <button type="button" data-close-os>${escapeHtml(u.close)}</button>
        </div>
        <div class="modal-body">
          <p class="pick-challenge-p">${escapeHtml(u.osIntro)}</p>
          <div class="level-list" role="radiogroup" aria-label="${escapeHtml(u.osTitle)}">${rows}</div>
          <p class="pick-challenge-p">${escapeHtml(u.osEngineNote)}</p>
        </div>
        <div class="modal-footer">
          <button type="button" class="primary" data-close-os>${escapeHtml(u.close)}</button>
        </div>
      </div>`;
  }

  private recordBest(id: string, cmds: number): void {
    const prev = this.bestCounts[id];
    if (prev === undefined || cmds < prev) {
      this.bestCounts[id] = cmds;
      saveBestCounts(this.bestCounts);
    }
  }

  /** Localized level name, with Latin parentheticals isolated for fa (RTL). */
  private levelNameHtml(l: LevelDefinition): string {
    const esc = escapeHtml(levelCopyFor(l.id)?.name ?? l.name);
    if (getLocale() !== 'fa') return esc;
    return esc.replace(/\([^()]*[A-Za-z][^()]*\)/g, (m) => `<bdi>${m}</bdi>`);
  }

  private levelsModalHtml(): string {
    const u = ui();
    const totalLevels = LEVELS.length;
    const solvedTotal = LEVELS.filter((l) => this.solvedIds.has(l.id)).length;
    const pct = totalLevels > 0 ? Math.round((solvedTotal / totalLevels) * 100) : 0;
    const progressText = u.levelsProgressLabel
      .replace('{solved}', String(solvedTotal))
      .replace('{total}', String(totalLevels))
      .replace('{pct}', String(pct));

    const blocks = SERIES.map((s) => {
      const sc = seriesCopyFor(s.id);
      const seriesLevels = LEVELS.filter((l) => l.series === s.id);
      const seriesSolved = seriesLevels.filter((l) => this.solvedIds.has(l.id)).length;
      const seriesChip = u.seriesProgressLabel
        .replace('{solved}', String(seriesSolved))
        .replace('{total}', String(seriesLevels.length));
      const rows = seriesLevels
        .map((l) => {
          const solved = this.solvedIds.has(l.id);
          const isCurrent = this.level?.id === l.id;
          const par = l.par ?? 1;
          const best = this.bestCounts[l.id];
          const diffTitle = escapeHtml(u.difficultyOf.replace('{n}', String(l.difficulty)));
          const right = solved
            ? `<span class="chip ok">${escapeHtml(u.solvedLabel)} ${best ?? par}</span>`
            : `<span class="diff-dots-wrap" title="${diffTitle}" aria-label="${diffTitle}">${diffDotsHtml(l.difficulty)}</span>`;
          return `<button type="button" class="level-row${solved ? ' solved' : ''}${isCurrent ? ' current' : ''}" data-level="${l.id}">
            <span class="id">${escapeHtml(l.id)}</span>
            <span class="name">${this.levelNameHtml(l)}</span>
            <span class="par-note">${escapeHtml(formatIdealCmds(par))}</span>
            ${right}
          </button>`;
        })
        .join('');
      return `<div class="series-block">
        <div class="series-heading">
          <h3>${escapeHtml(sc?.title ?? s.title)}</h3>
          <span class="series-progress-chip${seriesSolved === seriesLevels.length && seriesLevels.length > 0 ? ' is-done' : ''}">${escapeHtml(seriesChip)}</span>
        </div>
        <div class="about">${escapeHtml(sc?.blurb ?? s.blurb)}</div>
        <div class="level-list">${rows}</div>
      </div>`;
    }).join('');

    return `
      <div class="modal levels-modal" role="dialog" aria-modal="true" aria-label="${escapeHtml(u.allLevelsTitle)}">
        <div class="modal-header levels-modal-header">
          <div class="levels-modal-title-group">
            <h2>${escapeHtml(u.allLevelsTitle)}</h2>
            <div class="level-progress-wrap">
              <div class="level-progress-label">${escapeHtml(progressText)}</div>
              <div class="level-progress-bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100">
                <div class="level-progress-fill" style="width:${pct}%"></div>
              </div>
            </div>
          </div>
          <button type="button" class="modal-close" data-close-levels aria-label="${escapeHtml(u.close)}" title="${escapeHtml(u.close)}">×</button>
        </div>
        <div class="modal-body">
          <p class="pick-challenge-p">${escapeHtml(u.pickChallenge)}</p>
          <div class="legend-box">
            <div class="legend-title">${escapeHtml(u.howToRead)}</div>
            <ul class="legend-list">
              <li>
                <span class="legend-symbol">${diffDotsHtml(3)}</span>
                <span class="legend-text"><strong>${escapeHtml(u.difficultyTerm)}</strong> ${escapeHtml(u.difficultyDesc)}</span>
              </li>
              <li>
                <span class="legend-symbol par-preview">${escapeHtml(formatIdealCmds(3))}</span>
                <span class="legend-text"><strong>${escapeHtml(u.idealTerm)}</strong> ${escapeHtml(u.idealDesc)}</span>
              </li>
              <li>
                <span class="legend-symbol"><span class="chip ok">${escapeHtml(u.solvedLabel)} 3</span></span>
                <span class="legend-text"><strong>${escapeHtml(u.solvedTerm)}</strong> ${escapeHtml(u.solvedDesc)}</span>
              </li>
            </ul>
          </div>
          ${blocks}
        </div>
        <div class="modal-footer levels-modal-footer">
          <div class="progress-io-actions">
            <button type="button" id="btn-export-progress">${escapeHtml(u.exportProgress)}</button>
            <button type="button" id="btn-import-progress">${escapeHtml(u.importProgress)}</button>
            <input type="file" id="input-import-progress" accept=".json" hidden />
          </div>
          <button type="button" class="primary" data-close-levels>${escapeHtml(u.close)}</button>
        </div>
      </div>`;
  }
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/** Five equal-size difficulty dots; filled count = difficulty 1–5 (learn-sql). */
function diffDotsHtml(difficulty: number): string {
  const n = Math.max(0, Math.min(5, difficulty));
  const dots = Array.from(
    { length: 5 },
    (_, i) => `<i class="diff-dot${i < n ? ' on' : ''}"></i>`,
  ).join('');
  return `<span class="diff-dots">${dots}</span>`;
}

/** Localized ideal-command note (learn-sql formatIdealCmds, commands not queries). */
function formatIdealCmds(par: number): string {
  const loc = getLocale();
  if (loc === 'fa') return `ایده‌آل ${par} دستور`;
  if (loc === 'de') return `ideal ${par} Befehl${par === 1 ? '' : 'e'}`;
  return `ideal ${par} cmd${par === 1 ? '' : 's'}`;
}
