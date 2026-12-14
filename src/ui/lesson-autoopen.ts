/**
 * Auto-open the stepped lesson dialog whenever a level starts.
 *
 * App.startLevel prints a meta line "— level <id>: <name> —" into the terminal.
 * We watch for exactly that line and then trigger the existing Lesson nav
 * button, so every start path (levels modal, `level <id>`, next-level) opens
 * the lesson. Language switches and session restore never print that line,
 * so they stay quiet.
 */

const START_PREFIX = '\u2014 level ';

export function mountLessonAutoOpen(root: HTMLElement): void {
  let pending = false;

  const openLesson = (): void => {
    pending = false;
    if (root.querySelector('#lesson-backdrop')) return;
    const btn = root.querySelector<HTMLButtonElement>('#btn-lesson');
    if (!btn || btn.disabled) return;
    btn.click();
  };

  const isStartLine = (node: Node): boolean => {
    if (!(node instanceof HTMLElement)) return false;
    if (!node.classList.contains('term-line')) return false;
    return (node.textContent ?? '').startsWith(START_PREFIX);
  };

  const observer = new MutationObserver((mutations) => {
    if (pending) return;
    for (const m of mutations) {
      for (const n of Array.from(m.addedNodes)) {
        if (isStartLine(n)) {
          pending = true;
          window.setTimeout(openLesson, 0);
          return;
        }
      }
    }
  });
  observer.observe(root, { childList: true, subtree: true });
}
