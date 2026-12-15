// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { mountExtendedLauncher, openExtendedLabModal } from '../src/ui/extended-launcher';
import { EXTENDED_LEVELS } from '../src/levels/extended-levels';

describe('Extended Lab & Inspector Launcher (Phase 20)', () => {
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
});
