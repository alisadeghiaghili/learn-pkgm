/**
 * The `?` UI guide must document the nav-drawer buttons — especially Inspect,
 * whose live-session diff view has no other discoverable entry point (the
 * Extended Lab card only opens the export tab with empty diffs).
 */
import { describe, expect, it } from 'vitest';
import { guideRegions } from '../src/ui/ui-guide';

function toolbar(locale: 'en' | 'fa' | 'de'): string {
  const region = guideRegions(locale).find((r) => r.id === 'toolbar');
  expect(region, `toolbar region for ${locale}`).toBeTruthy();
  return `${region!.what} ${region!.how}`;
}

describe('UI guide — important button coverage', () => {
  it('en: names Inspect, OS and Extended Lab plus the terminal shortcuts', () => {
    const text = toolbar('en');
    expect(text).toContain('Inspect');
    expect(text).toContain('OS');
    expect(text).toContain('Extended Lab');
    // The terminal meta commands open the same inspector — worth naming.
    expect(text).toMatch(/diff.*inspect.*export|inspect.*export.*diff/);
  });

  it('fa: names بازرسی (Inspect), OS and Extended Lab', () => {
    const text = toolbar('fa');
    expect(text).toContain('بازرسی');
    expect(text).toContain('OS');
    expect(text).toContain('Extended Lab');
  });

  it('de: names Prüfen (Inspect), OS and Extended Lab', () => {
    const text = toolbar('de');
    expect(text).toContain('Prüfen');
    expect(text).toContain('OS');
    expect(text).toContain('Extended Lab');
  });
});
