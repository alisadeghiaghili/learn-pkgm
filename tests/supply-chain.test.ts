import { describe, expect, it } from 'vitest';
import {
  auditSupplyChain,
  detectTyposquat,
  editDistance,
} from '../src/core/supply-chain';
import {
  POPULAR_PACKAGES,
  damerauLevenshtein,
  levenshtein,
  typosquatHint,
} from '../src/core/typosquat';

describe('Supply-chain security policy engine (Phase 16)', () => {
  it('detects typosquatting via edit distance 1 without flagging exact matches', () => {
    expect(editDistance('reqeusts', 'requests')).toBe(2);
    expect(detectTyposquat('request')).toBe('requests');
    expect(detectTyposquat('requests')).toBeNull();
    expect(detectTyposquat('numpi')).toBe('numpy');
  });

  it('catches adjacent-character transpositions like reqeusts in both detectors (P1-4)', () => {
    // The shared Damerau engine counts the e/u swap as ONE edit; plain
    // Levenshtein needs two — which is why the old `=== 1` threshold missed
    // the classic transposition typo.
    expect(damerauLevenshtein('reqeusts', 'requests')).toBe(1);
    expect(levenshtein('reqeusts', 'requests')).toBe(2);
    // Supply-chain audit…
    expect(detectTyposquat('reqeusts')).toBe('requests');
    // …and the install-time heuristic share one engine + one package list.
    expect(typosquatHint('reqeusts')).toBe('requests');
    expect(POPULAR_PACKAGES).toContain('requests');
    expect(POPULAR_PACKAGES).toContain('sqlalchemy');
  });

  it('flags typosquats, --extra-index-url dependency confusion, missing hashes, and unfrozen CI', () => {
    const findings = auditSupplyChain({
      packages: ['request', 'flask'],
      usesExtraIndexUrl: true,
      requireHashes: false,
      frozenCi: false,
    });
    const ids = findings.map((f) => f.id);
    expect(ids).toContain('typosquat');
    expect(ids).toContain('dependency-confusion');
    expect(ids).toContain('missing-hashes');
    expect(ids).toContain('unfrozen-ci');
  });

  it('returns zero findings for a hardened install configuration', () => {
    const findings = auditSupplyChain({
      packages: ['requests', 'fastapi'],
      usesExtraIndexUrl: false,
      requireHashes: true,
      frozenCi: true,
    });
    expect(findings).toEqual([]);
  });
});
