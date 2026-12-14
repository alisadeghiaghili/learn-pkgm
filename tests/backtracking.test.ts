import { describe, expect, it } from 'vitest';
import { resolve, resolveWithBacktracking } from '../src/core/resolver';

describe('Backtracking constraint resolver (Phase 8a)', () => {
  it('resolves flask + werkzeug==2.3.8 by backtracking flask 3.0.3 → 2.3.3', () => {
    const r = resolveWithBacktracking({
      roots: ['flask', 'werkzeug==2.3.8'],
      existing: {},
      tool: 'pip',
    });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const byName = Object.fromEntries(r.packages.map((p) => [p.name, p.version]));
    expect(byName['flask']).toBe('2.3.3');
    expect(byName['werkzeug']).toBe('2.3.8');
    expect(r.backtrackTrace).toBeDefined();
    expect(r.backtrackTrace!.some((s) => s.pkg === 'flask' && s.tried === '3.0.3' && s.fallback === '2.3.3')).toBe(true);
  });

  it('supports opt-in backtrack flag on resolve()', () => {
    const greedy = resolve({
      roots: ['flask', 'werkzeug==2.3.8'],
      existing: {},
      tool: 'pip',
    });
    expect(greedy.ok).toBe(false);

    const smart = resolve({
      roots: ['flask', 'werkzeug==2.3.8'],
      existing: {},
      tool: 'pip',
      backtrack: true,
    });
    expect(smart.ok).toBe(true);
    if (!smart.ok) return;
    const flask = smart.packages.find((p) => p.name === 'flask');
    expect(flask?.version).toBe('2.3.3');
  });

  it('fails cleanly with provenance on truly unsatisfiable constraints', () => {
    const r = resolveWithBacktracking({
      roots: ['flask==3.0.3', 'werkzeug==2.3.8'],
      existing: {},
      tool: 'pip',
    });
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.message).toMatch(/werkzeug/);
    expect(r.message).toMatch(/2\.3\.8/);
    expect(r.message).toMatch(/3\.0\.0/);
  });

  it('does not emit backtrackTrace when newest versions succeed on first try', () => {
    const r = resolveWithBacktracking({
      roots: ['requests'],
      existing: {},
      tool: 'pip',
    });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.backtrackTrace).toBeUndefined();
  });
});
