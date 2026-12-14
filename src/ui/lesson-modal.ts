/**
 * Lesson dialog — learn-sql DialogModal parity in vanilla TS.
 *
 * A stepped modal (back / next / start) that renders the level's lesson with
 * the same markdown-ish grammar as learn-sql's DialogModal: `##` / `###`
 * headings, `>` callouts (warning / tip detection), `-` / `*` and numbered
 * lists, ``` code blocks, inline `**bold**` / `` `code` `` / `*em*`, and a
 * header step counter ("Step X of Y"). fa renders RTL with Latin
 * parentheticals isolated in <bdi> (the levelNameHtml pattern).
 */

import { getLocale, ui } from '../i18n';

export interface LessonStep {
  /** Markdown-ish plain-text lines rendered into the dialog body. */
  markdowns: string[];
  /** Optional command line rendered as an LTR code block (learn-sql parity). */
  command?: string;
}

const RTL_RE = /[\u0600-\u06FF]/;

function hasRtl(text: string): boolean {
  return RTL_RE.test(text);
}

/**
 * Split a level brief into lesson steps: one step per blank-line block, with
 * a trailing command note merged into the previous step so the mission and
 * its command read together. The command prefix is localized (en
 * "Command(s):", de "Befehl(e):", fa "دستور/دستورها:").
 */
const COMMAND_PREFIX_RE = /^(commands?|befehle?|دستورها?)\s*:/i;

export function lessonStepsFromInstructions(instructions: string): LessonStep[] {
  const blocks = instructions
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);
  const steps: LessonStep[] = [];
  for (const block of blocks) {
    // The markdowns contract is ONE LINE per entry: renderBlocks detects
    // headings / lists / code fences per entry, so a multi-line block must be
    // split or its list items collapse into a single run-on <li> (issue #3).
    const lines = block.split(/\r?\n/);
    const prev = steps[steps.length - 1];
    if (prev && COMMAND_PREFIX_RE.test(block)) {
      prev.markdowns.push(...lines);
      continue;
    }
    steps.push({ markdowns: lines });
  }
  return steps;
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

interface Segment {
  kind: 'strong' | 'em' | 'code' | 'text';
  value: string;
}

/** Split a line into segments of emphasis / code / plain text (learn-sql). */
function splitInline(text: string): Segment[] {
  const segments: Segment[] = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) segments.push({ kind: 'text', value: text.slice(last, m.index) });
    const tok = m[0];
    if (tok.startsWith('**') && tok.endsWith('**') && tok.length > 4) {
      segments.push({ kind: 'strong', value: tok.slice(2, -2) });
    } else if (tok.startsWith('`') && tok.endsWith('`') && tok.length > 2) {
      segments.push({ kind: 'code', value: tok.slice(1, -1) });
    } else if (tok.startsWith('*') && tok.endsWith('*') && tok.length > 2) {
      segments.push({ kind: 'em', value: tok.slice(1, -1) });
    } else {
      segments.push({ kind: 'text', value: tok });
    }
    last = m.index + tok.length;
  }
  if (last < text.length) segments.push({ kind: 'text', value: text.slice(last) });
  return segments;
}

function appendInline(parent: HTMLElement, text: string): void {
  for (const seg of splitInline(text)) {
    if (seg.kind === 'strong') {
      const strong = document.createElement('strong');
      // Bold segments may contain inline code (and vice versa), so recurse one level.
      for (const inner of splitInline(seg.value)) {
        if (inner.kind === 'code') {
          const code = document.createElement('code');
          code.textContent = inner.value;
          strong.appendChild(code);
        } else {
          strong.appendChild(document.createTextNode(inner.value));
        }
      }
      parent.appendChild(strong);
    } else if (seg.kind === 'code') {
      const code = document.createElement('code');
      code.textContent = seg.value;
      parent.appendChild(code);
    } else if (seg.kind === 'em') {
      const em = document.createElement('em');
      em.textContent = seg.value;
      parent.appendChild(em);
    } else {
      parent.appendChild(document.createTextNode(seg.value));
    }
  }
}

const CODE_BLOCK_STYLE: Partial<CSSStyleDeclaration> = {
  fontFamily: 'var(--mono)',
  fontSize: '12px',
  background: 'var(--bg)',
  border: '1px solid var(--border)',
  padding: '10px',
  borderRadius: '5px',
  overflow: 'auto',
  direction: 'ltr',
};

/** Render markdown-ish lines into `parent` (learn-sql renderBlocks parity). */
function renderBlocks(parent: HTMLElement, lines: string[]): void {
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];

    if (!line || line.trim() === '') {
      const spacer = document.createElement('div');
      spacer.style.height = '6px';
      parent.appendChild(spacer);
      i++;
      continue;
    }

    const trimmed = line.trim();

    // Headings
    if (trimmed.startsWith('## ')) {
      const h = document.createElement('h3');
      Object.assign(h.style, {
        margin: '10px 0 8px',
        fontSize: '16px',
        fontWeight: '700',
        color: 'var(--ink)',
        direction: hasRtl(trimmed) ? 'rtl' : 'ltr',
      });
      appendInline(h, trimmed.slice(3));
      parent.appendChild(h);
      i++;
      continue;
    }

    if (trimmed.startsWith('### ')) {
      const h = document.createElement('h4');
      Object.assign(h.style, {
        margin: '8px 0 6px',
        fontSize: '13.5px',
        fontWeight: '600',
        color: 'var(--accent)',
        direction: hasRtl(trimmed) ? 'rtl' : 'ltr',
      });
      appendInline(h, trimmed.slice(4));
      parent.appendChild(h);
      i++;
      continue;
    }

    // Callout / blockquote (warning / tip detection mirrors learn-sql)
    if (trimmed.startsWith('> ')) {
      const calloutText = trimmed.slice(2);
      const isWarn =
        calloutText.includes('⚠️') ||
        calloutText.includes('هشدار') ||
        calloutText.includes('خطای رایج') ||
        calloutText.includes('Warnung') ||
        calloutText.includes('Pitfall');
      const isTip =
        calloutText.includes('💡') ||
        calloutText.includes('نکته') ||
        calloutText.includes('Hinweis') ||
        calloutText.includes('Tip');
      const div = document.createElement('div');
      div.className = isWarn
        ? 'lesson-callout warning'
        : isTip
          ? 'lesson-callout tip'
          : 'lesson-callout';
      div.style.direction = hasRtl(calloutText) ? 'rtl' : 'ltr';
      appendInline(div, calloutText);
      parent.appendChild(div);
      i++;
      continue;
    }

    // Unordered lists
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      const items: string[] = [];
      while (
        i < lines.length &&
        (lines[i].trim().startsWith('- ') || lines[i].trim().startsWith('* '))
      ) {
        items.push(lines[i].trim().slice(2));
        i++;
      }
      const ul = document.createElement('ul');
      ul.className = 'lesson-list';
      ul.style.direction = hasRtl(items[0] ?? '') ? 'rtl' : 'ltr';
      for (const item of items) {
        const li = document.createElement('li');
        appendInline(li, item);
        ul.appendChild(li);
      }
      parent.appendChild(ul);
      continue;
    }

    // Numbered lists
    if (/^\d+\.\s/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s/, ''));
        i++;
      }
      const ol = document.createElement('ol');
      ol.className = 'lesson-list';
      ol.style.direction = hasRtl(items[0] ?? '') ? 'rtl' : 'ltr';
      for (const item of items) {
        const li = document.createElement('li');
        appendInline(li, item);
        ol.appendChild(li);
      }
      parent.appendChild(ol);
      continue;
    }

    // Code blocks
    if (trimmed.startsWith('```')) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      const pre = document.createElement('pre');
      Object.assign(pre.style, CODE_BLOCK_STYLE, { margin: '8px 0' });
      pre.textContent = codeLines.join('\n');
      parent.appendChild(pre);
      continue;
    }

    // Paragraph
    const p = document.createElement('p');
    Object.assign(p.style, {
      margin: '0 0 8px',
      lineHeight: '1.6',
      direction: hasRtl(trimmed) ? 'rtl' : 'ltr',
    });
    appendInline(p, trimmed);
    parent.appendChild(p);
    i++;
  }
}

/**
 * Stepped lesson dialog. Opened from the Lesson nav button / `lesson` meta
 * command; closes via the header button, backdrop click, Escape (app-level),
 * or the final-step start button.
 */
export class LessonModal {
  private index = 0;
  private backdrop: HTMLElement | null = null;

  constructor(
    private root: HTMLElement,
    private opts: { title: string; steps: LessonStep[] },
  ) {}

  open(): void {
    if (this.opts.steps.length === 0) return;
    this.close();
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.id = 'lesson-backdrop';
    backdrop.setAttribute('role', 'presentation');
    const modal = document.createElement('div');
    modal.className = 'modal lesson-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', this.opts.title);
    if (getLocale() === 'fa') modal.style.direction = 'rtl';
    backdrop.appendChild(modal);
    // Click on the backdrop itself (not the dialog) closes it (levels-modal pattern).
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) this.close();
    });
    this.root.appendChild(backdrop);
    this.backdrop = backdrop;
    this.render();
    backdrop.querySelector<HTMLButtonElement>('[data-lesson-close]')?.focus();
  }

  close(): void {
    this.backdrop?.remove();
    this.backdrop = null;
  }

  private modalEl(): HTMLElement | null {
    return this.backdrop?.querySelector<HTMLElement>('.modal') ?? null;
  }

  /** Title with Latin parentheticals isolated in <bdi> for fa (RTL). */
  private titleHtml(): string {
    const esc = escapeHtml(this.opts.title);
    if (getLocale() !== 'fa') return esc;
    return esc.replace(/\([^()]*[A-Za-z][^()]*\)/g, (m) => `<bdi>${m}</bdi>`);
  }

  private render(): void {
    const modal = this.modalEl();
    if (!modal) return;
    const u = ui();
    const steps = this.opts.steps;
    const step = steps[Math.min(this.index, steps.length - 1)];
    const isLast = this.index >= steps.length - 1;
    modal.innerHTML = '';

    // Header: title + step counter + close (learn-sql DialogModal header).
    const header = document.createElement('div');
    header.className = 'modal-header';
    const h2 = document.createElement('h2');
    h2.innerHTML = this.titleHtml();
    const side = document.createElement('span');
    side.className = 'modal-header-side';
    const counter = document.createElement('span');
    counter.className = 'lesson-step-meta';
    counter.textContent = `${u.stepOf} ${this.index + 1} ${u.of} ${steps.length}`;
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.dataset.lessonClose = '';
    closeBtn.textContent = u.close;
    closeBtn.addEventListener('click', () => this.close());
    side.append(counter, closeBtn);
    header.append(h2, side);

    // Body: markdown blocks + optional command block.
    const body = document.createElement('div');
    body.className = 'modal-body';
    renderBlocks(body, step.markdowns);
    if (step.command) {
      const pre = document.createElement('pre');
      Object.assign(pre.style, CODE_BLOCK_STYLE, { margin: '12px 0' });
      pre.textContent = step.command;
      body.appendChild(pre);
    }

    // Footer: back (when not first) + next / start (learn-sql footer).
    const footer = document.createElement('div');
    footer.className = 'modal-footer';
    if (this.index > 0) {
      const back = document.createElement('button');
      back.type = 'button';
      back.textContent = u.back;
      back.addEventListener('click', () => {
        this.index--;
        this.render();
      });
      footer.appendChild(back);
    }
    const primary = document.createElement('button');
    primary.type = 'button';
    primary.className = 'primary';
    if (isLast) {
      primary.textContent = u.start;
      primary.addEventListener('click', () => this.close());
    } else {
      primary.textContent = u.next;
      primary.addEventListener('click', () => {
        this.index++;
        this.render();
      });
    }
    footer.appendChild(primary);

    modal.append(header, body, footer);
  }
}