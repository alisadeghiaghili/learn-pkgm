import { CONCEPT_LESSONS, type ConceptLesson } from './concept-quizzes';

/** Where each concept lesson sits inside the levels modal. */
export interface ConceptPlacement {
  lessonId: string;
  levelId: string;
  where: 'before' | 'after';
}

export const CONCEPT_PLACEMENTS: ConceptPlacement[] = [
  { lessonId: 'concept-venv', levelId: 'pip-01', where: 'after' },
  { lessonId: 'concept-wheel-sdist', levelId: 'pip-02', where: 'after' },
  { lessonId: 'concept-pip-tools', levelId: 'deps-04', where: 'after' },
  { lessonId: 'concept-conda-channel', levelId: 'conda-06', where: 'after' },
  { lessonId: 'concept-peps-modern', levelId: 'uv-04', where: 'after' },
  { lessonId: 'concept-uv-modern', levelId: 'x-01', where: 'before' },
  { lessonId: 'concept-src-layout-cli', levelId: 'adv-02', where: 'after' },
  { lessonId: 'concept-twine-oidc', levelId: 'adv-10', where: 'after' },
  { lessonId: 'concept-dep-confusion', levelId: 'sec-03', where: 'after' },
  { lessonId: 'concept-audit-sbom', levelId: 'sec-04', where: 'after' },
];

function build(): ConceptLesson[] {
  const legacy = CONCEPT_LESSONS.find((l) => l.id === 'concept-legacy-migration');
  const base = CONCEPT_LESSONS.filter((l) => l.id !== 'concept-legacy-migration');
  if (!legacy || legacy.steps.length < 3 || legacy.questions.length < 3) {
    return CONCEPT_LESSONS;
  }
  const pipTools: ConceptLesson = {
    id: 'concept-pip-tools',
    title: {
      en: '9a. Legacy Migration & pip-tools',
      fa: '۹ (الف). مهاجرت از setup.py و pip-tools',
      de: '9a. Legacy-Migration & pip-tools',
    },
    subtitle: {
      en: 'Modernizing old repos, `pip-compile` / `pip-sync`',
      fa: 'مدرن‌سازی مخازن قدیمی، `pip-compile` و `pip-sync`',
      de: 'Alte Repos modernisieren, `pip-compile` / `pip-sync`',
    },
    steps: [legacy.steps[0]!, legacy.steps[1]!],
    questions: [legacy.questions[0]!, legacy.questions[2]!],
  };
  const condaChannel: ConceptLesson = {
    id: 'concept-conda-channel',
    title: {
      en: '9b. Conda Channel Priority & mixing pip',
      fa: '۹ (ب). اولویت کانال در Conda و ترکیب با pip',
      de: '9b. Conda-Kanalpriorität & pip mischen',
    },
    subtitle: {
      en: '`channel_priority: strict` and what the conda solver cannot see',
      fa: '`channel_priority: strict` و آنچه solver کاندا نمی‌بیند',
      de: '`channel_priority: strict` und was der conda-Solver nicht sieht',
    },
    steps: [legacy.steps[2]!],
    questions: [
      legacy.questions[1]!,
      {
        prompt: {
          en: 'You ran `pip install` inside a conda env. What can the conda solver do with those packages?',
          fa: 'داخل یک محیط conda از `pip install` استفاده کرده‌اید. solver کاندا با آن پکیج‌ها چه کاری می‌تواند بکند؟',
          de: 'Du hast `pip install` in einer conda-Umgebung ausgeführt. Was kann der conda-Solver mit diesen Paketen tun?',
        },
        options: [
          {
            en: 'It cannot resolve against them, so install from conda-forge first and use pip only for what is missing',
            fa: 'نمی‌تواند آن‌ها را در حل وابستگی‌ها در نظر بگیرد؛ پس اول از conda-forge نصب کنید و pip را فقط برای آنچه نیست به‌کار ببرید',
            de: 'Er kann sie nicht in die Auflösung einbeziehen — erst conda-forge, pip nur für das, was fehlt',
          },
          {
            en: 'It fully resolves and upgrades them like any conda package',
            fa: 'مثل هر پکیج conda کامل حل و ارتقا می‌دهد',
            de: 'Er löst und aktualisiert sie wie jedes conda-Paket',
          },
        ],
        correctIndex: 0,
        explanation: {
          en: 'pip-installed packages are invisible to the conda solve, so mixing late and sparingly keeps the environment consistent.',
          fa: 'پکیج‌های نصب‌شده با pip در solve کاندا دیده نمی‌شوند؛ پس pip را دیر و کم استفاده کنید تا محیط هماهنگ بماند.',
          de: 'pip-Pakete sind für den conda-Solve unsichtbar — spaetes, sparsames Mischen haelt die Umgebung konsistent.',
        },
      },
    ],
  };
  return [...base, pipTools, condaChannel];
}

export const ALL_CONCEPT_LESSONS: ConceptLesson[] = build();
