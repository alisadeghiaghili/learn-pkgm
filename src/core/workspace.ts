/**
 * uv Workspaces & Monorepo engine (Phase 12).
 *
 * Pure domain module (no DOM) simulating multi-package Python monorepos:
 * `[tool.uv.workspace]` member registration, `[tool.uv.sources]` internal
 * links (`workspace = true`), topological build ordering, cycle detection,
 * and root `pyproject.toml` rendering.
 */

import { normalizeName } from './registry';

export interface WorkspaceMember {
  name: string;
  path: string;
  internalDeps: string[];
  externalDeps: string[];
}

export interface WorkspaceConfig {
  rootName: string;
  memberGlobs: string[];
  members: WorkspaceMember[];
}

/** Create a starter uv workspace configuration. */
export function createWorkspace(
  rootName: string,
  memberGlobs: string[] = ['packages/*'],
): WorkspaceConfig {
  return {
    rootName: normalizeName(rootName),
    memberGlobs: [...memberGlobs],
    members: [],
  };
}

/** Add or replace a workspace member (immutable). */
export function addWorkspaceMember(
  ws: WorkspaceConfig,
  member: WorkspaceMember,
): WorkspaceConfig {
  const norm: WorkspaceMember = {
    name: normalizeName(member.name),
    path: member.path,
    internalDeps: member.internalDeps.map(normalizeName),
    externalDeps: [...member.externalDeps],
  };
  const filtered = ws.members.filter((m) => m.name !== norm.name);
  return { ...ws, members: [...filtered, norm] };
}

/** Compute topological install/build order across workspace members, detecting cycles. */
export function resolveWorkspaceOrder(ws: WorkspaceConfig): {
  ok: boolean;
  order: string[];
  error?: string;
} {
  const byName = new Map(ws.members.map((m) => [m.name, m]));
  const visited = new Set<string>();
  const visiting = new Set<string>();
  const order: string[] = [];

  function visit(name: string): string | null {
    if (visited.has(name)) return null;
    if (visiting.has(name)) {
      return `Circular workspace dependency involving "${name}".`;
    }
    const member = byName.get(name);
    if (!member) {
      return `Unknown workspace member "${name}" referenced in internalDeps.`;
    }
    visiting.add(name);
    for (const dep of member.internalDeps) {
      const err = visit(dep);
      if (err) return err;
    }
    visiting.delete(name);
    visited.add(name);
    order.push(name);
    return null;
  }

  for (const m of ws.members) {
    const err = visit(m.name);
    if (err) return { ok: false, order: [], error: err };
  }

  return { ok: true, order };
}

/** Render the root pyproject.toml for a uv workspace. */
export function renderWorkspacePyproject(ws: WorkspaceConfig): string {
  const lines: string[] = [
    '[project]',
    `name = "${ws.rootName}"`,
    'version = "0.1.0"',
    'requires-python = ">=3.11"',
    '',
    '[tool.uv.workspace]',
    `members = [${ws.memberGlobs.map((g) => `"${g}"`).join(', ')}]`,
  ];

  const internalLinks = ws.members.filter((m) => m.internalDeps.length > 0);
  if (internalLinks.length > 0) {
    const uniqueDeps = Array.from(
      new Set(internalLinks.flatMap((m) => m.internalDeps)),
    ).sort();
    lines.push('', '[tool.uv.sources]');
    for (const dep of uniqueDeps) {
      lines.push(`${dep} = { workspace = true }`);
    }
  }

  return lines.join('\n') + '\n';
}
