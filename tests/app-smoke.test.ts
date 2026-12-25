// @vitest-environment jsdom
/**
 * WP-C shell smoke: the house-style toolbar mounts, toolbar actions keep
 * terminal focus, level start works from the levels modal, locale switching
 * re-renders the chrome (fa → RTL).
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/ui/app';
import { setLocale } from '../src/i18n';
import { LEVELS, SERIES } from '../src/levels/levels';

function mountApp(): HTMLElement {
  document.body.innerHTML = '<div id="app"></div>';
  localStorage.clear();
  // The i18n module keeps locale state in memory; clear it between tests so a
  // prior fa/de switch cannot leak into the next test.
  setLocale('en');
  const root = document.querySelector('#app') as HTMLElement;
  new App(root);
  return root;
}

/** Levels now live in the learn-sql-style modal: open it, click the row. */
function startLevelFromModal(root: HTMLElement, id: string): void {
  (root.querySelector('[data-action="levels"]') as HTMLButtonElement).click();
  const row = root.querySelector(`#levels-backdrop [data-level="${id}"]`) as HTMLButtonElement;
  expect(row, `level row ${id} in modal`).toBeTruthy();
  row.click();
  expect(root.querySelector('#levels-backdrop')).toBeNull();
}

beforeEach(() => {
  // Keep the visitor counter off the network in tests.
  vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline'))));
});

describe('App shell — house-style toolbar', () => {
  it('mounts toolbar, nav drawer actions, language menu, and links', () => {
    const root = mountApp();
    expect(root.querySelector('.toolbar')).toBeTruthy();
    expect(root.querySelector('.brand')?.textContent).toContain('pkgm');
    expect(root.querySelector('#level-title')?.textContent).toBe('sandbox');

    for (const action of [
      'levels',
      'lesson',
      'goal',
      'hint',
      'solution',
      'os',
      'undo',
      'reset',
      'sandbox',
      'help',
    ]) {
      expect(root.querySelector(`[data-action="${action}"]`), `action ${action}`).toBeTruthy();
    }

    expect(root.querySelectorAll('[data-lang]')).toHaveLength(3);
    expect(root.querySelector('a.tb-link.gh')?.getAttribute('href')).toBe(
      'https://github.com/alisadeghiaghili/learn-pkgm',
    );
    // Support is a dropdown (learn-sql pattern): Buy Me a Coffee + CoffeeBede.
    expect(root.querySelector('button.tb-link.support')?.getAttribute('data-action')).toBe(
      'support-toggle',
    );
    expect([...root.querySelectorAll('a.support-option')].map((a) => a.getAttribute('href'))).toEqual([
      'https://www.buymeacoffee.com/alisadeghil',
      'https://www.coffeebede.com/alisadeghiaghili',
    ]);
    // Visitor counter lives in the nav drawer (between sandbox and help) and
    // seeds at 11 immediately, even with the counter source unreachable.
    const visitorStat = root.querySelector('#visitor-stat');
    expect(visitorStat?.closest('#nav-drawer')).toBeTruthy();
    expect(visitorStat?.hasAttribute('hidden')).toBe(false);
    expect(root.querySelector('#visitor-count')?.textContent).toBe('11');
  });

  it('lesson and goal buttons are disabled in sandbox, enabled in a level', () => {
    const root = mountApp();
    expect(root.querySelector('#btn-lesson')?.hasAttribute('disabled')).toBe(true);
    expect(root.querySelector('#btn-goal')?.hasAttribute('disabled')).toBe(true);
    // learn-sql semantics: hint/solution/undo are disabled in the sandbox;
    // the sandbox button is disabled and lit as the "you are here" indicator.
    expect(root.querySelector('#btn-hint')?.hasAttribute('disabled')).toBe(true);
    expect(root.querySelector('#btn-solution')?.hasAttribute('disabled')).toBe(true);
    expect(root.querySelector('#btn-undo')?.hasAttribute('disabled')).toBe(true);
    const sandboxBtn = root.querySelector('#btn-sandbox');
    expect(sandboxBtn?.hasAttribute('disabled')).toBe(true);
    expect(sandboxBtn?.classList.contains('is-active')).toBe(true);

    startLevelFromModal(root, 'pip-01');
    expect(root.querySelector('#btn-lesson')?.hasAttribute('disabled')).toBe(false);
    expect(root.querySelector('#btn-goal')?.hasAttribute('disabled')).toBe(false);
    expect(root.querySelector('#btn-hint')?.hasAttribute('disabled')).toBe(false);
    // Solution stays locked in a fresh level too — learn-sql gate: it unlocks
    // only after the learner's first failed attempt (see the gate test below).
    expect(root.querySelector('#btn-solution')?.hasAttribute('disabled')).toBe(true);
    expect(root.querySelector('#btn-sandbox')?.hasAttribute('disabled')).toBe(false);
    expect(root.querySelector('#btn-sandbox')?.classList.contains('is-active')).toBe(false);
    // The sandbox button must not carry the ghost/transparent treatment while
    // a level is active — it read as "disabled" next to the filled nav
    // buttons even though it is enabled (UX report 2026-12-14). It keeps the
    // standard raised fill; the red is-active glow marks sandbox mode only.
    expect(root.querySelector('#btn-sandbox')?.className).not.toContain('ghost');
  });

  it('solution gate: locked until the first failed attempt, re-locked on reset (learn-sql parity)', () => {
    const root = mountApp();
    startLevelFromModal(root, 'pip-01');
    const solBtn = root.querySelector('#btn-solution') as HTMLButtonElement;
    const term = () => root.querySelector('#term-scroll')?.textContent ?? '';
    const input = root.querySelector('#term-input') as HTMLInputElement;
    const type = (cmd: string) => {
      input.value = cmd;
      input.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    };

    // Locked at level start, with the explanatory title.
    expect(solBtn.hasAttribute('disabled')).toBe(true);
    expect(solBtn.getAttribute('title')).toBe(
      'The solution unlocks after your first failed attempt',
    );

    // The typed `solution` command is gated too — no reveal while locked.
    type('solution');
    expect(term()).toContain('The solution unlocks after your first failed attempt');
    expect(term()).not.toContain('Reference solution:');

    // A command error counts as the first failed attempt → the button unlocks.
    type('pip install requests'); // no active env → error
    expect(solBtn.hasAttribute('disabled')).toBe(false);

    // Unlocked: `solution` reveals the reference solution.
    type('solution');
    expect(term()).toContain('Reference solution:');

    // Reset re-locks for a fresh attempt…
    type('reset');
    expect(solBtn.hasAttribute('disabled')).toBe(true);

    // …and a correct-but-incomplete command (goal miss) unlocks again.
    type('python -m venv .venv');
    expect(solBtn.hasAttribute('disabled')).toBe(false);
  });

  it('support button toggles the dropdown (learn-sql menu pattern)', () => {
    const root = mountApp();
    const dd = root.querySelector('#support-dropdown') as HTMLElement;
    const btn = root.querySelector('[data-action="support-toggle"]') as HTMLButtonElement;
    expect(dd.hidden).toBe(true);
    btn.click();
    expect(dd.hidden).toBe(false);
    expect(dd.classList.contains('is-open')).toBe(true);
    btn.click();
    expect(dd.hidden).toBe(true);
    expect(dd.classList.contains('is-open')).toBe(false);
  });

  it('keeps terminal focus after a toolbar action (U1 regression)', () => {
    const root = mountApp();
    const input = root.querySelector('#term-input') as HTMLInputElement;
    input.blur();
    expect(document.activeElement).not.toBe(input);

    (root.querySelector('[data-action="levels"]') as HTMLElement).click();
    expect(document.activeElement).toBe(input);

    (root.querySelector('[data-action="undo"]') as HTMLElement).click();
    expect(document.activeElement).toBe(input);
  });

  it('starting a level from the modal updates the title and focuses input', () => {
    const root = mountApp();
    const input = root.querySelector('#term-input') as HTMLInputElement;
    input.blur();

    startLevelFromModal(root, 'pip-01');
    expect(root.querySelector('#level-title')?.textContent).toBe('Hello, venv');
    expect(root.querySelector('#level-meta')?.textContent).toContain('ideal commands');
    expect(document.activeElement).toBe(input);
  });

  it('solves pip-01 through the terminal and shows the solved state', () => {
    const root = mountApp();
    startLevelFromModal(root, 'pip-01');
    const input = root.querySelector('#term-input') as HTMLInputElement;

    input.value = 'python -m venv .venv';
    input.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    input.value = 'activate .venv';
    input.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

    expect(root.querySelector('#stat-status')?.textContent).toBe('solved');
    expect(root.querySelector('#term-scroll')?.textContent).toContain('★ solved');
    expect(localStorage.getItem('learn-pkgm-solved')).toContain('pip-01');

    // The modal row flips to a solved chip carrying the best command count.
    (root.querySelector('[data-action="levels"]') as HTMLButtonElement).click();
    const chip = root.querySelector(
      '#levels-backdrop [data-level="pip-01"] .chip.ok',
    ) as HTMLElement;
    expect(chip?.textContent).toContain('solved 2');
    expect(root.querySelector('#levels-backdrop [data-level="pip-01"]')?.className).toContain(
      'solved',
    );
  });

  it('switches locale to fa: chrome re-renders in Persian and dir flips to rtl', () => {
    const root = mountApp();
    (root.querySelector('[data-lang="fa"]') as HTMLButtonElement).click();

    expect(localStorage.getItem('learn-pkgm-locale')).toBe('fa');
    expect(document.documentElement.dir).toBe('rtl');
    expect(root.querySelector('#level-title')?.textContent).toBe('سندباکس');
    expect(root.querySelector('[data-action="levels"]')?.textContent).toBe('لول‌ها');
    expect(root.querySelector('.support-btn span')?.textContent).toBe('حمایت');
  });

  it('switching back to en restores ltr chrome', () => {
    const root = mountApp();
    (root.querySelector('[data-lang="fa"]') as HTMLButtonElement).click();
    (root.querySelector('[data-lang="en"]') as HTMLButtonElement).click();

    expect(document.documentElement.dir).toBe('ltr');
    expect(root.querySelector('#level-title')?.textContent).toBe('sandbox');
  });

  it('lesson opens a stepped dialog like learn-sql (counter, back/next/start)', () => {
    const root = mountApp();
    startLevelFromModal(root, 'pip-01');
    (root.querySelector('#btn-lesson') as HTMLButtonElement).click();

    const backdrop = root.querySelector('#lesson-backdrop');
    expect(backdrop).toBeTruthy();
    const modal = backdrop?.querySelector('.modal.lesson-modal');
    expect(modal).toBeTruthy();
    // Header: level title + step counter + close button. pip-01's brief has
    // two blocks (the trailing "Commands:" note merges into the mission step).
    expect(modal?.querySelector('.modal-header h2')?.textContent).toBe('Hello, venv');
    expect(modal?.querySelector('.lesson-step-meta')?.textContent).toBe('Step 1 of 2');
    // Step 1 is the intro paragraph; the numbered mission + command are step 2.
    expect(modal?.querySelector('.modal-body p')).toBeTruthy();
    expect(modal?.querySelector('.modal-body ol.lesson-list')).toBeNull();
    // First step: only the primary "Next" button.
    let footerBtns = modal?.querySelectorAll('.modal-footer button');
    expect(footerBtns).toHaveLength(1);
    expect(footerBtns?.[0].textContent).toBe('Next');
    (footerBtns?.[0] as HTMLButtonElement).click();
    expect(modal?.querySelector('.lesson-step-meta')?.textContent).toBe('Step 2 of 2');
    // Step 2 renders the markdown mission: numbered list + inline code.
    expect(modal?.querySelector('.modal-body ol.lesson-list')).toBeTruthy();
    expect(modal?.querySelector('.modal-body code')).toBeTruthy();
    // Last step: "Back" + the primary start button, which closes the dialog.
    footerBtns = modal?.querySelectorAll('.modal-footer button');
    expect(footerBtns).toHaveLength(2);
    expect(footerBtns?.[0].textContent).toBe('Back');
    expect(footerBtns?.[1].textContent).toBe('Start Challenge');
    (footerBtns?.[1] as HTMLButtonElement).click();
    expect(root.querySelector('#lesson-backdrop')).toBeNull();
  });

  it('`lesson` / `objective` meta commands open the dialog; Escape closes it', () => {
    const root = mountApp();
    startLevelFromModal(root, 'pip-01');
    const input = root.querySelector('#term-input') as HTMLInputElement;
    const type = (cmd: string) => {
      input.value = cmd;
      input.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    };
    type('lesson');
    expect(root.querySelector('#lesson-backdrop')).toBeTruthy();
    document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape' }));
    expect(root.querySelector('#lesson-backdrop')).toBeNull();
    type('objective');
    expect(root.querySelector('#lesson-backdrop')).toBeTruthy();
    // Backdrop click also closes it (levels-modal pattern).
    (root.querySelector('#lesson-backdrop') as HTMLElement).click();
    expect(root.querySelector('#lesson-backdrop')).toBeNull();
  });

  it('fa mode renders the lesson dialog RTL with Persian copy', () => {
    const root = mountApp();
    (root.querySelector('[data-lang="fa"]') as HTMLButtonElement).click();
    startLevelFromModal(root, 'pip-01');
    (root.querySelector('#btn-lesson') as HTMLButtonElement).click();
    const modal = root.querySelector('#lesson-backdrop .modal.lesson-modal') as HTMLElement;
    expect(modal.style.direction).toBe('rtl');
    expect(modal?.querySelector('.lesson-step-meta')?.textContent).toBe('گام 1 از 2');
    expect(modal?.querySelector('.modal-body')?.textContent).toContain('پایتون');
  });
});

describe('App shell — WP-F UX', () => {
  it('sandbox starts empty (no pre-created .venv)', () => {
    const root = mountApp();
    expect(root.querySelector('#stat-env')?.textContent).toContain('—');
    const svg = root.querySelector('#viz svg');
    expect(svg?.getAttribute('aria-label')).toBeTruthy();
    expect(svg?.getAttribute('role')).toBe('img');
  });

  it('shows the welcome landing card on boot (learn-sql / learn-dvc parity)', () => {
    const root = mountApp();
    const backdrop = root.querySelector('#welcome-backdrop');
    expect(backdrop).toBeTruthy();
    const modal = backdrop?.querySelector('.modal.welcome-modal');
    expect(modal).toBeTruthy();
    expect(modal?.querySelector('.modal-header h2')?.textContent).toBe('Welcome to Learn PkgM');
    const body = modal?.querySelector('.welcome-body')?.textContent ?? '';
    // Product map: tracks, meta commands, level count, what-is, publisher.
    expect(body).toContain('What is LearnPkgM?');
    expect(body).toContain('uv');
    expect(body).toContain(String(LEVELS.length));
    expect(body).toContain('Ali Sadeghi Aghili');
    // GitHub + support row. UX report 2026-12-15: the Buy Me a Coffee button
    // used to be an <img> from img.buymeacoffee.com — that host is unreachable
    // for some visitors (verified timeout from Iran), so the button rendered
    // broken next to CoffeeBede. Both support buttons are now self-contained
    // HTML: no external image, equal height, side by side.
    expect(
      modal?.querySelector('a[href="https://github.com/alisadeghiaghili/learn-pkgm"]'),
    ).toBeTruthy();
    const bmcBtn = modal?.querySelector('.support-actions a.bmc-btn');
    expect(bmcBtn, 'self-contained Buy Me a Coffee button').toBeTruthy();
    expect(bmcBtn?.getAttribute('href')).toBe('https://www.buymeacoffee.com/alisadeghil');
    expect(bmcBtn?.getAttribute('target')).toBe('_blank');
    expect(bmcBtn?.getAttribute('rel')).toContain('noopener');
    expect(bmcBtn?.textContent).toContain('Buy Me a Coffee');
    expect(modal?.querySelector('.support-actions img'), 'no external image buttons').toBeNull();
    expect(modal?.querySelector('.support-actions .kbd-btn')?.textContent).toContain('CoffeeBede');
    // Footer mirrors the suite: sandbox (dismiss) + open levels (primary).
    const footerBtns = modal?.querySelectorAll('.modal-footer button');
    expect(footerBtns).toHaveLength(2);
    expect(footerBtns?.[0]?.textContent).toBe('Sandbox');
    expect(footerBtns?.[1]?.textContent).toBe('Open levels');
    expect(footerBtns?.[1]?.classList.contains('primary')).toBe(true);
  });

  it('welcome footer: "open levels" opens the levels modal, "sandbox" closes the card', () => {
    const root = mountApp();
    (root.querySelector('[data-welcome="levels"]') as HTMLButtonElement).click();
    expect(root.querySelector('#welcome-backdrop')).toBeNull();
    expect(root.querySelector('#levels-backdrop')).toBeTruthy();
    (root.querySelector('#levels-backdrop [data-close-levels]') as HTMLButtonElement).click();
    expect(root.querySelector('#levels-backdrop')).toBeNull();

    // Fresh mount: the sandbox button dismisses the card.
    document.body.innerHTML = '<div id="app"></div>';
    const root2 = document.querySelector('#app') as HTMLElement;
    new App(root2);
    (root2.querySelector('[data-welcome="sandbox"]') as HTMLButtonElement).click();
    expect(root2.querySelector('#welcome-backdrop')).toBeNull();
  });

  it('?NODEMO suppresses the welcome card (suite behaviour)', () => {
    window.history.replaceState({}, '', '/?NODEMO');
    try {
      const root = mountApp();
      expect(root.querySelector('#welcome-backdrop')).toBeNull();
    } finally {
      window.history.replaceState({}, '', '/');
    }
  });

  it('welcome card shows once per load — a language switch must not re-open it', () => {
    const root = mountApp();
    expect(root.querySelector('#welcome-backdrop')).toBeTruthy();
    (root.querySelector('[data-lang="fa"]') as HTMLButtonElement).click();
    expect(root.querySelector('#welcome-backdrop')).toBeNull();
  });

  it('solving announces the next level in the terminal', () => {
    const root = mountApp();
    startLevelFromModal(root, 'pip-01');
    const input = root.querySelector('#term-input') as HTMLInputElement;
    for (const cmd of ['python -m venv .venv', 'activate .venv']) {
      input.value = cmd;
      input.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    }
    // The rail's next-level button is gone: the terminal announces the next
    // level and `level <id>` starts it.
    expect(root.querySelector('#term-scroll')?.textContent).toContain('next: level pip-02');
    input.value = 'level pip-02';
    input.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(root.querySelector('#level-title')?.textContent).toBe('First install');
  });

  it('persists the in-progress level and restores it after reload', () => {
    const root = mountApp();
    startLevelFromModal(root, 'pip-02');
    const input = root.querySelector('#term-input') as HTMLInputElement;
    input.value = 'pip install requests';
    input.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(localStorage.getItem('learn-pkgm-session')).toContain('pip-02');

    // "Reload": fresh App, same localStorage
    document.body.innerHTML = '<div id="app"></div>';
    const root2 = document.querySelector('#app') as HTMLElement;
    new App(root2);
    expect(root2.querySelector('#level-title')?.textContent).toBe('First install');
    expect(root2.querySelector('#stat-status')?.textContent).toBe('solved');
  });

  it('right-hand rail panel is removed (terminal + viz only)', () => {
    const root = mountApp();
    expect(root.querySelector('#rail')).toBeNull();
    expect(root.querySelector('#rail-title')).toBeNull();
    expect(root.querySelectorAll('.body > .panel')).toHaveLength(2);
  });

  it('levels modal mirrors learn-sql: legend, series blocks, level rows', () => {
    const root = mountApp();
    (root.querySelector('[data-action="levels"]') as HTMLButtonElement).click();

    const backdrop = root.querySelector('#levels-backdrop');
    expect(backdrop?.querySelector('.modal.levels-modal')).toBeTruthy();
    // Legend box: difficulty dots, ideal-command preview, solved chip.
    const legendItems = root.querySelectorAll('#levels-backdrop .legend-list li');
    expect(legendItems).toHaveLength(3);
    expect(root.querySelectorAll('#levels-backdrop .legend-symbol .diff-dot')).toHaveLength(5);
    expect(root.querySelector('#levels-backdrop .legend-symbol.par-preview')?.textContent).toBe(
      'ideal 3 cmds',
    );
    expect(root.querySelector('#levels-backdrop .legend-symbol .chip.ok')?.textContent).toContain(
      'solved 3',
    );
    // One block per series, one row per level.
    expect(root.querySelectorAll('#levels-backdrop .series-block')).toHaveLength(SERIES.length);
    expect(root.querySelectorAll('#levels-backdrop .level-row')).toHaveLength(LEVELS.length);
    // Unsolved rows carry difficulty dots with an accessible label.
    const row = root.querySelector('#levels-backdrop [data-level="pip-01"]');
    expect(row?.querySelector('.diff-dots-wrap')?.getAttribute('aria-label')).toBe(
      'Difficulty 1 of 5',
    );
    expect(row?.querySelector('.par-note')?.textContent).toBe('ideal 2 cmds');
    // Close via the header button; Escape also closes.
    (root.querySelector('#levels-backdrop [data-close-levels]') as HTMLButtonElement).click();
    expect(root.querySelector('#levels-backdrop')).toBeNull();
    (root.querySelector('[data-action="levels"]') as HTMLButtonElement).click();
    document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape' }));
    expect(root.querySelector('#levels-backdrop')).toBeNull();
  });

  it('? help button opens the interactive UI guide (learn-sql parity)', () => {
    const root = mountApp();
    const helpBtn = root.querySelector('.help-btn') as HTMLButtonElement;
    expect(helpBtn.getAttribute('title')).toBe('UI Guide');
    helpBtn.click();

    const backdrop = root.querySelector('#ui-guide-backdrop');
    expect(backdrop?.querySelector('.modal')).toBeTruthy();
    expect(backdrop?.querySelector('.modal-header h2')?.textContent).toBe('UI Guide');
    // One section per live region, each with its own Highlight button.
    const items = root.querySelectorAll('#ui-guide-backdrop .ui-help-item');
    expect(items.length).toBeGreaterThanOrEqual(5);
    expect(root.querySelectorAll('#ui-guide-backdrop [data-guide-highlight]')).toHaveLength(
      items.length,
    );
    // Intro paragraph + footer tour button.
    expect(backdrop?.querySelector('.ui-help-intro')).toBeTruthy();
    expect(backdrop?.querySelector('[data-guide-tour]')).toBeTruthy();

    // Highlighting one region paints its overlay box and fades the modal out
    // (it reopens on its own timer — learn-sql closeForTour behavior).
    const terminalBtn = root.querySelector(
      '#ui-guide-backdrop [data-guide-highlight="terminal"]',
    ) as HTMLButtonElement;
    terminalBtn.click();
    expect(backdrop?.classList.contains('is-closing')).toBe(true);
    expect(document.querySelectorAll('.ui-tour-box').length).toBeGreaterThanOrEqual(1);

    // Escape closes the guide outright (cancels the pending reopen).
    document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape' }));
    expect(root.querySelector('#ui-guide-backdrop')).toBeNull();
  });

  it('fa mode renders Persian level prose end to end (WP-G)', () => {
    const root = mountApp();
    (root.querySelector('[data-lang="fa"]') as HTMLButtonElement).click();
    startLevelFromModal(root, 'pip-01');
    expect(root.querySelector('#level-title')?.textContent).toBe('سلام، venv');
    const term = () => root.querySelector('#term-scroll')?.textContent ?? '';
    expect(term()).toContain('پایتون');
    // The hint is a terminal meta command now (localized, WP-G).
    const input = root.querySelector('#term-input') as HTMLInputElement;
    input.value = 'hint';
    input.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(term()).toContain('python -m venv .venv');
  });

  it('de mode renders German level prose', () => {
    const root = mountApp();
    (root.querySelector('[data-lang="de"]') as HTMLButtonElement).click();
    startLevelFromModal(root, 'pip-01');
    expect(root.querySelector('#level-title')?.textContent).toBe('Hallo, venv');
    expect(root.querySelector('#term-scroll')?.textContent).toContain('isolierte Umgebung');
  });

  it('en mode renders the EN base prose (levels.ts is the source of truth)', () => {
    const root = mountApp();
    startLevelFromModal(root, 'adv-07');
    expect(root.querySelector('#level-title')?.textContent).toBe('Three ecosystems, one machine');
  });
});

describe('OS picker (learn-sql dialect-modal parity)', () => {
  it('the OS button sits where the dialect button sits in learn-sql — right before lesson', () => {
    const root = mountApp();
    const order = [...root.querySelectorAll<HTMLButtonElement>('#nav-drawer [data-action]')].map(
      (b) => b.dataset.action,
    );
    // learn-sql drawer: levels · practice · dialect · lesson · goal · hint ·
    // solution · undo … — learn-pkgm has no practice button, so OS takes the
    // slot directly before lesson.
    const osIdx = order.indexOf('os');
    expect(osIdx, 'os button in drawer').toBeGreaterThan(-1);
    expect(order[osIdx + 1]).toBe('lesson');
    expect(order.indexOf('levels')).toBeLessThan(osIdx);
  });

  function typeLine(root: HTMLElement, line: string): void {
    const input = root.querySelector('#term-input') as HTMLInputElement;
    input.value = line;
    input.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  }

  it('nav button opens the OS modal with one row per OS and a current mark', () => {
    const root = mountApp();
    (root.querySelector('[data-action="os"]') as HTMLButtonElement).click();
    const backdrop = root.querySelector('#os-backdrop');
    expect(backdrop, 'os modal open').toBeTruthy();
    expect(backdrop?.querySelector('.modal-header h2')?.textContent).toBe(
      'Choose your operating system',
    );
    const rows = backdrop!.querySelectorAll<HTMLButtonElement>('[data-os]');
    expect(rows).toHaveLength(3);
    expect([...rows].map((r) => r.dataset.os)).toEqual(['windows', 'macos', 'linux']);
    expect(backdrop!.querySelectorAll('.level-row.current')).toHaveLength(1);
  });

  it('picking an OS persists it, confirms in the terminal, and shapes engine output', () => {
    const root = mountApp();
    (root.querySelector('[data-action="os"]') as HTMLButtonElement).click();
    const win = root.querySelector(
      '#os-backdrop [data-os="windows"]',
    ) as HTMLButtonElement;
    expect(win).toBeTruthy();
    win.click();
    // modal closes, choice persists, terminal confirms
    expect(root.querySelector('#os-backdrop')).toBeNull();
    expect(localStorage.getItem('learn-pkgm-os')).toBe('windows');
    expect(root.querySelector('#term-scroll')?.textContent).toContain('Windows');
    // engine output now uses Windows paths
    typeLine(root, 'uv venv');
    expect(root.querySelector('#term-scroll')?.textContent).toContain(
      '.venv\\Scripts\\activate',
    );
  });

  it('Escape and backdrop click close the OS modal', () => {
    const root = mountApp();
    const open = (): void => {
      (root.querySelector('[data-action="os"]') as HTMLButtonElement).click();
    };
    open();
    expect(root.querySelector('#os-backdrop')).toBeTruthy();
    document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape' }));
    expect(root.querySelector('#os-backdrop')).toBeNull();
    open();
    const backdrop = root.querySelector('#os-backdrop') as HTMLElement;
    backdrop.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    expect(root.querySelector('#os-backdrop')).toBeNull();
  });
});

describe('Inspector modal wiring (issue #7)', () => {
  /** The inspector overlay mounts on document.body (openInspectorModal). */
  const inspector = (): HTMLElement | null =>
    document.querySelector('.inspector-overlay') as HTMLElement | null;

  function closeInspector(): void {
    const btn = inspector()?.querySelector('.modal-close') as HTMLButtonElement | null;
    expect(btn, 'inspector close button').toBeTruthy();
    btn?.click();
  }

  function typeLine(root: HTMLElement, line: string): void {
    const input = root.querySelector('#term-input') as HTMLInputElement;
    input.value = line;
    input.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  }

  it('typing `diff` opens the inspector on the diff tab with the last command\'s file changes', () => {
    const root = mountApp();
    // `uv init` writes pyproject.toml — the diff tab must show it as created.
    typeLine(root, 'uv init');
    typeLine(root, 'diff');

    const overlay = inspector();
    expect(overlay, 'inspector overlay open').toBeTruthy();
    expect(
      overlay?.querySelector('.inspector-tab[data-tab="diff"]')?.getAttribute('aria-selected'),
    ).toBe('true');
    const card = overlay?.querySelector('.diff-card');
    expect(card?.querySelector('.diff-filename')?.textContent).toBe('pyproject.toml');
    expect(card?.querySelector('.diff-badge')?.textContent).toBe('created');
    expect(root.querySelector('#term-scroll')?.textContent).toContain('Inspector opened (diff)');
    closeInspector();
    expect(inspector()).toBeNull();
  });

  it('typing `export` opens the inspector on the export tab', () => {
    const root = mountApp();
    typeLine(root, 'export');

    const overlay = inspector();
    expect(overlay, 'inspector overlay open').toBeTruthy();
    expect(
      overlay?.querySelector('.inspector-tab[data-tab="export"]')?.getAttribute('aria-selected'),
    ).toBe('true');
    // Sandbox: no level loaded — the export panel explains what to do.
    expect(overlay?.querySelector('.inspector-export .inspector-empty')?.textContent).toContain(
      'Load a level',
    );
    expect(root.querySelector('#term-scroll')?.textContent).toContain('Inspector opened (export)');
    closeInspector();
  });

  it('the Inspect toolbar button (next to Solution) opens the diff inspector', () => {
    const root = mountApp();
    const btn = root.querySelector('#btn-inspect') as HTMLButtonElement;
    expect(btn, 'inspect button in toolbar').toBeTruthy();
    expect(btn.getAttribute('data-action')).toBe('inspect');
    // Sits directly next to the Solution button in the nav drawer.
    expect(btn.previousElementSibling?.getAttribute('data-action')).toBe('solution');

    typeLine(root, 'uv init');
    btn.click();

    const overlay = inspector();
    expect(overlay, 'inspector opened from button').toBeTruthy();
    expect(
      overlay?.querySelector('.inspector-tab[data-tab="diff"]')?.getAttribute('aria-selected'),
    ).toBe('true');
    expect(overlay?.querySelector('.diff-filename')?.textContent).toBe('pyproject.toml');
    expect(root.querySelector('#term-scroll')?.textContent).toContain('Inspector opened (diff)');
    closeInspector();
  });

  it('clears the pending diff on level switch, sandbox entry, reset, and undo', () => {
    const root = mountApp();
    const emptyDiff = (): string | null =>
      inspector()?.querySelector('.inspector-empty')?.textContent ?? null;

    typeLine(root, 'uv init'); // sandbox: writes pyproject.toml → one diff

    // `reset` clears the pending diff.
    typeLine(root, 'reset');
    typeLine(root, 'diff');
    expect(emptyDiff()).toContain('No project file changes');
    closeInspector();

    // `undo` clears it too — the undone change is no longer "last".
    typeLine(root, 'uv init');
    typeLine(root, 'undo');
    typeLine(root, 'diff');
    expect(emptyDiff()).toContain('No project file changes');
    closeInspector();

    // Entering the sandbox clears it.
    typeLine(root, 'uv init');
    typeLine(root, 'sandbox');
    typeLine(root, 'diff');
    expect(emptyDiff()).toContain('No project file changes');
    closeInspector();

    // Switching levels clears it (startLevel re-arms the level).
    typeLine(root, 'uv init');
    startLevelFromModal(root, 'uv-01');
    typeLine(root, 'diff');
    expect(emptyDiff()).toContain('No project file changes');
    closeInspector();
  });
});

describe('Theme toggle & Levels progress bar', () => {
  it('toggles document.documentElement.dataset.theme and persists to localStorage', () => {
    mountApp();
    localStorage.setItem('learn-pkgm:theme', 'dark');
    document.body.innerHTML = '<div id="app"></div>';
    const root = document.querySelector('#app') as HTMLElement;
    new App(root);

    const btn = root.querySelector('#btn-theme') as HTMLButtonElement;
    expect(btn).toBeTruthy();
    expect(document.documentElement.dataset.theme).toBe('dark');

    btn.click();
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem('learn-pkgm:theme')).toBe('light');

    btn.click();
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('learn-pkgm:theme')).toBe('dark');
  });

  it('renders accurate progress bar and export/import controls in Levels modal', () => {
    mountApp();
    localStorage.setItem('learn-pkgm-solved', JSON.stringify(['pip-01', 'pip-02']));
    // Re-mount so solvedIds loads from localStorage.
    document.body.innerHTML = '<div id="app"></div>';
    const freshRoot = document.querySelector('#app') as HTMLElement;
    new App(freshRoot);

    (freshRoot.querySelector('[data-action="levels"]') as HTMLButtonElement).click();
    const modal = freshRoot.querySelector('#levels-backdrop') as HTMLElement;
    expect(modal).toBeTruthy();

    const label = modal.querySelector('.level-progress-label')?.textContent ?? '';
    expect(label).toContain(`2 / ${LEVELS.length}`);

    const bar = modal.querySelector('.level-progress-bar') as HTMLElement;
    const fill = modal.querySelector('.level-progress-fill') as HTMLElement;
    expect(bar).toBeTruthy();
    expect(fill).toBeTruthy();

    const expectedPct = Math.round((2 / LEVELS.length) * 100);
    expect(bar.getAttribute('aria-valuenow')).toBe(String(expectedPct));
    expect(fill.style.width).toBe(`${expectedPct}%`);

    expect(modal.querySelector('#btn-export-progress')).toBeTruthy();
    expect(modal.querySelector('#btn-import-progress')).toBeTruthy();
  });
});
