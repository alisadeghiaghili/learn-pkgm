import { describe, expect, it } from 'vitest';
import {
  matchVersion,
  parseRequirement,
  resolveVersion,
} from '../src/core/registry';
import { resolve } from '../src/core/resolver';

describe('PEP 440 version specifiers (Phase 7b-1)', () => {
  it('supports != exact exclusions', () => {
    expect(matchVersion(['2.32.3', '2.31.0', '2.25.1'], '!=2.32.3')).toBe('2.31.0');
    expect(resolveVersion('requests', ['!=2.32.3'])).toBe('2.31.0');
    expect(resolveVersion('requests', ['!=2.32.3', '!=2.31.0'])).toBe('2.25.1');
    expect(resolveVersion('requests', ['!=2.32.3', '!=2.31.0', '!=2.25.1'])).toBeNull();
  });

  it('supports == and != prefix wildcards (PEP 440)', () => {
    expect(matchVersion(['2.32.3', '2.31.0', '2.25.1'], '==2.32.*')).toBe('2.32.3');
    expect(matchVersion(['2.32.3', '2.31.0', '2.25.1'], '!=2.32.*')).toBe('2.31.0');
    expect(matchVersion(['3.0.3', '2.3.3', '1.1.4'], '==2.*')).toBe('2.3.3');
    expect(matchVersion(['3.0.3', '2.3.3', '1.1.4'], '!=3.*')).toBe('2.3.3');
    expect(matchVersion(['3.0.3', '2.3.3', '1.1.4'], '==4.*')).toBeNull();
  });

  it('parses != and wildcard specifiers in parseRequirement', () => {
    expect(parseRequirement('requests!=2.32.3')).toEqual({
      name: 'requests',
      specs: ['!=2.32.3'],
      extras: [],
    });
    expect(parseRequirement('requests==2.32.*')).toEqual({
      name: 'requests',
      specs: ['==2.32.*'],
      extras: [],
    });
    expect(parseRequirement('flask>=2.0,!=3.0.*')).toEqual({
      name: 'flask',
      specs: ['>=2.0', '!=3.0.*'],
      extras: [],
    });
  });

  it('resolves != and wildcard constraints end-to-end in resolver', () => {
    const r1 = resolve({ roots: ['requests!=2.32.3'], existing: {}, tool: 'pip' });
    expect(r1.ok).toBe(true);
    if (r1.ok) {
      const req = r1.packages.find((p) => p.name === 'requests');
      expect(req?.version).toBe('2.31.0');
    }

    const r2 = resolve({ roots: ['flask!=3.*'], existing: {}, tool: 'pip' });
    expect(r2.ok).toBe(true);
    if (r2.ok) {
      const fl = r2.packages.find((p) => p.name === 'flask');
      expect(fl?.version).toBe('2.3.3');
    }
  });
});
