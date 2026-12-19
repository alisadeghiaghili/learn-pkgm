/**
 * SBOM Engine (P3): CycloneDX 1.5 Software Bill of Materials.
 *
 * Pure domain module (no DOM) simulating `sbom generate --format cyclonedx`:
 * a machine-readable CycloneDX 1.5 JSON document listing every dependency
 * with its `pkg:pypi` PURL and SHA-256 hash — the standard artifact that
 * downstream security teams and auditors consume for supply-chain review.
 */

import { PYLOCK_CATALOG } from './pylock';
import { simulatedHash } from './hashes';

export interface SbomComponent {
  type: 'library';
  name: string;
  version: string;
  purl: string;
  hashes: Array<{ alg: string; content: string }>;
}

export interface CycloneDxSbom {
  bomFormat: 'CycloneDX';
  specVersion: '1.5';
  version: 1;
  metadata: {
    timestamp: string;
    component: { type: 'application'; name: string; version: string };
  };
  components: SbomComponent[];
}

export interface SbomResult {
  ok: boolean;
  lines: string[];
  /** Generated CycloneDX document; present when ok. */
  sbom?: CycloneDxSbom;
  /** Pretty-printed JSON of the document; present when ok. */
  json?: string;
}

function norm(spec: string): string {
  return spec.split(/[=<>!~]/)[0]!.trim().toLowerCase();
}

/**
 * Generate a realistic CycloneDX 1.5 SBOM JSON snippet for a project and its
 * dependencies: `bomFormat`, `specVersion`, metadata, and `components` with
 * `pkg:pypi` PURLs and SHA-256 hashes.
 */
export function generateCycloneDxSbom(
  projectName: string,
  deps: string[],
): SbomResult {
  const project = projectName.trim();
  const names = [...new Set(deps.map(norm).filter((n) => n.length > 0))];

  if (!project) {
    return {
      ok: false,
      lines: [
        'error: a project name is required.',
        'Usage: sbom generate --format cyclonedx (run from a project root).',
      ],
    };
  }
  if (names.length === 0) {
    return {
      ok: false,
      lines: [
        'error: no dependencies to describe.',
        'Declare dependencies in pyproject.toml first.',
      ],
    };
  }

  const components: SbomComponent[] = names.map((name) => {
    const meta = PYLOCK_CATALOG[name];
    const version = meta?.version ?? '1.0.0';
    // P1-5: packages outside PYLOCK_CATALOG get the shared deterministic
    // simulatedHash (stripped of its `sha256:` prefix) instead of the old
    // '0'.repeat(64) placeholder, which read as a broken digest.
    const sha256 = meta?.sha256 ?? simulatedHash(name, version).slice('sha256:'.length);
    return {
      type: 'library',
      name,
      version,
      purl: `pkg:pypi/${name}@${version}`,
      hashes: [{ alg: 'SHA-256', content: sha256 }],
    };
  });

  const sbom: CycloneDxSbom = {
    bomFormat: 'CycloneDX',
    specVersion: '1.5',
    version: 1,
    metadata: {
      timestamp: new Date().toISOString(),
      component: { type: 'application', name: project, version: '0.1.0' },
    },
    components,
  };
  const json = JSON.stringify(sbom, null, 2);

  const lines: string[] = [
    `Generating a CycloneDX 1.5 SBOM for "${project}"...`,
    '',
    '# ./sbom.cdx.json',
    ...json.split('\n'),
    '',
    `SBOM written: ${components.length} component(s), each with a pkg:pypi PURL`,
    'and a SHA-256 hash. Commit SBOMs alongside releases so downstream audits',
    'can verify the exact artifacts.',
  ];
  return { ok: true, lines, sbom, json };
}
