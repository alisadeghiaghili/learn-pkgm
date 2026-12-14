/**
 * Congratulations screen for concept lessons — same celebration look as the
 * level-clear modal (star, pulsing ring, badge, progress bar, confetti and
 * fanfare), shown when a concept quiz is passed for the first time.
 *
 * Concepts are part of the same curriculum as levels: the progress bar counts
 * levels + concepts together, and the primary button leads to the next level
 * in modal order (the level that follows the concept's slot).
 */

import { getLocale, levelCopyFor } from '../i18n';
import { LEVELS, SERIES } from '../levels/levels';
import { ALL_CONCEPT_LESSONS, CONCEPT_PLACEMENTS } from '../levels/concept-placement';
import { launchConfetti, playFanfare } from './confetti';
import { progressText, unifiedProgress } from './progress-unified';

type Loc = 'en' | 'fa' | 'de';

const STYLE_ID = 'concept-complete-style';
const BACKDROP_ID = 'concept-complete-backdrop';

const TEXT: Record<
  Loc,
  { badge: string; cheer: string; review: string; cont: string; next: string }
> = {
  en: {
    badge: 'CONCEPT CLEARED',
    cheer: 'Nice work — every question answered correctly. This idea will make the next levels click.',
    review: 'Review',
    cont: 'Continue',
    next: 'Next: {name}',
  },
  fa: {
    badge: 'مفهوم کامل شد',
    cheer: 'عالی! همهٔ سؤال‌ها را درست جواب دادی. حالا لول‌های بعدی برایت روشن‌تر است.',
    review: 'مرور',
    cont: 'ادامه',
    next: 'بعدی: {name}',
  },
  de: {
    badge: 'KONZEPT GESCHAFFT',
    cheer: 'Stark — alle Fragen richtig beantwortet. Das hilft dir bei den nächsten Leveln.',
    review: 'Nochmal ansehen',
    cont: 'Weiter',
    next: 'Weiter: {name}',
  },
};

function loc(): Loc {
  const l = getLocale();
  return l === 'fa' || l === 'de' ? l : 'en';
}

function ensureStyle(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = '.confetti-canvas{z-index:10002 !important;pointer-events:none}';
  document.head.appendChild(style);
}

/** Levels in the exact order the levels modal lists them (series by series). */
function orderedLevels(): typeof LEVELS {
  return SERIES.flatMap((s) => LEVELS.filter((l) => l.series === s.id));
}

/** The level that follows this concept's slot in the curriculum, if any. */
function nextLevelFor(lessonId: string): { id: string; name: string } | null {
  const placement = CONCEPT_PLACEMENTS.find((p) => p.lessonId === lessonId);
  if (!placement) return null;
  const order = orderedLevels();
  const idx = order.findIndex((l) => l.id === placement.levelId);
  if (idx < 0) return null;
  const next = placement.where === 'before' ? order[idx] : order[idx + 1];
  if (!next) return null;
  return { id: next.id, name: levelCopyFor(next.id)?.name ?? next.name };
}

/** Start a level through the normal UI path: levels modal, then its row. */
function startLevelViaUi(levelId: string): void {
  document.querySelector<HTMLButtonElement>('[data-action="levels"]')?.click();
  document
    .querySelector<HTMLButtonElement>(`#levels-backdrop [data-level="${levelId}"]`)
    ?.click();
}

export interface ConceptCompleteOptions {
  title: string;
  solvedCount: number;
  total: number;
  onContinue: () => void;
}

export function showConceptComplete(opts: ConceptCompleteOptions): void {
  document.getElementById(BACKDROP_ID)?.remove();
  ensureStyle();
  const l = loc();
  const t = TEXT[l];

  const lesson = ALL_CONCEPT_LESSONS.find((x) => x.title[l] === opts.title);
  const next = lesson ? nextLevelFor(lesson.id) : null;
  const { solved, total } = unifiedProgress();

  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop overlay-celebrate';
  backdrop.id = BACKDROP_ID;
  backdrop.style.zIndex = '10001';
  backdrop.setAttribute('role', 'presentation');

  const modal = document.createElement('div');
  modal.className = 'modal modal-celebrate';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', t.badge);
  if (l === 'fa') modal.style.direction = 'rtl';

  const celebrate = document.createElement('div');
  celebrate.className = 'celebrate';
  celebrate.setAttribute('aria-live', 'polite');

  const visual = document.createElement('div');
  visual.className = 'celebrate-visual';
  visual.setAttribute('aria-hidden', 'true');
  const ring = document.createElement('div');
  ring.className = 'celebrate-ring';
  const star = document.createElement('div');
  star.className = 'celebrate-star';
  star.textContent = '\u2605';
  visual.append(ring, star);

  const badge = document.createElement('div');
  badge.className = 'celebrate-badge';
  badge.textContent = t.badge;

  const title = document.createElement('h3');
  title.className = 'celebrate-title';
  title.textContent = opts.title;

  const cheer = document.createElement('p');
  cheer.className = 'celebrate-cheer';
  cheer.textContent = t.cheer;

  const percent = Math.min(100, Math.round((solved / Math.max(1, total)) * 100));
  const progress = document.createElement('div');
  progress.className = 'celebrate-progress';
  const track = document.createElement('div');
  track.className = 'prog-track';
  const fill = document.createElement('div');
  fill.className = 'prog-fill';
  fill.style.width = `${percent}%`;
  track.appendChild(fill);
  const note = document.createElement('div');
  note.className = 'par-note';
  note.textContent = progressText(solved, total);
  progress.append(track, note);

  celebrate.append(visual, badge, title, cheer, progress);

  const footer = document.createElement('div');
  footer.className = 'modal-footer celebrate-footer';
  const review = document.createElement('button');
  review.type = 'button';
  review.className = 'ghost';
  review.textContent = t.review;
  const primary = document.createElement('button');
  primary.type = 'button';
  primary.className = 'primary';
  primary.textContent = next ? t.next.replace('{name}', next.name) : t.cont;
  footer.append(review, primary);

  modal.append(celebrate, footer);
  backdrop.appendChild(modal);
  document.body.appendChild(backdrop);

  const onKey = (e: KeyboardEvent): void => {
    if (e.key === 'Escape') closeOnly();
  };
  const closeOnly = (): void => {
    document.removeEventListener('keydown', onKey);
    backdrop.remove();
  };
  review.addEventListener('click', closeOnly);
  primary.addEventListener('click', () => {
    closeOnly();
    opts.onContinue();
    if (next) startLevelViaUi(next.id);
  });
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeOnly();
  });
  document.addEventListener('keydown', onKey);
  primary.focus();

  launchConfetti();
  playFanfare();
}
