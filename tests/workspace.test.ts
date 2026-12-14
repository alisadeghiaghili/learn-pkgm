import { describe, expect, it } from 'vitest';
import {
  addWorkspaceMember,
  createWorkspace,
  renderWorkspacePyproject,
  resolveWorkspaceOrder,
} from '../src/core/workspace';

describe('uv Workspaces & Monorepo engine (Phase 12)', () => {
  it('resolves topological build order and renders [tool.uv.workspace]', () => {
    let ws = createWorkspace('acme-mono');
    ws = addWorkspaceMember(ws, {
      name: 'acme-api',
      path: 'packages/api',
      internalDeps: ['acme-core'],
      externalDeps: ['fastapi>=0.115'],
    });
    ws = addWorkspaceMember(ws, {
      name: 'acme-core',
      path: 'packages/core',
      internalDeps: [],
      externalDeps: ['pydantic>=2.0'],
    });

    const res = resolveWorkspaceOrder(ws);
    expect(res.ok).toBe(true);
    expect(res.order).toEqual(['acme-core', 'acme-api']);

    const toml = renderWorkspacePyproject(ws);
    expect(toml).toContain('[tool.uv.workspace]');
    expect(toml).toContain('acme-core = { workspace = true }');
  });

  it('detects circular workspace dependencies', () => {
    let ws = createWorkspace('cyclic-mono');
    ws = addWorkspaceMember(ws, {
      name: 'pkg-a',
      path: 'packages/a',
      internalDeps: ['pkg-b'],
      externalDeps: [],
    });
    ws = addWorkspaceMember(ws, {
      name: 'pkg-b',
      path: 'packages/b',
      internalDeps: ['pkg-a'],
      externalDeps: [],
    });

    const res = resolveWorkspaceOrder(ws);
    expect(res.ok).toBe(false);
    expect(res.error).toContain('Circular');
  });
});
