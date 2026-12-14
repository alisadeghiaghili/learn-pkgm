/**
 * Real-shell & DevContainer exporter (Phase 10a).
 *
 * Bridges the client-side simulator to real OS/network execution by generating
 * runnable bash/PowerShell scripts and a ready-to-use devcontainer.json from
 * any LevelDefinition or command history.
 */

import { serializeArtifact, artifactFilename } from './diff';
import type { ArtifactKey } from './diff';
import type { LevelDefinition, ProjectFiles } from './types';
import type { HostOS } from './os';

export interface ExportOptions {
  os?: HostOS;
  includeSolution?: boolean;
}

const EXPORT_FILE_KEYS: ArtifactKey[] = [
  'pyprojectToml',
  'requirementsTxt',
  'requirementsIn',
  'constraintsTxt',
  'environmentYml',
];

/** Rewrite simulator-only convenience commands into real per-OS shell commands. */
export function normalizeShellCommand(cmd: string, os: HostOS): string {
  const trimmed = cmd.trim();
  const actMatch = /^activate\s+([^\s]+)$/.exec(trimmed);
  if (actMatch) {
    const env = actMatch[1];
    return os === 'windows'
      ? `.\\${env}\\Scripts\\Activate.ps1`
      : `source ${env}/bin/activate`;
  }
  if (os === 'windows') {
    const unixAct = /^source\s+([^\s]+)\/bin\/activate$/.exec(trimmed);
    if (unixAct) {
      return `.\\${unixAct[1]}\\Scripts\\Activate.ps1`;
    }
  }
  return trimmed;
}

/** Generate a runnable shell script (bash on unix, PowerShell on windows) for a level. */
export function exportLevelScript(
  level: LevelDefinition,
  options: ExportOptions = {},
): string {
  const os: HostOS = options.os ?? 'linux';
  const includeSolution = options.includeSolution ?? true;
  const lines: string[] = [];

  if (os === 'windows') {
    lines.push('# LearnPkgM — Real-Environment Verification Script (PowerShell)');
    lines.push(`# Level: ${level.id} — ${level.name}`);
    lines.push('$ErrorActionPreference = "Stop"');
    lines.push('');
    lines.push(`$workDir = "learn-pkgm-${level.id}"`);
    lines.push('New-Item -ItemType Directory -Force -Path $workDir | Out-Null');
    lines.push('Set-Location $workDir');
    lines.push('');
  } else {
    lines.push('#!/usr/bin/env bash');
    lines.push('# LearnPkgM — Real-Environment Verification Script');
    lines.push(`# Level: ${level.id} — ${level.name}`);
    lines.push('set -euo pipefail');
    lines.push('');
    lines.push(`WORKDIR="learn-pkgm-${level.id}"`);
    lines.push('mkdir -p "$WORKDIR" && cd "$WORKDIR"');
    lines.push('');
  }

  const startFiles: ProjectFiles = level.start.files ?? {};
  for (const key of EXPORT_FILE_KEYS) {
    const content = serializeArtifact(startFiles, key);
    if (!content) continue;
    const filename = artifactFilename(key);
    if (os === 'windows') {
      lines.push(`@'`);
      lines.push(...content);
      lines.push(`'@ | Set-Content -Encoding utf8 "${filename}"`);
      lines.push('');
    } else {
      lines.push(`cat <<'EOF' > "${filename}"`);
      lines.push(...content);
      lines.push('EOF');
      lines.push('');
    }
  }

  if (includeSolution && level.solution && level.solution.length > 0) {
    lines.push(os === 'windows' ? '# Reference commands:' : '# Reference commands:');
    for (const step of level.solution) {
      lines.push(normalizeShellCommand(step, os));
    }
  }

  return lines.join('\n') + '\n';
}

/** Generate a devcontainer.json with Python, uv, poetry, and pip-audit preinstalled. */
export function exportDevContainerJson(levelId?: string): string {
  const name = levelId ? `LearnPkgM — ${levelId}` : 'LearnPkgM Sandbox';
  const config = {
    name,
    image: 'mcr.microsoft.com/devcontainers/python:3.12',
    postCreateCommand:
      'pip install --upgrade pip pip-audit poetry && curl -LsSf https://astral.sh/uv/install.sh | sh',
    customizations: {
      vscode: {
        extensions: ['ms-python.python', 'charliermarsh.ruff'],
      },
    },
  };
  return JSON.stringify(config, null, 2) + '\n';
}
