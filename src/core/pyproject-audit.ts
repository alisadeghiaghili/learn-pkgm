/**
 * PEP 517 / PEP 621 & setup.py Migration Engine (P5.1).
 *
 * Pure domain module (no DOM) simulating legacy-package modernization:
 * - `migrateSetupPy`: legacy setup.py → PEP 517 `[build-system]` + PEP 621
 *   `[project]` in pyproject.toml.
 * - `selectBuildBackend`: renders `[build-system]` for hatchling / setuptools /
 *   flit / maturin with guidance on when to choose each.
 * - `auditPep621`: checks pyproject.toml for the required PEP 621 fields
 *   (`name`, `version`, `requires-python`, `dependencies`) → PASS/FAIL.
 */

/** Minimal PEP 621 [project] view the auditor checks (PEP 621 field names). */
export interface Pep621Fields {
  name?: string;
  version?: string;
  requiresPython?: string;
  dependencies?: string[];
}

/** A complete working pyproject produced by the migration. */
export interface MigratedProject {
  name: string;
  version: string;
  requiresPython: string;
  dependencies: string[];
}

export interface PyprojectResult {
  ok: boolean;
  lines: string[];
  /** Migrated working project; present when migrate-setup succeeds. */
  project?: MigratedProject;
}

export type BuildBackend = 'hatchling' | 'setuptools' | 'flit' | 'maturin';

const BACKENDS: Readonly<
  Record<BuildBackend, { requires: string[]; buildBackend: string; when: string }>
> = {
  hatchling: {
    requires: ['hatchling'],
    buildBackend: 'hatchling.build',
    when: 'the modern default for pure-Python projects: fast, no setup.py, config via [tool.hatch]',
  },
  setuptools: {
    requires: ['setuptools>=61'],
    buildBackend: 'setuptools.build_meta',
    when: 'legacy projects migrating from setup.py, C extensions, and maximum ecosystem compatibility',
  },
  flit: {
    requires: ['flit-core>=3.9'],
    buildBackend: 'flit_core.buildapi',
    when: 'simple pure-Python packages (single file or src/): metadata is read from the module docstring, minimal config',
  },
  maturin: {
    requires: ['maturin>=1.0'],
    buildBackend: 'maturin',
    when: 'Rust extensions: builds PyO3/maturin wheels (and sdists) for Python',
  },
};

/** Simulate migrating a legacy setup.py to PEP 517 + PEP 621 pyproject.toml. */
export function migrateSetupPy(projectName: string): PyprojectResult {
  const name = projectName.trim();
  if (!name) {
    return {
      ok: false,
      lines: [
        'error: a project name is required.',
        'Usage: pyproject migrate-setup <name>',
      ],
    };
  }

  const project: MigratedProject = {
    name,
    version: '0.1.0',
    requiresPython: '>=3.11',
    dependencies: [],
  };

  const lines: string[] = [
    `Migrating legacy setup.py for "${name}"...`,
    '',
    '# ./setup.py — legacy (removed)',
    'from setuptools import setup',
    `setup(name="${name}", version="${project.version}", ...)`,
    '',
    '# ./pyproject.toml — PEP 517 + PEP 621',
    '[build-system]',
    'requires = ["setuptools>=61"]',
    'build-backend = "setuptools.build_meta"',
    '',
    '[project]',
    `name = "${project.name}"`,
    `version = "${project.version}"`,
    `requires-python = "${project.requiresPython}"`,
    'dependencies = []',
    '',
    'Migration complete: setup.py → pyproject.toml ([build-system] + [project]).',
    'The legacy build keeps working via setuptools.build_meta — swap it with',
    '`pyproject backend <hatchling|setuptools|flit|maturin>`, then validate the',
    'metadata with `pyproject audit --pep621`.',
  ];
  return { ok: true, lines, project };
}

/** Simulate `pyproject backend <name>`: render [build-system] + selection guidance. */
export function selectBuildBackend(backend: string): PyprojectResult {
  const key = backend.trim().toLowerCase() as BuildBackend;
  const meta = BACKENDS[key];
  if (!meta) {
    return {
      ok: false,
      lines: [
        `error: unknown build backend "${backend.trim() || '(empty)'}".`,
        'Valid backends: hatchling | setuptools | flit | maturin.',
        'Usage: pyproject backend <hatchling|setuptools|flit|maturin>',
      ],
    };
  }

  const lines: string[] = [
    `Selecting build backend "${key}"...`,
    '',
    '# ./pyproject.toml',
    '[build-system]',
    `requires = [${meta.requires.map((r) => `"${r}"`).join(', ')}]`,
    `build-backend = "${meta.buildBackend}"`,
    '',
    `Why ${key}: ${meta.when}.`,
    'PEP 517 build isolation will use this backend for `uv sync` / `pip install .`.',
  ];
  return { ok: true, lines };
}

/** Audit pyproject.toml against the required PEP 621 fields → PASS/FAIL. */
export function auditPep621(
  files: { pyprojectToml?: Pep621Fields | null },
): PyprojectResult {
  const proj = files.pyprojectToml;
  if (!proj) {
    return {
      ok: false,
      lines: [
        'error: no pyproject.toml found.',
        'Run `pyproject migrate-setup <name>` (or create pyproject.toml) first.',
        'Policy: FAIL — pyproject.toml is missing.',
      ],
    };
  }

  const checks: Array<{ label: string; present: boolean; value: string }> = [
    {
      label: 'name',
      present: typeof proj.name === 'string' && proj.name.length > 0,
      value: proj.name ?? '(missing)',
    },
    {
      label: 'version',
      present: typeof proj.version === 'string' && proj.version.length > 0,
      value: proj.version ?? '(missing)',
    },
    {
      label: 'requires-python',
      present:
        typeof proj.requiresPython === 'string' && proj.requiresPython.length > 0,
      value: proj.requiresPython ?? '(missing)',
    },
    {
      label: 'dependencies',
      present: Array.isArray(proj.dependencies),
      value: Array.isArray(proj.dependencies)
        ? proj.dependencies.length > 0
          ? proj.dependencies.join(', ')
          : '[] (declared, empty)'
        : '(missing)',
    },
  ];

  const lines: string[] = ['Auditing pyproject.toml against PEP 621 required fields...'];
  const missing: string[] = [];
  for (const c of checks) {
    if (c.present) {
      lines.push(`✓ ${c.label} = ${c.value}`);
    } else {
      missing.push(c.label);
      lines.push(`✗ ${c.label} is missing`);
    }
  }

  if (missing.length === 0) {
    lines.push('Policy: PASS — all 4 PEP 621 fields present.');
    return { ok: true, lines };
  }
  lines.push(
    `Policy: FAIL — ${missing.length} required field(s) missing: ${missing.join(', ')}.`,
  );
  return { ok: false, lines };
}