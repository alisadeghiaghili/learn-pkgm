import { describe, expect, it } from 'vitest';
import { recommendTool } from '../src/core/advisor';

describe('Packaging tool decision advisor (Phase 15)', () => {
  it('recommends Pixi for native/CUDA stacks without legacy conda lock-in', () => {
    const r = recommendTool({ needsNonPythonLibs: true });
    expect(r.tool).toBe('pixi');
    expect(r.starterCommands.join('\n')).toContain('pixi add --pypi');
  });

  it('recommends conda when native libs + existing conda team', () => {
    const r = recommendTool({ needsNonPythonLibs: true, teamUsesConda: true });
    expect(r.tool).toBe('conda');
  });

  it('recommends pip-venv for zero-install restricted environments', () => {
    const r = recommendTool({ minimalZeroInstall: true });
    expect(r.tool).toBe('pip-venv');
  });

  it('recommends uv for monorepos, libraries, and modern apps', () => {
    expect(recommendTool({ monorepo: true }).tool).toBe('uv');
    expect(recommendTool({ isLibrary: true }).tool).toBe('uv');
    expect(recommendTool({}).tool).toBe('uv');
  });
});
