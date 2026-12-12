/** Locale runtime: switch language, localize UI chrome, document dir. (WP-C) */

import type { Catalog, Locale } from './types';
import { LOCALES } from './types';
export { LOCALES };
export type { Locale, Catalog, LevelCopy, SeriesCopy, UiCopy } from './types';
import type { UiCopy, LevelCopy, SeriesCopy } from './types';
import { en } from './en';
import { de } from './de';
import { fa } from './fa';

const STORAGE_KEY = 'learn-pkgm-locale';

const catalogs: Record<Locale, Catalog> = { en, de, fa };

let current: Locale = 'en';

function isLocale(v: string | null | undefined): v is Locale {
  return !!v && (LOCALES as readonly string[]).includes(v);
}

export function detectLocale(): Locale {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (isLocale(saved)) return saved;
  } catch {
    /* private mode */
  }
  const nav = typeof navigator !== 'undefined' ? navigator.language : '';
  if (nav.toLowerCase().startsWith('fa') || nav.toLowerCase().startsWith('pe')) return 'fa';
  if (nav.toLowerCase().startsWith('de')) return 'de';
  return 'en';
}

export function getLocale(): Locale {
  return current;
}

export function setLocale(locale: Locale): void {
  current = locale;
  try {
    localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    /* ignore */
  }
  applyDocumentLocale();
}

export function getCatalog(): Catalog {
  return catalogs[current];
}

export function ui(): UiCopy {
  return catalogs[current].ui;
}

export function getDir(): 'ltr' | 'rtl' {
  return catalogs[current].dir;
}

/**
 * Localized level prose for `id`, or undefined to fall back to the EN base
 * fields in levels.ts.
 */
export function levelCopyFor(id: string): LevelCopy | undefined {
  return catalogs[current].levels[id];
}

/**
 * Localized series title/blurb for the levels modal, or undefined to fall
 * back to the EN base fields in levels.ts.
 */
export function seriesCopyFor(id: string): SeriesCopy | undefined {
  return catalogs[current].series?.[id];
}

/** Sync <html lang> and <html dir> with the active locale. */
export function applyDocumentLocale(): void {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = current;
  document.documentElement.dir = getDir();
}
