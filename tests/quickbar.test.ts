// @vitest-environment jsdom
/**
 * P1-5: the mobile quickbar `activate` chip must respect the OS the learner
 * picked (core/os) — `.venv\Scripts\activate` on Windows vs
 * `source .venv/bin/activate` on macOS/Linux — instead of always inserting
 * the unix form.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { mountMobileQuickbar } from '../src/ui/mobile-quickbar';
import { resetOs, setOs } from '../src/core/os';

function setupInput(): { root: HTMLElement; input: HTMLInputElement } {
  document.body.innerHTML = `
    <div id="root">
      <div class="term-input-row"><input id="term-input" /></div>
    </div>`;
  const root = document.querySelector('#root') as HTMLElement;
  const input = root.querySelector('#term-input') as HTMLInputElement;
  return { root, input };
}

function clickChip(root: HTMLElement, label: string): void {
  const chip = [...root.querySelectorAll<HTMLButtonElement>('.mq-chip')].find(
    (b) => b.textContent === label,
  );
  expect(chip, `chip "${label}"`).toBeTruthy();
  chip!.click();
}

afterEach(() => {
  resetOs();
  localStorage.clear();
});

describe('mobile quickbar — activate respects the picked OS (P1-5)', () => {
  it('inserts the Windows activation form when Windows is selected', () => {
    setOs('windows');
    const { root, input } = setupInput();
    mountMobileQuickbar(root);
    clickChip(root, 'activate');
    expect(input.value).toBe('.venv\\Scripts\\activate');
  });

  it('inserts the unix activation form on macOS and Linux', () => {
    for (const os of ['macos', 'linux'] as const) {
      setOs(os);
      const { root, input } = setupInput();
      mountMobileQuickbar(root);
      clickChip(root, 'activate');
      expect(input.value, `os=${os}`).toBe('source .venv/bin/activate');
    }
  });

  it('picks up an OS switch between clicks (no re-mount needed)', () => {
    setOs('linux');
    const { root, input } = setupInput();
    mountMobileQuickbar(root);
    clickChip(root, 'activate');
    expect(input.value).toBe('source .venv/bin/activate');
    // The OS picker does not rebuild the shell — the chip must resolve the
    // OS at click time, not at injection time.
    setOs('windows');
    input.value = '';
    clickChip(root, 'activate');
    expect(input.value).toBe('.venv\\Scripts\\activate');
  });
});