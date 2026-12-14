// @vitest-environment jsdom
/**
 * Issue #3 — "Instructions in lessons": a multi-line instruction block (the
 * numbered steps of pip-05, for example) must render as a VERTICAL list, not
 * as one run-on inline paragraph.
 *
 * Repro: `lessonStepsFromInstructions` split the instructions into blank-line
 * blocks but handed each whole block to `renderBlocks` as a single "line".
 * The numbered-list branch then swallowed all three steps into ONE <li>, and
 * HTML collapsed the embedded newlines into spaces — the reporter saw
 * "1. pip show flask … 2. Verify … 3. pip check …" inline in one breath.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { LessonModal, lessonStepsFromInstructions } from '../src/ui/lesson-modal';
import { setLocale } from '../src/i18n';
import { LEVELS } from '../src/levels/levels';

function instructionsOf(id: string): string {
  const level = LEVELS.find((l) => l.id === id);
  if (!level) throw new Error(`level ${id} not found`);
  return level.instructions;
}

function mount(steps: ReturnType<typeof lessonStepsFromInstructions>, title = 'Lesson'): HTMLElement {
  document.body.innerHTML = '<div id="app"></div>';
  const root = document.querySelector('#app') as HTMLElement;
  new LessonModal(root, { title, steps }).open();
  return root;
}

beforeEach(() => {
  setLocale('en');
});

describe('lessonStepsFromInstructions — issue #3', () => {
  it('splits a multi-line block into individual lines (the markdowns contract)', () => {
    const steps = lessonStepsFromInstructions(instructionsOf('pip-05'));
    // pip-05: intro paragraph / numbered list / closing paragraph.
    expect(steps.length).toBe(3);
    const listStep = steps[1];
    expect(listStep.markdowns.length, 'numbered block must be 3 separate lines').toBe(3);
    for (const line of listStep.markdowns) {
      expect(line).not.toContain('\n');
    }
    expect(listStep.markdowns[0]).toMatch(/^1\.\s/);
    expect(listStep.markdowns[1]).toMatch(/^2\.\s/);
    expect(listStep.markdowns[2]).toMatch(/^3\.\s/);
  });

  it('renders the numbered steps as a vertical <ol> with one <li> per step', () => {
    const steps = lessonStepsFromInstructions(instructionsOf('pip-05'));
    const root = mount(steps, 'Read the metadata');
    // Advance to step 2 of 3 (the numbered list).
    const next = root.querySelector('.modal-footer button.primary') as HTMLButtonElement;
    next.click();
    const ol = root.querySelector('ol.lesson-list');
    expect(ol, 'numbered block renders as <ol>').toBeTruthy();
    const lis = ol!.querySelectorAll('li');
    expect(lis.length, 'one <li> per instruction').toBe(3);
    expect(lis[0].textContent).toContain('pip show flask');
    expect(lis[0].textContent).not.toContain('Verify against');
    expect(lis[1].textContent).toContain('dependency DAG');
    expect(lis[2].textContent).toContain('pip check');
    for (const li of lis) {
      expect(li.textContent).not.toMatch(/\n/);
    }
  });

  it('renders a bulleted block as a vertical <ul> with one <li> per bullet', () => {
    const steps = lessonStepsFromInstructions(
      'Mission text.\n\n- first thing\n- second thing\n\nWrap up.',
    );
    const root = mount(steps);
    const next = root.querySelector('.modal-footer button.primary') as HTMLButtonElement;
    next.click();
    const ul = root.querySelector('ul.lesson-list');
    expect(ul, 'bulleted block renders as <ul>').toBeTruthy();
    const lis = ul!.querySelectorAll('li');
    expect(lis.length).toBe(2);
    expect(lis[0].textContent).toBe('first thing');
    expect(lis[1].textContent).toBe('second thing');
  });

  it('still merges a localized command block into the previous step', () => {
    const steps = lessonStepsFromInstructions('Read the brief.\n\nCommand: run the thing');
    expect(steps.length, 'command block merges into the mission step').toBe(1);
    expect(steps[0].markdowns.join('\n')).toContain('Command: run the thing');
  });
});
