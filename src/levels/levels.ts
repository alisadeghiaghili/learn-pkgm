/**
 * Level series for LearnPkgM — pip, conda, uv, and cross-tool challenges.
 *
 * Each level defines a start state and a goal blob compared by core/compare.
 */

import type { LevelDefinition } from '../core/types';

export const LEVELS: LevelDefinition[] = [
  // ─── pip basics ───────────────────────────────────────────────
  {
    id: 'pip-01',
    series: 'pip-basics',
    name: 'Hello, venv',
    instructions:
      'Python alone is not enough — install into an isolated environment.\n\n' +
      '1. Create a virtualenv named `.venv`\n' +
      '2. Activate it\n\n' +
      'Commands: `python -m venv .venv` then `activate .venv`',
    start: { envs: [], activeEnv: null },
    goal: {
      envs: [
        {
          name: '.venv',
          kind: 'venv',
          python: '3.12',
          packages: [],
        },
      ],
      activeEnv: '.venv',
    },
    par: 2,
    hint: 'python -m venv .venv  ·  activate .venv',
    solution: ['python -m venv .venv', 'activate .venv'],
  },
  {
    id: 'pip-02',
    series: 'pip-basics',
    name: 'First install',
    instructions:
      'Install the `requests` HTTP library into `.venv`.\n\n' +
      'Watch the graph: requests pulls certifi, charset-normalizer, idna, urllib3.\n\n' +
      'Command: `pip install requests`',
    start: {
      envs: [{ name: '.venv', kind: 'venv', python: '3.12' }],
      activeEnv: '.venv',
    },
    goal: {
      envs: [
        {
          name: '.venv',
          kind: 'venv',
          python: '3.12',
          packages: [
            { name: 'requests', version: '2.32.3', requested: true },
          ],
        },
      ],
    },
    par: 1,
    hint: 'pip install requests',
    solution: ['pip install requests'],
  },
  {
    id: 'pip-03',
    series: 'pip-basics',
    name: 'Pin a version',
    instructions:
      'Reproducibility starts with pins. Install Flask **exactly** 2.3.3.\n\n' +
      'Command: `pip install flask==2.3.3`',
    start: {
      envs: [{ name: '.venv', kind: 'venv', python: '3.12' }],
      activeEnv: '.venv',
    },
    goal: {
      envs: [
        {
          name: '.venv',
          kind: 'venv',
          python: '3.12',
          packages: [
            { name: 'flask', version: '2.3.3', requested: true },
            { name: 'click', version: '8.1.7' },
          ],
        },
      ],
    },
    par: 1,
    hint: 'pip install flask==2.3.3',
    solution: ['pip install flask==2.3.3'],
  },
  {
    id: 'pip-04',
    series: 'pip-basics',
    name: 'Uninstall',
    instructions:
      'The env has rich + its heavy deps. Remove `rich` cleanly.\n\n' +
      'Command: `pip uninstall rich`',
    start: {
      envs: [
        {
          name: '.venv',
          kind: 'venv',
          python: '3.12',
          packages: [
            { name: 'rich', version: '13.9.4', requested: true },
            { name: 'click', version: '8.1.7', requested: true },
            { name: 'markdown-it-py', version: '3.0.0', requested: false },
            { name: 'mdurl', version: '0.1.2', requested: false },
            { name: 'pygments', version: '2.18.0', requested: false },
            { name: 'typing-extensions', version: '4.12.2', requested: false },
          ],
        },
      ],
      activeEnv: '.venv',
    },
    goal: {
      envs: [
        {
          name: '.venv',
          kind: 'venv',
          python: '3.12',
          packages: [{ name: 'click', version: '8.1.7', requested: true }],
        },
      ],
    },
    par: 1,
    hint: 'pip uninstall rich',
    solution: ['pip uninstall rich'],
  },

  // ─── pip deps ─────────────────────────────────────────────────
  {
    id: 'deps-01',
    series: 'pip-deps',
    name: 'Transitive tree',
    instructions:
      'Install `pandas==2.2.3`. The graph will show the full dependency DAG:\n' +
      'pandas → numpy, python-dateutil, pytz, tzdata (and six via dateutil).\n\n' +
      'Goal only requires pandas@2.2.3 — the rest must appear transitively.',
    start: {
      envs: [{ name: 'lab', kind: 'venv', python: '3.11' }],
      activeEnv: 'lab',
    },
    goal: {
      envs: [
        {
          name: 'lab',
          kind: 'venv',
          python: '3.11',
          packages: [{ name: 'pandas', version: '2.2.3', requested: true }],
        },
      ],
    },
    par: 1,
    hint: 'pip install pandas==2.2.3',
    solution: ['pip install pandas==2.2.3'],
  },
  {
    id: 'deps-02',
    series: 'pip-deps',
    name: 'requirements.txt',
    instructions:
      'Write the pins your teammate needs into requirements.txt, then install with `-r`.\n\n' +
      'Target pins:\n' +
      '  requests==2.32.3\n' +
      '  rich==13.9.4\n\n' +
      'Use: `pip install requests==2.32.3 rich==13.9.4` then `pip freeze > requirements.txt`\n' +
      '     (or install then freeze — freeze must list those two pins)',
    start: {
      envs: [{ name: 'app', kind: 'venv', python: '3.12' }],
      activeEnv: 'app',
    },
    goal: {
      envs: [
        {
          name: 'app',
          kind: 'venv',
          python: '3.12',
          packages: [
            { name: 'requests', version: '2.32.3', requested: true },
            { name: 'rich', version: '13.9.4', requested: true },
          ],
        },
      ],
      files: {
        requirementsTxt: ['requests==2.32.3', 'rich==13.9.4'],
      },
    },
    par: 2,
    hint: 'pip install requests==2.32.3 rich==13.9.4  ·  pip freeze  (writes requirements.txt)',
    solution: [
      'pip install requests==2.32.3 rich==13.9.4',
      'pip freeze',
    ],
  },
  {
    id: 'deps-03',
    series: 'pip-deps',
    name: 'Conflict drill',
    instructions:
      'Old requests 2.25.1 needs urllib3<1.27 and idna<3.\n' +
      'Try installing the old stack first, then the new one — understand conflicts.\n\n' +
      'Goal: end with requests==2.25.1 installed (legacy stack).',
    start: {
      envs: [{ name: 'legacy', kind: 'venv', python: '3.9' }],
      activeEnv: 'legacy',
    },
    goal: {
      envs: [
        {
          name: 'legacy',
          kind: 'venv',
          python: '3.9',
          packages: [{ name: 'requests', version: '2.25.1', requested: true }],
        },
      ],
    },
    par: 1,
    hint: 'pip install requests==2.25.1',
    solution: ['pip install requests==2.25.1'],
  },
  {
    id: 'deps-04',
    series: 'pip-deps',
    name: 'Freeze fidelity',
    instructions:
      'Install numpy and pytest, then freeze the env to requirements.txt.\n' +
      'The freeze must pin every installed package, not just the two you asked for.',
    start: {
      envs: [{ name: 'ci', kind: 'venv', python: '3.12' }],
      activeEnv: 'ci',
    },
    goal: {
      envs: [
        {
          name: 'ci',
          kind: 'venv',
          python: '3.12',
          packages: [
            { name: 'numpy', version: '2.1.3', requested: true },
            { name: 'pytest', version: '8.3.3', requested: true },
          ],
        },
      ],
      files: {
        requirementsTxt: [
          'numpy==2.1.3',
          'pytest==8.3.3',
          'iniconfig==2.0.0',
          'packaging==24.1',
          'pluggy==1.5.0',
        ],
      },
    },
    par: 2,
    hint: 'pip install numpy pytest  ·  pip freeze',
    solution: ['pip install numpy pytest', 'pip freeze'],
  },

  // ─── conda ────────────────────────────────────────────────────
  {
    id: 'conda-01',
    series: 'conda',
    name: 'Create a conda env',
    instructions:
      'Conda manages environments *and* packages — including non-Python libs.\n\n' +
      'Create env `geo` with Python 3.11:\n' +
      '  conda create -n geo python=3.11',
    start: { envs: [], activeEnv: null },
    goal: {
      envs: [{ name: 'geo', kind: 'conda', python: '3.11', packages: [] }],
      activeEnv: 'geo',
    },
    par: 1,
    hint: 'conda create -n geo python=3.11',
    solution: ['conda create -n geo python=3.11'],
  },
  {
    id: 'conda-02',
    series: 'conda',
    name: 'Non-Python stack',
    instructions:
      'Install GDAL — a classic conda-only package. pip cannot install it.\n\n' +
      'Active env: `geo`\n' +
      '  conda install gdal',
    start: {
      envs: [{ name: 'geo', kind: 'conda', python: '3.11' }],
      activeEnv: 'geo',
    },
    goal: {
      envs: [
        {
          name: 'geo',
          kind: 'conda',
          python: '3.11',
          packages: [{ name: 'gdal', version: '3.8.5', requested: true }],
        },
      ],
    },
    par: 1,
    hint: 'conda install gdal  (try pip install gdal first — it should refuse)',
    solution: ['conda install gdal'],
  },
  {
    id: 'conda-03',
    series: 'conda',
    name: 'Export environment.yml',
    instructions:
      'Share your env with the team. Export it to environment.yml.\n\n' +
      '  conda env export\n\n' +
      'This writes environment.yml and marks the env locked.',
    start: {
      envs: [
        {
          name: 'geo',
          kind: 'conda',
          python: '3.11',
          packages: [
            { name: 'gdal', version: '3.8.5', requested: true },
            { name: 'libgdal', version: '3.8.5', requested: false },
            { name: 'libstdcxx-ng', version: '14.1.0', requested: false },
          ],
        },
      ],
      activeEnv: 'geo',
    },
    goal: {
      envs: [
        {
          name: 'geo',
          kind: 'conda',
          python: '3.11',
          packages: [{ name: 'gdal', version: '3.8.5', requested: true }],
          locked: true,
        },
      ],
      files: {
        environmentYml: {
          name: 'geo',
          dependencies: ['gdal=3.8.5'],
        },
      },
    },
    par: 1,
    hint: 'conda env export',
    solution: ['conda env export'],
  },
  {
    id: 'conda-04',
    series: 'conda',
    name: 'Rebuild from yml',
    instructions:
      'A teammate sent you environment.yml. Recreate their env.\n\n' +
      '  conda env create -f environment.yml\n\n' +
      'Then activate the new env.',
    start: {
      envs: [],
      activeEnv: null,
      files: {
        environmentYml: {
          name: 'lab',
          dependencies: ['python=3.12', 'flask=3.0.3', 'rich=13.9.4'],
        },
      },
    },
    goal: {
      envs: [
        {
          name: 'lab',
          kind: 'conda',
          python: '3.12',
          packages: [
            { name: 'flask', version: '3.0.3', requested: true },
            { name: 'rich', version: '13.9.4', requested: true },
          ],
        },
      ],
      activeEnv: 'lab',
    },
    par: 1,
    hint: 'conda env create -f environment.yml',
    solution: ['conda env create -f environment.yml'],
  },

  // ─── uv ───────────────────────────────────────────────────────
  {
    id: 'uv-01',
    series: 'uv',
    name: 'uv venv',
    instructions:
      'uv is the fast modern toolkit. Start with a virtualenv:\n\n' +
      '  uv venv\n\n' +
      'This creates `.venv` (uv kind) and activates it in the simulator.',
    start: { envs: [], activeEnv: null },
    goal: {
      envs: [{ name: '.venv', kind: 'uv', python: '3.12', packages: [] }],
      activeEnv: '.venv',
    },
    par: 1,
    hint: 'uv venv',
    solution: ['uv venv'],
  },
  {
    id: 'uv-02',
    series: 'uv',
    name: 'uv pip install',
    instructions:
      'Without a project, treat uv as a blazing pip:\n\n' +
      '  uv pip install requests',
    start: {
      envs: [{ name: '.venv', kind: 'uv', python: '3.12' }],
      activeEnv: '.venv',
    },
    goal: {
      envs: [
        {
          name: '.venv',
          kind: 'uv',
          python: '3.12',
          packages: [{ name: 'requests', version: '2.32.3', requested: true }],
        },
      ],
    },
    par: 1,
    hint: 'uv pip install requests',
    solution: ['uv pip install requests'],
  },
  {
    id: 'uv-03',
    series: 'uv',
    name: 'Project + uv add',
    instructions:
      'Project mode is where uv shines. Bootstrap and add a dependency:\n\n' +
      '  uv init\n' +
      '  uv add flask\n\n' +
      'Watch pyproject.toml and uv.lock appear.',
    start: { envs: [], activeEnv: null },
    goal: {
      envs: [
        {
          name: '.venv',
          kind: 'uv',
          python: '3.12',
          packages: [{ name: 'flask', version: '3.0.3', requested: true }],
          locked: true,
        },
      ],
      files: {
        pyprojectToml: { name: 'project', dependencies: ['flask'] },
        uvLock: { packages: [{ name: 'flask', version: '3.0.3' }] },
      },
    },
    par: 2,
    hint: 'uv init  ·  uv add flask',
    solution: ['uv init', 'uv add flask'],
  },
  {
    id: 'uv-04',
    series: 'uv',
    name: 'lock & sync',
    instructions:
      'Separate resolution from install:\n\n' +
      '1. `uv lock` — resolve and write uv.lock\n' +
      '2. `uv sync` — install exactly what is locked\n\n' +
      'Both must run. Goal checks the lock file and locked state.',
    start: {
      envs: [],
      activeEnv: null,
      files: {
        pyprojectToml: {
          name: 'app',
          dependencies: ['requests', 'rich'],
        },
      },
    },
    goal: {
      envs: [
        {
          name: '.venv',
          kind: 'uv',
          python: '3.12',
          packages: [
            { name: 'requests', version: '2.32.3', requested: true },
            { name: 'rich', version: '13.9.4', requested: true },
          ],
          locked: true,
        },
      ],
      files: {
        pyprojectToml: {
          name: 'app',
          dependencies: ['requests', 'rich'],
        },
        uvLock: {
          packages: [
            { name: 'requests', version: '2.32.3' },
            { name: 'rich', version: '13.9.4' },
          ],
        },
      },
    },
    par: 2,
    hint: 'uv lock  ·  uv sync',
    solution: ['uv lock', 'uv sync'],
  },

  // ─── cross-tool ───────────────────────────────────────────────
  {
    id: 'x-01',
    series: 'cross-tool',
    name: 'Choose the tool',
    instructions:
      'You need GDAL (conda-only) *and* a locked Python app stack.\n\n' +
      'Plan:\n' +
      '1. conda env `geo` with gdal\n' +
      '2. separate uv project with requests locked\n\n' +
      'Finish with both envs present and the uv project locked.',
    start: { envs: [], activeEnv: null },
    goal: {
      envs: [
        {
          name: 'geo',
          kind: 'conda',
          python: '3.11',
          packages: [{ name: 'gdal', version: '3.8.5', requested: true }],
        },
        {
          name: '.venv',
          kind: 'uv',
          python: '3.12',
          packages: [{ name: 'requests', version: '2.32.3', requested: true }],
          locked: true,
        },
      ],
      files: {
        pyprojectToml: { name: 'project', dependencies: ['requests'] },
        uvLock: { packages: [{ name: 'requests', version: '2.32.3' }] },
      },
    },
    par: 4,
    hint:
      'conda create -n geo python=3.11  ·  conda install gdal\n' +
      'uv add requests',
    solution: [
      'conda create -n geo python=3.11',
      'conda install gdal',
      'uv add requests',
    ],
  },
  {
    id: 'x-02',
    series: 'cross-tool',
    name: 'freeze vs lock',
    instructions:
      'Same packages, two philosophies.\n\n' +
      'A) pip freeze → requirements.txt (export of what you have)\n' +
      'B) uv lock → uv.lock (resolver output, installable via sync)\n\n' +
      'Do both on the same stack: requests + rich.',
    start: {
      envs: [{ name: 'app', kind: 'venv', python: '3.12' }],
      activeEnv: 'app',
    },
    goal: {
      envs: [
        {
          name: 'app',
          kind: 'venv',
          python: '3.12',
          packages: [
            { name: 'requests', version: '2.32.3', requested: true },
            { name: 'rich', version: '13.9.4', requested: true },
          ],
        },
      ],
      files: {
        requirementsTxt: ['requests==2.32.3', 'rich==13.9.4'],
      },
      asserts: [
        (s) => Array.isArray(s.files.requirementsTxt) && s.files.requirementsTxt.length >= 2,
      ],
    },
    par: 2,
    hint: 'pip install requests rich  ·  pip freeze',
    solution: ['pip install requests==2.32.3 rich==13.9.4', 'pip freeze'],
  },
];

export const SERIES: Array<{ id: LevelDefinition['series']; title: string; blurb: string }> = [
  {
    id: 'pip-basics',
    title: 'pip basics',
    blurb: 'venv, install, pin, uninstall',
  },
  {
    id: 'pip-deps',
    title: 'pip deps',
    blurb: 'transitive trees, freeze, conflicts',
  },
  {
    id: 'conda',
    title: 'conda',
    blurb: 'envs, non-Python stacks, environment.yml',
  },
  {
    id: 'uv',
    title: 'uv',
    blurb: 'venv, project mode, lock & sync',
  },
  {
    id: 'cross-tool',
    title: 'cross-tool',
    blurb: 'when to pick which; freeze vs lock',
  },
];

export function getLevel(id: string): LevelDefinition | undefined {
  return LEVELS.find((l) => l.id === id);
}

export function levelsBySeries(series: LevelDefinition['series']): LevelDefinition[] {
  return LEVELS.filter((l) => l.series === series);
}
