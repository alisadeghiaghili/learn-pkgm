import { describe, expect, it } from 'vitest';
import { generateCycloneDxSbom } from '../src/core/sbom';
import { simulatedHash } from '../src/core/hashes';
import { runExtendedCommand } from '../src/commands/extended';
import { createEmptyState } from '../src/core/state';
import { EXTENDED_LEVELS } from '../src/levels/extended-levels';

describe('CycloneDX SBOM (P3)', () => {
  it('generateCycloneDxSbom produces a CycloneDX 1.5 document', () => {
    const res = generateCycloneDxSbom('demo-pkg', ['requests', 'flask']);
    expect(res.ok).toBe(true);
    expect(res.sbom).toBeDefined();
    expect(res.sbom!.bomFormat).toBe('CycloneDX');
    expect(res.sbom!.specVersion).toBe('1.5');
    expect(res.sbom!.metadata.component.name).toBe('demo-pkg');
    expect(res.sbom!.components).toHaveLength(2);

    const requests = res.sbom!.components.find((c) => c.name === 'requests')!;
    expect(requests.type).toBe('library');
    expect(requests.purl).toBe('pkg:pypi/requests@2.32.3');
    expect(requests.hashes[0]!.alg).toBe('SHA-256');
    expect(requests.hashes[0]!.content).toMatch(/^[0-9a-f]{64}$/);

    // The emitted JSON must round-trip to the same document.
    expect(JSON.parse(res.json!)).toEqual(res.sbom);
  });

  it('generateCycloneDxSbom errors on missing project name or deps', () => {
    expect(generateCycloneDxSbom('', ['requests']).ok).toBe(false);
    expect(generateCycloneDxSbom('demo-pkg', []).ok).toBe(false);
  });

  it('uses deterministic simulated hashes for packages missing from PYLOCK_CATALOG (P1-5)', () => {
    // 'leftpad' is deliberately outside PYLOCK_CATALOG: the fallback digest
    // must be the shared simulatedHash (deterministic, non-zero) instead of
    // the old '0'.repeat(64) placeholder.
    const res = generateCycloneDxSbom('demo-pkg', ['leftpad']);
    expect(res.ok).toBe(true);
    const comp = res.sbom!.components.find((c) => c.name === 'leftpad')!;
    expect(comp.version).toBe('1.0.0');
    const hash = comp.hashes[0]!.content;
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).not.toBe('0'.repeat(64));
    expect(hash).toBe(simulatedHash('leftpad', '1.0.0').slice('sha256:'.length));
  });

  it('sbom generate routes with default and explicit format', () => {
    const state = createEmptyState();

    const explicit = runExtendedCommand('sbom generate --format cyclonedx', state);
    expect(explicit.handled).toBe(true);
    expect(explicit.ok).toBe(true);
    expect(explicit.lines.join('\n')).toContain('"bomFormat": "CycloneDX"');
    expect(explicit.lines.join('\n')).toContain('"specVersion": "1.5"');
    expect(explicit.lines.join('\n')).toContain('pkg:pypi/requests@');

    const def = runExtendedCommand('sbom generate', state);
    expect(def.handled).toBe(true);
    expect(def.ok).toBe(true);
  });

  it('sbom generate rejects unsupported formats', () => {
    const state = createEmptyState();
    const res = runExtendedCommand('sbom generate --format spdx', state);
    expect(res.handled).toBe(true);
    expect(res.ok).toBe(false);
    expect(res.lines.join('\n')).toContain('cyclonedx');
  });

  it('sbom-01 level solution completes end-to-end', () => {
    const level = EXTENDED_LEVELS.find((l) => l.id === 'sbom-01');
    expect(level).toBeDefined();
    expect(level!.series).toBe('security');
    expect(level!.difficulty).toBe(3);
    expect(level!.par).toBe(1);

    const state = createEmptyState();
    for (const cmd of level!.solution ?? []) {
      const res = runExtendedCommand(cmd, state);
      expect(res.handled, `"${cmd}" should be handled`).toBe(true);
      expect(res.ok, `"${cmd}" should succeed`).toBe(true);
    }
  });
});
