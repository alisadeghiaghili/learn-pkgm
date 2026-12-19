import { describe, expect, it } from 'vitest';
import {
  exportDevContainerJson,
  exportLevelScript,
  normalizeShellCommand,
} from '../src/core/export-shell';
import { LEVELS } from '../src/levels/levels';

describe('Real-shell & DevContainer exporter (Phase 10a)', () => {
  it('normalizes simulator activation shortcuts per OS', () => {
    expect(normalizeShellCommand('activate .venv', 'linux')).toBe(
      'source .venv/bin/activate',
    );
    expect(normalizeShellCommand('activate .venv', 'windows')).toBe(
      '.\\.venv\\Scripts\\Activate.ps1',
    );
    expect(normalizeShellCommand('source .venv/bin/activate', 'windows')).toBe(
      '.\\.venv\\Scripts\\Activate.ps1',
    );
  });

  it('exports a runnable bash script with set -euo pipefail and solution steps', () => {
    const lv = LEVELS.find((l) => l.id === 'pip-01')!;
    const script = exportLevelScript(lv, { os: 'linux', includeSolution: true });
    expect(script).toContain('#!/usr/bin/env bash');
    expect(script).toContain('set -euo pipefail');
    expect(script).toContain('learn-pkgm-pip-01');
    expect(script).toContain('python -m venv');
  });

  it('exports a PowerShell script on Windows', () => {
    const lv = LEVELS.find((l) => l.id === 'pip-01')!;
    const script = exportLevelScript(lv, { os: 'windows', includeSolution: true });
    expect(script).toContain('$ErrorActionPreference = "Stop"');
    expect(script).toContain('Activate.ps1');
  });

  it('emits the same reference-commands header on both OS targets (P1-5 dead-ternary guard)', () => {
    const lv = LEVELS.find((l) => l.id === 'pip-01')!;
    expect(exportLevelScript(lv, { os: 'linux', includeSolution: true })).toContain(
      '# Reference commands:',
    );
    expect(exportLevelScript(lv, { os: 'windows', includeSolution: true })).toContain(
      '# Reference commands:',
    );
  });

  it('exports valid devcontainer.json with Python 3.12, uv, poetry, and pip-audit', () => {
    const raw = exportDevContainerJson('cap-01');
    const parsed = JSON.parse(raw) as {
      name: string;
      image: string;
      postCreateCommand: string;
    };
    expect(parsed.name).toBe('LearnPkgM — cap-01');
    expect(parsed.image).toContain('python:3.12');
    expect(parsed.postCreateCommand).toContain('uv');
    expect(parsed.postCreateCommand).toContain('poetry');
    expect(parsed.postCreateCommand).toContain('pip-audit');
  });
});
