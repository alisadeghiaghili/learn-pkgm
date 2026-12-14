import { describe, expect, it } from 'vitest';
import {
  addPixiDependency,
  initPixiManifest,
  renderPixiToml,
  summarizePixiLock,
} from '../src/core/pixi';

describe('Pixi cross-ecosystem engine (Phase 11)', () => {
  it('initializes a conda-forge manifest and adds conda + PyPI deps', () => {
    let m = initPixiManifest('sci-app');
    m = addPixiDependency(m, 'numpy', '>=2.0');
    m = addPixiDependency(m, 'fastapi', '>=0.115', { pypi: true });

    const toml = renderPixiToml(m);
    expect(toml).toContain('channels = ["conda-forge"]');
    expect(toml).toContain('[dependencies]');
    expect(toml).toContain('numpy = ">=2.0"');
    expect(toml).toContain('[pypi-dependencies]');
    expect(toml).toContain('fastapi = ">=0.115"');
  });

  it('produces a deterministic multi-platform pixi.lock summary', () => {
    let m = initPixiManifest('ml-lab');
    m = addPixiDependency(m, 'scipy', '>=1.14');
    m = addPixiDependency(m, 'httpx', '>=0.27', { pypi: true });

    const lock = summarizePixiLock(m);
    expect(lock.condaCount).toBe(2); // python + scipy
    expect(lock.pypiCount).toBe(1);
    expect(lock.platforms).toContain('osx-arm64');
    expect(lock.digest).toMatch(/^sha256:/);
  });
});
