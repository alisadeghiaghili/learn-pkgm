/**
 * Light / dark theme manager with safe localStorage persistence.
 *
 * Defaults to the saved preference under `learn-pkgm:theme`, then
 * `prefers-color-scheme: light`, and otherwise `'dark'`.
 */

export type Theme = 'dark' | 'light';

export const THEME_STORAGE_KEY = 'learn-pkgm:theme';

function safeStorage(): Storage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

export function getTheme(): Theme {
  const ls = safeStorage();
  if (ls) {
    try {
      const saved = ls.getItem(THEME_STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      /* ignore privacy mode errors */
    }
  }
  if (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: light)').matches
  ) {
    return 'light';
  }
  return 'dark';
}

export function applyTheme(theme: Theme): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.theme = theme;
  document.documentElement.setAttribute('data-theme', theme);
}

export function setTheme(theme: Theme): Theme {
  const ls = safeStorage();
  if (ls) {
    try {
      ls.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      /* ignore quota/privacy errors */
    }
  }
  applyTheme(theme);
  return theme;
}

export function toggleTheme(): Theme {
  const current =
    typeof document !== 'undefined' &&
    (document.documentElement.dataset.theme === 'light' ||
      document.documentElement.dataset.theme === 'dark')
      ? (document.documentElement.dataset.theme as Theme)
      : getTheme();
  return setTheme(current === 'dark' ? 'light' : 'dark');
}

export function initTheme(): Theme {
  const theme = getTheme();
  applyTheme(theme);
  return theme;
}
