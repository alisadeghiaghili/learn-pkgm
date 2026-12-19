/**
 * Weave concept lessons into the levels modal.
 *
 * The levels modal renders `.level-row` buttons whose `.id` cell holds the
 * level id. This module subscribes to App's `levels:render` hook (P0-2 — the
 * old document.body MutationObserver is gone) and inserts a dashed concept
 * row before/after the configured level, so concepts sit inside the curriculum
 * instead of living behind a separate menu button.
 */

import { getLocale } from '../i18n';
import { ALL_CONCEPT_LESSONS, CONCEPT_PLACEMENTS } from '../levels/concept-placement';
import type { AppEvents } from './app-events';
import { isConceptSolved, openConceptLesson } from './concept-quiz-modal';

const STYLE_ID = 'concept-inline-style';
const CHANGED_EVENT = 'learn-pkgm-concepts-changed';

type Loc = 'en' | 'fa' | 'de';

function loc(): Loc {
  const l = getLocale();
  return l === 'fa' || l === 'de' ? l : 'en';
}

const TEXT: Record<Loc, { tag: string; solved: string; q: string }> = {
  en: { tag: 'concept + quiz', solved: 'solved', q: 'questions' },
  fa: { tag: 'مفهوم + آزمون', solved: 'تکمیل شد', q: 'سؤال' },
  de: { tag: 'Konzept + Quiz', solved: 'gelöst', q: 'Fragen' },
};

function ensureStyle(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent =
    '.concept-row{border-style:dashed;border-color:var(--uv,#5b8def)}' +
    '.concept-row .id{font-size:14px}' +
    '.concept-row.solved{border-style:solid}';
  document.head.appendChild(style);
}

function stripNumber(title: string): string {
  return title.replace(/^[0-9\u06F0-\u06F9]+\s*(?:\([^)]*\)|[a-z])?\.\s*/, '');
}

function rowLevelId(row: HTMLElement): string {
  const d = row.dataset;
  const fromData = d.levelId ?? d.level ?? d.id;
  if (fromData) return fromData.trim();
  return row.querySelector('.id')?.textContent?.trim() ?? '';
}

function fillChip(chip: HTMLElement, lessonId: string, count: number): void {
  const t = TEXT[loc()];
  const solved = isConceptSolved(lessonId);
  chip.className = solved ? 'chip ok' : 'chip';
  chip.textContent = solved ? `\u2713 ${t.solved}` : `${count} ${t.q}`;
}

function buildRow(lessonId: string): HTMLElement | null {
  const lesson = ALL_CONCEPT_LESSONS.find((l) => l.id === lessonId);
  if (!lesson) return null;
  const l = loc();
  const solved = isConceptSolved(lessonId);
  const row = document.createElement('button');
  row.type = 'button';
  row.className = `level-row concept-row${solved ? ' solved' : ''}`;
  row.dataset.conceptId = lessonId;
  const id = document.createElement('span');
  id.className = 'id';
  id.textContent = '\u{1F4D6}';
  const name = document.createElement('span');
  name.className = 'name';
  name.textContent = stripNumber(lesson.title[l]);
  const note = document.createElement('span');
  note.className = 'par-note';
  note.textContent = TEXT[l].tag;
  const chip = document.createElement('span');
  fillChip(chip, lessonId, lesson.questions.length);
  row.append(id, name, note, chip);
  row.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    openConceptLesson(lessonId);
  });
  return row;
}

function inject(): void {
  const rows = Array.from(
    document.querySelectorAll<HTMLElement>('.level-row:not(.concept-row)'),
  );
  if (rows.length === 0) return;
  ensureStyle();
  const byId = new Map<string, HTMLElement>();
  for (const r of rows) byId.set(rowLevelId(r), r);
  for (const p of CONCEPT_PLACEMENTS) {
    const anchor = byId.get(p.levelId);
    const parent = anchor?.parentElement;
    if (!anchor || !parent) continue;
    if (parent.querySelector(`[data-concept-id="${p.lessonId}"]`)) continue;
    const row = buildRow(p.lessonId);
    if (!row) continue;
    if (p.where === 'before') parent.insertBefore(row, anchor);
    else anchor.after(row);
  }
}

function refreshChips(): void {
  document.querySelectorAll<HTMLElement>('.concept-row').forEach((row) => {
    const lessonId = row.dataset.conceptId ?? '';
    const lesson = ALL_CONCEPT_LESSONS.find((x) => x.id === lessonId);
    const chip = row.querySelector<HTMLElement>('.chip');
    if (!lesson || !chip) return;
    row.classList.toggle('solved', isConceptSolved(lessonId));
    fillChip(chip, lessonId, lesson.questions.length);
  });
}

export function mountConceptInline(_root: HTMLElement, app?: AppEvents): void {
  // Direct hook: the modal backdrop is already in the DOM when this fires.
  app?.onLevelsModalRender(() => {
    inject();
  });
  window.addEventListener(CHANGED_EVENT, refreshChips);
  // Initial pass: if a levels modal is already on screen, fill it.
  inject();
}
