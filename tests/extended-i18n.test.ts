import { describe, expect, it } from 'vitest';
import {
  EXTENDED_LEVEL_I18N,
  getExtendedLevelCopy,
  type ExtendedLocale,
} from '../src/i18n/extended-levels';
import { EXTENDED_LEVELS } from '../src/levels/extended-levels';

describe('Extended Level Pack i18n (Phase 19)', () => {
  const locales: ExtendedLocale[] = ['en', 'fa', 'de'];

  it('provides complete en, fa, and de translations for all 8 extended levels', () => {
    for (const locale of locales) {
      for (const level of EXTENDED_LEVELS) {
        const copy = getExtendedLevelCopy(level.id, locale);
        expect(copy, `Missing ${locale} copy for ${level.id}`).toBeDefined();
        expect(copy!.name.trim().length).toBeGreaterThan(0);
        expect(copy!.instructions.trim().length).toBeGreaterThan(0);
        expect(copy!.hint.trim().length).toBeGreaterThan(0);
      }
      expect(Object.keys(EXTENDED_LEVEL_I18N[locale])).toHaveLength(EXTENDED_LEVELS.length);
    }
  });
});
