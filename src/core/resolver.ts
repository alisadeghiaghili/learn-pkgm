/**
 * Dependency resolution for the simulated package index.
 *
 * Strategy: multi-pass greedy resolution with constraint accumulation.
 * Newest version that satisfies all collected constraints wins. Conflicts
 * surface as ResolutionError so the command layer can print a useful message.
 */

import {
  getPackage,
  matchVersionExact,
  normalizeName,
  parseRequirement,
} from './registry';
import type { InstalledPackage, SourceTool } from './types';

export interface ResolutionRequest {
  /** Requirements the user typed, e.g. `requests==2.32.3`. */
  roots: string[];
  /** Packages already installed (name -> version). */
  existing: Record<string, InstalledPackage>;
  /** Tool performing the install — condaOnly packages need conda. */
  tool: SourceTool;
}

export interface ResolvedPackage {
  name: string;
  version: string;
  requested: boolean;
  pulledBy: string[];
  /** Dependency edges for visualization: depName at resolved version. */
  deps: Array<{ name: string; version: string }>;
}

export interface ResolutionSuccess {
  ok: true;
  packages: ResolvedPackage[];
  /** Packages already present that stay put. */
  kept: string[];
  /** Upgraded existing packages. */
  upgraded: Array<{ name: string; from: string; to: string }>;
}

export interface ResolutionFailure {
  ok: false;
  message: string;
}

export type ResolutionResult = ResolutionSuccess | ResolutionFailure;

/**
 * Resolve a set of requirements into a concrete install set.
 *
 * Args:
 *   request: roots + existing installs + tool
 *
 * Returns:
 *   ResolutionSuccess with packages to install/upgrade, or ResolutionFailure.
 *
 * Raises:
 *   Never.
 *
 * Examples:
 *   resolve({ roots: ['requests'], existing: {}, tool: 'pip' })
 *   // installs requests + 4 transitive deps
 */
export function resolve(request: ResolutionRequest): ResolutionResult {
  const { roots, existing, tool } = request;

  if (roots.length === 0) {
    return { ok: false, message: 'nothing to install' };
  }

  // constraints[name] = list of version specs
  const constraints = new Map<string, string[]>();
  const requested = new Set<string>();
  const pulledBy = new Map<string, string[]>();

  for (const root of roots) {
    const { name, specs } = parseRequirement(root);
    if (!getPackage(name)) {
      return { ok: false, message: `Could not find a version that satisfies ${root}` };
    }
    if (getPackage(name)?.condaOnly && tool !== 'conda') {
      return {
        ok: false,
        message: `${name} is not available on PyPI (conda-only). Use conda install ${name}.`,
      };
    }
    requested.add(name);
    const list = constraints.get(name) ?? [];
    list.push(...specs);
    constraints.set(name, list);
  }

  // BFS through dependencies
  const queue = [...requested];
  const seen = new Set<string>(requested);

  while (queue.length > 0) {
    const current = queue.shift()!;
    const pkg = getPackage(current);
    if (!pkg) {
      return { ok: false, message: `Package not found: ${current}` };
    }

    // Pick provisional version under current constraints
    const version = pickVersion(current, constraints.get(current) ?? []);
    if (!version) {
      return {
        ok: false,
        message: `Resolution conflict on ${current}: constraints [${(constraints.get(current) ?? []).join(', ')}] match no version`,
      };
    }

    const depMap = pkg.deps[version] ?? {};
    for (const [depName, spec] of Object.entries(depMap)) {
      const n = normalizeName(depName);
      const list = constraints.get(n) ?? [];
      list.push(spec);
      constraints.set(n, list);
      const parents = pulledBy.get(n) ?? [];
      if (!parents.includes(current)) parents.push(current);
      pulledBy.set(n, parents);
      if (!seen.has(n)) {
        seen.add(n);
        queue.push(n);
      }
      if (getPackage(n)?.condaOnly && tool !== 'conda') {
        return {
          ok: false,
          message: `${n} is not available on PyPI (conda-only). Use conda install ${current}.`,
        };
      }
    }
  }

  // Final pick + conflict check
  const packages: ResolvedPackage[] = [];
  const kept: string[] = [];
  const upgraded: Array<{ name: string; from: string; to: string }> = [];

  for (const name of seen) {
    const version = pickVersion(name, constraints.get(name) ?? []);
    if (!version) {
      return {
        ok: false,
        message: `Cannot install ${name}: conflicting constraints [${(constraints.get(name) ?? []).join(', ')}]`,
      };
    }
    const pkg = getPackage(name)!;
    const depMap = pkg.deps[version] ?? {};
    const deps = Object.keys(depMap).map((d) => {
      const dn = normalizeName(d);
      const dv = pickVersion(dn, constraints.get(dn) ?? []) ?? '?';
      return { name: dn, version: dv };
    });

    const already = existing[name];
    if (already && already.version === version) {
      kept.push(name);
      continue;
    }
    if (already) {
      upgraded.push({ name, from: already.version, to: version });
    }

    packages.push({
      name,
      version,
      requested: requested.has(name),
      pulledBy: requested.has(name) ? [] : (pulledBy.get(name) ?? []),
      deps,
    });
  }

  packages.sort((a, b) => a.name.localeCompare(b.name));
  return { ok: true, packages, kept, upgraded };
}

function pickVersion(name: string, constraints: string[]): string | null {
  const pkg = getPackage(name);
  if (!pkg) return null;
  if (constraints.length === 0) {
    return pkg.versions[0] ?? null;
  }
  // Keep versions that satisfy every constraint
  let candidates = [...pkg.versions];
  for (const spec of constraints) {
    if (!spec) continue;
    candidates = candidates.filter((v) => matchVersionExact([v], spec) === v);
  }
  return candidates[0] ?? null;
}

/** Topological-ish dependency edges for graph drawing. */
export function dependencyEdges(
  installed: Record<string, InstalledPackage>,
): Array<{ from: string; to: string }> {
  const edges: Array<{ from: string; to: string }> = [];
  for (const pkg of Object.values(installed)) {
    const reg = getPackage(pkg.name);
    if (!reg) continue;
    const depMap = reg.deps[pkg.version] ?? {};
    for (const dep of Object.keys(depMap)) {
      const n = normalizeName(dep);
      if (installed[n]) {
        edges.push({ from: pkg.name, to: n });
      }
    }
  }
  return edges;
}
