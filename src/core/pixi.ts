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

export interface PixiTaskResult {
  ok: boolean;
  lines: string[];
  /** Updated manifest; present when the task was added. */
  manifest?: PixiManifest;
}

export interface PixiLockFileResult {
  ok: boolean;
  lines: string[];
  /** Deterministic lock digest. */
  digest?: string;
}

export interface PixiRunResult {
  ok: boolean;
  lines: string[];
}

const TASK_USAGE = 'Usage: pixi task add <name> <command...>';

/**
 * Add a `[tasks]` entry to the Pixi manifest and render the updated
 * pixi.toml (P5.2 task workflow).
 */
export function addPixiTask(
  manifest: PixiManifest,
  taskName: string,
  command: string,
): PixiTaskResult {
  const name = taskName.trim();
  const cmd = command.trim();

  if (!name) {
    return { ok: false, lines: ['error: a task name is required.', TASK_USAGE] };
  }
  if (!cmd) {
    return {
      ok: false,
      lines: [`error: task "${name}" needs a command to run.`, TASK_USAGE],
    };
  }

  const next: PixiManifest = {
    ...manifest,
    tasks: { ...manifest.tasks, [name]: cmd },
  };

  const lines: string[] = [
    `Adding task "${name}"...`,
    '',
    '# ./pixi.toml',
    ...renderPixiToml(next).trimEnd().split('\n'),
    '',
    `Task "${name}" added — run it with \`pixi run ${name}\`.`,
  ];
  return { ok: true, lines, manifest: next };
}

/**
 * Simulate generating `pixi.lock` (P5.2): one deterministic lockfile pinning
 * the conda-forge and PyPI ecosystems together.
 */
export function simulatePixiLock(manifest: PixiManifest): PixiLockFileResult {
  const summary = summarizePixiLock(manifest);
  const lines: string[] = [
    'Resolving dependencies for all platforms...',
    `  conda-forge: ${summary.condaCount} package(s)`,
    `  PyPI: ${summary.pypiCount} package(s)`,
    ...summary.platforms.map((p) => `  solved for ${p}`),
    `Wrote pixi.lock (digest ${summary.digest}).`,
    'Both ecosystems are pinned in one deterministic lock — no per-environment drift.',
  ];
  return { ok: true, lines, digest: summary.digest };
}

/**
 * Simulate running a defined `[tasks]` entry inside the locked Pixi
 * environment (P5.2). Errors cleanly when the task is not defined.
 */
export function simulatePixiRun(
  taskName: string,
  tasks: Readonly<Record<string, string>>,
): PixiRunResult {
  const name = taskName.trim();
  if (!name) {
    return {
      ok: false,
      lines: ['error: a task name is required.', 'Usage: pixi run <taskName>'],
    };
  }

  const command = tasks[name];
  if (command === undefined) {
    const known = Object.keys(tasks).sort();
    return {
      ok: false,
      lines: [
        `error: task "${name}" is not defined in [tasks].`,
        known.length > 0
          ? `Known tasks: ${known.join(', ')}.`
          : 'No tasks defined yet — use `pixi task add <name> <command>`.',
      ],
    };
  }

  const lines: string[] = [
    `Running task "${name}" in the locked Pixi environment...`,
    `$ ${command}`,
    '(simulated execution — command finished with exit code 0)',
    `Task "${name}" completed.`,
  ];
  return { ok: true, lines };
}
