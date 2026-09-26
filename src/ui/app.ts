/**
 * LearnPkgM application shell: terminal + SVG viz + level rail.
 * Mirrors LGB's sandbox/levels loop without a framework.
 */

import type { LevelDefinition, ProjectState } from '../core/types';
import { cloneState, stateFromStart, getActiveEnv } from '../core/state';
import { compareGoal } from '../core/compare';
import { execute } from '../commands/exec';
import { parseCommand, splitCommands } from '../commands/parse';
import { LEVELS, SERIES, getLevel } from '../levels/levels';
import { renderGraph } from '../viz/graph';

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
  private showHelp = false;

  constructor(private root: HTMLElement) {
    this.state = stateFromStart({
      envs: [{ name: '.venv', kind: 'venv', python: '3.12' }],
      activeEnv: '.venv',
    });
    this.root.innerHTML = this.shellHtml();
    this.bind();
    this.refresh();
    this.println('LearnPkgM — package & environment golf', 'meta');
    this.println('sandbox mode · type `help` · `levels` to start learning', 'meta');
    this.println('', 'out');
    this.println('Try: pip install flask==3.0.3', 'out');
    this.focusInput();
  }

  private shellHtml(): string {
    return `
      <header class="hud">
        <div class="brand">learn<span>·</span>pkgm</div>
        <div class="mode-pill" id="mode-pill">SANDBOX</div>
        <div class="hud-actions">
          <button type="button" data-cmd="undo">undo</button>
          <button type="button" data-cmd="reset">reset</button>
          <button type="button" data-cmd="goal">goal</button>
          <button type="button" data-cmd="levels">levels</button>
          <button type="button" data-cmd="help">help</button>
        </div>
      </header>
      <div class="body">
        <section class="panel terminal">
          <div class="term-scroll" id="term-scroll"></div>
          <div class="term-input-row">
            <span class="term-prompt" id="prompt">$</span>
            <input class="term-input" id="term-input" spellcheck="false" autocomplete="off" placeholder="pip install requests" />
          </div>
        </section>
        <section class="panel">
          <div class="panel-header"><span class="dot"></span> visualization</div>
          <div class="panel-body viz-scroll" id="viz"></div>
        </section>
        <section class="panel">
          <div class="panel-header"><span class="dot"></span> <span id="rail-title">levels</span></div>
          <div class="panel-body" id="rail"></div>
        </section>
      </div>
      <footer class="status">
        <span id="stat-env">env: —</span>
        <span id="stat-cmds">cmds: 0</span>
        <span id="stat-par">par: —</span>
        <span id="stat-status">ready</span>
      </footer>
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

    this.root.querySelectorAll<HTMLButtonElement>('[data-cmd]').forEach((btn) => {
      btn.addEventListener('click', () => {
        void this.runLine(btn.dataset.cmd ?? '');
      });
    });
  }

  private focusInput(): void {
    this.$<HTMLInputElement>('term-input').focus();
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
  }

  private handleMeta(line: string): 'handled' | 'pass' {
    const lower = line.toLowerCase();

    if (lower === 'help' || lower === '?') {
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
      this.println('  pip install|list|freeze|show|uninstall', 'out');
      this.println('  conda create|install|remove|list|env ...', 'out');
      this.println('  uv venv|pip|init|add|remove|lock|sync|run', 'out');
      return 'handled';
    }

    if (lower === 'levels') {
      this.showHelp = false;
      this.level = null;
      this.renderRail('levels');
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
    this.println(`— level ${lv.id}: ${lv.name} —`, 'meta');
    this.println('', 'out');
    for (const line of lv.instructions.split('\n')) {
      this.println(line, 'out');
    }
    this.println('', 'out');
    this.println('Type `goal` for checklist · `hint` if stuck · `solution` to peek', 'meta');
    this.refresh();
  }

  private resetSandbox(): void {
    this.undoStack = [];
    this.state = stateFromStart({
      envs: [{ name: '.venv', kind: 'venv', python: '3.12' }],
      activeEnv: '.venv',
    });
    this.refresh();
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
    if (this.solvedIds.has(this.level.id)) return;
    this.solvedIds.add(this.level.id);
    saveSolved(this.solvedIds);
    this.println('', 'out');
    this.println('★ Level solved!', 'ok');
    const cmds = this.state.commandCount;
    const par = this.level.par;
    if (par) {
      const score = cmds <= par ? 'under par' : `${cmds} commands (par ${par})`;
      this.println(`  ${score}`, 'ok');
    }
    this.println('  `levels` for the next challenge', 'meta');
  }

  private refresh(): void {
    // viz
    this.$('viz').innerHTML = renderGraph(this.state);

    // prompt
    const active = getActiveEnv(this.state);
    const prompt = active ? `(${active.name}) $` : '$';
    this.$('prompt').textContent = prompt;

    // mode pill
    const pill = this.$('mode-pill');
    if (this.level) {
      pill.textContent = this.level.id.toUpperCase();
      pill.classList.add('level');
      this.$('rail-title').textContent = 'level';
    } else {
      pill.textContent = 'SANDBOX';
      pill.classList.remove('level');
      this.$('rail-title').textContent = this.showHelp ? 'help' : 'levels';
    }

    // status
    this.$('stat-env').textContent = `env: ${active ? `${active.name} (${active.kind})` : '—'}`;
    this.$('stat-cmds').textContent = `cmds: ${this.state.commandCount}`;
    this.$('stat-par').textContent = this.level?.par
      ? `par: ${this.level.par}`
      : 'par: —';
    this.$('stat-status').textContent = this.level
      ? compareGoal(this.state, this.level.goal).solved
        ? 'solved'
        : 'in progress'
      : 'ready';

    this.renderRail();
  }

  private renderRail(force?: 'levels' | 'help'): void {
    const rail = this.$('rail');
    if (this.level) {
      rail.innerHTML = this.levelRailHtml();
      this.bindRail();
      return;
    }
    if (force === 'help' || (this.showHelp && force !== 'levels')) {
      rail.innerHTML = this.helpRailHtml();
      return;
    }
    rail.innerHTML = this.levelsRailHtml();
    this.bindRail();
  }

  private levelRailHtml(): string {
    const lv = this.level!;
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

    return `
      ${solved ? `<div class="solved-banner">★ solved — ${escapeHtml(lv.name)}</div>` : ''}
      <h2 class="level-title">${escapeHtml(lv.name)}</h2>
      <div class="level-instructions">${escapeHtml(lv.instructions)}</div>
      <div class="panel-header" style="padding-left:0;border:none">goal checklist</div>
      <ul class="goal-list">${items}</ul>
      ${lv.hint ? `<div class="hint-box">hint\n${escapeHtml(lv.hint)}</div>` : ''}
    `;
  }

  private levelsRailHtml(): string {
    const blocks = SERIES.map((s) => {
      const levels = LEVELS.filter((l) => l.series === s.id);
      const btns = levels
        .map((l) => {
          const done = this.solvedIds.has(l.id) ? 'done' : '';
          const par = l.par ? `par ${l.par}` : '';
          return `<button type="button" class="level-btn ${done}" data-level="${l.id}">
            <span>${done ? '✓ ' : ''}${escapeHtml(l.name)}</span>
            <span class="par">${par}</span>
          </button>`;
        })
        .join('');
      return `<div class="series-block">
        <h3>${escapeHtml(s.title)}</h3>
        <p>${escapeHtml(s.blurb)}</p>
        ${btns}
      </div>`;
    }).join('');

    return `<div class="series-list">${blocks}</div>`;
  }

  private helpRailHtml(): string {
    return `<div class="help-table">
      <b>pip</b><br/>
      python -m venv NAME<br/>
      activate NAME<br/>
      pip install pkg[==ver]<br/>
      pip install -r requirements.txt<br/>
      pip uninstall pkg<br/>
      pip list · freeze · show<br/><br/>
      <b>conda</b><br/>
      conda create -n NAME python=3.11<br/>
      conda install pkg<br/>
      conda remove pkg<br/>
      conda list · conda env list<br/>
      conda env export<br/>
      conda env create -f environment.yml<br/><br/>
      <b>uv</b><br/>
      uv venv [NAME]<br/>
      uv pip install pkg<br/>
      uv init · uv add pkg<br/>
      uv lock · uv sync · uv run<br/><br/>
      <b>meta</b><br/>
      levels · level id · goal · hint<br/>
      solution · undo · reset · clear
    </div>`;
  }

  private bindRail(): void {
    this.root.querySelectorAll<HTMLButtonElement>('[data-level]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lv = getLevel(btn.dataset.level ?? '');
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
