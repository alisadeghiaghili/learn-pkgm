/**
 * Pixi cross-ecosystem manifest & lockfile engine (Phase 11).
 *
 * Pure domain module (no DOM) simulating Pixi's unified conda-forge + PyPI
 * workflow (`pixi init`, `pixi add`, `pixi add --pypi`, and `pixi.toml`
 * serialization) for scientific & ML Python projects.
 */

import { simulatedHash } from './hashes';
import { normalizeName } from './registry';

export interface PixiManifest {
  name: string;
  version: string;
  channels: string[];
  platforms: string[];
  dependencies: Record<string, string>;
  pypiDependencies: Record<string, string>;
  tasks: Record<string, string>;
}

/** Create a starter pixi.toml manifest targeting conda-forge. */
export function initPixiManifest(
  name: string,
  opts: { platforms?: string[]; channels?: string[] } = {},
): PixiManifest {
  return {
    name: normalizeName(name),
    version: '0.1.0',
    channels: opts.channels ?? ['conda-forge'],
    platforms: opts.platforms ?? ['linux-64', 'osx-arm64', 'win-64'],
    dependencies: { python: '>=3.11,<3.13' },
    pypiDependencies: {},
    tasks: {},
  };
}

/** Add a conda-forge or PyPI dependency to a Pixi manifest (immutable). */
export function addPixiDependency(
  manifest: PixiManifest,
  pkg: string,
  spec: string,
  opts: { pypi?: boolean } = {},
): PixiManifest {
  const norm = normalizeName(pkg);
  if (opts.pypi) {
    return {
      ...manifest,
      pypiDependencies: { ...manifest.pypiDependencies, [norm]: spec },
    };
  }
  return {
    ...manifest,
    dependencies: { ...manifest.dependencies, [norm]: spec },
  };
}

/** Render a PixiManifest into a readable pixi.toml string. */
export function renderPixiToml(manifest: PixiManifest): string {
  const lines: string[] = [
    '[project]',
    `name = "${manifest.name}"`,
    `version = "${manifest.version}"`,
    `channels = [${manifest.channels.map((c) => `"${c}"`).join(', ')}]`,
    `platforms = [${manifest.platforms.map((p) => `"${p}"`).join(', ')}]`,
    '',
    '[dependencies]',
  ];

  for (const [k, v] of Object.entries(manifest.dependencies).sort()) {
    lines.push(`${k} = "${v}"`);
  }

  if (Object.keys(manifest.pypiDependencies).length > 0) {
    lines.push('', '[pypi-dependencies]');
    for (const [k, v] of Object.entries(manifest.pypiDependencies).sort()) {
      lines.push(`${k} = "${v}"`);
    }
  }

  if (Object.keys(manifest.tasks).length > 0) {
    lines.push('', '[tasks]');
    for (const [k, v] of Object.entries(manifest.tasks).sort()) {
      lines.push(`${k} = "${v}"`);
    }
  }

  return lines.join('\n') + '\n';
}

/** Produce a deterministic pixi.lock summary covering both ecosystems. */
export function summarizePixiLock(manifest: PixiManifest): {
  platforms: string[];
  condaCount: number;
  pypiCount: number;
  digest: string;
} {
  const condaCount = Object.keys(manifest.dependencies).length;
  const pypiCount = Object.keys(manifest.pypiDependencies).length;
  const digest = simulatedHash(manifest.name, `${condaCount}:${pypiCount}:${manifest.platforms.join(',')}`);
  return {
    platforms: [...manifest.platforms],
    condaCount,
    pypiCount,
    digest,
  };
}
