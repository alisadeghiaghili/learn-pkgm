/**
 * Dependency resolution for the simulated package index.
 *
 * Supports two modes:
 * - Default (greedy newest-first with constraint accumulation) for backwards
 *   compatibility with existing levels like `deps-11`.
 * - Backtracking DFS constraint solver (`resolveWithBacktracking` or
 *   `request.backtrack = true`), which mirrors real pip/uv resolution and
 *   emits a `backtrackTrace` explaining every rejected candidate.
 *
 * Fidelity notes (WP-A):
 * - Comma-separated registry specs (`>=1.21.1,<1.27`) are split into atomic
 *   specs before accumulation, so upper bounds are enforced.
 * - Already-installed packages participate like real pip: their dependency
 *   requirements constrain the transaction, so a pin that contradicts an
 *   installed stack fails with a conflict instead of silently corrupting the
 *   environment. Conflicts name the constraint's origin for teaching value.
 */

import {
  getPackage,
  matchVersionExact,
  normalizeName,
  parseRequirement,
  splitSpecs,
} from './registry';
import type { InstalledPackage, SourceTool } from './types';

export interface ResolutionRequest {
  /** Requirements the user typed, e.g. `requests==2.32.3`, `requests[socks]`. */
  roots: string[];
  /** Packages already installed (name -> version). */
  existing: Record<string, InstalledPackage>;
  /** Tool performing the install — condaOnly packages need conda. */
  tool: SourceTool;
  /** Constraints-file requirements (`pip install -c`): ceilings, never roots. */
  constraints?: string[];
  /** Enable real backtracking constraint resolution (Phase 8a). */
  backtrack?: boolean;
}

export interface BacktrackStep {
  pkg: string;
  tried: string;
  reason: string;
  fallback?: string;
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
  /** Trace of rejected candidates when backtracking occurred. */
  backtrackTrace?: BacktrackStep[];
}

export interface ResolutionFailure {
  ok: false;
  message: string;
}

export type ResolutionResult = ResolutionSuccess | ResolutionFailure;

/** One version constraint plus where it came from (for conflict messages). */
interface Constraint {
  spec: string;
  from?: string;
}

/**
 * Resolve a set of requirements into a concrete install set.
 *
 * Args:
 *   request: roots + existing installs + tool (+ optional backtrack flag)
 *
 * Returns:
 *   ResolutionSuccess with packages to install/upgrade, or ResolutionFailure.
 *
 * Raises:
 *   Never.
 */
export function resolve(request: ResolutionRequest): ResolutionResult {
  if (request.backtrack) {
    return resolveWithBacktracking(request);
  }

  const { roots, existing, tool } = request;

  if (roots.length === 0) {
    return { ok: false, message: 'nothing to install' };
  }

  const constraints = new Map<string, Constraint[]>();
  const addConstraint = (name: string, spec: string, from?: string): void => {
    const list = constraints.get(name) ?? [];
    list.push({ spec, from });
    constraints.set(name, list);
  };

  const requested = new Set<string>();
  const pulledBy = new Map<string, string[]>();
  const queue: string[] = [];
  const seen = new Set<string>();

  // Constraints-file requirements: ceilings only — they never become roots.
  for (const c of request.constraints ?? []) {
    const { name, specs } = parseRequirement(c);
    if (!getPackage(name)) {
      return { ok: false, message: `Constraints file references unknown package: ${c}` };
    }
    for (const spec of specs) addConstraint(name, spec, 'constraints file');
  }

  for (const root of roots) {
    const { name, specs, extras } = parseRequirement(root);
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
    seen.add(name);
    queue.push(name);
    for (const spec of specs) addConstraint(name, spec, 'requested');

    // PEP 508 extras: each extra's deps join the resolution as constraints.
    const rootPkg = getPackage(name)!;
    for (const ex of extras) {
      const exDeps = rootPkg.extras?.[ex];
      if (!exDeps) {
        const avail = rootPkg.extras ? Object.keys(rootPkg.extras).join(', ') : 'none';
        return {
          ok: false,
          message: `${name} has no extra '${ex}'. Available extras: ${avail}.`,
        };
      }
      for (const [depName, spec] of Object.entries(exDeps)) {
        const n = normalizeName(depName);
        if (!getPackage(n)) {
          return {
            ok: false,
            message: `Extra '${ex}' of ${name} requires unknown package ${n}`,
          };
        }
        if (getPackage(n)?.condaOnly && tool !== 'conda') {
          return {
            ok: false,
            message: `${n} is not available on PyPI (conda-only).`,
          };
        }
        for (const atomic of splitSpecs(spec)) {
          addConstraint(n, atomic, `extra '${ex}' of ${name}`);
        }
        const parents = pulledBy.get(n) ?? [];
        if (!parents.includes(name)) parents.push(name);
        pulledBy.set(n, parents);
        if (!seen.has(n)) {
          seen.add(n);
          queue.push(n);
        }
      }
    }
  }

  // Installed packages constrain the transaction like real pip: if flask 3.0.3
  // is installed, jinja2>=3.1.2 is a live constraint on any new resolution.
  for (const [name, inst] of Object.entries(existing)) {
    const pkg = getPackage(name);
    if (!pkg) continue;
    const depMap = pkg.deps[inst.version] ?? {};
    for (const [depName, spec] of Object.entries(depMap)) {
      const n = normalizeName(depName);
      for (const atomic of splitSpecs(spec)) {
        addConstraint(n, atomic, `required by installed ${name} ${inst.version}`);
      }
    }
  }

  // BFS through dependencies (queue/seen seeded above with roots + extras).
  while (queue.length > 0) {
    const current = queue.shift()!;
    const pkg = getPackage(current);
    if (!pkg) {
      return { ok: false, message: `Package not found: ${current}` };
    }

    // Pick provisional version under current constraints
    const version = pickVersion(current, constraints.get(current) ?? []);
    if (!version) {
      return { ok: false, message: conflictMessage(current, constraints.get(current) ?? []) };
    }

    const depMap = pkg.deps[version] ?? {};
    for (const [depName, spec] of Object.entries(depMap)) {
      const n = normalizeName(depName);
      for (const atomic of splitSpecs(spec)) {
        addConstraint(n, atomic, `required by ${current} ${version}`);
      }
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
    const cons = constraints.get(name) ?? [];
    const version = pickVersion(name, cons);
    if (!version) {
      return { ok: false, message: conflictMessage(name, cons) };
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

/**
 * Real backtracking DFS constraint solver (Phase 8a).
 *
 * Tries newest compatible versions first; when a downstream dependency
 * conflicts, records a BacktrackStep and falls back to older candidates.
 */
export function resolveWithBacktracking(
  request: ResolutionRequest,
): ResolutionResult {
  const { roots, existing, tool } = request;

  if (roots.length === 0) {
    return { ok: false, message: 'nothing to install' };
  }

  const baseConstraints = new Map<string, Constraint[]>();
  const addBase = (name: string, spec: string, from?: string): void => {
    const list = baseConstraints.get(name) ?? [];
    list.push({ spec, from });
    baseConstraints.set(name, list);
  };

  const requested = new Set<string>();
  const basePulledBy = new Map<string, string[]>();
  const initialQueue: string[] = [];

  for (const c of request.constraints ?? []) {
    const { name, specs } = parseRequirement(c);
    if (!getPackage(name)) {
      return { ok: false, message: `Constraints file references unknown package: ${c}` };
    }
    for (const spec of specs) addBase(name, spec, 'constraints file');
  }

  for (const root of roots) {
    const { name, specs, extras } = parseRequirement(root);
    const rootPkg = getPackage(name);
    if (!rootPkg) {
      return { ok: false, message: `Could not find a version that satisfies ${root}` };
    }
    if (rootPkg.condaOnly && tool !== 'conda') {
      return {
        ok: false,
        message: `${name} is not available on PyPI (conda-only). Use conda install ${name}.`,
      };
    }
    requested.add(name);
    if (!initialQueue.includes(name)) initialQueue.push(name);
    for (const spec of specs) addBase(name, spec, 'requested');

    for (const ex of extras) {
      const exDeps = rootPkg.extras?.[ex];
      if (!exDeps) {
        const avail = rootPkg.extras ? Object.keys(rootPkg.extras).join(', ') : 'none';
        return {
          ok: false,
          message: `${name} has no extra '${ex}'. Available extras: ${avail}.`,
        };
      }
      for (const [depName, spec] of Object.entries(exDeps)) {
        const n = normalizeName(depName);
        if (!getPackage(n)) {
          return {
            ok: false,
            message: `Extra '${ex}' of ${name} requires unknown package ${n}`,
          };
        }
        if (getPackage(n)?.condaOnly && tool !== 'conda') {
          return {
            ok: false,
            message: `${n} is not available on PyPI (conda-only).`,
          };
        }
        for (const atomic of splitSpecs(spec)) {
          addBase(n, atomic, `extra '${ex}' of ${name}`);
        }
        const parents = basePulledBy.get(n) ?? [];
        if (!parents.includes(name)) parents.push(name);
        basePulledBy.set(n, parents);
        if (!initialQueue.includes(n)) initialQueue.push(n);
      }
    }
  }

  for (const [name, inst] of Object.entries(existing)) {
    const pkg = getPackage(name);
    if (!pkg) continue;
    const depMap = pkg.deps[inst.version] ?? {};
    for (const [depName, spec] of Object.entries(depMap)) {
      const n = normalizeName(depName);
      for (const atomic of splitSpecs(spec)) {
        addBase(n, atomic, `required by installed ${name} ${inst.version}`);
      }
    }
  }

  type SearchOutcome =
    | { ok: true; assigned: Map<string, string>; pulledBy: Map<string, string[]> }
    | { ok: false; reason: string };

  const trace: BacktrackStep[] = [];
  let steps = 0;
  const MAX_STEPS = 2000;

  const cloneCons = (m: Map<string, Constraint[]>): Map<string, Constraint[]> => {
    const out = new Map<string, Constraint[]>();
    for (const [k, v] of m) out.set(k, [...v]);
    return out;
  };

  const clonePulled = (m: Map<string, string[]>): Map<string, string[]> => {
    const out = new Map<string, string[]>();
    for (const [k, v] of m) out.set(k, [...v]);
    return out;
  };

  const search = (
    unassigned: string[],
    assigned: Map<string, string>,
    cons: Map<string, Constraint[]>,
    pulled: Map<string, string[]>,
  ): SearchOutcome => {
    if (++steps > MAX_STEPS) {
      return { ok: false, reason: 'Resolver search budget exceeded' };
    }
    if (unassigned.length === 0) {
      return { ok: true, assigned, pulledBy: pulled };
    }

    const [current, ...rest] = unassigned;
    if (assigned.has(current)) {
      return search(rest, assigned, cons, pulled);
    }

    const pkg = getPackage(current);
    if (!pkg) {
      return { ok: false, reason: `Package not found: ${current}` };
    }

    const candidates = matchingVersions(current, cons.get(current) ?? []);
    if (candidates.length === 0) {
      return { ok: false, reason: conflictMessage(current, cons.get(current) ?? []) };
    }

    let lastError = conflictMessage(current, cons.get(current) ?? []);

    for (let i = 0; i < candidates.length; i++) {
      const ver = candidates[i];
      const nextAssigned = new Map(assigned);
      nextAssigned.set(current, ver);
      const nextCons = cloneCons(cons);
      const nextPulled = clonePulled(pulled);
      const nextUnassigned = [...rest];

      const depMap = pkg.deps[ver] ?? {};
      let immediateError: string | null = null;

      for (const [depName, spec] of Object.entries(depMap)) {
        const n = normalizeName(depName);
        if (!getPackage(n)) {
          immediateError = `Package not found: ${n}`;
          break;
        }
        if (getPackage(n)?.condaOnly && tool !== 'conda') {
          immediateError = `${n} is not available on PyPI (conda-only). Use conda install ${current}.`;
          break;
        }

        const depCons = nextCons.get(n) ?? [];
        for (const atomic of splitSpecs(spec)) {
          depCons.push({ spec: atomic, from: `required by ${current} ${ver}` });
        }
        nextCons.set(n, depCons);

        const parents = nextPulled.get(n) ?? [];
        if (!parents.includes(current)) parents.push(current);
        nextPulled.set(n, parents);

        const alreadyPicked = nextAssigned.get(n);
        if (alreadyPicked !== undefined) {
          if (!satisfiesAll(alreadyPicked, depCons)) {
            immediateError = conflictMessage(n, depCons);
            break;
          }
        } else if (!nextUnassigned.includes(n)) {
          nextUnassigned.push(n);
        }
      }

      if (immediateError) {
        lastError = immediateError;
        const fallback = candidates[i + 1];
        trace.push({ pkg: current, tried: ver, reason: immediateError, fallback });
        continue;
      }

      const sub = search(nextUnassigned, nextAssigned, nextCons, nextPulled);
      if (sub.ok) {
        return sub;
      }
      lastError = sub.reason;
      const fallback = candidates[i + 1];
      trace.push({ pkg: current, tried: ver, reason: sub.reason, fallback });
    }

    return { ok: false, reason: lastError };
  };

  const outcome = search(initialQueue, new Map(), baseConstraints, basePulledBy);
  if (!outcome.ok) {
    return { ok: false, message: outcome.reason };
  }

  const packages: ResolvedPackage[] = [];
  const kept: string[] = [];
  const upgraded: Array<{ name: string; from: string; to: string }> = [];

  for (const [name, version] of outcome.assigned) {
    const pkg = getPackage(name)!;
    const depMap = pkg.deps[version] ?? {};
    const deps = Object.keys(depMap).map((d) => {
      const dn = normalizeName(d);
      return { name: dn, version: outcome.assigned.get(dn) ?? '?' };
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
      pulledBy: requested.has(name) ? [] : (outcome.pulledBy.get(name) ?? []),
      deps,
    });
  }

  packages.sort((a, b) => a.name.localeCompare(b.name));
  return {
    ok: true,
    packages,
    kept,
    upgraded,
    backtrackTrace: trace.length > 0 ? trace : undefined,
  };
}

function satisfiesAll(ver: string, cons: Constraint[]): boolean {
  for (const { spec } of cons) {
    if (!spec) continue;
    if (matchVersionExact([ver], spec) !== ver) return false;
  }
  return true;
}

function matchingVersions(name: string, cons: Constraint[]): string[] {
  const pkg = getPackage(name);
  if (!pkg) return [];
  if (cons.length === 0) return [...pkg.versions];
  return pkg.versions.filter((v) => satisfiesAll(v, cons));
}

function pickVersion(name: string, cons: Constraint[]): string | null {
  return matchingVersions(name, cons)[0] ?? null;
}

/** Conflict message with provenance, so learners see WHICH constraint bites. */
function conflictMessage(name: string, cons: Constraint[]): string {
  const listed = cons
    .map((c) => (c.from ? `${c.spec} (${c.from})` : c.spec))
    .join(', ');
  return (
    `Cannot install ${name}: conflicting constraints — ${listed}. ` +
    `No available version satisfies all of them. ` +
    `Relax a pin, or use a separate environment for the conflicting stack.`
  );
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
