/**
 * Level series for LearnPkgM — pip, conda, uv, and cross-tool challenges.
 *
 * Each level defines a start state and a goal blob compared by core/compare.
 */

import type { LevelDefinition } from '../core/types';
import { simulatedHash } from '../core/hashes';

export const LEVELS: LevelDefinition[] = [
  // ─── pip basics ───────────────────────────────────────────────
  {
    id: 'pip-01',
    series: 'pip-basics',
    difficulty: 1,
    name: 'Hello, venv',
    instructions:
      'Python alone is not enough — install into an isolated environment.\n\n' +
      '1. Create a virtualenv named `.venv`\n' +
      '2. Activate it with the real command for your OS — Linux/macOS: `source .venv/bin/activate` · Windows cmd: `.venv\\Scripts\\activate` · PowerShell: `.\\.venv\\Scripts\\Activate.ps1`\n\n' +
      'Commands: `python -m venv .venv` then `source .venv/bin/activate` (the simulator also accepts the short `activate .venv`)',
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
    hint: 'python -m venv .venv  ·  source .venv/bin/activate',
    solution: ['python -m venv .venv', 'source .venv/bin/activate'],
  },
  {
    id: 'pip-02',
    series: 'pip-basics',
    difficulty: 1,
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
    difficulty: 2,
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
    difficulty: 2,
    name: 'Uninstall — and the orphan truth',
    instructions:
      '`pip uninstall rich` removes rich — and NOTHING else. Its dependencies stay behind as orphans.\n\n' +
      'That is real pip behavior, and it is why old envs rot: after a year of installs, half of site-packages belong to nobody.\n\n' +
      '1. Uninstall `rich`\n' +
      '2. Do NOT clean the orphans — watch the goal checklist fill\n\n' +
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
          packages: [
            { name: 'rich', absent: true },
            { name: 'click', version: '8.1.7', requested: true },
            // Orphans stay: real pip leaves transitive deps behind.
            { name: 'markdown-it-py', version: '3.0.0' },
            { name: 'mdurl', version: '0.1.2' },
            { name: 'pygments', version: '2.18.0' },
          ],
        },
      ],
    },
    par: 1,
    hint: 'pip uninstall rich',
    solution: ['pip uninstall rich'],
  },
  {
    id: 'pip-05',
    series: 'pip-basics',
    difficulty: 2,
    name: 'Read the metadata',
    instructions:
      'Your team lead asks: what does flask actually pull in, and is the env self-consistent?\n\n' +
      '1. `pip show flask` — Requires / Required-by tell the story\n' +
      '2. Verify against the dependency DAG in the viz\n' +
      '3. `pip check` — confirm nothing is broken\n\n' +
      'The goal verifies you actually ran both commands (the engine remembers your command history).',
    start: {
      envs: [
        {
          name: '.venv',
          kind: 'venv',
          python: '3.12',
          packages: [
            { name: 'flask', version: '3.0.3', requested: true },
            { name: 'blinker', version: '1.8.2', requested: false },
            { name: 'click', version: '8.1.7', requested: false },
            { name: 'itsdangerous', version: '2.2.0', requested: false },
            { name: 'jinja2', version: '3.1.4', requested: false },
            { name: 'markupsafe', version: '2.1.5', requested: false },
            { name: 'werkzeug', version: '3.0.4', requested: false },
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
          packages: [{ name: 'flask', version: '3.0.3', requested: true }],
        },
      ],
      asserts: [
        (s) =>
          s.history.some(
            (h) => h.trim().toLowerCase().replace(/\s+/g, ' ') === 'pip show flask',
          ),
        (s) => s.history.some((h) => h.trim().toLowerCase().replace(/\s+/g, ' ') === 'pip check'),
      ],
    },
    par: 2,
    hint: 'pip show flask  ·  pip check',
    solution: ['pip show flask', 'pip check'],
  },
  {
    id: 'pip-06',
    series: 'pip-basics',
    difficulty: 3,
    name: 'Switch envs',
    instructions:
      '`prod` runs requests 2.31.0 — hands off. The new feature goes into `dev`.\n\n' +
      '1. Activate `dev` (`source dev/bin/activate` — Windows: `dev\\Scripts\\activate`)\n' +
      '2. Install `rich==13.9.4` there\n\n' +
      'Installing into the wrong env is the classic day-one mistake — the goal checks BOTH envs.',
    start: {
      envs: [
        { name: 'dev', kind: 'venv', python: '3.12' },
        {
          name: 'prod',
          kind: 'venv',
          python: '3.12',
          packages: [{ name: 'requests', version: '2.31.0', requested: true }],
        },
      ],
      activeEnv: 'prod',
    },
    goal: {
      envs: [
        {
          name: 'dev',
          kind: 'venv',
          python: '3.12',
          packages: [{ name: 'rich', version: '13.9.4', requested: true }],
        },
        {
          name: 'prod',
          kind: 'venv',
          python: '3.12',
          packages: [
            { name: 'requests', version: '2.31.0', requested: true },
            { name: 'rich', absent: true },
          ],
        },
      ],
      activeEnv: 'dev',
    },
    par: 2,
    hint: 'source dev/bin/activate  ·  pip install rich==13.9.4',
    solution: ['source dev/bin/activate', 'pip install rich==13.9.4'],
  },
  {
    id: 'pip-08',
    series: 'pip-basics',
    difficulty: 3,
    name: 'The mirror',
    instructions:
      "From some networks PyPI is slow or unreachable — teams point pip at a mirror:\n\n" +
      '  pip install -i https://mirror.example.com/simple requests\n\n' +
      'The `-i` flag (or `pip config set global.index-url`) redirects EVERY download to the given index. ' +
      'The simulator echoes the index it "used" — in real life the mirror must carry the same packages.\n\n' +
      'Install requests through the mirror.',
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
          packages: [{ name: 'requests', version: '2.32.3', requested: true }],
        },
      ],
      asserts: [
        (s) => s.history.some((h) => h.includes('mirror.example.com')),
      ],
    },
    par: 1,
    hint: 'pip install -i https://mirror.example.com/simple requests',
    solution: ['pip install -i https://mirror.example.com/simple requests'],
  },
  {
    id: 'pip-09',
    series: 'pip-basics',
    difficulty: 3,
    name: 'Upkeep',
    instructions:
      "Envs age. Two maintenance commands keep them honest:\n\n" +
      '1. `pip list --outdated` — what has newer versions in the index\n' +
      '2. `python -m pip install -U pip` — upgrade pip itself (the installer is a package too)\n\n' +
      'The goal checks both ran. Upkeep is a habit, not a crisis: run it monthly, not at 3 a.m. during an incident.',
    start: {
      envs: [
        {
          name: '.venv',
          kind: 'venv',
          python: '3.12',
          packages: [
            { name: 'requests', version: '2.31.0', requested: true },
            { name: 'certifi', version: '2023.11.17' },
            { name: 'charset-normalizer', version: '3.3.2' },
            { name: 'idna', version: '3.7' },
            { name: 'urllib3', version: '2.0.7' },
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
          packages: [{ name: 'requests', version: '2.31.0', requested: true }],
        },
      ],
      asserts: [
        (s) => s.history.some((h) => /pip list --outdated/.test(h)),
        (s) => s.history.some((h) => /python -m pip install -U pip/i.test(h)),
      ],
    },
    par: 2,
    hint: 'pip list --outdated  ·  python -m pip install -U pip',
    solution: ['pip list --outdated', 'python -m pip install -U pip'],
  },
  {
    id: 'pip-10',
    series: 'pip-basics',
    difficulty: 2,
    name: 'Which env am I in?',
    instructions:
      "The classic day-one bug: installing into the wrong interpreter. Before every install, know where you are:\n\n" +
      '  python -c "import sys; print(sys.executable)"\n\n' +
      'The simulator answers with the executable of the ACTIVE env. (Real-world equivalents: `which python` ' +
      'on Linux/macOS, `where python` on Windows.)\n\n' +
      'Run the check once so the goal can see it.',
    start: {
      envs: [
        { name: 'dev', kind: 'venv', python: '3.12' },
        { name: 'prod', kind: 'venv', python: '3.12' },
      ],
      activeEnv: 'dev',
    },
    goal: {
      envs: [
        { name: 'dev', kind: 'venv', python: '3.12', packages: [] },
        { name: 'prod', kind: 'venv', python: '3.12', packages: [] },
      ],
      activeEnv: 'dev',
      asserts: [
        (s) => s.history.some((h) => h.includes('sys.executable')),
      ],
    },
    par: 1,
    hint: 'python -c "import sys; print(sys.executable)"',
    solution: ['python -c "import sys; print(sys.executable)"'],
  },
  {
    id: 'pip-11',
    series: 'pip-basics',
    difficulty: 3,
    name: 'Seeing the system',
    instructions:
      'Some tools need packages that live in the SYSTEM python (distro tools, ' +
      'Jupyter kernels):\n\n' +
      '  python -m venv .venv --system-site-packages\n\n' +
      'The venv can then see system-installed packages through PATH — the escape ' +
      'hatch when isolation is too much. Prefer plain venvs; reach for this when ' +
      'you know why.\n\n' +
      '1. Create the venv with the flag\n' +
      '2. Activate it\n\n' +
      'The goal checks the flag is recorded on the env.',
    start: { envs: [], activeEnv: null },
    goal: {
      envs: [
        { name: '.venv', kind: 'venv', python: '3.12', systemSite: true, packages: [] },
      ],
      activeEnv: '.venv',
    },
    par: 2,
    hint: 'python -m venv .venv --system-site-packages  ·  source .venv/bin/activate',
    solution: [
      'python -m venv .venv --system-site-packages',
      'source .venv/bin/activate',
    ],
  },

  // ─── pip deps ─────────────────────────────────────────────────
  {
    id: 'deps-01',
    series: 'pip-deps',
    difficulty: 2,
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
    difficulty: 2,
    name: 'requirements.txt in and out',
    instructions:
      'Your teammate handed you a requirements.txt with the target pins:\n' +
      '  requests==2.32.3\n' +
      '  rich==13.9.4\n\n' +
      '1. Install from THEIR file: `pip install -r requirements.txt`\n' +
      '2. Write YOUR OWN requirements.txt: `pip freeze`\n\n' +
      'freeze must list those two pins (plus everything they pulled in).',
    start: {
      envs: [{ name: 'app', kind: 'venv', python: '3.12' }],
      activeEnv: 'app',
      files: {
        // The teammate's file — pip install -r reads it.
        requirementsIn: ['requests==2.32.3', 'rich==13.9.4'],
      },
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
    hint: 'pip install -r requirements.txt  ·  pip freeze  (writes requirements.txt)',
    solution: [
      'pip install -r requirements.txt',
      'pip freeze',
    ],
  },
  {
    id: 'deps-03',
    series: 'pip-deps',
    difficulty: 3,
    name: 'Legacy stack',
    instructions:
      'Legacy projects pin old stacks. Install `requests==2.25.1` and watch the resolver pull its OLD dependency era:\n' +
      'urllib3 <1.27, idna <3, and chardet instead of charset-normalizer.\n\n' +
      'Same package name, completely different tree — the DAG below shows why "it works on my machine" happens.\n\n' +
      '(A real conflict drill comes in the deps series proper — this level is about reading the tree.)',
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
          packages: [
            { name: 'requests', version: '2.25.1', requested: true },
            { name: 'urllib3', version: '1.26.18' },
            { name: 'idna', version: '2.10' },
            { name: 'chardet', version: '4.0.0' },
            { name: 'certifi' },
          ],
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
    difficulty: 3,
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
  {
    id: 'deps-05',
    series: 'pip-deps',
    difficulty: 3,
    name: 'Range specifiers',
    instructions:
      'A pin says "exactly this". A range says "this era".\n\n' +
      'Install the newest flask in [2.0, 3.0):\n' +
      '  pip install "flask>=2.0,<3.0"\n\n' +
      'In a real shell you must quote ranges (`>`/`<` are shell redirection). The resolver picks 2.3.3 — the newest version inside BOTH bounds.',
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
          packages: [{ name: 'flask', version: '2.3.3', requested: true }],
        },
      ],
    },
    par: 1,
    hint: 'pip install "flask>=2.0,<3.0"',
    solution: ['pip install "flask>=2.0,<3.0"'],
  },
  {
    id: 'deps-06',
    series: 'pip-deps',
    difficulty: 4,
    name: 'Conflict drill',
    instructions:
      "flask 3.0.3 is installed. A teammate's legacy requirements.txt pins `jinja2==2.11.3`.\n\n" +
      '1. Try it: `pip install jinja2==2.11.3` — read the error. It names flask and the exact constraint blocking you.\n' +
      '2. Install a jinja2 compatible with the INSTALLED flask — no pin needed; let the resolver pick inside the constraints.\n\n' +
      'Conflicts are the lesson: the error message is the documentation.',
    start: {
      envs: [
        {
          name: 'web',
          kind: 'venv',
          python: '3.12',
          packages: [{ name: 'flask', version: '3.0.3', requested: true }],
        },
      ],
      activeEnv: 'web',
    },
    goal: {
      envs: [
        {
          name: 'web',
          kind: 'venv',
          python: '3.12',
          packages: [
            { name: 'flask', version: '3.0.3', requested: true },
            { name: 'jinja2', version: '3.1.4' },
          ],
        },
      ],
    },
    par: 2,
    hint: 'pip install jinja2==2.11.3  (watch it fail)  ·  pip install jinja2',
    solution: ['pip install jinja2==2.11.3', 'pip install jinja2'],
  },
  {
    id: 'deps-07',
    series: 'pip-deps',
    difficulty: 4,
    name: 'Diagnose and fix',
    instructions:
      "Someone hand-downgraded jinja2 under flask 3.0.3. The env is broken but nothing crashes yet — silent rot.\n\n" +
      '1. `pip check` — reports the broken requirement in pip\'s own words\n' +
      '2. Repair it: install the jinja2 flask actually requires\n' +
      '3. `pip check` again — it must come back clean\n\n' +
      'The goal verifies the fixed state AND that you ran pip check twice.',
    start: {
      envs: [
        {
          name: 'shop',
          kind: 'venv',
          python: '3.12',
          packages: [
            { name: 'flask', version: '3.0.3', requested: true },
            { name: 'jinja2', version: '3.0.3', requested: true },
          ],
        },
      ],
      activeEnv: 'shop',
    },
    goal: {
      envs: [
        {
          name: 'shop',
          kind: 'venv',
          python: '3.12',
          packages: [
            { name: 'flask', version: '3.0.3', requested: true },
            { name: 'jinja2', version: '3.1.4' },
          ],
        },
      ],
      asserts: [
        (s) =>
          s.history.filter((h) => h.trim().toLowerCase().replace(/\s+/g, ' ') === 'pip check')
            .length >= 2,
      ],
    },
    par: 3,
    hint: 'pip check  ·  pip install jinja2==3.1.4  ·  pip check',
    solution: ['pip check', 'pip install jinja2==3.1.4', 'pip check'],
  },
  {
    id: 'deps-08',
    series: 'pip-deps',
    difficulty: 3,
    name: 'The upgrade dance',
    instructions:
      "The env runs requests 2.31.0 — it works, but the team standard is the newest.\n\n" +
      '1. `pip install --upgrade requests` (or `-U`) — re-resolves under the SAME constraints and replaces in place\n' +
      '2. Watch the version chip change; the transitive deps follow the resolver\n\n' +
      'Upgrade is not uninstall+install: the resolver keeps the transaction atomic and respects the constraints the installed stack imposes.',
    start: {
      envs: [
        {
          name: 'app',
          kind: 'venv',
          python: '3.12',
          packages: [
            { name: 'requests', version: '2.31.0', requested: true },
            { name: 'certifi', version: '2023.11.17' },
            { name: 'charset-normalizer', version: '3.3.2' },
            { name: 'idna', version: '3.7' },
            { name: 'urllib3', version: '2.0.7' },
          ],
        },
      ],
      activeEnv: 'app',
    },
    goal: {
      envs: [
        {
          name: 'app',
          kind: 'venv',
          python: '3.12',
          packages: [{ name: 'requests', version: '2.32.3', requested: true }],
        },
      ],
    },
    par: 1,
    hint: 'pip install --upgrade requests',
    solution: ['pip install --upgrade requests'],
  },
  {
    id: 'deps-09',
    series: 'pip-deps',
    difficulty: 3,
    name: 'Compatible releases',
    instructions:
      'A pin says "exactly this". A range says "any of these". PEP 440 has a third form:\n\n' +
      '  pip install "flask~=2.3"\n\n' +
      '`~=2.3` means ">=2.3, <3.0" — any 2.3-era release, never a new minor. The resolver picks 2.3.3, the newest version that fits.\n\n' +
      'Compatible releases are the middle ground between over-pinning and open ranges.',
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
          packages: [{ name: 'flask', version: '2.3.3', requested: true }],
        },
      ],
    },
    par: 1,
    hint: 'pip install "flask~=2.3"',
    solution: ['pip install "flask~=2.3"'],
  },
  {
    id: 'deps-10',
    series: 'pip-deps',
    difficulty: 3,
    name: 'The downgrade drill',
    instructions:
      "A hotfix needs the OLD requests 2.31.0 — the new 2.32.3 broke something downstream.\n\n" +
      '  pip install requests==2.31.0\n\n' +
      'Downgrade is the same mechanism as upgrade: an explicit spec re-resolves the package in place. ' +
      'No uninstall needed — the resolver replaces what is there. (This is also why bare `pip install requests` ' +
      'never changes versions: the fidelity gate.)',
    start: {
      envs: [
        {
          name: 'hotfix',
          kind: 'venv',
          python: '3.12',
          packages: [
            { name: 'requests', version: '2.32.3', requested: true },
            { name: 'certifi', version: '2024.8.30' },
            { name: 'charset-normalizer', version: '3.4.0' },
            { name: 'idna', version: '3.10' },
            { name: 'urllib3', version: '2.2.3' },
          ],
        },
      ],
      activeEnv: 'hotfix',
    },
    goal: {
      envs: [
        {
          name: 'hotfix',
          kind: 'venv',
          python: '3.12',
          packages: [{ name: 'requests', version: '2.31.0', requested: true }],
        },
      ],
    },
    par: 1,
    hint: 'pip install requests==2.31.0',
    solution: ['pip install requests==2.31.0'],
  },
  {
    id: 'deps-11',
    series: 'pip-deps',
    difficulty: 4,
    name: 'When the resolver gives up',
    instructions:
      "A teammate pinned werkzeug 2.3.8. Try it with flask:\n\n" +
      '  pip install flask werkzeug==2.3.8\n\n' +
      'The error names BOTH constraints: flask (newest) needs werkzeug>=3.0.0; the pin says ==2.3.8.\n\n' +
      'Real pip backtracks and finds flask 2.3.3 (needs werkzeug>=2.3.7 — 2.3.8 fits). This simulator\'s ' +
      'resolver is greedy and gives up instead — so YOU backtrack: read the conflict, find the flask ' +
      'version compatible with the pin, and install it explicitly.',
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
            { name: 'flask', version: '2.3.3', requested: true },
            { name: 'werkzeug', version: '2.3.8', requested: true },
          ],
        },
      ],
    },
    par: 2,
    hint: 'pip install flask werkzeug==2.3.8  (watch it fail)  ·  pip install flask==2.3.3 werkzeug==2.3.8',
    solution: [
      'pip install flask werkzeug==2.3.8',
      'pip install flask==2.3.3 werkzeug==2.3.8',
    ],
  },

  // ─── conda ────────────────────────────────────────────────────
  {
    id: 'conda-01',
    series: 'conda',
    difficulty: 1,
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
    difficulty: 2,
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
    difficulty: 3,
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
    difficulty: 3,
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
  {
    id: 'conda-05',
    series: 'conda',
    difficulty: 2,
    name: 'Remove from conda',
    instructions:
      'The geo project is done — remove gdal from the env.\n\n' +
      '  conda remove gdal\n\n' +
      "Note: like pip, this simulator removes only what you name — libgdal stays as an orphan. (Real conda's solver often prunes now-unneeded deps; the habit of checking `conda list` afterwards is what matters.)",
    start: {
      envs: [
        {
          name: 'geo',
          kind: 'conda',
          python: '3.11',
          packages: [
            { name: 'gdal', version: '3.8.5', requested: true },
            { name: 'libgdal', version: '3.8.5', requested: false },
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
          packages: [
            { name: 'gdal', absent: true },
            { name: 'libgdal', version: '3.8.5' },
          ],
        },
      ],
    },
    par: 1,
    hint: 'conda remove gdal',
    solution: ['conda remove gdal'],
  },
  {
    id: 'conda-06',
    series: 'conda',
    difficulty: 4,
    name: 'Mixing pip inside conda',
    instructions:
      'GDAL comes from conda-forge, but the app also needs pandas. pip CAN install into a conda env:\n' +
      '  pip install pandas==2.2.3\n\n' +
      "It works — but pip-installed packages are invisible to conda's solver. Rule of thumb: conda-forge first; pip only for what conda-forge lacks.",
    start: {
      envs: [
        {
          name: 'geo',
          kind: 'conda',
          python: '3.11',
          packages: [
            { name: 'gdal', version: '3.8.5', requested: true },
            { name: 'libgdal', version: '3.8.5', requested: false },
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
          packages: [
            { name: 'gdal', version: '3.8.5', requested: true },
            { name: 'pandas', version: '2.2.3', requested: true },
          ],
        },
      ],
    },
    par: 1,
    hint: 'pip install pandas==2.2.3',
    solution: ['pip install pandas==2.2.3'],
  },
  {
    id: 'conda-07',
    series: 'conda',
    difficulty: 2,
    name: 'Inventory and cleanup',
    instructions:
      'Before touching anything, look: what envs exist and what is inside the active one?\n\n' +
      '1. `conda env list` — the env inventory\n' +
      '2. `conda list` — packages in the active env\n' +
      '3. Remove the abandoned `scratch` env: `conda env remove -n scratch`\n\n' +
      'The goal checks you inspected AND removed the right env (and kept `geo` alive).',
    start: {
      envs: [
        {
          name: 'geo',
          kind: 'conda',
          python: '3.11',
          packages: [{ name: 'gdal', version: '3.8.5', requested: true }],
        },
        { name: 'scratch', kind: 'conda', python: '3.12', packages: [] },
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
        },
      ],
      activeEnv: 'geo',
      strictCleanup: true,
      asserts: [
        (s) =>
          s.history.some(
            (h) => h.trim().toLowerCase().replace(/\s+/g, ' ') === 'conda env list',
          ),
        (s) =>
          s.history.some((h) => h.trim().toLowerCase().replace(/\s+/g, ' ') === 'conda list'),
      ],
    },
    par: 3,
    hint: 'conda env list  ·  conda list  ·  conda env remove -n scratch',
    solution: ['conda env list', 'conda list', 'conda env remove -n scratch'],
  },
  {
    id: 'conda-08',
    series: 'conda',
    difficulty: 3,
    name: 'Channels',
    instructions:
      'Conda packages come from channels. `defaults` (Anaconda) is the default; ' +
      'conda-forge is the community channel — newer packages, faster updates.\n\n' +
      '1. `conda create -n geo python=3.11`\n' +
      '2. `conda install -c conda-forge gdal` — pin the channel explicitly (or `conda-forge::gdal`)\n\n' +
      'The goal checks gdal AND its recorded channel. Real conda tracks channels ' +
      'per package with full repodata; the simulator records one channel per ' +
      'command (disclosed).',
    start: { envs: [], activeEnv: null },
    goal: {
      envs: [
        {
          name: 'geo',
          kind: 'conda',
          python: '3.11',
          packages: [
            { name: 'gdal', version: '3.8.5', requested: true, channel: 'conda-forge' },
          ],
        },
      ],
      activeEnv: 'geo',
    },
    par: 2,
    hint: 'conda create -n geo python=3.11  ·  conda install -c conda-forge gdal',
    solution: [
      'conda create -n geo python=3.11',
      'conda install -c conda-forge gdal',
    ],
  },

  // ─── uv ───────────────────────────────────────────────────────
  {
    id: 'uv-01',
    series: 'uv',
    difficulty: 1,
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
    difficulty: 1,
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
    difficulty: 3,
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
    difficulty: 3,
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
  {
    id: 'uv-05',
    series: 'uv',
    difficulty: 3,
    name: 'uv remove',
    instructions:
      'The product dropped rich. In uv project mode:\n' +
      '  uv remove rich\n\n' +
      'uv updates pyproject.toml, uninstalls the package, and INVALIDATES uv.lock (it disappears — the next `uv lock` or `uv sync` regenerates it). Watch the ledger.',
    start: {
      envs: [
        {
          name: '.venv',
          kind: 'uv',
          python: '3.12',
          packages: [
            { name: 'requests', version: '2.32.3', requested: true },
            { name: 'rich', version: '13.9.4', requested: true },
          ],
        },
      ],
      activeEnv: '.venv',
      files: {
        pyprojectToml: { name: 'app', dependencies: ['requests', 'rich'] },
        uvLock: {
          packages: [
            { name: 'requests', version: '2.32.3' },
            { name: 'rich', version: '13.9.4' },
          ],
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
            { name: 'rich', absent: true },
          ],
        },
      ],
      files: {
        pyprojectToml: { dependencies: ['requests'] },
      },
    },
    par: 1,
    hint: 'uv remove rich',
    solution: ['uv remove rich'],
  },
  {
    id: 'uv-06',
    series: 'uv',
    difficulty: 4,
    name: 'The stale lock',
    instructions:
      "uv.lock is a SNAPSHOT, not a live link. This env was installed from last month's lock — requests 2.31.0, rich 13.7.1.\n\n" +
      '1. `uv lock` — re-resolve pyproject.toml and refresh uv.lock\n' +
      '2. `uv sync` — install EXACTLY the refreshed lock\n\n' +
      'After `uv lock` alone the env is still stale: the lock changed, but nothing was reinstalled. Sync is the install half of the pair.',
    start: {
      envs: [
        {
          name: '.venv',
          kind: 'uv',
          python: '3.12',
          packages: [
            { name: 'requests', version: '2.31.0', requested: true },
            { name: 'rich', version: '13.7.1', requested: true },
          ],
        },
      ],
      activeEnv: '.venv',
      files: {
        pyprojectToml: { name: 'app', dependencies: ['requests', 'rich'] },
        uvLock: {
          packages: [
            { name: 'requests', version: '2.31.0' },
            { name: 'rich', version: '13.7.1' },
          ],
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
    },
    par: 2,
    hint: 'uv lock  ·  uv sync',
    solution: ['uv lock', 'uv sync'],
  },
  {
    id: 'uv-07',
    series: 'uv',
    difficulty: 2,
    name: 'uv run',
    instructions:
      'uv run executes a command inside the environment — no activation dance:\n\n' +
      '1. Install pytest into the uv env\n' +
      '2. `uv run pytest` — runs in the env, not the system python\n\n' +
      'The goal checks pytest is installed AND that you ran it through uv (the engine remembers your commands).',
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
          packages: [{ name: 'pytest', version: '8.3.3', requested: true }],
        },
      ],
      asserts: [
        (s) =>
          s.history.some(
            (h) => h.trim().toLowerCase().replace(/\s+/g, ' ') === 'uv run pytest',
          ),
      ],
    },
    par: 2,
    hint: 'uv pip install pytest  ·  uv run pytest',
    solution: ['uv pip install pytest', 'uv run pytest'],
  },
  {
    id: 'uv-08',
    series: 'uv',
    difficulty: 3,
    name: 'uv pip freeze',
    instructions:
      "uv speaks pip's language: `uv pip freeze` lists the env as pins and — like pip freeze — writes requirements.txt.\n\n" +
      '1. Install requests and rich into the uv env\n' +
      '2. `uv pip freeze` → requirements.txt in the ledger\n\n' +
      'Same artifact as `pip freeze`, different tool — the file is portable either way.',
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
    hint: 'uv pip install requests rich  ·  uv pip freeze',
    solution: ['uv pip install requests rich', 'uv pip freeze'],
  },
  {
    id: 'uv-11',
    series: 'uv',
    difficulty: 4,
    name: 'Prune the orphans',
    instructions:
      "This uv env drifted: requests 2.31.0 is stale, and rich plus its deps are leftovers from an " +
      "experiment that never shipped. The lock says: requests only.\n\n" +
      '  uv sync\n\n' +
      'uv sync makes the env EXACTLY match uv.lock: it upgrades what is stale and REMOVES what is not ' +
      'in the lock — the orphan cleanup pip never gave you. (adv-06 taught the other answer: rebuild ' +
      'from the artifact. Prune is faster; rebuild is cleaner.)',
    start: {
      envs: [
        {
          name: '.venv',
          kind: 'uv',
          python: '3.12',
          packages: [
            { name: 'requests', version: '2.31.0', requested: true },
            { name: 'rich', version: '13.9.4', requested: true },
            { name: 'markdown-it-py', version: '3.0.0' },
            { name: 'pygments', version: '2.18.0' },
          ],
        },
      ],
      activeEnv: '.venv',
      files: {
        pyprojectToml: { name: 'app', dependencies: ['requests'] },
        uvLock: {
          packages: [
            { name: 'requests', version: '2.32.3' },
            { name: 'certifi', version: '2024.8.30' },
            { name: 'charset-normalizer', version: '3.4.0' },
            { name: 'idna', version: '3.10' },
            { name: 'urllib3', version: '2.2.3' },
          ],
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
            { name: 'rich', absent: true },
            { name: 'pygments', absent: true },
          ],
          locked: true,
        },
      ],
    },
    par: 1,
    hint: 'uv sync',
    solution: ['uv sync'],
  },
  {
    id: 'uv-12',
    series: 'uv',
    difficulty: 4,
    name: 'The 3.9 server',
    instructions:
      'pyproject.toml declares `requires-python = ">=3.10"`, but the server\'s .venv runs 3.9.\n\n' +
      '1. Try `uv sync` — read the error: uv refuses interpreters below requires-python.\n' +
      '2. Fix: `uv sync --python 3.11` — uv fetches a managed CPython 3.11 and proceeds.\n\n' +
      'requires-python is a contract with your users: the error is the contract enforcing itself.',
    start: {
      envs: [{ name: '.venv', kind: 'uv', python: '3.9' }],
      activeEnv: '.venv',
      files: {
        pyprojectToml: {
          name: 'modern-app',
          dependencies: ['requests'],
          requiresPython: '>=3.10',
        },
        uvLock: {
          packages: [
            { name: 'requests', version: '2.32.3' },
            { name: 'certifi', version: '2024.8.30' },
            { name: 'charset-normalizer', version: '3.4.0' },
            { name: 'idna', version: '3.10' },
            { name: 'urllib3', version: '2.2.3' },
          ],
        },
      },
    },
    goal: {
      envs: [
        {
          name: '.venv',
          kind: 'uv',
          python: '3.11',
          packages: [{ name: 'requests', version: '2.32.3', requested: true }],
        },
      ],
      asserts: [
        (s) => s.history.some((h) => h.trim() === 'uv sync'),
      ],
    },
    par: 2,
    hint: 'uv sync  (watch it fail)  ·  uv sync --python 3.11',
    solution: ['uv sync', 'uv sync --python 3.11'],
  },
  {
    id: 'uv-13',
    series: 'uv',
    difficulty: 4,
    name: 'The CI idiom',
    instructions:
      'A CI job must not re-resolve: install exactly what the lock says.\n\n' +
      'This lock is from an older era (requests 2.31.0). Three sync modes:\n' +
      '- `uv sync` — auto re-locks when stale (convenient, but CI drifts)\n' +
      '- `uv sync --frozen` — never touch the lock; install exactly what is written\n' +
      '- `uv sync --locked` — refuse when the lock is stale (fail loudly)\n\n' +
      'CI wants --frozen (or --locked with a fresh lock). Install this lock frozen.',
    start: {
      envs: [],
      activeEnv: null,
      files: {
        pyprojectToml: { name: 'ci-app', dependencies: ['requests'] },
        uvLock: {
          packages: [
            { name: 'requests', version: '2.31.0' },
            { name: 'certifi', version: '2023.11.17' },
            { name: 'charset-normalizer', version: '3.3.2' },
            { name: 'idna', version: '3.7' },
            { name: 'urllib3', version: '2.0.7' },
          ],
        },
      },
    },
    goal: {
      envs: [
        {
          name: '.venv',
          kind: 'uv',
          python: '3.12',
          packages: [{ name: 'requests', version: '2.31.0', requested: true }],
        },
      ],
      asserts: [
        (s) => s.history.some((h) => h.includes('uv sync --frozen')),
      ],
    },
    par: 1,
    hint: 'uv sync --frozen',
    solution: ['uv sync --frozen'],
  },
  {
    id: 'uv-14',
    series: 'uv',
    difficulty: 3,
    name: 'Dev deps stay out of prod',
    instructions:
      'This env was synced WITH dev dependencies — pytest and its deps are in there. ' +
      'Production should not carry them:\n\n' +
      '  uv sync --no-dev\n\n' +
      'uv sync --no-dev installs the runtime graph and PRUNES the dev packages that are ' +
      'not part of it. Same exact-sync guarantee, smaller set.',
    start: {
      envs: [
        {
          name: '.venv',
          kind: 'uv',
          python: '3.12',
          packages: [
            { name: 'requests', version: '2.32.3', requested: true },
            { name: 'pytest', version: '8.3.3', requested: true },
            { name: 'iniconfig', version: '2.0.0' },
            { name: 'packaging', version: '24.1' },
            { name: 'pluggy', version: '1.5.0' },
          ],
        },
      ],
      activeEnv: '.venv',
      files: {
        pyprojectToml: {
          name: 'app',
          dependencies: ['requests'],
          devDependencies: ['pytest'],
        },
        uvLock: {
          packages: [
            { name: 'requests', version: '2.32.3' },
            { name: 'certifi', version: '2024.8.30' },
            { name: 'charset-normalizer', version: '3.4.0' },
            { name: 'idna', version: '3.10' },
            { name: 'urllib3', version: '2.2.3' },
            { name: 'pytest', version: '8.3.3' },
            { name: 'iniconfig', version: '2.0.0' },
            { name: 'packaging', version: '24.1' },
            { name: 'pluggy', version: '1.5.0' },
          ],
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
            { name: 'pytest', absent: true },
            { name: 'pluggy', absent: true },
          ],
        },
      ],
    },
    par: 1,
    hint: 'uv sync --no-dev',
    solution: ['uv sync --no-dev'],
  },
  {
    id: 'uv-15',
    series: 'uv',
    difficulty: 3,
    name: 'The interpreter shelf',
    instructions:
      'uv manages Python versions itself. The shelf:\n\n' +
      '1. `uv python list` — what managed CPython builds are available\n' +
      '2. `uv python install 3.11` — prefetch a specific interpreter\n' +
      '3. `uv venv --python 3.11` — create the env on it\n\n' +
      'Real uv auto-downloads missing interpreters on demand — the explicit ' +
      'commands give you control (and CI reproducibility).',
    start: { envs: [], activeEnv: null },
    goal: {
      envs: [{ name: '.venv', kind: 'uv', python: '3.11', packages: [] }],
      activeEnv: '.venv',
      asserts: [
        (s) => s.history.some((h) => h.trim() === 'uv python install 3.11'),
      ],
    },
    par: 3,
    hint: 'uv python list  ·  uv python install 3.11  ·  uv venv --python 3.11',
    solution: [
      'uv python list',
      'uv python install 3.11',
      'uv venv --python 3.11',
    ],
  },
  {
    id: 'p-01',
    series: 'poetry',
    difficulty: 1,
    name: 'poetry new',
    instructions:
      'Poetry starts projects differently — the tool owns the project file:\n\n' +
      '  poetry new myapp\n\n' +
      'The ledger shows pyproject.toml appear (the simulator writes it into the project root ' +
      'instead of a subdirectory — disclosed). Next: poetry add.',
    start: { envs: [], activeEnv: null },
    goal: {
      envs: [],
      files: {
        pyprojectToml: { name: 'myapp', dependencies: [] },
      },
    },
    par: 1,
    hint: 'poetry new myapp',
    solution: ['poetry new myapp'],
  },
  {
    id: 'p-02',
    series: 'poetry',
    difficulty: 2,
    name: 'poetry add',
    instructions:
      'Add the first dependency — poetry records it in pyproject.toml, installs it into .venv, ' +
      'and writes poetry.lock:\n\n' +
      '  poetry add flask\n\n' +
      'All three artifacts appear in the ledger.',
    start: {
      envs: [],
      activeEnv: null,
      files: {
        pyprojectToml: { name: 'myapp', dependencies: [] },
      },
    },
    goal: {
      envs: [
        {
          name: '.venv',
          kind: 'venv',
          python: '3.12',
          packages: [{ name: 'flask', version: '3.0.3', requested: true }],
        },
      ],
      activeEnv: '.venv',
      files: {
        pyprojectToml: { dependencies: ['flask'] },
        poetryLock: { packages: [{ name: 'flask', version: '3.0.3' }] },
      },
    },
    par: 1,
    hint: 'poetry add flask',
    solution: ['poetry add flask'],
  },
  {
    id: 'p-03',
    series: 'poetry',
    difficulty: 3,
    name: 'Refresh the lock',
    instructions:
      'poetry.lock is a SNAPSHOT. This env was installed from last month\'s lock (requests 2.31.0, ' +
      'rich 13.7.1).\n\n' +
      '  poetry lock\n\n' +
      'Re-resolves and rewrites the artifact — same lesson as uv lock: the lock changed, but nothing ' +
      'was reinstalled yet.',
    start: {
      envs: [
        {
          name: '.venv',
          kind: 'venv',
          python: '3.12',
          packages: [
            { name: 'requests', version: '2.31.0', requested: true },
            { name: 'rich', version: '13.7.1', requested: true },
          ],
        },
      ],
      activeEnv: '.venv',
      files: {
        pyprojectToml: { name: 'shop', dependencies: ['requests', 'rich'] },
        poetryLock: {
          packages: [
            { name: 'requests', version: '2.31.0' },
            { name: 'rich', version: '13.7.1' },
          ],
        },
      },
    },
    goal: {
      envs: [],
      files: {
        poetryLock: {
          packages: [
            { name: 'requests', version: '2.32.3' },
            { name: 'rich', version: '13.9.4' },
          ],
        },
      },
    },
    par: 1,
    hint: 'poetry lock',
    solution: ['poetry lock'],
  },
  {
    id: 'p-04',
    series: 'poetry',
    difficulty: 3,
    name: 'poetry install',
    instructions:
      'An empty machine, a complete lock. poetry install creates .venv and installs EXACTLY the ' +
      'locked set — not the newest versions on PyPI, the locked ones:\n\n' +
      '  poetry install',
    start: {
      envs: [],
      activeEnv: null,
      files: {
        pyprojectToml: { name: 'shop', dependencies: ['requests', 'rich'] },
        poetryLock: {
          packages: [
            { name: 'requests', version: '2.31.0' },
            { name: 'certifi', version: '2023.11.17' },
            { name: 'charset-normalizer', version: '3.3.2' },
            { name: 'idna', version: '3.7' },
            { name: 'urllib3', version: '2.0.7' },
            { name: 'rich', version: '13.7.1' },
            { name: 'markdown-it-py', version: '2.2.0' },
            { name: 'pygments', version: '2.17.2' },
          ],
        },
      },
    },
    goal: {
      envs: [
        {
          name: '.venv',
          kind: 'venv',
          python: '3.12',
          packages: [
            { name: 'requests', version: '2.31.0', requested: true },
            { name: 'rich', version: '13.7.1', requested: true },
          ],
        },
      ],
      activeEnv: '.venv',
    },
    par: 1,
    hint: 'poetry install',
    solution: ['poetry install'],
  },
  {
    id: 'p-05',
    series: 'poetry',
    difficulty: 2,
    name: 'poetry remove',
    instructions:
      'The product dropped rich:\n\n' +
      '  poetry remove rich\n\n' +
      'poetry drops it from pyproject.toml, uninstalls it from the env, and INVALIDATES poetry.lock ' +
      '(it regenerates on the next lock/install) — the same lesson as uv remove.',
    start: {
      envs: [
        {
          name: '.venv',
          kind: 'venv',
          python: '3.12',
          packages: [
            { name: 'requests', version: '2.32.3', requested: true },
            { name: 'rich', version: '13.9.4', requested: true },
            { name: 'markdown-it-py', version: '3.0.0' },
            { name: 'pygments', version: '2.18.0' },
          ],
        },
      ],
      activeEnv: '.venv',
      files: {
        pyprojectToml: { name: 'shop', dependencies: ['requests', 'rich'] },
        poetryLock: {
          packages: [
            { name: 'requests', version: '2.32.3' },
            { name: 'rich', version: '13.9.4' },
          ],
        },
      },
    },
    goal: {
      envs: [
        {
          name: '.venv',
          kind: 'venv',
          python: '3.12',
          packages: [
            { name: 'requests', version: '2.32.3', requested: true },
            { name: 'rich', absent: true },
          ],
        },
      ],
      files: {
        pyprojectToml: { dependencies: ['requests'] },
      },
    },
    par: 1,
    hint: 'poetry remove rich',
    solution: ['poetry remove rich'],
  },
  {
    id: 'p-06',
    series: 'poetry',
    difficulty: 3,
    name: 'poetry show',
    instructions:
      'Inspect with poetry\'s own eyes:\n\n' +
      '1. `poetry show` — the table of packages in the env\n' +
      '2. `poetry show --tree` — the dependency tree\n\n' +
      'The goal checks both ran (the engine remembers your commands).',
    start: {
      envs: [
        {
          name: '.venv',
          kind: 'venv',
          python: '3.12',
          packages: [
            { name: 'flask', version: '3.0.3', requested: true },
            { name: 'blinker', version: '1.8.2' },
            { name: 'click', version: '8.1.7' },
            { name: 'itsdangerous', version: '2.2.0' },
            { name: 'jinja2', version: '3.1.4' },
            { name: 'markupsafe', version: '2.1.5' },
            { name: 'werkzeug', version: '3.0.4' },
          ],
        },
      ],
      activeEnv: '.venv',
      files: {
        pyprojectToml: { name: 'myapp', dependencies: ['flask'] },
      },
    },
    goal: {
      envs: [
        {
          name: '.venv',
          kind: 'venv',
          python: '3.12',
          packages: [{ name: 'flask', version: '3.0.3', requested: true }],
        },
      ],
      asserts: [
        (s) =>
          s.history.some(
            (h) => h.trim().toLowerCase().replace(/\s+/g, ' ') === 'poetry show',
          ),
        (s) =>
          s.history.some(
            (h) => h.trim().toLowerCase().replace(/\s+/g, ' ') === 'poetry show --tree',
          ),
      ],
    },
    par: 2,
    hint: 'poetry show  ·  poetry show --tree',
    solution: ['poetry show', 'poetry show --tree'],
  },

  // ─── cross-tool ───────────────────────────────────────────────
  {
    id: 'x-01',
    series: 'cross-tool',
    difficulty: 4,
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
    par: 3,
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
    difficulty: 4,
    name: 'freeze vs lock',
    instructions:
      'Same stack (requests + rich), two philosophies.\n\n' +
      'A) pip world: install + `pip freeze` → requirements.txt — an EXPORT of what you have.\n' +
      'B) uv world: `uv init` + `uv add requests rich` → pyproject.toml + uv.lock — a resolver OUTPUT you can replay anywhere with `uv sync`.\n\n' +
      'Do both, then compare the two files in the ledger: freeze lists flat pins; uv.lock carries the full resolved graph.',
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
        requirementsTxt: ['requests==2.32.3', 'rich==13.9.4'],
        pyprojectToml: { dependencies: ['requests', 'rich'] },
        uvLock: {
          packages: [
            { name: 'requests', version: '2.32.3' },
            { name: 'rich', version: '13.9.4' },
          ],
        },
      },
    },
    par: 4,
    hint:
      'pip install requests==2.32.3 rich==13.9.4  ·  pip freeze\n' +
      'uv init  ·  uv add requests rich',
    solution: [
      'pip install requests==2.32.3 rich==13.9.4',
      'pip freeze',
      'uv init',
      'uv add requests rich',
    ],
  },
  {
    id: 'x-03',
    series: 'cross-tool',
    difficulty: 5,
    name: 'poetry.lock vs freeze',
    instructions:
      'One stack, two artifact philosophies:\n\n' +
      '1. poetry world: `poetry add requests` → poetry.lock — resolver output carrying the full ' +
      'resolved graph\n' +
      '2. pip world: `pip freeze` in the same env → requirements.txt — flat pins\n\n' +
      'Do both, then compare the two files in the ledger: the lock carries the resolved graph; ' +
      'freeze lists only what is installed.',
    start: {
      envs: [],
      activeEnv: null,
      files: {
        pyprojectToml: { name: 'shop', dependencies: [] },
      },
    },
    goal: {
      envs: [
        {
          name: '.venv',
          kind: 'venv',
          python: '3.12',
          packages: [{ name: 'requests', version: '2.32.3', requested: true }],
        },
      ],
      files: {
        poetryLock: { packages: [{ name: 'requests', version: '2.32.3' }] },
        requirementsTxt: ['requests==2.32.3'],
      },
    },
    par: 2,
    hint: 'poetry add requests  ·  pip freeze',
    solution: ['poetry add requests', 'pip freeze'],
  },
  {
    id: 'x-04',
    series: 'cross-tool',
    difficulty: 5,
    name: 'Migrate the legacy project',
    instructions:
      'The team handed you a legacy requirements.txt. Migrate it to a uv project — artifact-first:\n\n' +
      '1. `uv init` — start the project (pyproject.toml)\n' +
      '2. `uv add requests==2.32.3 rich==13.9.4` — carry the PINS over; uv writes pyproject + ' +
      'uv.lock and installs\n\n' +
      'The goal checks the new artifacts AND the synced env. From now on, CI runs `uv sync` — ' +
      'not pip install -r.',
    start: {
      envs: [],
      activeEnv: null,
      files: {
        requirementsIn: ['requests==2.32.3', 'rich==13.9.4'],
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
        pyprojectToml: { dependencies: ['requests==2.32.3', 'rich==13.9.4'] },
        uvLock: {
          packages: [
            { name: 'requests', version: '2.32.3' },
            { name: 'rich', version: '13.9.4' },
          ],
        },
      },
    },
    par: 2,
    hint: 'uv init  ·  uv add requests==2.32.3 rich==13.9.4',
    solution: ['uv init', 'uv add requests==2.32.3 rich==13.9.4'],
  },
  {
    id: 'x-05',
    series: 'cross-tool',
    difficulty: 5,
    name: 'Migrate the legacy project — poetry path',
    instructions:
      'x-04 migrated a legacy requirements.txt with uv. The same destination with poetry:\n\n' +
      '1. `poetry new legacy-shop` — start the project\n' +
      '2. `poetry add requests==2.32.3 rich==13.9.4` — carry the pins; poetry writes ' +
      'pyproject + poetry.lock and installs\n\n' +
      'Compare with x-04: same artifacts conceptually, different tool. The goal checks ' +
      'the poetry artifacts AND the synced env.',
    start: {
      envs: [],
      activeEnv: null,
      files: {
        requirementsIn: ['requests==2.32.3', 'rich==13.9.4'],
      },
    },
    goal: {
      envs: [
        {
          name: '.venv',
          kind: 'venv',
          python: '3.12',
          packages: [
            { name: 'requests', version: '2.32.3', requested: true },
            { name: 'rich', version: '13.9.4', requested: true },
          ],
        },
      ],
      files: {
        pyprojectToml: { dependencies: ['requests==2.32.3', 'rich==13.9.4'] },
        poetryLock: {
          packages: [
            { name: 'requests', version: '2.32.3' },
            { name: 'rich', version: '13.9.4' },
          ],
        },
      },
    },
    par: 2,
    hint: 'poetry new legacy-shop  ·  poetry add requests==2.32.3 rich==13.9.4',
    solution: ['poetry new legacy-shop', 'poetry add requests==2.32.3 rich==13.9.4'],
  },

  // ─── advanced ─────────────────────────────────────────────────
  {
    id: 'adv-01',
    series: 'advanced',
    difficulty: 4,
    name: 'Extras',
    instructions:
      'Optional dependency groups are declared by the package author (PEP 508).\n' +
      '`requests[socks]` installs requests PLUS SOCKS proxy support (PySocks):\n\n' +
      '  pip install "requests[socks]"\n\n' +
      'The goal checks PySocks arrived as a dependency of requests — quote the bracket in a real shell.',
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
            { name: 'pysocks', version: '1.7.1' },
          ],
        },
      ],
    },
    par: 1,
    hint: 'pip install "requests[socks]"',
    solution: ['pip install "requests[socks]"'],
  },
  {
    id: 'adv-02',
    series: 'advanced',
    difficulty: 4,
    name: 'Editable installs',
    instructions:
      "You're developing a library (see pyproject.toml in the ledger). `pip install -e .` installs YOUR project in editable mode:\n\n" +
      '  pip install -e .\n\n' +
      'Source changes take effect without reinstalling — and the project\'s dependencies get installed too. This is how local development works.',
    start: {
      envs: [{ name: '.venv', kind: 'venv', python: '3.12' }],
      activeEnv: '.venv',
      files: {
        pyprojectToml: { name: 'mylib', dependencies: ['rich'] },
      },
    },
    goal: {
      envs: [
        {
          name: '.venv',
          kind: 'venv',
          python: '3.12',
          packages: [
            { name: 'mylib', version: '0.1.0', requested: true },
            { name: 'rich', version: '13.9.4' },
          ],
        },
      ],
    },
    par: 1,
    hint: 'pip install -e .',
    solution: ['pip install -e .'],
  },
  {
    id: 'adv-03',
    series: 'advanced',
    difficulty: 5,
    name: 'Constraints files',
    instructions:
      'A constraints file sets the CEILING of a dependency without installing anything itself.\n\n' +
      '  pip install -c constraints.txt rich\n\n' +
      'constraints.txt says `rich<13.0` → the newest rich below 13 (12.6.0) is installed, with its legacy commonmark dependency. Constraints ≠ requirements: only what rich pulls in gets installed.',
    start: {
      envs: [{ name: '.venv', kind: 'venv', python: '3.12' }],
      activeEnv: '.venv',
      files: {
        constraintsTxt: ['rich<13.0'],
      },
    },
    goal: {
      envs: [
        {
          name: '.venv',
          kind: 'venv',
          python: '3.12',
          packages: [
            { name: 'rich', version: '12.6.0', requested: true },
            { name: 'commonmark', version: '0.9.1' },
          ],
        },
      ],
    },
    par: 1,
    hint: 'pip install -c constraints.txt rich',
    solution: ['pip install -c constraints.txt rich'],
  },
  {
    id: 'adv-04',
    series: 'advanced',
    difficulty: 4,
    name: 'pipx: isolated CLI tools',
    instructions:
      'CLI tools should not pollute your project envs. pipx gives each tool its OWN venv:\n\n' +
      '  pipx install rich\n\n' +
      'The tool lands in an isolated env (`tool-rich`) — your project environments stay clean. The goal allows no extra envs (strictCleanup).',
    start: { envs: [], activeEnv: null },
    goal: {
      envs: [
        {
          name: 'tool-rich',
          kind: 'venv',
          python: '3.12',
          packages: [{ name: 'rich', version: '13.9.4', requested: true }],
        },
      ],
      strictCleanup: true,
    },
    par: 1,
    hint: 'pipx install rich',
    solution: ['pipx install rich'],
  },
  {
    id: 'adv-05',
    series: 'advanced',
    difficulty: 3,
    name: 'Python versions',
    instructions:
      'Modern toolchains manage Python versions too:\n\n' +
      '  uv venv --python 3.11\n\n' +
      'creates a uv env pinned to CPython 3.11 (uv can even fetch missing interpreters with `uv python install 3.11`; pyenv does the same for plain venvs). The goal checks the env\'s Python version.',
    start: { envs: [], activeEnv: null },
    goal: {
      envs: [{ name: '.venv', kind: 'uv', python: '3.11', packages: [] }],
      activeEnv: '.venv',
    },
    par: 1,
    hint: 'uv venv --python 3.11',
    solution: ['uv venv --python 3.11'],
  },
  {
    id: 'adv-06',
    series: 'advanced',
    difficulty: 5,
    name: 'Reproducibility capstone',
    instructions:
      "Your dev env drifted: requests 2.31.0 + rich 13.7.1 — nobody remembers why. The server must run EXACTLY the teammate's pins (the requirements.txt they sent).\n\n" +
      'Rebuild a clean `prod` env from the artifact ALONE — do NOT touch dev:\n' +
      '1. python -m venv prod\n' +
      '2. activate prod (`source prod/bin/activate` — Windows: `prod\\Scripts\\activate`)\n' +
      '3. pip install -r requirements.txt\n' +
      '4. pip freeze (write prod\'s own requirements.txt)\n\n' +
      'The goal checks prod matches the pins AND dev is untouched. Drift is fixed by rebuilding from the artifact — not by fiddling with the old env.',
    start: {
      envs: [
        {
          name: 'dev',
          kind: 'venv',
          python: '3.12',
          packages: [
            { name: 'requests', version: '2.31.0', requested: true },
            { name: 'rich', version: '13.7.1', requested: true },
          ],
        },
      ],
      activeEnv: 'dev',
      files: {
        requirementsIn: ['requests==2.32.3', 'rich==13.9.4'],
      },
    },
    goal: {
      envs: [
        {
          name: 'dev',
          kind: 'venv',
          python: '3.12',
          packages: [
            { name: 'requests', version: '2.31.0', requested: true },
            { name: 'rich', version: '13.7.1', requested: true },
          ],
        },
        {
          name: 'prod',
          kind: 'venv',
          python: '3.12',
          packages: [
            { name: 'requests', version: '2.32.3', requested: true },
            { name: 'rich', version: '13.9.4', requested: true },
          ],
        },
      ],
      activeEnv: 'prod',
      files: {
        requirementsTxt: ['requests==2.32.3', 'rich==13.9.4'],
      },
    },
    par: 4,
    hint:
      'python -m venv prod  ·  source prod/bin/activate  ·  pip install -r requirements.txt  ·  pip freeze',
    solution: [
      'python -m venv prod',
      'source prod/bin/activate',
      'pip install -r requirements.txt',
      'pip freeze',
    ],
  },
  {
    id: 'adv-07',
    series: 'advanced',
    difficulty: 5,
    name: 'Three ecosystems, one machine',
    instructions:
      'Capstone decision — one machine, three jobs, three tools:\n\n' +
      '1. GDAL (conda-only geospatial) → conda env `geo`\n' +
      '2. Locked Python web stack (requests + rich) → uv project\n' +
      '3. An isolated CLI tool (rich as the demo) → pipx\n\n' +
      'Each tool for its job. The goal checks all three envs of the RIGHT KIND plus the uv project files — and allows no extra envs.',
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
          packages: [
            { name: 'requests', version: '2.32.3', requested: true },
            { name: 'rich', version: '13.9.4', requested: true },
          ],
          locked: true,
        },
        {
          name: 'tool-rich',
          kind: 'venv',
          python: '3.12',
          packages: [{ name: 'rich', version: '13.9.4', requested: true }],
        },
      ],
      files: {
        pyprojectToml: { dependencies: ['requests', 'rich'] },
        uvLock: {
          packages: [
            { name: 'requests', version: '2.32.3' },
            { name: 'rich', version: '13.9.4' },
          ],
        },
      },
      strictCleanup: true,
    },
    par: 4,
    hint:
      'conda create -n geo python=3.11  ·  conda install gdal\n' +
      'uv add requests rich\n' +
      'pipx install rich',
    solution: [
      'conda create -n geo python=3.11',
      'conda install gdal',
      'uv add requests rich',
      'pipx install rich',
    ],
  },
  {
    id: 'adv-08',
    series: 'advanced',
    difficulty: 3,
    name: 'pipx housekeeping',
    instructions:
      'Tools come and go. pipx keeps an inventory:\n\n' +
      '1. `pipx install rich` — isolated tool env\n' +
      '2. `pipx list` — what is installed where\n\n' +
      'The goal checks the isolated env exists AND that you ran the inventory command.',
    start: { envs: [], activeEnv: null },
    goal: {
      envs: [
        {
          name: 'tool-rich',
          kind: 'venv',
          python: '3.12',
          packages: [{ name: 'rich', version: '13.9.4', requested: true }],
        },
      ],
      asserts: [
        (s) =>
          s.history.some(
            (h) => h.trim().toLowerCase().replace(/\s+/g, ' ') === 'pipx list',
          ),
      ],
      strictCleanup: true,
    },
    par: 2,
    hint: 'pipx install rich  ·  pipx list',
    solution: ['pipx install rich', 'pipx list'],
  },
  {
    id: 'adv-10',
    series: 'advanced',
    difficulty: 4,
    name: 'Build your package',
    instructions:
      'pyproject.toml in the ledger describes YOUR library (mylib, needs rich).\n\n' +
      '  pip install .\n\n' +
      'pip builds the project (wheel) and installs it — a regular install, not editable. ' +
      'Source changes need a reinstall. (adv-11 next compares it with -e.)',
    start: {
      envs: [{ name: '.venv', kind: 'venv', python: '3.12' }],
      activeEnv: '.venv',
      files: {
        pyprojectToml: { name: 'mylib', dependencies: ['rich'] },
      },
    },
    goal: {
      envs: [
        {
          name: '.venv',
          kind: 'venv',
          python: '3.12',
          packages: [
            { name: 'mylib', version: '0.1.0', requested: true },
            { name: 'rich', version: '13.9.4' },
          ],
        },
      ],
    },
    par: 1,
    hint: 'pip install .',
    solution: ['pip install .'],
  },
  {
    id: 'adv-11',
    series: 'advanced',
    difficulty: 4,
    name: 'Editable vs regular',
    instructions:
      'Same project, two install modes:\n\n' +
      '1. `pip install .` — regular: a built copy lands in site-packages; edits to source do NOTHING ' +
      'until you reinstall\n' +
      '2. `pip uninstall mylib`\n' +
      '3. `pip install -e .` — editable: a pointer to the source; edits take effect immediately\n\n' +
      'The goal checks the FINAL state is editable (the flag is part of the env now).',
    start: {
      envs: [{ name: '.venv', kind: 'venv', python: '3.12' }],
      activeEnv: '.venv',
      files: {
        pyprojectToml: { name: 'mylib', dependencies: ['rich'] },
      },
    },
    goal: {
      envs: [
        {
          name: '.venv',
          kind: 'venv',
          python: '3.12',
          packages: [{ name: 'mylib', version: '0.1.0', requested: true, editable: true }],
        },
      ],
    },
    par: 3,
    hint: 'pip install .  ·  pip uninstall mylib  ·  pip install -e .',
    solution: ['pip install .', 'pip uninstall mylib', 'pip install -e .'],
  },
  {
    id: 'adv-09',
    series: 'advanced',
    difficulty: 4,
    name: 'pipx vs uv tool',
    instructions:
      'adv-04 taught pipx: CLI tools get isolated venvs. The ecosystem consolidated — uv grew ' +
      'the same idea:\n\n' +
      '  uv tool install rich\n\n' +
      'Same isolation (tool-rich env), one less tool to manage: uv tool/uvx ship with uv. ' +
      'Rule of thumb: already on uv → uv tool; otherwise pipx works fine. The goal checks ' +
      'the isolated env.',
    start: { envs: [], activeEnv: null },
    goal: {
      envs: [
        {
          name: 'tool-rich',
          kind: 'venv',
          python: '3.12',
          packages: [{ name: 'rich', version: '13.9.4', requested: true }],
        },
      ],
      strictCleanup: true,
    },
    par: 1,
    hint: 'uv tool install rich',
    solution: ['uv tool install rich'],
  },

  // ─── security ─────────────────────────────────────────────────
  {
    id: 'sec-01',
    series: 'security',
    difficulty: 4,
    name: 'Hash-verified install',
    instructions:
      'Your security-minded teammate sent a requirements.txt with pinned `--hash` digests.\n' +
      'A hash binds the file to the exact artifact: change one byte of the package and the install must fail.\n\n' +
      '  pip install --require-hashes -r requirements.txt\n\n' +
      'Goal: requests + rich installed, verified. (Simulator note: digests are deterministic stand-ins, not real PyPI hashes.)',
    start: {
      envs: [{ name: '.venv', kind: 'venv', python: '3.12' }],
      activeEnv: '.venv',
      files: {
        requirementsIn: [
          `requests==2.32.3 --hash=${simulatedHash('requests', '2.32.3')}`,
          `rich==13.9.4 --hash=${simulatedHash('rich', '13.9.4')}`,
        ],
      },
    },
    goal: {
      envs: [
        {
          name: '.venv',
          kind: 'venv',
          python: '3.12',
          packages: [
            { name: 'requests', version: '2.32.3', requested: true },
            { name: 'rich', version: '13.9.4', requested: true },
          ],
        },
      ],
    },
    par: 1,
    hint: 'pip install --require-hashes -r requirements.txt',
    solution: ['pip install --require-hashes -r requirements.txt'],
  },
  {
    id: 'sec-02',
    series: 'security',
    difficulty: 4,
    name: 'Tampered hash fails',
    instructions:
      'Same file — but rich\'s digest was swapped in transit. pip must refuse the WHOLE transaction: one bad hash poisons everything.\n\n' +
      '  pip install --require-hashes -r requirements.txt\n\n' +
      'Read the error: it names the package whose hash does not match. Nothing is installed — that atomicity is the feature.',
    start: {
      envs: [{ name: '.venv', kind: 'venv', python: '3.12' }],
      activeEnv: '.venv',
      files: {
        requirementsIn: [
          `requests==2.32.3 --hash=${simulatedHash('requests', '2.32.3')}`,
          `rich==13.9.4 --hash=sha256:${'0'.repeat(64)}`,
        ],
      },
    },
    goal: {
      envs: [
        {
          name: '.venv',
          kind: 'venv',
          python: '3.12',
          packages: [
            { name: 'requests', absent: true },
            { name: 'rich', absent: true },
          ],
        },
      ],
      asserts: [
        (s) =>
          s.history.some(
            (h) =>
              h.trim().toLowerCase().replace(/\s+/g, ' ') ===
              'pip install --require-hashes -r requirements.txt',
          ),
      ],
    },
    par: 1,
    hint: 'pip install --require-hashes -r requirements.txt',
    solution: ['pip install --require-hashes -r requirements.txt'],
  },
  {
    id: 'sec-03',
    series: 'security',
    difficulty: 5,
    name: 'Typosquat',
    instructions:
      'A requirements.txt arrived from an unknown source: `requezts==1.0.0`. Something is off — look at the name VERY closely, then at pip\'s warning.\n\n' +
      '1. Install it and read the WARNING pip prints\n' +
      '2. Fix the env: the teammate meant `requests`\n\n' +
      'The goal checks the real package is in and the impostor is out.',
    start: {
      envs: [{ name: '.venv', kind: 'venv', python: '3.12' }],
      activeEnv: '.venv',
      files: {
        requirementsIn: ['requezts==1.0.0'],
      },
    },
    goal: {
      envs: [
        {
          name: '.venv',
          kind: 'venv',
          python: '3.12',
          packages: [
            { name: 'requests', version: '2.32.3', requested: true },
            { name: 'requezts', absent: true },
          ],
        },
      ],
    },
    par: 3,
    hint: 'pip install requezts==1.0.0  ·  pip uninstall requezts  ·  pip install requests',
    solution: [
      'pip install requezts==1.0.0',
      'pip uninstall requezts',
      'pip install requests',
    ],
  },
  {
    id: 'sec-04',
    series: 'security',
    difficulty: 4,
    name: 'The missing hash',
    instructions:
      "Your teammate's requirements.txt carries a hash on requests... but NOT on rich.\n\n" +
      '  pip install --require-hashes -r requirements.txt\n\n' +
      'pip refuses the WHOLE transaction: in --require-hashes mode every requirement must carry a digest — one silent line defeats the guarantee. Nothing is installed. Fix the file (or the trust model), then retry.',
    start: {
      envs: [{ name: '.venv', kind: 'venv', python: '3.12' }],
      activeEnv: '.venv',
      files: {
        requirementsIn: [
          `requests==2.32.3 --hash=${simulatedHash('requests', '2.32.3')}`,
          'rich==13.9.4',
        ],
      },
    },
    goal: {
      envs: [
        {
          name: '.venv',
          kind: 'venv',
          python: '3.12',
          packages: [
            { name: 'requests', absent: true },
            { name: 'rich', absent: true },
          ],
        },
      ],
      asserts: [
        (s) =>
          s.history.some(
            (h) =>
              h.trim().toLowerCase().replace(/\s+/g, ' ') ===
              'pip install --require-hashes -r requirements.txt',
          ),
      ],
    },
    par: 1,
    hint: 'pip install --require-hashes -r requirements.txt  (read the error)',
    solution: ['pip install --require-hashes -r requirements.txt'],
  },
  {
    id: 'sec-05',
    series: 'security',
    difficulty: 3,
    name: 'What does the index have?',
    instructions:
      'Before pinning, look at the index with your own eyes:\n\n' +
      '1. `pip index versions requests` — every version the index carries\n' +
      '2. Install the newest listed version\n\n' +
      'Two warnings: `pip index` is experimental in real pip (the habit is the lesson), ' +
      'and beware `--extra-index-url` — a malicious package on an extra index can shadow ' +
      'names you never meant to install from it (dependency confusion). The simulator ' +
      'prints a warning when you use it.',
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
          packages: [{ name: 'requests', version: '2.32.3', requested: true }],
        },
      ],
      asserts: [
        (s) =>
          s.history.some(
            (h) => h.trim().toLowerCase().replace(/\s+/g, ' ') === 'pip index versions requests',
          ),
      ],
    },
    par: 2,
    hint: 'pip index versions requests  ·  pip install requests==2.32.3',
    solution: ['pip index versions requests', 'pip install requests==2.32.3'],
  },
  {
    id: 'sec-06',
    series: 'security',
    difficulty: 4,
    name: 'The audit cycle',
    instructions:
      'A CI gate runs pip-audit (advisory database, simulated — real advisories, verified ids):\n\n' +
      '1. `pip-audit` — requests 2.31.0 trips THREE advisories (the gate goes red)\n' +
      '2. Upgrade to the newest version the index has: `pip install requests==2.32.3`\n' +
      '3. `pip-audit` again — read what is left\n\n' +
      "The newest version in this simulator's index (2.32.3) clears CVE-2024-35195, but " +
      'CVE-2024-47081 needs 2.32.4 and CVE-2026-25645 needs 2.33.0 — not in this index yet. ' +
      'The lesson: "latest" is not "patched". Re-audit after every upgrade and track fix availability.',
    start: {
      envs: [
        {
          name: 'ci',
          kind: 'venv',
          python: '3.12',
          packages: [
            { name: 'requests', version: '2.31.0', requested: true },
            { name: 'certifi', version: '2023.11.17' },
            { name: 'charset-normalizer', version: '3.3.2' },
            { name: 'idna', version: '3.7' },
            { name: 'urllib3', version: '2.0.7' },
          ],
        },
      ],
      activeEnv: 'ci',
    },
    goal: {
      envs: [
        {
          name: 'ci',
          kind: 'venv',
          python: '3.12',
          packages: [{ name: 'requests', version: '2.32.3', requested: true }],
        },
      ],
      asserts: [
        (s) => s.history.filter((h) => h.trim().toLowerCase() === 'pip-audit').length >= 2,
      ],
    },
    par: 3,
    hint: 'pip-audit  ·  pip install requests==2.32.3  ·  pip-audit',
    solution: ['pip-audit', 'pip install requests==2.32.3', 'pip-audit'],
  },
  {
    id: 'sec-07',
    series: 'security',
    difficulty: 5,
    name: 'The tampered attestation',
    instructions:
      'Your supply-chain policy requires attestations: every pinned requirement must carry ' +
      'a verified sigstore-style attestation (--require-attestations).\n\n' +
      "The requirements.txt has valid hashes — but rich's attestation record was swapped in transit.\n\n" +
      '  pip install --require-attestations -r requirements.txt\n\n' +
      'pip refuses the WHOLE transaction: one bad attestation poisons everything (same atomicity ' +
      'as hashes). Nothing is installed.',
    start: {
      envs: [{ name: '.venv', kind: 'venv', python: '3.12' }],
      activeEnv: '.venv',
      files: {
        requirementsIn: [
          `requests==2.32.3 --hash=${simulatedHash('requests', '2.32.3')}`,
          `rich==13.9.4 --hash=${simulatedHash('rich', '13.9.4')}`,
        ],
        attestations: [
          { package: 'requests', version: '2.32.3', digest: simulatedHash('requests', '2.32.3') },
          { package: 'rich', version: '13.9.4', digest: `sha256:${'1'.repeat(64)}` },
        ],
      },
    },
    goal: {
      envs: [
        {
          name: '.venv',
          kind: 'venv',
          python: '3.12',
          packages: [
            { name: 'requests', absent: true },
            { name: 'rich', absent: true },
          ],
        },
      ],
      asserts: [
        (s) =>
          s.history.some(
            (h) =>
              h.trim().toLowerCase().replace(/\s+/g, ' ') ===
              'pip install --require-attestations -r requirements.txt',
          ),
      ],
    },
    par: 1,
    hint: 'pip install --require-attestations -r requirements.txt  (read the error)',
    solution: ['pip install --require-attestations -r requirements.txt'],
  },
  {
    id: 'cap-01',
    series: 'capstone',
    difficulty: 5,
    name: 'The fresh machine',
    instructions:
      "Graduation drill 1 — a brand-new CI machine. The team handed you their legacy " +
      'requirements.txt. Build the environment from the artifact alone, then prove it ' +
      'round-trips:\n\n' +
      '1. `python -m venv .venv`\n' +
      '2. Activate it (`source .venv/bin/activate`)\n' +
      '3. `pip install -r requirements.txt`\n' +
      "4. `pip freeze` — write the env's own requirements.txt and compare it with the input\n\n" +
      'The goal checks the built env AND the freeze artifact. No pre-existing state — ' +
      'this is the fresh-machine story end to end.',
    start: {
      envs: [],
      activeEnv: null,
      files: {
        requirementsIn: ['requests==2.32.3', 'rich==13.9.4'],
      },
    },
    goal: {
      envs: [
        {
          name: '.venv',
          kind: 'venv',
          python: '3.12',
          packages: [
            { name: 'requests', version: '2.32.3', requested: true },
            { name: 'rich', version: '13.9.4', requested: true },
          ],
        },
      ],
      activeEnv: '.venv',
      files: {
        requirementsTxt: ['requests==2.32.3', 'rich==13.9.4'],
      },
    },
    par: 4,
    hint: 'python -m venv .venv  ·  source .venv/bin/activate  ·  pip install -r requirements.txt  ·  pip freeze',
    solution: [
      'python -m venv .venv',
      'source .venv/bin/activate',
      'pip install -r requirements.txt',
      'pip freeze',
    ],
  },
  {
    id: 'cap-02',
    series: 'capstone',
    difficulty: 5,
    name: 'One lock, two worlds',
    instructions:
      'Graduation drill 2 — one uv project, two environments to produce from it:\n\n' +
      '1. `uv sync` — the dev machine: everything the lock carries (runtime + dev)\n' +
      '2. `uv sync --no-dev` — the prod machine: runtime only, dev packages pruned\n\n' +
      'Same lock, exact-sync guarantee both times. The goal checks the FINAL state: ' +
      'requests in, pytest out, env locked.',
    start: {
      envs: [],
      activeEnv: null,
      files: {
        pyprojectToml: {
          name: 'shop',
          dependencies: ['requests'],
          devDependencies: ['pytest'],
        },
        uvLock: {
          packages: [
            { name: 'requests', version: '2.32.3' },
            { name: 'certifi', version: '2024.8.30' },
            { name: 'charset-normalizer', version: '3.4.0' },
            { name: 'idna', version: '3.10' },
            { name: 'urllib3', version: '2.2.3' },
            { name: 'pytest', version: '8.3.3' },
            { name: 'iniconfig', version: '2.0.0' },
            { name: 'packaging', version: '24.1' },
            { name: 'pluggy', version: '1.5.0' },
          ],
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
            { name: 'pytest', absent: true },
          ],
        },
      ],
    },
    par: 2,
    hint: 'uv sync  ·  uv sync --no-dev',
    solution: ['uv sync', 'uv sync --no-dev'],
  },
  {
    id: 'cap-03',
    series: 'capstone',
    difficulty: 5,
    name: 'The hardened migration',
    instructions:
      'Graduation drill 3 — the whole story on one machine. The legacy team hands you a ' +
      'requirements.txt; you modernize AND harden:\n\n' +
      '1. `uv init` — start the uv project\n' +
      '2. `uv add requests==2.32.3 rich==13.9.4` — carry the pins; lock + install\n' +
      '3. `uv tool install rich` — the CLI tool gets an isolated env (uv tool, not pipx)\n' +
      '4. `uv sync --locked` — the CI gate: prove the lock is fresh\n\n' +
      'The goal checks the migrated project, the isolated tool, and the CI gate.',
    start: {
      envs: [],
      activeEnv: null,
      files: {
        requirementsIn: ['requests==2.32.3', 'rich==13.9.4'],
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
        {
          name: 'tool-rich',
          kind: 'venv',
          python: '3.12',
          packages: [{ name: 'rich', version: '13.9.4', requested: true }],
        },
      ],
      asserts: [
        (s) => s.history.some((h) => h.trim() === 'uv sync --locked'),
      ],
    },
    par: 4,
    hint: 'uv init  ·  uv add requests==2.32.3 rich==13.9.4  ·  uv tool install rich  ·  uv sync --locked',
    solution: [
      'uv init',
      'uv add requests==2.32.3 rich==13.9.4',
      'uv tool install rich',
      'uv sync --locked',
    ],
  },
];

export const SERIES: Array<{ id: LevelDefinition['series']; title: string; blurb: string }> = [
  {
    id: 'pip-basics',
    title: 'pip basics',
    blurb: 'venv, install, pin, uninstall, introspection, env switching, mirror & upkeep',
  },
  {
    id: 'pip-deps',
    title: 'pip deps',
    blurb: 'transitive trees, freeze, ranges, upgrades, real conflicts, diagnosis',
  },
  {
    id: 'conda',
    title: 'conda',
    blurb: 'envs, non-Python stacks, environment.yml, removal, pip mixing',
  },
  {
    id: 'uv',
    title: 'uv',
    blurb: 'venv, project mode, lock & sync, stale locks, uv tool, dev deps, CI sync, remove',
  },
  {
    id: 'poetry',
    title: 'poetry',
    blurb: 'project files, add/lock/install/remove, dependency tree, lock vs freeze',
  },
  {
    id: 'cross-tool',
    title: 'cross-tool',
    blurb: 'when to pick which; freeze vs lock; migration',
  },
  {
    id: 'advanced',
    title: 'advanced',
    blurb: 'extras, editable installs, constraints, pipx, reproducibility',
  },
  {
    id: 'security',
    title: 'security',
    blurb: 'hashes, tampering, missing hashes, typosquatting',
  },
  {
    id: 'capstone',
    title: 'capstone',
    blurb: 'graduation drills — fresh machine, one lock two worlds, hardened migration',
  },
];

export function getLevel(id: string): LevelDefinition | undefined {
  return LEVELS.find((l) => l.id === id);
}

export function levelsBySeries(series: LevelDefinition['series']): LevelDefinition[] {
  return LEVELS.filter((l) => l.series === series);
}
