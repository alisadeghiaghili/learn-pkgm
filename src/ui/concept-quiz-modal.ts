/**
 * Concept & Quiz Modal — Stepped deep-dive lessons + interactive scenario MCQs
 * with instant explanations and localStorage progress persistence.
 *
 * Opened either from the nav-drawer review list (all concepts) or from a
 * concept row inside the levels modal (one concept, see concept-inline.ts).
 * Answer options are shuffled every time a question is shown, so the learner
 * has to understand the idea instead of memorizing a position.
 * Passing a quiz for the first time shows the congratulations screen.
 */

import { getLocale } from '../i18n';
import type { ConceptLesson } from '../levels/concept-quizzes';
import { ALL_CONCEPT_LESSONS as CONCEPT_LESSONS } from '../levels/concept-placement';
import { showConceptComplete } from './concept-complete';

const STORAGE_KEY = 'learn-pkgm-concepts-solved';
const CHANGED_EVENT = 'learn-pkgm-concepts-changed';

function loadSolved(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}

function saveSolved(solved: Set<string>): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...solved]));
  } catch {
    /* ignore storage quota errors */
  }
  window.dispatchEvent(new Event(CHANGED_EVENT));
}

export function isConceptSolved(id: string): boolean {
  return loadSolved().has(id);
}

/** Fisher–Yates shuffle of the indices 0..n-1. */
function shuffledIndices(n: number): number[] {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

function loc(): 'en' | 'fa' | 'de' {
  const l = getLocale();
  return l === 'fa' || l === 'de' ? l : 'en';
}

function labels(l: 'en' | 'fa' | 'de') {
  if (l === 'fa') {
    return {
      btn: '\u{1F4D6} مرور مفاهیم و آزمون',
      title: 'مفاهیم عمیق و آزمون تستی (۰ تا ۱۰۰)',
      solved: 'تکمیل شد',
      start: 'شروع درس و آزمون',
      back: 'قبلی',
      next: 'بعدی',
      toQuiz: 'شروع آزمون تستی',
      list: 'فهرست مفاهیم',
      close: 'بستن',
      passed: 'آفرین! همهٔ سؤالات این مبحث را درست پاسخ دادید.',
      correct: 'درست!',
      wrong: 'دوباره بررسی کنید:',
    };
  }
  if (l === 'de') {
    return {
      btn: '\u{1F4D6} Konzepte & Quiz (Übersicht)',
      title: 'Tiefgehende Konzepte & Quiz (0–100)',
      solved: 'Gelöst',
      start: 'Lektion & Quiz starten',
      back: 'Zurück',
      next: 'Weiter',
      toQuiz: 'Zum Quiz',
      list: 'Übersicht',
      close: 'Schließen',
      passed: 'Stark! Alle Fragen zu diesem Konzept richtig beantwortet.',
      correct: 'Richtig!',
      wrong: 'Nicht ganz:',
    };
  }
  return {
    btn: '\u{1F4D6} Concepts & Quiz (review)',
    title: 'Deep Concepts & Quiz (0-to-100)',
    solved: 'Solved',
    start: 'Start Lesson & Quiz',
    back: 'Back',
    next: 'Next',
    toQuiz: 'Start Quiz',
    list: 'All Concepts',
    close: 'Close',
    passed: 'Well done! You answered every question in this concept correctly.',
    correct: 'Correct!',
    wrong: 'Not quite:',
  };
}

function openConceptModal(startId?: string): void {
  document.querySelector('.concept-overlay')?.remove();
  const l = loc();
  const t = labels(l);
  const solved = loadSolved();

  const overlay = document.createElement('div');
  overlay.className = 'concept-overlay';
  overlay.dir = l === 'fa' ? 'rtl' : 'ltr';

  const modal = document.createElement('div');
  modal.className = 'concept-modal';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  overlay.appendChild(modal);

  const close = () => overlay.remove();
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) close();
  });

  function renderList(): void {
    modal.innerHTML = '';
    const done = CONCEPT_LESSONS.filter((x) => solved.has(x.id)).length;
    const header = document.createElement('div');
    header.className = 'modal-header';
    header.innerHTML = `<h2 class="modal-title">${t.title} (${done}/${CONCEPT_LESSONS.length})</h2>`;
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'modal-close';
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', close);
    header.appendChild(closeBtn);
    modal.appendChild(header);

    const body = document.createElement('div');
    body.className = 'concept-body';
    for (const lesson of CONCEPT_LESSONS) {
      const card = document.createElement('div');
      card.className = `concept-card${solved.has(lesson.id) ? ' is-solved' : ''}`;
      card.innerHTML = `
        <div class="concept-card-head">
          <strong>${lesson.title[l]}</strong>
          ${solved.has(lesson.id) ? `<span class="concept-badge">✓ ${t.solved}</span>` : ''}
        </div>
        <p class="concept-card-sub">${lesson.subtitle[l]}</p>
      `;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'concept-btn-primary';
      btn.textContent = t.start;
      btn.addEventListener('click', () => renderLesson(lesson, 0));
      card.appendChild(btn);
      body.appendChild(card);
    }
    modal.appendChild(body);
  }

  function renderLesson(lesson: ConceptLesson, stepIdx: number): void {
    modal.innerHTML = '';
    const header = document.createElement('div');
    header.className = 'modal-header';
    header.innerHTML = `<h2 class="modal-title">${lesson.title[l]}</h2>`;
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'modal-close';
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', close);
    header.appendChild(closeBtn);
    modal.appendChild(header);

    const step = lesson.steps[stepIdx]!;
    const body = document.createElement('div');
    body.className = 'concept-body';
    body.innerHTML = `
      <div class="concept-step-meta">${stepIdx + 1} / ${lesson.steps.length}</div>
      <h3 class="concept-step-h">${step.heading[l]}</h3>
      <p class="concept-step-p">${step.body[l]}</p>
    `;
    modal.appendChild(body);

    const footer = document.createElement('div');
    footer.className = 'concept-footer';

    const backBtn = document.createElement('button');
    backBtn.type = 'button';
    backBtn.className = 'concept-btn-sec';
    backBtn.textContent = stepIdx === 0 ? (startId ? t.close : t.list) : t.back;
    backBtn.addEventListener('click', () => {
      if (stepIdx === 0) {
        if (startId) close();
        else renderList();
      } else renderLesson(lesson, stepIdx - 1);
    });
    footer.appendChild(backBtn);

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'concept-btn-primary';
    const isLast = stepIdx === lesson.steps.length - 1;
    nextBtn.textContent = isLast ? t.toQuiz : t.next;
    nextBtn.addEventListener('click', () => {
      if (isLast) renderQuiz(lesson, 0, new Set());
      else renderLesson(lesson, stepIdx + 1);
    });
    footer.appendChild(nextBtn);

    modal.appendChild(footer);
  }

  function renderQuiz(lesson: ConceptLesson, qIdx: number, answeredRight: Set<number>): void {
    modal.innerHTML = '';
    const header = document.createElement('div');
    header.className = 'modal-header';
    header.innerHTML = `<h2 class="modal-title">${lesson.title[l]} — Quiz (${qIdx + 1}/${lesson.questions.length})</h2>`;
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'modal-close';
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', close);
    header.appendChild(closeBtn);
    modal.appendChild(header);

    const q = lesson.questions[qIdx]!;
    const body = document.createElement('div');
    body.className = 'concept-body';
    const promptEl = document.createElement('p');
    promptEl.className = 'quiz-prompt';
    promptEl.textContent = q.prompt[l];
    body.appendChild(promptEl);

    const feedback = document.createElement('div');
    feedback.className = 'quiz-feedback';
    feedback.hidden = true;

    const optsWrap = document.createElement('div');
    optsWrap.className = 'quiz-options';

    const footer = document.createElement('div');
    footer.className = 'concept-footer';

    const listBtn = document.createElement('button');
    listBtn.type = 'button';
    listBtn.className = 'concept-btn-sec';
    listBtn.textContent = startId ? t.close : t.list;
    listBtn.addEventListener('click', () => {
      if (startId) close();
      else renderList();
    });
    footer.appendChild(listBtn);

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'concept-btn-primary';
    nextBtn.hidden = true;
    const isLastQ = qIdx === lesson.questions.length - 1;
    nextBtn.textContent = isLastQ ? (startId ? t.close : t.list) : t.next;
    nextBtn.addEventListener('click', () => {
      if (isLastQ) {
        if (startId) close();
        else renderList();
      } else renderQuiz(lesson, qIdx + 1, answeredRight);
    });
    footer.appendChild(nextBtn);

    // Shuffle the display order on every render; `origIdx` keeps the link to
    // the real correct answer.
    shuffledIndices(q.options.length).forEach((origIdx) => {
      const opt = q.options[origIdx]!;
      const optBtn = document.createElement('button');
      optBtn.type = 'button';
      optBtn.className = 'quiz-option';
      optBtn.textContent = opt[l];
      optBtn.addEventListener('click', () => {
        const isCorrect = origIdx === q.correctIndex;
        feedback.hidden = false;
        feedback.className = `quiz-feedback ${isCorrect ? 'is-ok' : 'is-err'}`;
        feedback.textContent = `${isCorrect ? t.correct : t.wrong} ${q.explanation[l]}`;
        if (isCorrect) {
          optBtn.classList.add('is-correct');
          answeredRight.add(qIdx);
          if (answeredRight.size === lesson.questions.length) {
            const firstTime = !solved.has(lesson.id);
            solved.add(lesson.id);
            saveSolved(solved);
            feedback.textContent += ` — ${t.passed}`;
            if (firstTime) {
              showConceptComplete({
                title: lesson.title[l],
                solvedCount: CONCEPT_LESSONS.filter((x) => solved.has(x.id)).length,
                total: CONCEPT_LESSONS.length,
                onContinue: close,
              });
            }
          }
          nextBtn.hidden = false;
        } else {
          optBtn.classList.add('is-wrong');
        }
      });
      optsWrap.appendChild(optBtn);
    });

    body.appendChild(optsWrap);
    body.appendChild(feedback);
    modal.appendChild(body);
    modal.appendChild(footer);
  }

  const start = startId ? CONCEPT_LESSONS.find((x) => x.id === startId) : undefined;
  if (start) renderLesson(start, 0);
  else renderList();
  document.body.appendChild(overlay);
}

/** Open one concept lesson directly (used by the concept rows in the levels modal). */
export function openConceptLesson(id: string): void {
  openConceptModal(id);
}

function injectButton(root: HTMLElement): void {
  const drawer = root.querySelector('#nav-drawer');
  if (!drawer || drawer.querySelector('#btn-concept-quizzes')) return;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'btn-concept-quizzes';
  btn.className = 'tb-btn';
  btn.textContent = labels(loc()).btn;
  btn.addEventListener('click', () => openConceptModal());

  const extBtn = drawer.querySelector('#btn-extended-lab');
  if (extBtn) drawer.insertBefore(btn, extBtn);
  else drawer.appendChild(btn);
}

export function mountConceptQuizzes(root: HTMLElement): void {
  injectButton(root);
  const observer = new MutationObserver(() => {
    if (root.querySelector('#nav-drawer') && !root.querySelector('#btn-concept-quizzes')) {
      injectButton(root);
    }
  });
  observer.observe(root, { childList: true });
}
