/**
 * WP-A registry parity: the shipped registry must match the verified metadata
 * fixture (tests/fixtures/registry-metadata.json). Fails on drift AND on new
 * registry entries that were never verified.
 */
import { describe, expect, it } from 'vitest';
import { listPackages, normalizeName } from '../src/core/registry';
import fixtureJson from './fixtures/registry-metadata.json';

interface FixtureEntry {
  source: string;
  deps: Record<string, string>;
}

const fixture = fixtureJson as { entries: Record<string, FixtureEntry> };

function normalizedDeps(deps: Record<string, string>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(deps ?? {}).map(([k, v]) => [normalizeName(k), v]),
  );
}

describe('registry metadata parity', () => {
  it('every registry package@version has a verified fixture entry', () => {
    const missing: string[] = [];
    for (const pkg of listPackages()) {
      for (const v of pkg.versions) {
        if (!fixture.entries[`${pkg.name}@${v}`]) missing.push(`${pkg.name}@${v}`);
      }
    }
    expect(missing, 'unverified registry entries — add them to the fixture').toEqual([]);
  });

  it('registry dep edges match verified metadata exactly', () => {
    const drift: string[] = [];
    for (const pkg of listPackages()) {
      for (const v of pkg.versions) {
        const entry = fixture.entries[`${pkg.name}@${v}`];
        if (!entry) continue; // covered by the test above
        const want = normalizedDeps(entry.deps);
        const got = normalizedDeps(pkg.deps[v] ?? {});
        if (JSON.stringify(got) !== JSON.stringify(want)) {
          drift.push(`${pkg.name}@${v}: registry ${JSON.stringify(got)} != fixture ${JSON.stringify(want)}`);
        }
      }
    }
    expect(drift, 'registry drifted from verified metadata').toEqual([]);
  });

  it('rich does not depend on click (audit finding C6 regression)', () => {
    const rich = listPackages().find((p) => p.name === 'rich')!;
    for (const v of rich.versions) {
      const depNames = Object.keys(rich.deps[v] ?? {}).map(normalizeName);
      expect(depNames).not.toContain('click');
    }
  });
});
