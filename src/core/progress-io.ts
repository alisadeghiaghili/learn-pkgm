/**
 * Versioned progress snapshot export and import (core + extended lab).
 *
 * Uses safe localStorage access and strict schema validation so malformed
 * uploads never crash the app or corrupt existing progress.
 */

import {
  loadSolvedExtended,
  loadSolvedLevels,
  saveSolvedExtended,
  saveSolvedLevels,
} from '../ui/progress-store';

export const PROGRESS_SCHEMA = 'learn-pkgm-progress' as const;
export const PROGRESS_VERSION = 1 as const;
const LEGACY_EXTENDED_KEY = 'learn-pkgm:extended-solved';
const LOCALE_KEY = 'learn-pkgm-locale';
const OS_KEY = 'learn-pkgm-os';
const THEME_KEY = 'learn-pkgm:theme';

export interface ProgressSnapshot {
  schema: typeof PROGRESS_SCHEMA;
  version: typeof PROGRESS_VERSION;
  exportedAt: string;
  coreSolved: string[];
  extendedSolved: string[];
  locale?: string;
  os?: string;
  theme?: 'dark' | 'light';
}

export interface ImportProgressResult {
  ok: boolean;
  importedCore: number;
  importedExtended: number;
  error?: string;
}

function safeStorage(): Storage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

function readOptional(key: string): string | undefined {
  const ls = safeStorage();
  if (!ls) return undefined;
  try {
    const val = ls.getItem(key);
    return val ?? undefined;
  } catch {
    return undefined;
  }
}

function sanitizeIdList(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    if (typeof item !== 'string') return null;
    const trimmed = item.trim();
    if (trimmed && !seen.has(trimmed)) {
      seen.add(trimmed);
      out.push(trimmed);
    }
  }
  return out;
}

/**
 * Build a versioned JSON-serializable snapshot of the learner's progress.
 */
export function exportProgressSnapshot(): ProgressSnapshot {
  const coreSolved = [...loadSolvedLevels()];
  const extendedSet = new Set<string>(loadSolvedExtended());

  // Also include any legacy extended entries if present and not yet merged.
  const legacyRaw = readOptional(LEGACY_EXTENDED_KEY);
  if (legacyRaw) {
    try {
      const parsed: unknown = JSON.parse(legacyRaw);
      if (Array.isArray(parsed)) {
        for (const id of parsed) {
          if (typeof id === 'string' && id.trim()) extendedSet.add(id.trim());
        }
      }
    } catch {
      /* ignore corrupted legacy key */
    }
  }

  const locale = readOptional(LOCALE_KEY);
  const os = readOptional(OS_KEY);
  const rawTheme = readOptional(THEME_KEY);
  const theme: 'dark' | 'light' | undefined =
    rawTheme === 'light' || rawTheme === 'dark' ? rawTheme : undefined;

  return {
    schema: PROGRESS_SCHEMA,
    version: PROGRESS_VERSION,
    exportedAt: new Date().toISOString(),
    coreSolved,
    extendedSolved: [...extendedSet],
    ...(locale ? { locale } : {}),
    ...(os ? { os } : {}),
    ...(theme ? { theme } : {}),
  };
}

/**
 * Validate and merge a raw JSON progress snapshot into localStorage.
 *
 * Never throws on malformed input or unexpected schema shapes.
 */
export function importProgressSnapshot(rawJson: string): ImportProgressResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return {
      ok: false,
      importedCore: 0,
      importedExtended: 0,
      error: 'Invalid JSON file.',
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      ok: false,
      importedCore: 0,
      importedExtended: 0,
      error: 'Snapshot must be a JSON object.',
    };
  }

  const rec = parsed as Record<string, unknown>;
  if (rec.schema !== PROGRESS_SCHEMA || rec.version !== PROGRESS_VERSION) {
    return {
      ok: false,
      importedCore: 0,
      importedExtended: 0,
      error: `Unsupported progress schema (expected "${PROGRESS_SCHEMA}" v${PROGRESS_VERSION}).`,
    };
  }

  const incomingCore = sanitizeIdList(rec.coreSolved);
  const incomingExtended = sanitizeIdList(rec.extendedSolved);
  if (!incomingCore || !incomingExtended) {
    return {
      ok: false,
      importedCore: 0,
      importedExtended: 0,
      error: 'Snapshot must include string arrays for coreSolved and extendedSolved.',
    };
  }

  const mergedCore = new Set<string>(loadSolvedLevels());
  for (const id of incomingCore) mergedCore.add(id);
  saveSolvedLevels(mergedCore);

  const mergedExtended = new Set<string>(loadSolvedExtended());
  for (const id of incomingExtended) mergedExtended.add(id);
  saveSolvedExtended(mergedExtended);

  const ls = safeStorage();
  if (ls) {
    try {
      ls.setItem(LEGACY_EXTENDED_KEY, JSON.stringify([...mergedExtended]));
      if (rec.theme === 'light' || rec.theme === 'dark') {
        ls.setItem(THEME_KEY, rec.theme);
      }
    } catch {
      /* ignore quota/privacy errors */
    }
  }

  return {
    ok: true,
    importedCore: incomingCore.length,
    importedExtended: incomingExtended.length,
  };
}
