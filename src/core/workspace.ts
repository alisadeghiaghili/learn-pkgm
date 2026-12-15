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

/** Session state for the CLI-facing workspace simulation (P2.2). */
export interface WorkspaceCliState {
  rootName: string;
  /** Member directory paths, e.g. `packages/core`, `services/api`. */
  members: string[];
}

export interface WorkspaceCliResult {
  ok: boolean;
  lines: string[];
  /** Present when the command created or updated session state. */
  state?: WorkspaceCliState;
}

function normMemberPath(p: string): string {
  return p.trim().replace(/\\/g, '/').replace(/\/+$/, '');
}

/**
 * Simulate `uv workspace init <root-name> --members <m1,m2>`.
 *
 * Prints the root `pyproject.toml` with a `[tool.uv.workspace]` table listing
 * the members; every member then resolves against one shared `uv.lock`.
 */
export function simulateWorkspaceInit(
  rootName: string,
  memberArgs: string[] = [],
): WorkspaceCliResult {
  const root = rootName.trim();
  const members = memberArgs.map(normMemberPath).filter((m) => m.length > 0);

  if (!root) {
    return {
      ok: false,
      lines: [
        'error: a workspace root name is required.',
        'Usage: uv workspace init <root-name> --members <m1,m2>',
      ],
    };
  }
  if (members.length === 0) {
    return {
      ok: false,
      lines: [
        `error: workspace "${root}" needs at least one member.`,
        'Usage: uv workspace init <root-name> --members <m1,m2>',
      ],
    };
  }

  const state: WorkspaceCliState = { rootName: normalizeName(root), members };
  const lines: string[] = [
    `Creating workspace "${state.rootName}" with ${members.length} member(s)...`,
    '',
    '# ./pyproject.toml',
    '[project]',
    `name = "${state.rootName}"`,
    'version = "0.1.0"',
    'requires-python = ">=3.11"',
    '',
    '[tool.uv.workspace]',
    `members = [${members.map((m) => `"${m}"`).join(', ')}]`,
    '',
    ...members.map((m) => `  + ${m}`),
    '',
    'Workspace initialized. All members share a single lockfile: uv.lock',
  ];
  return { ok: true, lines, state };
}

/**
 * Simulate `uv sync --package <member>`: resolve a single workspace member
 * against the shared workspace `uv.lock`.
 */
export function simulateWorkspaceSync(
  member: string,
  ws: WorkspaceCliState | null,
): WorkspaceCliResult {
  if (!ws) {
    return {
      ok: false,
      lines: [
        'error: no uv workspace found in this directory.',
        'Run `uv workspace init <root-name> --members <m1,m2>` first.',
      ],
    };
  }

  const target = normMemberPath(member);
  if (!target) {
    return {
      ok: false,
      lines: [
        'error: `uv sync --package` requires a member name.',
        `Known members: ${ws.members.join(', ') || '(none)'}`,
      ],
    };
  }

  const match = ws.members.find((m) => m.toLowerCase() === target.toLowerCase());
  if (!match) {
    return {
      ok: false,
      lines: [
        `error: package "${target}" is not a member of the workspace "${ws.rootName}".`,
        `Known members: ${ws.members.join(', ')}.`,
        'Add it to `members` in [tool.uv.workspace] or fix the --package value.',
      ],
    };
  }

  const lines: string[] = [
    `Resolving workspace member "${match}" against the shared uv.lock...`,
    `Using workspace root "${ws.rootName}" with ${ws.members.length} member(s).`,
    `Installed/verified ${match} (member of ${ws.rootName}) from the shared lockfile.`,
    `Sync complete: only "${match}" and its dependencies were refreshed; other members untouched.`,
  ];
  return { ok: true, lines };
}
