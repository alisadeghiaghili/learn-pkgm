/**
 * First-run welcome dialog — learn-sql WelcomeDialog / learn-dvc showModal
 * parity: product map, tool tracks, meta commands, level count, publisher,
 * GitHub, and the support row (Buy Me a Coffee + CoffeeBede). Shown on boot
 * unless the URL carries ?NODEMO — the suite-wide behaviour (learn-sql and
 * learn-dvc show the landing card on every load otherwise).
 *
 * The body copy lives in the i18n catalogs as a markdown subset (blank-line
 * paragraphs, `-` lists, `**bold**`, `` `code` ``, `[label](href)` links);
 * renderWelcomeMarkdown below is the same trimmed renderer learn-dvc uses.
 */

import { getLocale, ui } from '../i18n';
import { LEVELS } from '../levels/levels';

export const COFFEE_URL = 'https://www.buymeacoffee.com/alisadeghil';
export const COFFEEBEDE_URL = 'https://www.coffeebede.com/alisadeghiaghili';
export const GITHUB_URL = 'https://github.com/alisadeghiaghili/learn-pkgm';

// Buy Me a Coffee button — self-contained HTML, no external image. The old
// learn-dvc pattern embedded an <img> from img.buymeacoffee.com; that host is
// unreachable for some visitors (verified timeout from Iran, UX report
// 2026-12-15) and the button rendered broken beside CoffeeBede. Palette
// matches the official BMC button params that image used: 2a3a4a body,
// FFDD00 cup, white text.
const BMC_BUTTON_HTML = `<a class="bmc-btn" href="${COFFEE_URL}" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><g fill="none" stroke="#FFDD00" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3c-1 1.5 1 2.5 0 4"/><path d="M12 3c-1 1.5 1 2.5 0 4"/><path d="M4 10h13v3a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5v-3z"/><path d="M17 11h2a2 2 0 0 1 0 4h-2"/><path d="M6 21h9"/></g></svg><span>Buy Me a Coffee</span></a>`;

// CoffeeBede cup mark — identical path to the learn-sql welcome dialog.
const KBD_CUP_SVG =
  '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3c-1 1.5 1 2.5 0 4"/><path d="M12 3c-1 1.5 1 2.5 0 4"/><path d="M4 10h13v3a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5v-3z"/><path d="M17 11h2a2 2 0 0 1 0 4h-2"/><path d="M6 21h9"/></g></svg>';

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Inline markdown subset: `code`, **bold**, [label](href). Input is escaped first. */
function renderInline(raw: string): string {
  let t = escapeHtml(raw);
  t = t.replace(/`([^`]+)`/g, '<code>$1</code>');
  t = t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  t = t.replace(
    /\[([^\]]+)\]\(([^)\s]+)\)/g,
    (_m, label: string, href: string) =>
      `<a href="${href}" target="_blank" rel="noopener noreferrer">${label}</a>`,
  );
  return t;
}

/**
 * Block markdown subset (learn-dvc renderMarkdown, trimmed to what the
 * welcome copy uses): blank-line paragraphs, `-` lists, and standalone
 * `**heading**` lines promoted to h3 section headings (learn-sql welcome-h2).
 */
export function renderWelcomeMarkdown(md: string): string {
  const lines = md.split('\n');
  const out: string[] = [];
  let para: string[] = [];
  let list: string[] = [];

  const flushPara = (): void => {
    if (!para.length) return;
    out.push(`<p>${para.map(renderInline).join('<br/>')}</p>`);
    para = [];
  };
  const flushList = (): void => {
    if (!list.length) return;
    out.push(`<ul class="welcome-list">${list.join('')}</ul>`);
    list = [];
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      flushPara();
      flushList();
      continue;
    }
    const heading = trimmed.match(/^\*\*(.+)\*\*$/);
    if (heading) {
      flushPara();
      flushList();
      out.push(`<h3 class="welcome-h2">${renderInline(heading[1] ?? '')}</h3>`);
      continue;
    }
    if (/^[-*+]\s+\S/.test(trimmed)) {
      flushPara();
      list.push(`<li>${renderInline(trimmed.replace(/^[-*+]\s+/, ''))}</li>`);
      continue;
    }
    flushList();
    para.push(line);
  }
  flushPara();
  flushList();
  return out.join('');
}

function welcomeBodyHtml(): string {
  const u = ui();
  const md = [
    u.welcomeIntro,
    '',
    u.welcomeBoard,
    '',
    u.welcomeTracks,
    '',
    u.welcomeMeta,
    '',
    u.welcomeLevelsCount(LEVELS.length),
    '',
    u.welcomeWhat,
    u.welcomeWhatBody,
    '',
    u.welcomePublisher,
    u.welcomePublisherBody,
    '',
    u.welcomeGithub,
    '',
    u.welcomeCoffee,
  ].join('\n');

  const kbdLabel = getLocale() === 'fa' ? 'کافی‌بده' : 'CoffeeBede';
  const kbdTitle =
    getLocale() === 'fa'
      ? u.coffeebedeTitle
      : getLocale() === 'de'
        ? 'Mit Rial über CoffeeBede spenden'
        : 'Donate in Rials via CoffeeBede';

  return `
    <div class="welcome-md">${renderWelcomeMarkdown(md)}</div>
    <div class="support-actions">
      ${BMC_BUTTON_HTML}
      <a class="kbd-btn" href="${COFFEEBEDE_URL}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(kbdTitle)}">
        ${KBD_CUP_SVG}
        <span>${escapeHtml(kbdLabel)}</span>
      </a>
    </div>`;
}

export interface WelcomeHandlers {
  /** Sandbox / backdrop dismiss — returns focus to the terminal. */
  onClose: () => void;
  /** Primary action: close, then open the levels modal. */
  onOpenLevels: () => void;
}

/**
 * Mount the welcome landing card inside `root` (the App shell element).
 * Footer mirrors the suite: sandbox (dismiss) + open levels (primary).
 */
export function showWelcomeModal(root: HTMLElement, handlers: WelcomeHandlers): void {
  const u = ui();
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop welcome-backdrop';
  backdrop.id = 'welcome-backdrop';
  backdrop.setAttribute('role', 'presentation');
  backdrop.innerHTML = `
    <div class="modal welcome-modal" role="dialog" aria-modal="true" aria-labelledby="welcome-title">
      <div class="modal-header">
        <h2 id="welcome-title">${u.welcomeTitleHtml}</h2>
      </div>
      <div class="modal-body welcome-body">${welcomeBodyHtml()}</div>
      <div class="modal-footer">
        <button type="button" data-welcome="sandbox">${escapeHtml(u.welcomeSandboxBtn)}</button>
        <button type="button" class="primary" data-welcome="levels">${escapeHtml(u.welcomeOpenLevels)}</button>
      </div>
    </div>`;

  const close = (): void => {
    backdrop.remove();
    handlers.onClose();
  };

  // Click on the backdrop itself (not the dialog) closes it — levels-modal pattern.
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });
  backdrop.querySelector<HTMLElement>('[data-welcome="sandbox"]')?.addEventListener('click', close);
  backdrop.querySelector<HTMLElement>('[data-welcome="levels"]')?.addEventListener('click', () => {
    backdrop.remove();
    handlers.onOpenLevels();
  });

  root.appendChild(backdrop);
}