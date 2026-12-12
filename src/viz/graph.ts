/**
 * SVG visualization of environments, packages, and dependency edges.
 * Signature moment: package chips drop into the active env card.
 */

import type { Environment, ProjectState } from '../core/types';
import { dependencyEdges } from '../core/resolver';
import { listInstalled } from '../core/state';
import { getPackage } from '../core/registry';

const COLORS = {
  bg: 'transparent',
  surface: '#1A2128',
  surface2: '#24303A',
  ink: '#E7ECF1',
  muted: '#8B9AAB',
  accent: '#F5A524',
  uv: '#5B8DEF',
  conda: '#3DDC97',
  pip: '#F5A524',
  danger: '#FF6B6B',
  border: '#2C3844',
};

const KIND_COLOR: Record<string, string> = {
  venv: COLORS.accent,
  conda: COLORS.conda,
  uv: COLORS.uv,
};

export interface VizOptions {
  showDeps?: boolean;
}

/**
 * Render the full project state as an SVG string.
 *
 * Args:
 *   state: project state to visualize
 *   options: toggles (dependency edges)
 *
 * Returns:
 *   Self-contained SVG markup (no external resources).
 */
export function renderGraph(state: ProjectState, options: VizOptions = {}): string {
  const showDeps = options.showDeps ?? true;
  const envs = state.envs;
  const width = 520;
  const cardW = 230;
  const gap = 20;
  const cols = 2;
  const rowH = 150;

  if (envs.length === 0) {
    return emptyGraph(width);
  }

  const rows = Math.ceil(envs.length / cols);
  const height = 40 + rows * (rowH + gap) + 20;

  const parts: string[] = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" height="${height}" font-family="IBM Plex Mono, Vazirmatn, ui-monospace, monospace" role="img" aria-label="Environment cards, package chips, and the dependency graph of the active environment">`,
  );

  // Project files ledger
  parts.push(renderFilesLedger(state, width));

  envs.forEach((env, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = 16 + col * (cardW + gap);
    const y = 56 + row * (rowH + gap);
    parts.push(renderEnvCard(state, env, x, y, cardW, rowH, showDeps));
  });

  // Active-env dependency mini-graph below cards
  const active = state.envs.find((e) => e.id === state.activeEnvId);
  if (active && showDeps) {
    const depY = 56 + rows * (rowH + gap) + 8;
    parts.push(renderDepDag(active, 16, depY, width - 32));
  }

  parts.push('</svg>');
  return parts.join('\n');
}

function emptyGraph(width: number): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 120" width="100%" height="120" font-family="IBM Plex Mono, Vazirmatn, ui-monospace, monospace" role="img" aria-label="No environments yet — create one with python -m venv, conda create, or uv venv">
  <rect x="8" y="8" width="${width - 16}" height="104" rx="10" fill="${COLORS.surface}" stroke="${COLORS.border}"/>
  <text x="${width / 2}" y="52" text-anchor="middle" fill="${COLORS.muted}" font-size="13">No environments yet</text>
  <text x="${width / 2}" y="76" text-anchor="middle" fill="${COLORS.muted}" font-size="11">python -m venv .venv  ·  conda create -n demo  ·  uv venv</text>
</svg>`;
}

function renderFilesLedger(state: ProjectState, width: number): string {
  const files = state.files;
  const items: string[] = [];
  if (files.requirementsTxt) items.push('requirements.txt');
  if (files.environmentYml) items.push('environment.yml');
  if (files.pyprojectToml) items.push('pyproject.toml');
  if (files.uvLock) items.push('uv.lock');
  const label = items.length ? items.join('  ·  ') : 'no project files';
  return `<rect x="16" y="12" width="${width - 32}" height="32" rx="8" fill="${COLORS.surface}" stroke="${COLORS.border}"/>
  <text x="28" y="32" fill="${COLORS.muted}" font-size="11">files</text>
  <text x="72" y="32" fill="${items.length ? COLORS.ink : COLORS.muted}" font-size="11">${escapeXml(label)}</text>`;
}

function renderEnvCard(
  state: ProjectState,
  env: Environment,
  x: number,
  y: number,
  w: number,
  h: number,
  showDeps: boolean,
): string {
  const active = env.id === state.activeEnvId;
  const accent = KIND_COLOR[env.kind] ?? COLORS.accent;
  const pkgs = listInstalled(env);
  const visible = pkgs.slice(0, 8);
  const more = pkgs.length - visible.length;

  const chips = visible
    .map((p, i) => {
      const cx = x + 14 + (i % 2) * 104;
      const cy = y + 78 + Math.floor(i / 2) * 22;
      const bg = p.requested ? COLORS.surface2 : 'transparent';
      const stroke = p.requested ? accent : COLORS.border;
      const label = truncate(`${p.name}@${p.version}`, 16);
      return `<g class="pkg-chip">
        <rect x="${cx}" y="${cy}" width="98" height="18" rx="4" fill="${bg}" stroke="${stroke}" stroke-width="0.8"/>
        <text x="${cx + 6}" y="${cy + 12}" fill="${p.requested ? COLORS.ink : COLORS.muted}" font-size="9">${escapeXml(label)}</text>
      </g>`;
    })
    .join('');

  const moreText =
    more > 0
      ? `<text x="${x + 14}" y="${y + h - 12}" fill="${COLORS.muted}" font-size="9">+${more} more</text>`
      : '';

  const lock = env.locked
    ? `<text x="${x + w - 28}" y="${y + 22}" fill="${COLORS.conda}" font-size="12">🔒</text>`
    : '';

  return `<g class="env-card" data-env="${escapeXml(env.name)}">
  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10"
        fill="${COLORS.surface}" stroke="${active ? accent : COLORS.border}"
        stroke-width="${active ? 1.6 : 1}"/>
  <rect x="${x}" y="${y}" width="4" height="${h}" rx="2" fill="${accent}"/>
  <text x="${x + 16}" y="${y + 24}" fill="${COLORS.ink}" font-size="13" font-weight="600">${escapeXml(env.name)}${active ? ' *' : ''}</text>
  <text x="${x + 16}" y="${y + 44}" fill="${accent}" font-size="10">${escapeXml(env.kind)} · py${escapeXml(env.python)}</text>
  <text x="${x + 16}" y="${y + 62}" fill="${COLORS.muted}" font-size="10">${pkgs.length} packages${showDeps ? ' · deps in DAG below' : ''}</text>
  ${lock}
  ${chips}
  ${moreText}
</g>`;
}

function renderDepDag(env: Environment, x: number, y: number, w: number): string {
  const pkgs = listInstalled(env).filter((p) => getPackage(p.name));
  const edges = dependencyEdges(env.packages);
  if (pkgs.length === 0) {
    return `<rect x="${x}" y="${y}" width="${w}" height="64" rx="8" fill="${COLORS.surface}" stroke="${COLORS.border}"/>
    <text x="${x + 16}" y="${y + 36}" fill="${COLORS.muted}" font-size="11">dependency DAG — install something to see the tree</text>`;
  }

  // Layout: requested on left, transitive on right
  const requested = pkgs.filter((p) => p.requested);
  const transitive = pkgs.filter((p) => !p.requested);
  const nodeW = 100;
  const nodeH = 28;
  const rowGap = 34;
  const height = 36 + Math.max(requested.length, transitive.length, 1) * rowGap + 12;

  const pos = new Map<string, { x: number; y: number }>();
  requested.forEach((p, i) => {
    pos.set(p.name, { x: x + 20, y: y + 32 + i * rowGap });
  });
  transitive.forEach((p, i) => {
    pos.set(p.name, { x: x + w - nodeW - 20, y: y + 32 + i * rowGap });
  });

  const lines: string[] = [
    `<rect x="${x}" y="${y}" width="${w}" height="${height}" rx="8" fill="${COLORS.surface}" stroke="${COLORS.border}"/>`,
    `<text x="${x + 16}" y="${y + 20}" fill="${COLORS.muted}" font-size="10">dependency DAG · ${escapeXml(env.name)}</text>`,
  ];

  for (const e of edges) {
    const a = pos.get(e.from);
    const b = pos.get(e.to);
    if (!a || !b) continue;
    const x1 = a.x + nodeW;
    const y1 = a.y + nodeH / 2;
    const x2 = b.x;
    const y2 = b.y + nodeH / 2;
    const mx = (x1 + x2) / 2;
    lines.push(
      `<path d="M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}" fill="none" stroke="${COLORS.border}" stroke-width="1.2" marker-end="url(#arrow)"/>`,
    );
  }

  for (const p of pkgs) {
    const pt = pos.get(p.name);
    if (!pt) continue;
    const fill = p.requested ? COLORS.surface2 : 'transparent';
    const stroke = p.requested ? COLORS.accent : COLORS.border;
    lines.push(
      `<g><rect x="${pt.x}" y="${pt.y}" width="${nodeW}" height="${nodeH}" rx="6" fill="${fill}" stroke="${stroke}"/>
      <text x="${pt.x + nodeW / 2}" y="${pt.y + 18}" text-anchor="middle" fill="${COLORS.ink}" font-size="10">${escapeXml(truncate(p.name, 12))}</text>
      <text x="${pt.x + nodeW / 2}" y="${pt.y + 28}" text-anchor="middle" fill="${COLORS.muted}" font-size="8">${escapeXml(p.version)}</text></g>`,
    );
  }

  lines.push(
    `<defs><marker id="arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6" fill="none" stroke="${COLORS.muted}" stroke-width="1"/></marker></defs>`,
  );

  return lines.join('\n');
}

function truncate(s: string, n: number): string {
  return s.length <= n ? s : s.slice(0, n - 1) + '…';
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
