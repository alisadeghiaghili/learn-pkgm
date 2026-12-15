/**
 * Interactive UI guide for the `?` help button — learn-sql UiGuideModal parity
 * in vanilla TS.
 *
 * Lists the app's live regions, each described and able to Highlight itself
 * on screen: highlighting fades the modal out, outlines the region(s) with a
 * pulsing dashed overlay box for a moment, then reopens the guide. The footer
 * button tours every region at once. Escape / backdrop click closes.
 */

import { getLocale, ui, type Locale } from '../i18n';

export interface GuideRegion {
  id: string;
  /** CSS selector matched against the live DOM for the highlight tour. */
  selector: string;
  title: string;
  what: string;
  how: string;
}

/**
 * Live regions the guide can highlight, with localized copy. Mirrors the
 * learn-sql uiGuide region list, adapted to the LearnPkgM layout.
 */
export function guideRegions(locale: Locale): GuideRegion[] {
  if (locale === 'fa') {
    return [
      {
        id: 'brand',
        selector: '.brand, .level-title',
        title: 'نشان و حالت',
        what: 'نشان learn-pkgm؛ نام لول فعلی (یا «سندباکس») کنارش نمایش داده می‌شود.',
        how: 'وضعیت فعلی را در بالای صفحه ببینید.',
      },
      {
        id: 'toolbar',
        selector: '.toolbar-actions',
        title: 'نوار ابزار و منو',
        what: 'منوی زبان و دکمه‌های ناوبری: لول‌ها، OS (مسیرهای فعال‌سازی)، درس، هدف، نکته، راه‌حل، بازرسی — که تغییرات آخرین دستور شما (Diff) به‌همراه خروجی «اجرای واقعی» را نشان می‌دهد — واگرد، بازنشانی، سندباکس و دکمه Extended Lab. تایپ `diff`، `inspect` یا `export` در ترمینال همان بازرسی را باز می‌کند.',
        how: 'فهرست (☰) را باز کنید و با دکمه‌های ناوبری کارهای سریع را انجام دهید.',
      },
      {
        id: 'terminal',
        selector: '.panel.terminal',
        title: 'ترمینال',
        what: 'جایی که دستورهای پکیج‌مانیجمنت را می‌نویسید: pip، conda، uv و python -m venv. با ↑/↓ در تاریخچه بچرخید.',
        how: 'دستور را بنویسید (مثلاً pip install flask) و Enter بزنید.',
      },
      {
        id: 'viz',
        selector: '.panel:not(.terminal)',
        title: 'نمودار وابستگی‌ها',
        what: 'تصویر زندهٔ محیط‌ها و پکیج‌های نصب‌شده، به‌همراه یال‌های وابستگی.',
        how: 'یک دستور اجرا کنید و ببینید نمودار چطور به‌روز می‌شود.',
      },
      {
        id: 'status',
        selector: 'footer.status',
        title: 'نوار وضعیت',
        what: 'محیط فعال، تعداد دستورها، دستور بهینه و وضعیت حل.',
        how: 'وقتی لول را تمام کنید، وضعیت را «حل شد» ببینید.',
      },
    ];
  }

  if (locale === 'de') {
    return [
      {
        id: 'brand',
        selector: '.brand, .level-title',
        title: 'Marke & Modus',
        what: 'Das learn-pkgm-Logo — der Name der aktuellen Stufe (oder der Sandbox) steht direkt daneben.',
        how: 'Sieh oben den aktuellen Challenge-Modus an.',
      },
      {
        id: 'toolbar',
        selector: '.toolbar-actions',
        title: 'Werkzeugleiste & Menü',
        what: 'Sprachmenü und Navigationsaktionen: Level, OS (Aktivierungspfade), Lektion, Ziel, Hinweis, Lösung, Prüfen — der Artefakt-Diff Ihres letzten Befehls plus „Run for real“-Export — Rückgängig, Zurücksetzen, Sandbox und Extended Lab. `diff`, `inspect` oder `export` im Terminal öffnen denselben Inspector.',
        how: 'Öffne das ☰-Menü und nutze die Navigationsbuttons für schnelle Aktionen.',
      },
      {
        id: 'terminal',
        selector: '.panel.terminal',
        title: 'Terminal',
        what: 'Hier gibst du Paketbefehle ein: pip, conda, uv und python -m venv. ↑/↓ blättern durch den Verlauf.',
        how: 'Tippe einen Befehl (z. B. pip install flask) und drücke Enter.',
      },
      {
        id: 'viz',
        selector: '.panel:not(.terminal)',
        title: 'Abhängigkeitsgraph',
        what: 'Eine Live-Ansicht deiner Umgebungen und installierten Pakete, inklusive Abhängigkeitskanten.',
        how: 'Führe einen Befehl aus und sieh zu, wie der Graph aktualisiert wird.',
      },
      {
        id: 'status',
        selector: 'footer.status',
        title: 'Statusleiste',
        what: 'Aktive Umgebung, Befehlszahl, ideale Befehle und Löse-Status.',
        how: 'Der Status wechselt zu „gelöst“, wenn du ein Level abschließt.',
      },
    ];
  }

  return [
    {
      id: 'brand',
      selector: '.brand, .level-title',
      title: 'Brand & Mode',
      what: 'The learn-pkgm logo — the current level name (or Sandbox) appears right beside it.',
      how: 'Check the current challenge or free-play mode at the top.',
    },
    {
      id: 'toolbar',
      selector: '.toolbar-actions',
      title: 'Toolbar & Menu',
      what: 'Language menu and the navigation actions: Levels, OS (activation paths), Lesson, Goal, Hint, Solution, Inspect — the artifact diff of your last command plus a "Run for real" export — Undo, Reset, Sandbox, and the Extended Lab button. Typing `diff`, `inspect` or `export` in the terminal opens the same Inspector.',
      how: 'Open the ☰ menu and use the navigation buttons for quick actions.',
    },
    {
      id: 'terminal',
      selector: '.panel.terminal',
      title: 'Terminal',
      what: 'Where you type packaging commands: pip, conda, uv and python -m venv. Tab completes one word at a time (repeat to cycle candidates); ↑/↓ walk the command history.',
      how: 'Type a command (e.g. pip install flask) and press Enter.',
    },
    {
      id: 'viz',
      selector: '.panel:not(.terminal)',
      title: 'Dependency Graph',
      what: 'A live picture of your environments and installed packages, dependency edges included.',
      how: 'Run a command and watch the graph update.',
    },
    {
      id: 'status',
      selector: 'footer.status',
      title: 'Status Bar',
      what: 'Active environment, command count, ideal commands and solve status.',
      how: 'Watch the status flip to solved when you finish a level.',
    },
  ];
}

/** How long a highlighted region stays outlined while the guide is closed. */
const TOUR_MS = 3000;

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * The `?` guide modal. Opened from the help button; closes via the header /
 * footer close buttons, backdrop click, or Escape (app-level). While a tour
 * runs the modal fades out (`is-closing`) and returns on its own timer —
 * closing it outright cancels the reopen, mirroring learn-sql.
 */
export interface UiGuideOptions {
  /**
   * Mobile parity (learn-sql openGuide): on phones only one workspace panel
   * is visible at a time, so a Highlight on a hidden region would point at
   * nothing. The host maps the focused region onto the visible panel before
   * the tour starts (terminal → terminal tab, viz → graph tab).
   */
  onFocusRegion?: (regionId: string) => void;
}

export class UiGuideModal {
  private backdrop: HTMLElement | null = null;
  private reopenTimer: number | null = null;

  constructor(
    private root: HTMLElement,
    private opts: UiGuideOptions = {},
  ) {}

  open(): void {
    this.close();
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.id = 'ui-guide-backdrop';
    backdrop.setAttribute('role', 'presentation');
    backdrop.innerHTML = this.modalHtml();
    // Click on the backdrop itself (not the dialog) closes it (levels-modal pattern).
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) this.close();
    });
    backdrop.querySelectorAll<HTMLElement>('[data-guide-close]').forEach((btn) => {
      btn.addEventListener('click', () => this.close());
    });
    backdrop.querySelectorAll<HTMLElement>('[data-guide-tour]').forEach((btn) => {
      btn.addEventListener('click', () => this.runTour());
    });
    backdrop.querySelectorAll<HTMLElement>('[data-guide-highlight]').forEach((btn) => {
      btn.addEventListener('click', () => this.runTour(btn.dataset.guideHighlight));
    });
    backdrop.querySelector<HTMLElement>('[data-guide-close]')?.focus();
    this.root.appendChild(backdrop);
    this.backdrop = backdrop;
  }

  close(): void {
    if (this.reopenTimer != null) {
      window.clearTimeout(this.reopenTimer);
      this.reopenTimer = null;
    }
    this.backdrop?.remove();
    this.backdrop = null;
  }

  /**
   * Fade the guide out, outline the region(s) on screen for TOUR_MS, then
   * bring the guide back. The overlay boxes are floating fixed-position
   * divs above everything: an outline painted on the region itself would
   * follow the region's stacking order and could sink under sticky bars,
   * dropdowns and later siblings (learn-sql openGuide comment).
   */
  private runTour(focusId?: string): void {
    const backdrop = this.backdrop;
    if (!backdrop) return;
    if (this.reopenTimer != null) {
      window.clearTimeout(this.reopenTimer);
      this.reopenTimer = null;
    }

    // Bring the focused region's panel into view first (mobile tab switch).
    if (focusId) this.opts.onFocusRegion?.(focusId);

    const regions = guideRegions(getLocale());
    const picked = focusId ? regions.filter((r) => r.id === focusId) : regions;
    const boxes: { el: HTMLDivElement; node: Element }[] = [];
    const track = (node: Element) => {
      const el = document.createElement('div');
      el.className = 'ui-tour-box';
      document.body.appendChild(el);
      boxes.push({ el, node });
    };
    const paint = () => {
      for (const { el, node } of boxes) {
        const r = node.getBoundingClientRect();
        el.style.left = `${r.left}px`;
        el.style.top = `${r.top}px`;
        el.style.width = `${r.width}px`;
        el.style.height = `${r.height}px`;
        el.style.display = r.width > 0 && r.height > 0 ? 'block' : 'none';
      }
    };
    for (const r of picked) document.querySelectorAll(r.selector).forEach(track);
    paint();
    // Follow the regions while the tour is up (inner panels scroll too).
    window.addEventListener('scroll', paint, true);
    window.addEventListener('resize', paint);

    backdrop.classList.add('is-closing');
    this.reopenTimer = window.setTimeout(() => {
      this.reopenTimer = null;
      backdrop.classList.remove('is-closing');
    }, TOUR_MS);
    window.setTimeout(() => {
      window.removeEventListener('scroll', paint, true);
      window.removeEventListener('resize', paint);
      boxes.forEach(({ el }) => el.remove());
    }, TOUR_MS);
  }

  private modalHtml(): string {
    const u = ui();
    const isRtl = getLocale() === 'fa';
    const items = guideRegions(getLocale())
      .map(
        (r) => `
        <section class="ui-help-item">
          <div class="ui-help-head">
            <h3>${escapeHtml(r.title)}</h3>
            <button type="button" class="ui-help-focus" data-guide-highlight="${r.id}">${escapeHtml(u.uiGuideHighlight)}</button>
          </div>
          <div class="ui-help-what"><p>${escapeHtml(r.what)}</p></div>
          <div class="ui-help-how"><p><strong>${escapeHtml(u.uiGuideHowTo)}</strong> ${escapeHtml(r.how)}</p></div>
        </section>`,
      )
      .join('');
    return `
      <div class="modal" role="dialog" aria-modal="true" aria-label="${escapeHtml(u.uiGuideTitle)}"${isRtl ? ' style="direction:rtl"' : ''}>
        <div class="modal-header">
          <h2>${escapeHtml(u.uiGuideTitle)}</h2>
          <button type="button" data-guide-close>${escapeHtml(u.close)}</button>
        </div>
        <div class="modal-body">
          <p class="ui-help-intro">${escapeHtml(u.uiGuideIntro)}</p>
          ${items}
        </div>
        <div class="modal-footer">
          <button type="button" data-guide-tour>${escapeHtml(u.uiGuideHighlight)}</button>
          <button type="button" class="primary" data-guide-close>${escapeHtml(u.close)}</button>
        </div>
      </div>`;
  }
}
