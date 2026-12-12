/**
 * WP-C i18n parity: UI chrome strings must stay in sync across en/fa/de.
 * (Level-content parity arrives with WP-G.)
 */
import { describe, expect, it } from 'vitest';
import { en } from '../src/i18n/en';
import { fa } from '../src/i18n/fa';
import { de } from '../src/i18n/de';
import { faLevels } from '../src/i18n/fa-levels';
import { deLevels } from '../src/i18n/de-levels';
import { LOCALES } from '../src/i18n/types';
import type { Catalog, Locale } from '../src/i18n/types';
import { LEVELS } from '../src/levels/levels';

const catalogs: Record<Locale, Catalog> = { en, fa, de };

describe('i18n UI parity', () => {
  it('every locale defines exactly the same UI keys', () => {
    const base = Object.keys(en.ui).sort();
    for (const loc of LOCALES) {
      const keys = Object.keys(catalogs[loc].ui).sort();
      expect(keys, `${loc} UI key drift`).toEqual(base);
    }
  });

  it('no empty UI strings in any locale', () => {
    for (const loc of LOCALES) {
      for (const [k, v] of Object.entries(catalogs[loc].ui)) {
        expect(String(v).trim(), `${loc}.${k} is empty`).not.toBe('');
      }
    }
  });

  it('direction: fa is rtl, en/de are ltr', () => {
    expect(fa.dir).toBe('rtl');
    expect(en.dir).toBe('ltr');
    expect(de.dir).toBe('ltr');
  });

  it('locale set is en/fa/de', () => {
    expect([...LOCALES]).toEqual(['en', 'fa', 'de']);
  });
});

describe('i18n level-copy parity (WP-G)', () => {
  const ids = LEVELS.map((l) => l.id).sort();

  it('fa covers every level exactly (no missing, no orphans)', () => {
    expect(Object.keys(faLevels).sort()).toEqual(ids);
  });

  it('de covers every level exactly (no missing, no orphans)', () => {
    expect(Object.keys(deLevels).sort()).toEqual(ids);
  });

  it('every copy has non-empty name/instructions/hint', () => {
    for (const [loc, table] of [
      ['fa', faLevels],
      ['de', deLevels],
    ] as const) {
      for (const [id, copy] of Object.entries(table)) {
        expect(copy.name.trim(), `${loc}.${id}.name`).not.toBe('');
        expect(copy.instructions.trim(), `${loc}.${id}.instructions`).not.toBe('');
        expect(copy.hint.trim(), `${loc}.${id}.hint`).not.toBe('');
      }
    }
  });

  it('en stays the base language (no overrides → no drift)', () => {
    expect(Object.keys(en.levels)).toHaveLength(0);
  });

  it('catalog levels wire up to the locale files', () => {
    expect(fa.levels).toBe(faLevels);
    expect(de.levels).toBe(deLevels);
  });
});
