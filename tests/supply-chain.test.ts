import { describe, expect, it } from 'vitest';
import {
  auditSupplyChain,
  detectTyposquat,
  editDistance,
} from '../src/core/supply-chain';

describe('Supply-chain security policy engine (Phase 16)', () => {
  it('detects typosquatting via edit distance 1 without flagging exact matches', () => {
    expect(editDistance('reqeusts', 'requests')).toBe(2);
    expect(detectTyposquat('request')).toBe('requests');
    expect(detectTyposquat('requests')).toBeNull();
    expect(detectTyposquat('numpi')).toBe('numpy');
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
