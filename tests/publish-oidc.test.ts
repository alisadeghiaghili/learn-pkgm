import { describe, expect, it } from 'vitest';
import { runExtendedCommand } from '../src/commands/extended';
import { createEmptyState, stateFromStart } from '../src/core/state';
import {
  buildArtifacts,
  checkDistributions,
  generateOidcPublishWorkflow,
} from '../src/core/publish';
import { EXTENDED_LEVELS } from '../src/levels/extended-levels';

describe('OIDC workflow & strict twine check (P5.4)', () => {
  it('generateOidcPublishWorkflow renders a zero-token OIDC workflow', () => {
    const res = generateOidcPublishWorkflow('demo-pkg');
    expect(res.ok).toBe(true);
    const out = res.lines.join('\n');
    expect(out).toContain('id-token: write');
    expect(out).toContain('environment: pypi');
    expect(out).toContain('uv build');
    expect(out).toContain('pypa/gh-action-pypi-publish@release/v1');
    expect(res.yaml).toContain('id-token: write');
    // Zero stored secrets: no password keys and no bare `token:` keys —
    // the only token mention is the OIDC `id-token` grant.
    expect(res.yaml).not.toContain('password:');
    expect(res.yaml).not.toMatch(/(?<!id-)token:/);
  });

  it('generateOidcPublishWorkflow errors without a project name', () => {
    expect(generateOidcPublishWorkflow('').ok).toBe(false);
  });

  it('checkDistributions: strict mode fails README/license warnings, loose mode passes with warnings', () => {
    const built = buildArtifacts({ pyprojectToml: { name: 'demo-pkg', dependencies: [] } });
    expect(built.ok).toBe(true);

    const loose = checkDistributions(built.artifacts);
    expect(loose.ok).toBe(true);
    const looseOut = loose.lines.join('\n');
    expect(looseOut).toContain('WARN');
    expect(looseOut).toContain('README');
    expect(looseOut).toContain('license');

    const strict = checkDistributions(built.artifacts, { strict: true });
    expect(strict.ok).toBe(false);
    expect(strict.lines.join('\n')).toContain('FAILED (strict mode');
  });

  it('checkDistributions strict passes artifacts with complete README/license metadata', () => {
    const built = buildArtifacts(
      { pyprojectToml: { name: 'demo-pkg', dependencies: [] } },
      { readme: 'text/markdown', license: 'Apache-2.0' },
    );
    const strict = checkDistributions(built.artifacts, { strict: true });
    expect(strict.ok).toBe(true);
  });

  it('router: twine check --strict fails the simulated build; loose passes', () => {
    const state = stateFromStart({
      files: { pyprojectToml: { name: 'demo-pkg', dependencies: [] } },
    });

    const loose = runExtendedCommand('twine check', state);
    expect(loose.handled).toBe(true);
    expect(loose.ok).toBe(true);

    const strict = runExtendedCommand('twine check --strict', state);
    expect(strict.handled).toBe(true);
    expect(strict.ok).toBe(false);
    expect(strict.lines.join('\n')).toContain('WARN');
  });

  it('router: publish init-oidc generates the workflow', () => {
    const state = createEmptyState();
    const res = runExtendedCommand('publish init-oidc demo-pkg', state);
    expect(res.handled).toBe(true);
    expect(res.ok).toBe(true);
    const out = res.lines.join('\n');
    expect(out).toContain('pypa/gh-action-pypi-publish@release/v1');
    expect(out).toContain('id-token: write');
  });

  it('router: publish init-oidc defaults to the project name', () => {
    const state = stateFromStart({
      files: { pyprojectToml: { name: 'my-tool', dependencies: [] } },
    });
    const res = runExtendedCommand('publish init-oidc', state);
    expect(res.handled).toBe(true);
    expect(res.ok).toBe(true);
    expect(res.lines.join('\n')).toContain('my-tool');
  });

  it('publish-03 level solution completes end-to-end', () => {
    const level = EXTENDED_LEVELS.find((l) => l.id === 'publish-03');
    expect(level).toBeDefined();
    expect(level!.series).toBe('advanced');
    expect(level!.difficulty).toBe(3);
    expect(level!.par).toBe(2);

    const state = stateFromStart(level!.start);
    const results = (level!.solution ?? []).map((cmd) =>
      runExtendedCommand(cmd, state),
    );
    for (const res of results) {
      expect(res.handled).toBe(true);
      expect(res.lines.length).toBeGreaterThan(0);
    }
    // The strict check is the teaching failure (simulated metadata lacks
    // README/license); the OIDC workflow generation succeeds.
    expect(results[0]!.ok).toBe(false);
    expect(results[1]!.ok).toBe(true);
  });
});