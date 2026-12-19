// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { mountExtendedLauncher } from '../src/ui/extended-launcher';
import { openExtendedLabModal } from '../src/ui/extended-lab-modal';
import { EXTENDED_LEVELS } from '../src/levels/extended-levels';
import { setLocale } from '../src/i18n';

// Canonical progress-store key (P0-1); the legacy `learn-pkgm:extended-solved`
// fallback is covered by tests/progress-store.test.ts.
const SOLVED_KEY = 'learn-pkgm-extended-solved';

function readSolved(): string[] {
  return JSON.parse(localStorage.getItem(SOLVED_KEY) ?? '[]') as string[];
}

describe('Extended Lab & Inspector Launcher (Phase 20; P3 progress)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('mounts the floating trigger button and opens the interactive modal', () => {
    const root = document.createElement('div');
    document.body.appendChild(root);

    const btn = mountExtendedLauncher(root);
    expect(btn.textContent).toContain('Extended Lab');

    const { overlay, close } = openExtendedLabModal();
    // One card per extended level — dynamic, so the pack can grow.
    expect(overlay.querySelectorAll('.extended-level-card').length).toBe(
      EXTENDED_LEVELS.length,
    );

    const input = overlay.querySelector<HTMLInputElement>('.extended-lab-input')!;
    const form = overlay.querySelector<HTMLFormElement>('.extended-lab-form')!;
    input.value = 'advise --native';
    form.dispatchEvent(new Event('submit'));

    const output = overlay.querySelector('.extended-lab-output')!;
    expect(output.textContent).toContain('pixi');

    close();
    root.remove();
  });

  it('shows the progress badge and persists solved levels via Run solution', () => {
    const root = document.createElement('div');
    document.body.appendChild(root);

    const btn = mountExtendedLauncher(root);
    expect(btn.textContent).toBe(`Extended Lab (0/${EXTENDED_LEVELS.length})`);

    const { overlay, close } = openExtendedLabModal();
    const card = overlay.querySelector('[data-level-id="sbom-01"]');
    expect(card).toBeTruthy();
    expect(
      card!.querySelector('.extended-level-title')!.textContent!.startsWith('✓'),
    ).toBe(false);

    card!.querySelector<HTMLButtonElement>('.extended-level-run')!.click();

    // Persisted under the documented localStorage key.
    expect(readSolved()).toContain('sbom-01');
    // Card gains a checkmark...
    expect(
      card!.querySelector('.extended-level-title')!.textContent!.startsWith('✓'),
    ).toBe(true);
    // ...and the launcher badge counts up.
    expect(btn.textContent).toBe(`Extended Lab (1/${EXTENDED_LEVELS.length})`);

    close();

    // Reopening the modal still shows the solved state (loaded from storage).
    const reopened = openExtendedLabModal();
    expect(
      reopened.overlay
        .querySelector('[data-level-id="sbom-01"] .extended-level-title')!
        .textContent!.startsWith('✓'),
    ).toBe(true);
    reopened.close();
    root.remove();
  });

  it('marks a level solved when all its solution commands were typed manually', () => {
    const root = document.createElement('div');
    document.body.appendChild(root);
    mountExtendedLauncher(root);

    const { overlay, close } = openExtendedLabModal();
    const input = overlay.querySelector<HTMLInputElement>('.extended-lab-input')!;
    const form = overlay.querySelector<HTMLFormElement>('.extended-lab-form')!;
    input.value = 'sbom generate --format cyclonedx';
    form.dispatchEvent(new Event('submit'));

    expect(readSolved()).toContain('sbom-01');

    close();
    root.remove();
  });

  it('normalizes extra internal whitespace when matching solution commands', () => {
    const root = document.createElement('div');
    document.body.appendChild(root);
    mountExtendedLauncher(root);

    const { overlay, close } = openExtendedLabModal();
    const input = overlay.querySelector<HTMLInputElement>('.extended-lab-input')!;
    const form = overlay.querySelector<HTMLFormElement>('.extended-lab-form')!;
    input.value = 'sbom  generate   --format cyclonedx';
    form.dispatchEvent(new Event('submit'));

    expect(readSolved()).toContain('sbom-01');

    close();
    root.remove();
  });

  it('localizes the button label and aria-label via i18n (P1-5)', () => {
    setLocale('fa');
    const root = document.createElement('div');
    document.body.appendChild(root);
    const btn = mountExtendedLauncher(root);
    expect(btn.textContent).toBe(`آزمایشگاه توسعه‌یافته (0/${EXTENDED_LEVELS.length})`);
    expect(btn.getAttribute('aria-label')).toBe(
      'باز کردن آزمایشگاه توسعه‌یافته و Inspector',
    );
    root.remove();
    // Keep the module-level locale clean for any later suite that shares this
    // environment (English is the base language).
    setLocale('en');
  });
});
