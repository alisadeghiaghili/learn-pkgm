import { describe, expect, it } from 'vitest';
import {
  diffLines,
  diffProjectFiles,
  serializeArtifact,
} from '../src/core/diff';
import type { ProjectFiles } from '../src/core/types';

describe('Artifact serializer & diff engine (Phase 8b)', () => {
  it('serializes pyproject.toml with requires-python and dev groups', () => {
    const files: ProjectFiles = {
      pyprojectToml: {
        name: 'demo',
        requiresPython: '>=3.11',
        dependencies: ['requests'],
        devDependencies: ['pytest'],
      },
    };
    const lines = serializeArtifact(files, 'pyprojectToml');
    expect(lines).not.toBeNull();
    const text = lines!.join('\n');
    expect(text).toContain('name = "demo"');
    expect(text).toContain('requires-python = ">=3.11"');
    expect(text).toContain('"requests",');
    expect(text).toContain('[dependency-groups]');
    expect(text).toContain('"pytest",');
  });

  it('computes accurate LCS line diffs', () => {
    const d = diffLines(['a', 'b', 'c'], ['a', 'x', 'c', 'd']);
    expect(d).toEqual([
      { kind: 'same', text: 'a' },
      { kind: 'remove', text: 'b' },
      { kind: 'add', text: 'x' },
      { kind: 'same', text: 'c' },
      { kind: 'add', text: 'd' },
    ]);
  });

  it('detects created, modified, and deleted artifacts across snapshots', () => {
    const before: ProjectFiles = {
      requirementsTxt: ['requests==2.31.0'],
      pyprojectToml: { name: 'app', dependencies: ['requests'] },
    };
    const after: ProjectFiles = {
      pyprojectToml: { name: 'app', dependencies: ['requests', 'rich'] },
      uvLock: { packages: [{ name: 'requests', version: '2.32.3' }] },
    };

    const diffs = diffProjectFiles(before, after);
    const byKey = Object.fromEntries(diffs.map((d) => [d.key, d]));

    expect(byKey['requirementsTxt']?.status).toBe('deleted');
    expect(byKey['requirementsTxt']?.removed).toBe(1);

    expect(byKey['pyprojectToml']?.status).toBe('modified');
    expect(byKey['pyprojectToml']?.added).toBe(1);
    expect(byKey['pyprojectToml']?.removed).toBe(0);

    expect(byKey['uvLock']?.status).toBe('created');
    expect(byKey['uvLock']?.added).toBeGreaterThan(0);
  });

  it('returns empty diff when snapshots are identical', () => {
    const files: ProjectFiles = {
      requirementsTxt: ['click==8.1.7'],
    };
    expect(diffProjectFiles(files, files)).toEqual([]);
  });
});
