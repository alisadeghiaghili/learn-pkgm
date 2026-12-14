/**
 * Goal comparison for levels — the analogue of LGB's TreeCompare.
 *
 * Compares a live ProjectState against a LevelGoal. Extra envs/packages are
 * ignored unless `strictCleanup` is set. Asserts run last and can encode
 * one-off rules (e.g. "locked file must exist").
 */

import type { LevelGoal, ProjectState, GoalEnv, GoalPackage, InstalledPackage } from './types';
import { findEnv, getActiveEnv } from './state';
import { normalizeName } from './registry';

export interface CompareResult {
  solved: boolean;
  checks: Array<{ label: string; ok: boolean; detail?: string }>;
}

/**
 * Evaluate whether the learner has reached the level goal.
 *
 * Args:
 *   state: current project state
 *   goal: level goal blob
 *
 * Returns:
 *   CompareResult with per-check progress and a solved flag.
 */
export function compareGoal(state: ProjectState, goal: LevelGoal): CompareResult {
  const checks: CompareResult['checks'] = [];

  for (const goalEnv of goal.envs) {
    const env = findEnv(state, goalEnv.name);
    if (!env) {
      checks.push({ label: `env ${goalEnv.name}`, ok: false, detail: 'missing' });
      continue;
    }
    if (env.kind !== goalEnv.kind) {
      checks.push({
        label: `env ${goalEnv.name} kind`,
        ok: false,
        detail: `want ${goalEnv.kind}, got ${env.kind}`,
      });
    } else {
      checks.push({ label: `env ${goalEnv.name} (${goalEnv.kind})`, ok: true });
    }

    if (goalEnv.python && env.python !== goalEnv.python) {
      checks.push({
        label: `env ${goalEnv.name} python`,
        ok: false,
        detail: `want ${goalEnv.python}, got ${env.python}`,
      });
    } else if (goalEnv.python) {
      checks.push({ label: `python ${goalEnv.python}`, ok: true });
    }

    for (const gp of goalEnv.packages) {
      checks.push(...comparePackage(env.packages, gp, goalEnv));
    }

    if (goalEnv.locked !== undefined) {
      const locked = env.locked;
      checks.push({
        label: `env ${goalEnv.name} locked`,
        ok: locked === goalEnv.locked,
        detail: goalEnv.locked ? 'needs lock/export' : 'must not be locked',
      });
    }

    if (goalEnv.systemSite !== undefined) {
      checks.push({
        label: `env ${goalEnv.name} system-site-packages`,
        ok: !!env.systemSite === goalEnv.systemSite,
      });
    }

  }

  if (goal.strictCleanup) {
    const allowed = new Set(goal.envs.map((e) => e.name));
    const extras = state.envs.filter((e) => !allowed.has(e.name));
    checks.push({
      label: 'no extra envs',
      ok: extras.length === 0,
      detail: extras.length ? extras.map((e) => e.name).join(', ') : undefined,
    });
  }

  if (goal.activeEnv !== undefined) {
    const active = getActiveEnv(state);
    const ok =
      goal.activeEnv === null
        ? state.activeEnvId === null
        : active?.name === goal.activeEnv;
    checks.push({
      label: `active env${goal.activeEnv ? ` = ${goal.activeEnv}` : ' cleared'}`,
      ok,
      detail: active ? `now: ${active.name}` : 'now: (none)',
    });
  }

  if (goal.files) {
    checks.push(...compareFiles(state, goal.files));
  }

  for (const [i, assertFn] of (goal.asserts ?? []).entries()) {
    let ok = false;
    try {
      ok = assertFn(state);
    } catch {
      ok = false;
    }
    checks.push({ label: `assert #${i + 1}`, ok });
  }

  const solved = checks.every((c) => c.ok);
  return { solved, checks };
}

function comparePackage(
  installed: Record<string, InstalledPackage>,
  gp: GoalPackage,
  goalEnv: GoalEnv,
): CompareResult['checks'] {
  const name = normalizeName(gp.name);
  const inst = installed[name];
  const checks: CompareResult['checks'] = [];
  const label = `${goalEnv.name}: ${gp.name}${gp.version ? `==${gp.version}` : ''}`;

  if (gp.absent) {
    checks.push({
      label: `${goalEnv.name}: ${gp.name} removed`,
      ok: !inst,
      detail: inst ? `still installed at ${inst.version}` : undefined,
    });
    return checks;
  }

  if (!inst) {
    checks.push({ label, ok: false, detail: 'not installed' });
    return checks;
  }
  if (gp.version && inst.version !== gp.version) {
    checks.push({
      label,
      ok: false,
      detail: `got ${inst.version}`,
    });
    return checks;
  }
  if (gp.requested !== undefined && inst.requested !== gp.requested) {
    checks.push({
      label: `${label} (requested=${gp.requested})`,
      ok: false,
      detail: `requested=${inst.requested}`,
    });
    return checks;
  }
  if (gp.editable !== undefined && !!inst.editable !== gp.editable) {
    checks.push({
      label: `${label} (editable=${gp.editable})`,
      ok: false,
      detail: `editable=${!!inst.editable}`,
    });
    return checks;
  }
  if (gp.channel !== undefined && inst.channel !== gp.channel) {
    checks.push({
      label: `${label} (channel=${gp.channel})`,
      ok: false,
      detail: `channel=${inst.channel ?? '(none)'}`,
    });
    return checks;
  }
  checks.push({ label, ok: true });
  return checks;
}

function compareFiles(
  state: ProjectState,
  files: NonNullable<LevelGoal['files']>,
): CompareResult['checks'] {
  const checks: CompareResult['checks'] = [];

  if ('requirementsTxt' in files) {
    const want = files.requirementsTxt;
    const have = state.files.requirementsTxt;
    if (want === true) {
      checks.push({
        label: 'requirements.txt exists',
        ok: Array.isArray(have),
        detail: have ? undefined : 'missing',
      });
    } else if (Array.isArray(want)) {
      const ok =
        Array.isArray(have) &&
        want.every((line) => have.some((h) => lineMatches(h, line)));
      checks.push({
        label: 'requirements.txt pins',
        ok,
        detail: ok ? undefined : `want ${want.join(', ')}`,
      });
    }
  }

  if ('environmentYml' in files) {
    const want = files.environmentYml;
    const have = state.files.environmentYml;
    if (want === true) {
      checks.push({ label: 'environment.yml exists', ok: !!have });
    } else if (want && typeof want === 'object') {
      const w = want as { name?: string; dependencies?: string[] };
      let ok = !!have;
      if (have && w.name && have.name !== w.name) ok = false;
      if (have && w.dependencies) {
        for (const dep of w.dependencies) {
          if (!have.dependencies.some((d) => lineMatches(d, dep))) ok = false;
        }
      }
      checks.push({ label: 'environment.yml content', ok });
    }
  }

  if ('pyprojectToml' in files) {
    const want = files.pyprojectToml;
    const have = state.files.pyprojectToml;
    if (want === true) {
      checks.push({ label: 'pyproject.toml exists', ok: !!have });
    } else if (want && typeof want === 'object') {
      const w = want as { name?: string; dependencies?: string[] };
      let ok = !!have;
      if (have && w.dependencies) {
        for (const dep of w.dependencies) {
          if (!have.dependencies.some((d) => lineMatches(d, dep))) ok = false;
        }
      }
      checks.push({ label: 'pyproject.toml deps', ok });
    }
  }

  if ('uvLock' in files) {
    const want = files.uvLock;
    const have = state.files.uvLock;
    if (want === true) {
      checks.push({
        label: 'uv.lock exists',
        ok: !!have && (have.packages?.length ?? 0) > 0,
      });
    } else if (want && typeof want === 'object') {
      const w = want as { packages?: Array<{ name: string; version: string }> };
      let ok = !!have;
      for (const p of w.packages ?? []) {
        const hit = have?.packages.find(
          (x) => x.name === normalizeName(p.name) && x.version === p.version,
        );
        if (!hit) ok = false;
      }
      checks.push({ label: 'uv.lock contents', ok });
    }
  }

  if ('poetryLock' in files) {
    const want = files.poetryLock;
    const have = state.files.poetryLock;
    if (want === true) {
      checks.push({
        label: 'poetry.lock exists',
        ok: !!have && (have.packages?.length ?? 0) > 0,
      });
    } else if (want && typeof want === 'object') {
      const w = want as { packages?: Array<{ name: string; version: string }> };
      let ok = !!have;
      for (const p of w.packages ?? []) {
        const hit = have?.packages.find(
          (x) => x.name === normalizeName(p.name) && x.version === p.version,
        );
        if (!hit) ok = false;
      }
      checks.push({ label: 'poetry.lock contents', ok });
    }
  }

  return checks;
}

function lineMatches(have: string, want: string): boolean {
  const h = have.replace(/\s+/g, '').toLowerCase();
  const w = want.replace(/\s+/g, '').toLowerCase();
  return h === w || h.startsWith(w) || w === '*';
}
