// Latin UI + commands: IBM Plex Sans / Mono. Persian: Vazirmatn.
// Self-hosted via @fontsource — no external webfont requests (same as learn-sql).
import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/500.css';
import '@fontsource/ibm-plex-sans/600.css';
import '@fontsource/ibm-plex-sans/700.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import '@fontsource/ibm-plex-mono/600.css';
import '@fontsource/ibm-plex-mono/700.css';
import '@fontsource/vazirmatn/400.css';
import '@fontsource/vazirmatn/500.css';
import '@fontsource/vazirmatn/600.css';
import '@fontsource/vazirmatn/700.css';

import './styles/main.css';
import './styles/mobile-fixes.css';
import { hideBootSplash } from './boot';
import { App } from './ui/app';
import { mountExtendedLauncher } from './ui/extended-launcher';
import { mountMobileQuickbar } from './ui/mobile-quickbar';
import { mountConceptQuizzes } from './ui/concept-quiz-modal';
import { mountConceptInline } from './ui/concept-inline';
import { mountLessonAutoOpen } from './ui/lesson-autoopen';
import { mountUnifiedProgress } from './ui/progress-unified';

const root = document.querySelector<HTMLElement>('#app');
if (!root) {
  throw new Error('#app root not found');
}

new App(root);
mountExtendedLauncher(root);
mountMobileQuickbar(root);
mountConceptQuizzes(root);
mountConceptInline(root);
mountLessonAutoOpen(root);
mountUnifiedProgress();

// The app is client-only and mounts synchronously, so the boot splash (see
// index.html) can go as soon as the workspace is live. The timer is a hard
// fallback: a failed mount must never wedge the page behind the splash.
hideBootSplash();
window.setTimeout(hideBootSplash, 25_000);
