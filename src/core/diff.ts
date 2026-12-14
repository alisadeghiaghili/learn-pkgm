/**
 * Headless artifact serializer and line-level diff engine (Phase 8b).
 *
 * Pure domain module (no DOM): serializes ProjectFiles into realistic
 * text representations (requirements.txt, pyproject.toml, uv.lock,
 * poetry.lock, environment.yml, constraints.txt) and computes LCS line diffs
 * between consecutive states for the interactive Artifact Inspector.
 */

import type { ProjectFiles } from './types';

export type ArtifactKey =
  | 'requirementsTxt'
  | 'requirementsIn'
  | 'constraintsTxt'
  | 'pyprojectToml'
  | 'uvLock'
  | 'poetryLock'
  | 'environmentYml';

export interface DiffLine {
  kind: 'same' | 'add' | 'remove';
  text: string;
}

export interface FileDiff {
  key: ArtifactKey;
  filename: string;
  status: 'created' | 'modified' | 'deleted';
  lines: DiffLine[];
  added: number;
  removed: number;
}

const ARTIFACT_FILENAMES: Record<ArtifactKey, string> = {
  requirementsTxt: 'requirements.txt',
  requirementsIn: 'requirements.in',
  constraintsTxt: 'constraints.txt',
  pyprojectToml: 'pyproject.toml',
  uvLock: 'uv.lock',
  poetryLock: 'poetry.lock',
  environmentYml: 'environment.yml',
};

const ARTIFACT_KEYS: ArtifactKey[] = [
  'pyprojectToml',
  'uvLock',
  'poetryLock',
  'requirementsTxt',
  'requirementsIn',
  'constraintsTxt',
  'environmentYml',
];

export function artifactFilename(key: ArtifactKey): string {
  return ARTIFACT_FILENAMES[key];
}

/** Serialize a single artifact slot from ProjectFiles into lines, or null if absent. */
export function serializeArtifact(
  files: ProjectFiles,
  key: ArtifactKey,
): string[] | null {
  switch (key) {
    case 'requirementsTxt':
      return files.requirementsTxt ? [...files.requirementsTxt] : null;
    case 'requirementsIn':
      return files.requirementsIn ? [...files.requirementsIn] : null;
    case 'constraintsTxt':
      return files.constraintsTxt ? [...files.constraintsTxt] : null;
    case 'pyprojectToml': {
      const p = files.pyprojectToml;
      if (!p) return null;
      const out: string[] = [
        '[project]',
        `name = "${p.name}"`,
        'version = "0.1.0"',
      ];
      if (p.requiresPython) {
        out.push(`requires-python = "${p.requiresPython}"`);
      }
      if (p.dependencies.length === 0) {
        out.push('dependencies = []');
      } else {
        out.push('dependencies = [');
        for (const dep of p.dependencies) {
          out.push(`  "${dep}",`);
        }
        out.push(']');
      }
      if (p.devDependencies && p.devDependencies.length > 0) {
        out.push('');
        out.push('[dependency-groups]');
        out.push('dev = [');
        for (const dep of p.devDependencies) {
          out.push(`  "${dep}",`);
        }
        out.push(']');
      }
      return out;
    }
    case 'uvLock': {
      const lock = files.uvLock;
      if (!lock) return null;
      const out: string[] = ['version = 1', ''];
      for (const pkg of lock.packages) {
        out.push('[[package]]');
        out.push(`name = "${pkg.name}"`);
        out.push(`version = "${pkg.version}"`);
      }
      return out;
    }
    case 'poetryLock': {
      const lock = files.poetryLock;
      if (!lock) return null;
      const out: string[] = ['# poetry.lock'];
      for (const pkg of lock.packages) {
        out.push('[[package]]');
        out.push(`name = "${pkg.name}"`);
        out.push(`version = "${pkg.version}"`);
      }
      return out;
    }
    case 'environmentYml': {
      const env = files.environmentYml;
      if (!env) return null;
      const out: string[] = [`name: ${env.name}`, 'dependencies:'];
      for (const dep of env.dependencies) {
        out.push(`  - ${dep}`);
      }
      return out;
    }
  }
}

/** Compute an LCS-based line diff between two line arrays. */
export function diffLines(before: readonly string[], after: readonly string[]): DiffLine[] {
  const m = before.length;
  const n = after.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));

  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (before[i] === after[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const out: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (before[i] === after[j]) {
      out.push({ kind: 'same', text: before[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      out.push({ kind: 'remove', text: before[i] });
      i++;
    } else {
      out.push({ kind: 'add', text: after[j] });
      j++;
    }
  }
  while (i < m) {
    out.push({ kind: 'remove', text: before[i++] });
  }
  while (j < n) {
    out.push({ kind: 'add', text: after[j++] });
  }
  return out;
}

/** Diff all project artifacts between two ProjectFiles snapshots. */
export function diffProjectFiles(
  before: ProjectFiles,
  after: ProjectFiles,
): FileDiff[] {
  const diffs: FileDiff[] = [];

  for (const key of ARTIFACT_KEYS) {
    const prev = serializeArtifact(before, key);
    const next = serializeArtifact(after, key);
    if (!prev && !next) continue;

    if (!prev && next) {
      const lines: DiffLine[] = next.map((text) => ({ kind: 'add', text }));
      diffs.push({
        key,
        filename: ARTIFACT_FILENAMES[key],
        status: 'created',
        lines,
        added: lines.length,
        removed: 0,
      });
      continue;
    }

    if (prev && !next) {
      const lines: DiffLine[] = prev.map((text) => ({ kind: 'remove', text }));
      diffs.push({
        key,
        filename: ARTIFACT_FILENAMES[key],
        status: 'deleted',
        lines,
        added: 0,
        removed: lines.length,
      });
      continue;
    }

    const lines = diffLines(prev!, next!);
    const added = lines.filter((l) => l.kind === 'add').length;
    const removed = lines.filter((l) => l.kind === 'remove').length;
    if (added === 0 && removed === 0) continue;

    diffs.push({
      key,
      filename: ARTIFACT_FILENAMES[key],
      status: 'modified',
      lines,
      added,
      removed,
    });
  }

  return diffs;
}
