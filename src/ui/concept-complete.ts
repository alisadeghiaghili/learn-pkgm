/**
 * Congratulations screen for concept lessons — same celebration look as the
 * level-clear modal (star, pulsing ring, badge, progress bar, confetti and
 * fanfare), shown when a concept quiz is passed for the first time.
 * Progress is the combined curriculum (levels + concepts).
 */

import { getLocale } from '../i18n';
import { launchConfetti, playFanfare } from './confetti';
import { curriculumProgress } from './curriculum-progress';

type Loc = 'en' | 'fa' | 'de';

const STYLE_ID = 'concept-complete-style';
const BACKDROP_ID = 'concept-complete-backdrop';

const TEXT: Record<
  Loc,
  { badge: string; cheer: string; progress: string; review: string; cont: string }
> = {
  en: {
    badge: 'CONCEPT CLEARED',
    cheer: 'Nice work — every question answered correctly. This idea will make the next levels click.',
    progress: '{n} of {total} levels & concepts cleared · progress saved in browser',
    review: 'Review',
    cont: 'Continue',
  },
  fa: {
    badge: 'مفهوم کامل شد',
    cheer: 'عالی! همهٔ سؤال‌ها را درست جواب دادی. حالا لول‌های بعدی برایت روشن‌تر است.',
    progress: '{n} از {total} لول و مفهوم تکمیل شد · پیشرفت در مرورگر ذخیره می‌شود',
    review: 'مرور',
    cont: 'ادامه',
  },
  de: {
    badge: 'KONZEPT GESCHAFFT',
    cheer: 'Stark — alle Fragen richtig beantwortet. Das hilft dir bei den nächsten Leveln.',
    progress: '{n} von {total} Leveln & Konzepten geschafft · Fortschritt im Browser gespeichert',
    review: 'Nochmal ansehen',
    cont: 'Weiter',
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

export interface ConceptCompleteOptions {
  title: string;
  /** Ignored: progress is read from the combined curriculum. Kept for callers. */
  solvedCount?: number;
  total?: number;
  onContinue: () => void;
}

export function showConceptComplete(opts: ConceptCompleteOptions): void {
  document.getElementById(BACKDROP_ID)?.remove();
  ensureStyle();
  const l = loc();
  const t = TEXT[l];
  const prog = curriculumProgress();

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

  const percent = Math.min(100, Math.round((prog.solved / Math.max(1, prog.total)) * 100));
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
  note.textContent = t.progress
    .replace('{n}', String(prog.solved))
    .replace('{total}', String(prog.total));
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
  primary.textContent = t.cont;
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
  });
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeOnly();
  });
  document.addEventListener('keydown', onKey);
  primary.focus();

  launchConfetti();
  playFanfare();
}
