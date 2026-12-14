import { describe, expect, it } from 'vitest';
import {
  buildArtifacts,
  checkDistributions,
  simulatePublish,
  validatePyproject,
} from '../src/core/publish';
import type { ProjectFiles } from '../src/core/types';

describe('Package build & publish engine (Phase 9a)', () => {
  const validProject: ProjectFiles = {
    pyprojectToml: {
      name: 'my-cool-pkg',
      requiresPython: '>=3.11',
      dependencies: ['requests'],
    },
  };

  it('rejects missing pyproject.toml', () => {
    const v = validatePyproject({});
    expect(v.ok).toBe(false);
    const b = buildArtifacts({});
    expect(b.ok).toBe(false);
  });

  it('builds PEP 427 wheel and sdist with deterministic digests', () => {
    const res = buildArtifacts(validProject, { version: '1.0.0', backend: 'uv_build' });
    expect(res.ok).toBe(true);
    expect(res.artifacts).toHaveLength(2);
    expect(res.artifacts[0].filename).toBe('my_cool_pkg-1.0.0.tar.gz');
    expect(res.artifacts[1].filename).toBe('my_cool_pkg-1.0.0-py3-none-any.whl');
    expect(res.artifacts[1].sha256).toMatch(/^sha256:/);
  });

  it('passes twine check on valid built artifacts and fails on empty dist/', () => {
    expect(checkDistributions([]).ok).toBe(false);
    const built = buildArtifacts(validProject);
    const checked = checkDistributions(built.artifacts);
    expect(checked.ok).toBe(true);
    expect(checked.lines.join('\n')).toContain('PASSED');
  });

  it('enforces auth on publish and supports TestPyPI OIDC', () => {
    const built = buildArtifacts(validProject, { version: '0.2.0' });

    const unauth = simulatePublish(built.artifacts, { target: 'testpypi', auth: 'none' });
    expect(unauth.ok).toBe(false);

    const oidc = simulatePublish(built.artifacts, { target: 'testpypi', auth: 'oidc' });
    expect(oidc.ok).toBe(true);
    expect(oidc.url).toBe('https://test.pypi.org/project/my-cool-pkg/0.2.0/');
    expect(oidc.lines.join('\n')).toContain('Trusted Publishing (OIDC)');
  });
});
