/**
 * One curriculum, one progress number: levels + concepts.
 *
 * - unifiedProgress() counts solved levels (learn-pkgm-solved) and solved
 *   concepts (learn-pkgm-concepts-solved) against LEVELS + concept lessons.
 * - mountUnifiedProgress() rewrites the progress bar of the level-clear modal
 *   (#complete-backdrop) so it shows the same combined number.
 */

import { getLocale } from '../i18n';
import { LEVELS } from '../levels/levels';
import { ALL_CONCEPT_LESSONS } from '../levels/concept-placement';

const LEVELS_KEY = 'learn-pkgm-solved';
const CONCEPTS_KEY = 'learn-pkgm-concepts-solved';

function readIds(key: string): Set<string> {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return new Set(Array.isArray(parsed) ? (parsed as string[]) : []);
  } catch {
    return new Set();
  }
}

export function unifiedProgress(): { solved: number; total: number } {
  const lv = readIds(LEVELS_KEY);
  const cs = readIds(CONCEPTS_KEY);
  const solved =
    LEVELS.filter((l) => lv.has(l.id)).length +
    ALL_CONCEPT_LESSONS.filter((c) => cs.has(c.id)).length;
  return { solved, total: LEVELS.length + ALL_CONCEPT_LESSONS.length };
}

export function progressText(solved: number, total: number): string {
  const loc = getLocale();
  if (loc === 'fa') {
    return `${solved} از ${total} گام کامل شد · لول‌ها + مفاهیم · ذخیره در مرورگر`;
  }
  if (loc === 'de') {
    return `${solved} von ${total} Schritten geschafft · Level + Konzepte · im Browser gespeichert`;
  }
  return `${solved} of ${total} steps complete · levels + concepts · saved in browser`;
}

function patchLevelComplete(): void {
  const backdrop = document.getElementById('complete-backdrop');
  if (!backdrop || backdrop.dataset.unified === '1') return;
  backdrop.dataset.unified = '1';
  const { solved, total } = unifiedProgress();
  const note = backdrop.querySelector<HTMLElement>('.celebrate-progress .par-note');
  const fill = backdrop.querySelector<HTMLElement>('.celebrate-progress .prog-fill');
  if (note) note.textContent = progressText(solved, total);
  if (fill) fill.style.width = `${Math.min(100, Math.round((solved / Math.max(1, total)) * 100))}%`;
}

export function mountUnifiedProgress(): void {
  new MutationObserver(patchLevelComplete).observe(document.body, {
    childList: true,
    subtree: true,
  });
}
