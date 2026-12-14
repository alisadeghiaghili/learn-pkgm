/**
 * Tab word-completion for the terminal input — learn-dvc parity.
 *
 * Behaviour (same as learn-dvc's TerminalView):
 *  - A faded "ghost" suffix shows the rest of the current word (or the next
 *    word after a space), measured against the input's real font metrics.
 *  - Tab completes ONE word at a time (bash-like); repeating Tab cycles
 *    through the candidates, with a `Tab word n/m` preview line. When the
 *    current word is already complete, Tab advances to the NEXT word.
 *  - Esc clears the input and the cycle state.
 *
 * Candidates come from three pools, hint-first order preserved:
 *  1. extra completions injected by the app (the current level's solution),
 *  2. a built-in library of packaging + meta commands,
 *  3. the command history, most recent first.
 */

const BASE_COMMANDS = [
  // venv / activation
  'python -m venv .venv',
  'python -m venv dev',
  'source .venv/bin/activate',
  'source dev/bin/activate',
  '.venv\\Scripts\\activate',
  'deactivate',
  // pip
  'pip install requests',
  'pip install -r requirements.txt',
  'pip install -e .',
  'pip install .',
  'pip install --upgrade requests',
  'pip install flask==2.3.3',
  'pip list',
  'pip list --outdated',
  'pip freeze',
  'pip show flask',
  'pip uninstall requests',
  'pip check',
  'python -m pip install requests',
  'python -m pip install -U pip',
  // conda
  'conda create -n demo python=3.12',
  'conda activate demo',
  'conda install requests',
  'conda remove requests',
  'conda list',
  'conda env list',
  'conda env export',
  'conda env create -f environment.yml',
  // uv
  'uv venv',
  'uv init',
  'uv add requests',
  'uv remove requests',
  'uv pip install requests',
  'uv pip freeze',
  'uv lock',
  'uv sync',
  'uv run pytest',
  'uv python list',
  'uv tool install rich',
  // poetry (track since v1.10 — audit 2026-12-14: Tab never offered it)
  'poetry new mypkg',
  'poetry add requests',
  'poetry install',
  'poetry lock',
  'poetry remove requests',
  'poetry show',
  // pipx
  'pipx install rich',
  'pipx list',
  // shell extras (audit 2026-12-14)
  'pip-audit',
  'python -c "import sys"',
  // meta commands
  'levels',
  'level pip-01',
  'lesson',
  'goal',
  'hint',
  'solution',
  'undo',
  'reset',
  'sandbox',
  'clear',
  'help',
];

interface WordState {
  /** Words fully before the caret/current token. */
  head: string[];
  /** Partial current token (empty when the line ends with a space). */
  current: string;
  /** True when the user finished a token with whitespace. */
  afterSpace: boolean;
}

function parseLine(value: string): WordState {
  const endsWithSpace = /\s$/.test(value);
  const trimmed = value.replace(/\s+$/, '');
  if (!trimmed) {
    return { head: [], current: '', afterSpace: endsWithSpace };
  }
  const parts = trimmed.split(/\s+/);
  if (endsWithSpace) {
    return { head: parts, current: '', afterSpace: true };
  }
  return { head: parts.slice(0, -1), current: parts[parts.length - 1]!, afterSpace: false };
}

function escapeHtml(s: string): string {
  return s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

export interface CompleterOptions {
  /** App-injected candidates (e.g. the current level's solution commands). */
  getExtra: () => string[];
  /** Command history, oldest first — completions prefer recent entries. */
  getHistory: () => string[];
}

export class TabCompleter {
  /** Next-command guidance from the app (learn-dvc setHint parity). */
  private hint: string | null = null;
  /** Candidates for the *current word*, cycled by repeated Tab. */
  private wordCycle: string[] = [];
  private wordIdx = 0;
  private wordKey = '';
  private measureCtx: CanvasRenderingContext2D | null = null;

  constructor(
    private input: HTMLInputElement,
    private ghost: HTMLElement,
    private hintEl: HTMLElement | null,
    private opts: CompleterOptions,
  ) {}

  /** Bind the keydown/input listeners. Call once after the DOM is built. */
  attach(): void {
    this.input.addEventListener('keydown', (e) => this.onKey(e));
    this.input.addEventListener('input', () => this.syncGhost());
  }

  /** Next-command guidance: shown as a `Next: …` line and offered first. */
  setHint(command: string | null): void {
    this.hint = command ?? null;
    this.renderHintLine();
  }

  /** Clear the cycle state (after Enter / history navigation) and re-sync. */
  reset(): void {
    this.wordCycle = [];
    this.wordKey = '';
    this.renderHintLine();
    this.syncGhost();
  }

  private allCompletions(): string[] {
    return [
      ...new Set<string>([
        ...this.opts.getExtra().filter(Boolean),
        ...BASE_COMMANDS,
        ...this.opts.getHistory().slice().reverse(),
      ]),
    ];
  }

  /** Full commands that share the same head words + current token prefix. */
  private matchingCommands(head: string[], current: string): string[] {
    const cur = current.toLowerCase();
    return this.allCompletions().filter((cmd) => {
      const words = cmd.split(/\s+/);
      if (words.length <= head.length) {
        // Allow an exact head match only when a current token is expected.
        if (head.length && words.length === head.length) {
          return words.every((w, i) => w === head[i]);
        }
        return false;
      }
      for (let i = 0; i < head.length; i++) {
        if (words[i] !== head[i]) return false;
      }
      if (!cur) return true;
      return (words[head.length] ?? '').toLowerCase().startsWith(cur);
    });
  }

  /** Distinct next-word options in order. */
  private nextWords(head: string[], current: string): string[] {
    const matches = this.matchingCommands(head, current);
    const words: string[] = [];
    const push = (w: string | undefined) => {
      if (!w) return;
      if (!words.includes(w)) words.push(w);
    };
    // The hint's next word comes first when its head matches (learn-dvc).
    if (this.hint) {
      const hw = this.hint.split(/\s+/);
      const okHead = head.every((h, i) => hw[i] === h);
      if (okHead) push(hw[head.length]);
    }
    for (const cmd of matches) {
      push(cmd.split(/\s+/)[head.length]);
    }
    return words.filter((w) => !current || w.toLowerCase().startsWith(current.toLowerCase()));
  }

  /** True when `word` is an exact token at this position in the vocabulary. */
  private isCompleteWord(head: string[], word: string): boolean {
    return this.allCompletions().some((cmd) => {
      const words = cmd.split(/\s+/);
      return words.length > head.length && words[head.length] === word;
    });
  }

  private measureText(text: string): number {
    if (!this.measureCtx) {
      this.measureCtx = document.createElement('canvas').getContext('2d');
    }
    const ctx = this.measureCtx;
    if (!ctx) return text.length * 7.2;
    const cs = getComputedStyle(this.input);
    ctx.font = `${cs.fontSize} ${cs.fontFamily}` || '13px monospace';
    return ctx.measureText(text).width;
  }

  /**
   * Ghost shows the *rest of the current word* (or the next word after a
   * space, or the next word once the current one is complete). Empty input
   * relies on the placeholder alone so two texts never stack.
   */
  syncGhost(): void {
    const value = this.input.value;
    this.ghost.dataset.visible = '0';
    this.ghost.textContent = '';

    if (!value) return;

    const { head, current, afterSpace } = parseLine(value);
    const words = this.nextWords(head, afterSpace ? '' : current);
    const first = words[0];

    if (afterSpace) {
      // Suggest the next word sitting after the space.
      if (first) {
        this.ghost.textContent = first;
        this.ghost.style.left = `${this.measureText(value)}px`;
        this.ghost.dataset.visible = '1';
      }
      return;
    }

    if (first && first.toLowerCase().startsWith(current.toLowerCase()) && first.length > current.length) {
      // Suffix of the current word only — not the whole command line.
      this.ghost.textContent = first.slice(current.length);
      this.ghost.style.left = `${this.measureText(value)}px`;
      this.ghost.dataset.visible = '1';
      return;
    }

    // The word is already complete: cue the NEXT word (leading space included)
    // so Tab-to-advance has a visible target.
    if (current && this.isCompleteWord(head, current)) {
      const nextFirst = this.nextWords([...head, current], '')[0];
      if (nextFirst) {
        this.ghost.textContent = ` ${nextFirst}`;
        this.ghost.style.left = `${this.measureText(value)}px`;
        this.ghost.dataset.visible = '1';
      }
    }
  }

  /**
   * Real-terminal Tab: complete the current word (or offer the next word),
   * cycle on repeat. The cycle is anchored to the word *position* (the head
   * words): when the last word still equals the candidate chosen last time,
   * the next Tab advances to the following candidate instead of recomputing
   * (recomputing with the committed word as the prefix would collapse the
   * option list to a single entry).
   */
  private applyTab(e: KeyboardEvent): void {
    e.preventDefault();
    const value = this.input.value;
    const { head, current, afterSpace } = parseLine(value);
    const posKey = head.join(' ');

    if (!value && this.hint) {
      // First Tab from empty input: type the hint's first word (learn-dvc).
      const firstWord = this.hint.split(/\s+/)[0]!;
      this.input.value = firstWord;
      this.wordCycle = [firstWord];
      this.wordIdx = 0;
      this.wordKey = firstWord;
      this.input.focus();
      this.syncGhost();
      this.renderHintLine();
      return;
    }

    // Continue an existing cycle only while the committed word is untouched.
    const continueCycle =
      this.wordCycle.length > 0 &&
      posKey === this.wordKey &&
      !afterSpace &&
      current === this.wordCycle[this.wordIdx];

    if (continueCycle) {
      this.wordIdx = (this.wordIdx + 1) % this.wordCycle.length;
      this.commitWord(head, this.wordCycle[this.wordIdx]!);
      this.renderHintLine();
      return;
    }

    // The current word is already complete → Tab moves on to the NEXT word
    // instead of re-committing the same one. The cycle stays anchored to the
    // pre-advance position, so repeat-Tab keeps cycling the next-word list.
    if (!afterSpace && current && this.isCompleteWord(head, current)) {
      const nextOptions = this.nextWords([...head, current], '');
      if (!nextOptions.length) {
        this.syncGhost();
        return;
      }
      // Anchor the cycle to the position the committed word opens: the next
      // Tab sees posKey === wordKey with current === wordCycle[0] and cycles.
      this.wordKey = [...head, current].join(' ');
      this.wordCycle = nextOptions;
      this.wordIdx = 0;
      this.commitWord([...head, current], nextOptions[0]!);
      this.renderHintLine();
      return;
    }

    const options = this.nextWords(head, afterSpace ? '' : current);
    if (!options.length) {
      this.syncGhost();
      return;
    }
    this.wordKey = posKey;
    this.wordCycle = options;
    this.wordIdx = 0;
    this.commitWord(head, options[0]!);
    this.renderHintLine();
  }

  /** Write the committed word into the input, caret at the end, ghost synced. */
  private commitWord(head: string[], word: string): void {
    const headText = head.length ? `${head.join(' ')} ` : '';
    this.input.value = `${headText}${word}`;
    this.input.focus();
    const len = this.input.value.length;
    try {
      this.input.setSelectionRange(len, len);
    } catch {
      // ignore
    }
    this.syncGhost();
  }

  /**
   * The hint element shows at most one line: the Tab cycle preview while a
   * cycle is open, otherwise the next-command guidance, otherwise hidden.
   */
  private renderHintLine(): void {
    if (this.wordCycle.length > 1 && this.hintEl) {
      const preview = this.wordCycle.slice(0, 6).join(' · ');
      this.hintEl.hidden = false;
      this.hintEl.innerHTML = `Tab word <strong>${this.wordIdx + 1}/${this.wordCycle.length}</strong>: <code>${escapeHtml(preview)}</code>${
        this.wordCycle.length > 6 ? ' …' : ''
      }`;
      return;
    }
    if (this.hint && this.hintEl) {
      this.hintEl.hidden = false;
      this.hintEl.innerHTML = `Next: <code>${escapeHtml(this.hint)}</code> · Tab fills word`;
      return;
    }
    this.hideCycleHint();
  }

  private hideCycleHint(): void {
    if (!this.hintEl) return;
    this.hintEl.hidden = true;
    this.hintEl.textContent = '';
  }

  private onKey(e: KeyboardEvent): void {
    if (e.key === 'Tab') {
      this.applyTab(e);
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      this.input.value = '';
      this.wordCycle = [];
      this.wordKey = '';
      this.renderHintLine();
      this.syncGhost();
    }
  }
}
