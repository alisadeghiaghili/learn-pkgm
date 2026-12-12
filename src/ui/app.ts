/**
 * LearnPkgM application shell: house-style toolbar + terminal + SVG viz + level rail.
 * Mirrors the learn-dvc / learn-sql suite pattern (WP-C):
 * brand · level title · language menu · hamburger nav drawer with the nav
 * buttons, visitor counter (between Sandbox and Help), help, GitHub and the
 * support dropdown — the same toolbar grouping as learn-sql.
 * Engine wiring is unchanged.
 */

import type { LevelDefinition, ProjectState } from '../core/types';
import { cloneState, stateFromStart, getActiveEnv } from '../core/state';
import { compareGoal } from '../core/compare';
import { execute } from '../commands/exec';
import { parseCommand, splitCommands } from '../commands/parse';
import { LEVELS, SERIES, getLevel } from '../levels/levels';
import { renderGraph } from '../viz/graph';
import { LOCALES, getLocale, setLocale, ui, applyDocumentLocale, levelCopyFor, seriesCopyFor } from '../i18n';
import { loadVisitorCount, readCachedCount, SEED_COUNT } from './visitor-counter';

const GH_URL = 'https://github.com/alisadeghiaghili/learn-pkgm';
const COFFEE_URL = 'https://www.buymeacoffee.com/alisadeghil';
const COFFEEBEDE_URL = 'https://www.coffeebede.com/alisadeghiaghili';
const SESSION_KEY = 'learn-pkgm-session';
const ONBOARDED_KEY = 'learn-pkgm-onboarded';
const BEST_KEY = 'learn-pkgm-best';

// GitHub mark — identical path to learn-dvc / learn-sql toolbars.
const GH_MARK =
  '<svg class="gh-mark" viewBox="0 0 16 16" aria-hidden="true" width="18" height="18"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>';

interface HistoryEntry {
  state: ProjectState;
  commandCount: number;
}

export class App {
  private state: ProjectState;
  private undoStack: HistoryEntry[] = [];
  private history: string[] = [];
  private historyIdx = -1;
  private level: LevelDefinition | null = null;
  private solvedIds = new Set<string>(loadSolved());
  /** Best (lowest) command count per solved level — the levels-modal chip. */
  private bestCounts: Record<string, number> = loadBest();
  private showHelp = false;
  private sessionRestored = false;
  private globalEventsBound = false;

  constructor(private root: HTMLElement) {
    // Sandbox starts EMPTY (WP-F): pre-creating .venv contradicted pip-01.
    this.state = stateFromStart({ envs: [], activeEnv: null });
    applyDocumentLocale();
    this.mount();
  }

  /** (Re)build the DOM. Called once at start and again on language switch. */
  private mount(): void {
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
    this.maybeShowOnboarding();
  }

  private shellHtml(): string {
    const u = ui();
    const current = getLocale();
    const langItems = LOCALES.map(
      (loc) =>
        `<button type="button" class="lang-option${current === loc ? ' on' : ''}" data-lang="${loc}" role="menuitem" aria-checked="${current === loc}">${loc.toUpperCase()}</button>`,
    ).join('');
    return `
      <header class="toolbar">
        <div class="brand">learn<span>·</span>pkgm</div>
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
            <button type="button" data-action="lesson" id="btn-lesson">${escapeHtml(u.lesson)}</button>
            <button type="button" data-action="goal" id="btn-goal">${escapeHtml(u.goal)}</button>
            <button type="button" data-action="hint" id="btn-hint">${escapeHtml(u.hint)}</button>
            <button type="button" data-action="solution" id="btn-solution">${escapeHtml(u.solution)}</button>
            <button type="button" class="nav-btn-undo" data-action="undo" id="btn-undo">${escapeHtml(u.undo)}</button>
            <button type="button" data-action="reset">${escapeHtml(u.reset)}</button>
            <button type="button" data-action="sandbox" id="btn-sandbox" class="ghost">${escapeHtml(u.sandboxBtn)}</button>
            <!-- Visitor count sits between Sandbox and Help, per the learn-sql
                 product decision — same toolbar grouping as the nav buttons. -->
            <span class="tb-stat visitors" id="visitor-stat" title="${escapeHtml(u.visitorsTitle)}">
              <svg class="visitor-icon" viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M8 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm2-3a2 2 0 1 1-4 0 2 2 0 0 1 4 0zm4 8c0-2.21-2.69-4-6-4s-6 1.79-6 4v1h12v-1zm-1.07 0H3.07C3.56 11.83 5.48 11 8 11s4.44.83 4.93 2z"/></svg>
              <span class="visitor-count" id="visitor-count" dir="ltr"></span>
            </span>
            <button type="button" class="help-btn" data-action="help" title="${escapeHtml(u.help)}" aria-label="${escapeHtml(u.help)}">?</button>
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
      <div class="body">
        <section class="panel terminal" dir="ltr">
          <div class="panel-header"><span class="dot"></span> terminal</div>
          <div class="term-scroll" id="term-scroll"></div>
          <div class="term-input-row">
            <span class="term-prompt" id="prompt">$</span>
            <input class="term-input" id="term-input" spellcheck="false" autocomplete="off" placeholder="pip install requests" dir="ltr" aria-label="Terminal — type a packaging command" />
          </div>
        </section>
        <section class="panel">
          <div class="panel-header"><span class="dot"></span> visualization</div>
          <div class="panel-body viz-scroll" id="viz"></div>
        </section>
        <section class="panel">
          <div class="panel-header"><span class="dot"></span> <span id="rail-title">${escapeHtml(u.railLevels)}</span></div>
          <div class="panel-body" id="rail"></div>
        </section>
      </div>
      <footer class="status">
        <span id="stat-env">${escapeHtml(u.statEnv)}: —</span>
        <span id="stat-cmds">${escapeHtml(u.statCmds)}: 0</span>
        <span id="stat-par">${escapeHtml(u.par)}: —</span>
        <span id="stat-status">${escapeHtml(u.ready)}</span>
      </footer>
      <div class="onboarding" id="onboarding" hidden>
        <div class="onboarding-card" role="dialog" aria-modal="true" aria-labelledby="onb-title">
          <h2 id="onb-title">Welcome to LearnPkgM</h2>
          <p class="onb-lead">A simulator where package management is visible. Nothing here can break your real machine.</p>
          <div class="onb-grid">
            <div class="onb-item"><b>pip &amp; PyPI</b><p>pip installs Python packages from PyPI, the public registry. Pins, ranges and dependency graphs are its native language.</p></div>
            <div class="onb-item"><b>venv</b><p>A virtualenv isolates one project's packages from every other project's. Activate it, and pip installs land there — nowhere else.</p></div>
            <div class="onb-item"><b>conda</b><p>conda manages environments AND non-Python binaries (GDAL, CUDA…). It solves across languages; pip only sees Python.</p></div>
            <div class="onb-item"><b>uv</b><p>The modern toolkit: a blazing pip-compatible installer, plus project mode with pyproject.toml and a real lockfile.</p></div>
          </div>
          <div class="onb-actions">
            <button type="button" class="onb-start" data-onb="start">Start with level pip-01</button>
            <button type="button" class="onb-skip" data-onb="skip">Explore the sandbox</button>
          </div>
        </div>
      </div>
    `;
  }

  private bind(): void {
    const input = this.$<HTMLInputElement>('term-input');
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const line = input.value;
        input.value = '';
        void this.runLine(line);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (this.historyIdx > 0) {
          this.historyIdx--;
          input.value = this.history[this.historyIdx] ?? '';
        }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (this.historyIdx < this.history.length - 1) {
          this.historyIdx++;
          input.value = this.history[this.historyIdx] ?? '';
        } else {
          this.historyIdx = this.history.length;
          input.value = '';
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
        }
      });
    }

    // Onboarding overlay (first run)
    this.root.querySelectorAll<HTMLButtonElement>('[data-onb]').forEach((btn) => {
      btn.addEventListener('click', () => {
        try {
          localStorage.setItem(ONBOARDED_KEY, '1');
        } catch {
          /* ignore */
        }
        this.$('onboarding').hidden = true;
        if (btn.dataset.onb === 'start') {
          const lv = getLevel('pip-01');
          if (lv) this.startLevel(lv);
        } else {
          this.focusInput();
        }
      });
    });

    this.bindRail();
  }

  private maybeShowOnboarding(): void {
    let seen = false;
    try {
      seen = localStorage.getItem(ONBOARDED_KEY) === '1';
    } catch {
      /* ignore */
    }
    if (seen) return;
    this.$('onboarding').hidden = false;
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
        this.handleMeta('help');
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
    this.println(`— level ${lv.id}: ${copy.name} —`, 'meta');
    this.println('', 'out');
    for (const line of copy.instructions.split('\n')) {
      this.println(line, 'out');
    }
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
    for (const part of parts) {
      this.println(`$ ${part}`, 'cmd');
      const cmd = parseCommand(part);
      if (!cmd) continue;
      this.undoStack.push({ state: cloneState(this.state), commandCount: this.state.commandCount });
      if (this.undoStack.length > 50) this.undoStack.shift();
      const out = execute(this.state, cmd);
      this.state = out.state;
      for (const lineText of out.result.lines) {
        this.println(lineText, out.result.error ? 'err' : 'out');
      }
    }
    this.refresh();
    this.checkWin();
    this.persistSession();
    this.focusInput();
  }

  private handleMeta(line: string): 'handled' | 'pass' {
    const lower = line.toLowerCase();

    if (lower === 'help' || lower === '?') {
      // Show the command reference in the rail as well as the terminal.
      this.showHelp = true;
      this.println('LearnPkgM commands', 'meta');
      this.println('', 'out');
      this.println('  levels          open the level browser', 'out');
      this.println('  level <id>      start a level (e.g. level pip-01)', 'out');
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
      this.showHelp = false;
      this.openLevelsModal();
      this.println('Level browser opened →', 'meta');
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
      if (this.level?.hint) {
        this.println(`hint: ${this.level.hint}`, 'meta');
      } else {
        this.println('No hint — you are in sandbox or the level has none.', 'meta');
      }
      return 'handled';
    }

    if (lower === 'solution') {
      if (this.level?.solution?.length) {
        this.println('Reference solution:', 'meta');
        for (const s of this.level.solution) this.println(`  ${s}`, 'ok');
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

    return 'pass';
  }

  private startLevel(lv: LevelDefinition): void {
    this.level = lv;
    this.undoStack = [];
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
  }

  private resetSandbox(): void {
    this.undoStack = [];
    this.state = stateFromStart({ envs: [], activeEnv: null });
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
    if (!result.solved) return;
    // Best command count improves on every win, even for already-solved levels.
    this.recordBest(this.level.id, this.state.commandCount);
    if (this.solvedIds.has(this.level.id)) return;
    this.solvedIds.add(this.level.id);
    saveSolved(this.solvedIds);
    this.println('', 'out');
    this.println(`★ ${ui().solved} — ${this.lvCopy(this.level).name}`, 'ok');
    const cmds = this.state.commandCount;
    const par = this.level.par;
    if (par) {
      const score = cmds <= par ? 'under par' : `${cmds} commands (${ui().par} ${par})`;
      this.println(`  ${score}`, 'ok');
    }
    const next = this.nextUnsolvedLevel();
    this.println(
      next
        ? `  next: level ${next.id} — ${this.lvCopy(next).name} (or press the next button)`
        : '  🎉 all levels solved',
      'meta',
    );
    // Re-render so the solved banner + next-level button reflect the new state.
    this.refresh();
  }

  private refresh(): void {
    // viz
    this.$('viz').innerHTML = renderGraph(this.state);

    // prompt
    const active = getActiveEnv(this.state);
    const prompt = active ? `(${active.name}) $` : '$';
    this.$('prompt').textContent = prompt;

    const u = ui();

    // toolbar level title + par meta
    if (this.level) {
      this.$('level-title').textContent = this.lvCopy(this.level).name;
      this.$('level-meta').textContent = this.level.par
        ? `${u.par}: ${this.level.par}`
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
    this.setNavButton('#btn-solution', !inLevel, sandboxOnlyTitle);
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
      ? `${u.par}: ${this.level.par}`
      : `${u.par}: —`;
    this.$('stat-status').textContent = this.level
      ? compareGoal(this.state, this.level.goal).solved
        ? u.solved
        : u.inProgress
      : u.ready;

    this.renderRail();
  }

  private renderRail(force?: 'levels' | 'help'): void {
    const rail = this.$('rail');
    const u = ui();
    if (this.level) {
      rail.innerHTML = this.levelRailHtml();
      this.bindRail();
      this.$('rail-title').textContent = u.railLevel;
      return;
    }
    if (force === 'help' || (this.showHelp && force !== 'levels')) {
      rail.innerHTML = this.helpRailHtml();
      this.$('rail-title').textContent = u.railHelp;
      return;
    }
    rail.innerHTML = this.browseRailHtml();
    this.bindRail();
    this.$('rail-title').textContent = u.railLevels;
  }

  private levelRailHtml(): string {
    const lv = this.level!;
    const u = ui();
    const copy = this.lvCopy(lv);
    const result = compareGoal(this.state, lv.goal);
    const solved = result.solved;
    const items = result.checks
      .map((c) => {
        const cls = c.ok ? 'ok' : 'bad';
        const mark = c.ok ? '✓' : '·';
        const detail = c.detail ? ` — ${c.detail}` : '';
        return `<li class="${cls}"><span class="mark">${mark}</span><span>${escapeHtml(c.label)}${escapeHtml(detail)}</span></li>`;
      })
      .join('');

    const next = solved ? this.nextUnsolvedLevel() : null;
    const nextHtml = solved
      ? next
        ? `<button type="button" class="next-btn" data-next-level="${next.id}">next: ${escapeHtml(next.name)} →</button>`
        : ' 🎉 all levels solved'
      : '';
    return `
      ${solved ? `<div class="solved-banner">★ ${escapeHtml(u.solved)} — ${escapeHtml(copy.name)}${nextHtml}</div>` : ''}
      <h2 class="level-title-rail">${escapeHtml(copy.name)}</h2>
      <div class="level-instructions">${escapeHtml(copy.instructions)}</div>
      <div class="panel-header" style="padding-left:0;border:none">${escapeHtml(u.goalChecklist)}</div>
      <ul class="goal-list">${items}</ul>
      ${copy.hint ? `<div class="hint-box">${escapeHtml(u.hint)}\n${escapeHtml(copy.hint)}</div>` : ''}
    `;
  }

  /** Sandbox empty state: progress + a button that opens the levels modal. */
  private browseRailHtml(): string {
    const u = ui();
    const solvedCount = LEVELS.filter((l) => this.solvedIds.has(l.id)).length;
    const pct = LEVELS.length ? Math.round((solvedCount / LEVELS.length) * 100) : 0;
    const kept = u.progressKept
      .replace('{solved}', String(solvedCount))
      .replace('{total}', String(LEVELS.length));
    return `<div class="browse-rail">
      <p class="pick-challenge-p">${escapeHtml(kept)}</p>
      <div class="rail-progress">
        <span>progress ${solvedCount}/${LEVELS.length}</span>
        <div class="rail-bar" role="progressbar" aria-valuenow="${solvedCount}" aria-valuemin="0" aria-valuemax="${LEVELS.length}"><div class="rail-bar-fill" style="width:${pct}%"></div></div>
      </div>
      <button type="button" class="browse-btn" data-open-levels>${escapeHtml(u.browseLevels)}</button>
    </div>`;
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
    backdrop
      .querySelector<HTMLButtonElement>('[data-close-levels]')
      ?.focus();
  }

  private closeLevelsModal(): void {
    this.root.querySelector('#levels-backdrop')?.remove();
  }

  private recordBest(id: string, cmds: number): void {
    const prev = this.bestCounts[id];
    if (prev === undefined || cmds < prev) {
      this.bestCounts[id] = cmds;
      saveBest(this.bestCounts);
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
    const blocks = SERIES.map((s) => {
      const sc = seriesCopyFor(s.id);
      const rows = LEVELS.filter((l) => l.series === s.id)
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
        <h3>${escapeHtml(sc?.title ?? s.title)}</h3>
        <div class="about">${escapeHtml(sc?.blurb ?? s.blurb)}</div>
        <div class="level-list">${rows}</div>
      </div>`;
    }).join('');

    return `
      <div class="modal levels-modal" role="dialog" aria-modal="true" aria-label="${escapeHtml(u.allLevelsTitle)}">
        <div class="modal-header">
          <h2>${escapeHtml(u.allLevelsTitle)}</h2>
          <button type="button" data-close-levels>${escapeHtml(u.close)}</button>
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
        <div class="modal-footer">
          <button type="button" class="primary" data-close-levels>${escapeHtml(u.close)}</button>
        </div>
      </div>`;
  }

  private helpRailHtml(): string {
    return `<div class="help-table">
      <b>pip</b><br/>
      python -m venv NAME<br/>
      activate NAME<br/>
      pip install pkg[==ver]<br/>
      pip install -r requirements.txt<br/>
      pip uninstall pkg<br/>
      pip list · freeze · show · check<br/><br/>
      <b>conda</b><br/>
      conda create -n NAME python=3.11<br/>
      conda install pkg<br/>
      conda remove pkg<br/>
      conda list · conda env list<br/>
      conda env export<br/>
      conda env create -f environment.yml<br/><br/>
      <b>uv</b><br/>
      uv venv [NAME] [--python X.Y]<br/>
      uv pip install pkg<br/>
      uv init · uv add pkg<br/>
      uv lock · uv sync · uv run<br/><br/>
      <b>meta</b><br/>
      levels · level id · goal · hint<br/>
      solution · undo · reset · clear
    </div>`;
  }

  private bindRail(): void {
    this.root.querySelectorAll<HTMLButtonElement>('[data-open-levels]').forEach((btn) => {
      btn.addEventListener('click', () => this.openLevelsModal());
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-level]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lv = getLevel(btn.dataset.level ?? '');
        if (lv) this.startLevel(lv);
      });
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-next-level]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lv = getLevel(btn.dataset.nextLevel ?? '');
        if (lv) this.startLevel(lv);
      });
    });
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

function loadSolved(): string[] {
  try {
    const raw = localStorage.getItem('learn-pkgm-solved');
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function saveSolved(ids: Set<string>): void {
  try {
    localStorage.setItem('learn-pkgm-solved', JSON.stringify([...ids]));
  } catch {
    /* ignore quota */
  }
}

function loadBest(): Record<string, number> {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : null;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, number>;
    }
    return {};
  } catch {
    return {};
  }
}

function saveBest(best: Record<string, number>): void {
  try {
    localStorage.setItem(BEST_KEY, JSON.stringify(best));
  } catch {
    /* ignore quota */
  }
}
