/**
 * Level celebration modal — learn-sql LevelCompleteModal parity in vanilla TS.
 *
 * Features (suite-wide celebration pattern):
 * - Animated celebratory star + pulsing glowing ring
 * - Pill badge "LEVEL CLEARED"
 * - Congratulatory cheer & stats comparison with the ideal command count
 * - Progress bar (% of the whole curriculum: levels + concept lessons)
 * - Social share targets (LinkedIn, X / Twitter, Facebook, Copy Post)
 * - Next-level CTA (or browse-levels when the curriculum is finished)
 *
 * Opened by App.checkWin on the unsolved → solved transition; the caller
 * launches confetti + fanfare alongside open().
 */

import { getLocale, ui } from '../i18n';
import { conceptProgress } from './curriculum-progress';

const SHARE_URL = 'https://github.com/alisadeghiaghili/learn-pkgm';

const PROGRESS_TEXT = {
  en: '{solved} of {total} levels & concepts cleared · progress saved in browser',
  fa: '{solved} از {total} لول و مفهوم تکمیل شد · پیشرفت در مرورگر ذخیره می‌شود',
  de: '{solved} von {total} Leveln & Konzepten geschafft · Fortschritt im Browser gespeichert',
} as const;

export interface LevelCompleteOptions {
  /** Localized level name (already resolved via levelCopyFor). */
  levelName: string;
  /** Commands executed to clear the level (this visit). */
  commandsUsed: number;
  /** Ideal command count, when the level defines one. */
  par: number | undefined;
  /** Total solved levels (including this one) and the curriculum total. */
  solvedCount: number;
  totalLevels: number;
  /** Localized name of the next unsolved level, or null when all are done. */
  nextName: string | null;
  onClose: () => void;
  onNext: () => void;
  onBrowse: () => void;
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** Title/name with Latin parentheticals isolated in <bdi> for fa (RTL). */
function nameHtml(s: string): string {
  const esc = escapeHtml(s);
  if (getLocale() !== 'fa') return esc;
  return esc.replace(/\([^()]*[A-Za-z][^()]*\)/g, (m) => `<bdi>${m}</bdi>`);
}

export class LevelCompleteModal {
  private backdrop: HTMLElement | null = null;
  private copyStatus: string | null = null;

  constructor(
    private root: HTMLElement,
    private opts: LevelCompleteOptions,
  ) {}

  open(): void {
    this.close();
    const u = ui();
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop overlay-celebrate';
    backdrop.id = 'complete-backdrop';
    backdrop.setAttribute('role', 'presentation');
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) this.opts.onClose();
    });

    const modal = document.createElement('div');
    modal.className = 'modal modal-celebrate';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', u.completeTitle);
    if (getLocale() === 'fa') modal.style.direction = 'rtl';

    const { levelName, commandsUsed, par, nextName } = this.opts;
    // One curriculum: concept lessons count alongside levels.
    const concepts = conceptProgress();
    const solvedCount = this.opts.solvedCount + concepts.solved;
    const totalLevels = this.opts.totalLevels + concepts.total;
    const percent = Math.min(100, Math.round((solvedCount / Math.max(1, totalLevels)) * 100));
    const cheer = par !== undefined && commandsUsed <= par ? u.celebrateCheer1 : u.celebrateCheer2;

    // ── Celebration body ──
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
    star.textContent = '★';
    visual.append(ring, star);

    const badge = document.createElement('div');
    badge.className = 'celebrate-badge';
    badge.textContent = u.levelClearedBadge;

    const title = document.createElement('h3');
    title.className = 'celebrate-title';
    title.innerHTML = nameHtml(levelName);

    const cheerEl = document.createElement('p');
    cheerEl.className = 'celebrate-cheer';
    cheerEl.textContent = cheer;

    celebrate.append(visual, badge, title, cheerEl);

    // Stats line (commands vs ideal par)
    if (par !== undefined) {
      const stats = document.createElement('div');
      stats.className = 'celebrate-stats';
      const strong = document.createElement('strong');
      strong.textContent = u.statsLine
        .replace('{n}', String(commandsUsed))
        .replace('{par}', String(par));
      stats.appendChild(strong);
      celebrate.appendChild(stats);
    }

    // Progress bar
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
    const loc = getLocale();
    const progressTpl = loc === 'fa' ? PROGRESS_TEXT.fa : loc === 'de' ? PROGRESS_TEXT.de : PROGRESS_TEXT.en;
    note.textContent = progressTpl
      .replace('{solved}', String(solvedCount))
      .replace('{total}', String(totalLevels));
    progress.append(track, note);
    celebrate.appendChild(progress);

    // Share block
    const share = document.createElement('div');
    share.className = 'share-block';
    const shareTitle = document.createElement('div');
    shareTitle.className = 'share-title-text';
    shareTitle.textContent = u.shareTitle;
    const shareRow = document.createElement('div');
    shareRow.className = 'share-row';
    shareRow.setAttribute('role', 'group');
    const mkBtn = (cls: string, label: string, onClick: () => void): HTMLButtonElement => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `share-btn ${cls}`;
      b.textContent = label;
      b.addEventListener('click', onClick);
      return b;
    };
    shareRow.appendChild(
      mkBtn('linkedin', 'LinkedIn', () =>
        this.openShare(
          `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(SHARE_URL)}`,
        ),
      ),
    );
    shareRow.appendChild(
      mkBtn('x', 'X / Twitter', () => this.openShare(`https://twitter.com/intent/tweet?text=${encodeURIComponent(this.shareText())}`)),
    );
    shareRow.appendChild(
      mkBtn('facebook', 'Facebook', () =>
        this.openShare(
          `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(SHARE_URL)}`,
        ),
      ),
    );
    shareRow.appendChild(mkBtn('copy', u.copyPost, () => void this.copyPost()));
    share.appendChild(shareTitle);
    share.appendChild(shareRow);
    const shareStatus = document.createElement('div');
    shareStatus.className = 'share-status';
    shareStatus.id = 'celebrate-copy-status';
    share.appendChild(shareStatus);
    celebrate.appendChild(share);

    // Next-level hint — or the whole-course congrats when nothing is left.
    const hint = document.createElement('div');
    hint.className = 'celebrate-next';
    if (nextName) {
      hint.innerHTML = nameHtml(u.nextLevelButton.replace('{name}', nextName));
    } else {
      hint.textContent = u.allDoneMessage;
    }
    celebrate.appendChild(hint);

    // ── Footer ──
    const footer = document.createElement('div');
    footer.className = 'modal-footer celebrate-footer';
    const bask = document.createElement('button');
    bask.type = 'button';
    bask.className = 'ghost';
    bask.textContent = u.baskInIt;
    bask.addEventListener('click', () => this.opts.onClose());
    const primary = document.createElement('button');
    primary.type = 'button';
    primary.className = 'primary';
    if (nextName) {
      primary.innerHTML = nameHtml(u.nextLevelButton.replace('{name}', nextName));
      primary.addEventListener('click', () => this.opts.onNext());
    } else {
      primary.textContent = u.browseLevels;
      primary.addEventListener('click', () => this.opts.onBrowse());
    }
    footer.append(bask, primary);

    modal.append(celebrate, footer);
    backdrop.appendChild(modal);
    this.root.appendChild(backdrop);
    this.backdrop = backdrop;
    bask.focus();
  }

  close(): void {
    this.backdrop?.remove();
    this.backdrop = null;
  }

  /** Pre-filled social share text (learn-sql LevelCompleteModal pattern). */
  private shareText(): string {
    const { levelName, commandsUsed, par, solvedCount, totalLevels } = this.opts;
    const loc = getLocale();
    const parNote = par !== undefined ? ` (ideal: ${par})` : '';
    if (loc === 'fa') {
      return `من مرحله «${levelName}» را در LearnPkgM حل کردم! 🚀\nتعداد دستور: ${commandsUsed}${parNote}\nپیشرفت کل: ${solvedCount}/${totalLevels} مرحله.\nتمرین تعاملی packaging در مرورگر:\n${SHARE_URL}`;
    }
    if (loc === 'de') {
      return `Ich habe das Level „${levelName}“ in LearnPkgM gemeistert! 🚀\nBefehle: ${commandsUsed}${parNote}\nGesamtfortschritt: ${solvedCount}/${totalLevels} Level.\nInteraktives Packaging im Browser:\n${SHARE_URL}`;
    }
    return `I just cleared "${levelName}" on LearnPkgM! 🚀\nCommands: ${commandsUsed}${parNote}\nCurriculum progress: ${solvedCount}/${totalLevels} levels.\nInteractive packaging in the browser:\n${SHARE_URL}`;
  }

  private openShare(url: string): void {
    window.open(url, '_blank', 'noopener,noreferrer,width=650,height=550');
  }

  private async copyPost(): Promise<void> {
    const u = ui();
    try {
      await navigator.clipboard.writeText(this.shareText());
      this.copyStatus = u.copyOk;
    } catch {
      this.copyStatus = u.copyFail;
    }
    const status = this.backdrop?.querySelector('#celebrate-copy-status');
    if (status) status.textContent = this.copyStatus;
    const msg = this.copyStatus;
    window.setTimeout(() => {
      if (this.copyStatus !== msg) return;
      this.copyStatus = null;
      const el = this.backdrop?.querySelector('#celebrate-copy-status');
      if (el) el.textContent = '';
    }, 2500);
  }
}
