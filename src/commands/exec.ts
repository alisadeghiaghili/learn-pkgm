/**
 * Command execution engine for pip / conda / uv / shell meta-commands.
 *
 * Takes a ProjectState + ParsedCommand and returns { state, result }.
 * Meta-commands (undo/levels/...) are handled by the UI layer; this module
 * only mutates packaging state and returns terminal lines.
 */

import type {
  CommandResult,
  Environment,
  ParsedCommand,
  ProjectState,
  SourceTool,
} from '../core/types';
import {
  cloneState,
  findEnv,
  getActiveEnv,
  makeEnv,
  applyResolved,
  listInstalled,
  lockEnv,
  setActiveEnv,
  setFiles,
  uninstallPackage,
} from '../core/state';
import {
  getPackage,
  normalizeName,
  parseRequirement,
  splitSpecs,
  versionSatisfies,
} from '../core/registry';
import { parseHashes, simulatedHash } from '../core/hashes';
import { typosquatWarning } from '../core/typosquat';
import {
  activateHint,
  condaSitePackages,
  getOs,
  systemPythonPath,
  venvPythonPath,
  venvSitePackages,
} from '../core/os';
import { resolve } from '../core/resolver';
import { auditPackage } from '../core/advisories';

export interface ExecOutcome {
  state: ProjectState;
  result: CommandResult;
}

/** Managed-interpreter shelf for `uv python list/install` (Phase 5, simulated). */
const MANAGED_PYTHONS = ['3.13', '3.12', '3.11', '3.10', '3.9'];

function ok(lines: string[] = []): CommandResult {
  return { ok: true, lines };
}

function fail(lines: string[]): CommandResult {
  return { ok: false, lines, error: true };
}

function needActive(): CommandResult {
  // The activation hint follows the OS picker (learn-sql dialect parity):
  // Windows learners see Scripts\activate, macOS/Linux see bin/activate.
  const act = activateHint('.venv', getOs());
  return fail([
    'No active environment.',
    `Create one first:  python -m venv .venv && ${act}`,
    '                or  conda create -n demo python=3.12 && conda activate demo',
    `                or  uv venv && ${act}`,
  ]);
}

/**
 * Simulated site-packages location — real pip prints this in `pip show` and in
 * "Requirement already satisfied" lines. An env is a directory; this makes it
 * visible (Phase 0d). The layout follows the OS picker: Windows envs carry
 * `Lib\site-packages`, unix envs `lib/pythonX.Y/site-packages`.
 */
function sitePackagesPath(state: ProjectState, env: Environment): string {
  const os = getOs();
  if (env.kind === 'conda') {
    return condaSitePackages(env.name, env.python, os);
  }
  return venvSitePackages(state.cwd, env.name, env.python, os);
}

/**
 * Execute one packaging/shell command against project state.
 *
 * Args:
 *   state: current project state (not mutated)
 *   cmd: parsed command
 *
 * Returns:
 *   ExecOutcome with next state and terminal result.
 */
export function execute(state: ProjectState, cmd: ParsedCommand): ExecOutcome {
  const nextBase = cloneState(state);
  nextBase.commandCount += 1;
  // Record the raw line for goal asserts (introspection levels check that
  // e.g. `pip check` / `pip show` were actually run).
  nextBase.history.push(cmd.raw);

  switch (cmd.tool) {
    case 'pip':
      return execPip(nextBase, cmd);
    case 'conda':
      return execConda(nextBase, cmd);
    case 'uv':
      return execUv(nextBase, cmd);
    case 'poetry':
      return execPoetry(nextBase, cmd);
    case 'shell':
      return execShell(nextBase, cmd);
    default:
      return { state: nextBase, result: fail([`Unknown tool: ${cmd.tool}`]) };
  }
}

function execPip(state: ProjectState, cmd: ParsedCommand): ExecOutcome {
  const env = getActiveEnv(state);
  const tool: SourceTool = 'pip';

  switch (cmd.action) {
    case 'install':
    case 'i': {
      if (!env) return { state, result: needActive() };
      // pip install -e . — editable (development-mode) local project
      if (cmd.flags['e'] === true) {
        return installEditable(state);
      }
      // pip install . — regular (non-editable) local project build (Phase 2)
      if (cmd.args.includes('.')) {
        return installLocal(state);
      }
      const reqs = [...cmd.args];
      const rFlag = (cmd.flags['requirement'] ?? cmd.flags['r']) as string | undefined;
      if (typeof rFlag === 'string') {
        // The filename after -r also lands in args (parser keeps non-flag
        // tokens) — it is a file reference, not a requirement.
        const fi = reqs.indexOf(rFlag);
        if (fi >= 0) reqs.splice(fi, 1);
        const lines = state.files.requirementsTxt ?? state.files.requirementsIn;
        if (!lines) {
          return {
            state,
            result: fail([`Could not open requirements file ${rFlag}`]),
          };
        }
        reqs.push(...lines.filter((l) => l && !l.startsWith('#')));
      }
      // pip install -c constraints.txt <pkgs> — ceilings, not roots
      const cFlag = (cmd.flags['constraint'] ?? cmd.flags['c']) as string | undefined;
      let constraints: string[] | undefined;
      if (typeof cFlag === 'string') {
        // Same parser quirk as -r: the filename also lands in args.
        const ci = reqs.indexOf(cFlag);
        if (ci >= 0) reqs.splice(ci, 1);
        const clines = state.files.constraintsTxt;
        if (!clines) {
          return { state, result: fail([`Could not open constraints file ${cFlag}`]) };
        }
        constraints = clines.filter((l) => l && !l.startsWith('#') && !l.startsWith('-'));
      }
      // `-i / --index-url` (Phase 1): the mirror URL rides in args like the -r
      // filename does — splice it out and echo it in the install banner.
      let indexUrl: string | undefined;
      const longI = cmd.flags['index-url'];
      if (typeof longI === 'string') {
        indexUrl = longI;
        const ii = reqs.indexOf(longI);
        if (ii >= 0) reqs.splice(ii, 1);
      } else if (cmd.flags['i'] === true) {
        const ui = reqs.findIndex((r) => /^https?:\/\//i.test(r));
        if (ui >= 0) {
          indexUrl = reqs[ui];
          reqs.splice(ui, 1);
        }
      }
      // `--extra-index-url` (Phase 4): dependency-confusion footgun — splice
      // the URL out of requirements and warn (narrative in sec-05).
      let preamble: string[] = [];
      const extraI = cmd.flags['extra-index-url'];
      if (typeof extraI === 'string') {
        const ei = reqs.indexOf(extraI);
        if (ei >= 0) reqs.splice(ei, 1);
        preamble = [
          'WARNING: --extra-index-url is a dependency-confusion footgun — a malicious',
          'package on the extra index can shadow names you never meant to install from it.',
          'Prefer a single trusted index, or per-requirement indexes. (simulated warning)',
        ];
      }
      // WP-H: strip `--hash=` tokens from requirement lines and verify them.
      const hashCheck: Array<{ req: string; hashes: string[] }> = [];
      for (let i = 0; i < reqs.length; i++) {
        const { req, hashes } = parseHashes(reqs[i]);
        reqs[i] = req;
        if (hashes.length > 0) hashCheck.push({ req, hashes });
      }
      const requireHashes = cmd.flags['require-hashes'] === true;
      if (requireHashes || hashCheck.length > 0) {
        if (requireHashes) {
          for (const r of reqs) {
            const { name } = parseRequirement(r);
            if (!hashCheck.some((h) => normalizeName(parseRequirement(h.req).name) === name)) {
              return {
                state,
                result: fail([
                  'ERROR: In --require-hashes mode, all requirements must have attached hashes, ' +
                    `but ${r} does not.`,
                ]),
              };
            }
          }
        }
        for (const h of hashCheck) {
          const { name, specs } = parseRequirement(h.req);
          const pin = specs.find((s) => s.startsWith('=='));
          if (!pin) continue; // ranges can't be hash-verified against one digest
          const version = pin.slice(2);
          const expected = simulatedHash(name, version);
          if (!h.hashes.includes(expected)) {
            return {
              state,
              result: fail([
                'ERROR: THESE PACKAGES DO NOT MATCH THE HASHES FROM THE REQUIREMENTS FILE.',
                `ERROR: ${name}==${version} — file declares ${h.hashes.join(', ')}`,
                `ERROR: the verified simulator digest is ${expected}`,
                'The file may have been tampered with — nothing was installed.',
              ]),
            };
          }
        }
      }
      // Supply-chain attestations (Phase 4): --require-attestations demands a
      // matching attestation record for every pinned requirement — one bad
      // record poisons the whole transaction (same atomicity as --require-hashes).
      if (cmd.flags['require-attestations'] === true) {
        const attestations = state.files.attestations ?? [];
        for (const r of reqs) {
          const { name, specs } = parseRequirement(r);
          const pin = specs.find((s) => s.startsWith('=='));
          if (!pin) continue;
          const version = pin.slice(2);
          const rec = attestations.find(
            (a) => normalizeName(a.package) === normalizeName(name) && a.version === version,
          );
          if (!rec) {
            return {
              state,
              result: fail([
                `ERROR: no attestation found for ${name}==${version} — refusing to install.`,
                'Supply-chain policy (--require-attestations): every requirement must',
                'carry a verified attestation. Nothing was installed.',
              ]),
            };
          }
          const expected = simulatedHash(name, version);
          if (rec.digest !== expected) {
            return {
              state,
              result: fail([
                `ERROR: the attestation for ${name}==${version} does not match the verified simulator digest.`,
                'The artifact or its attestation may have been tampered with — nothing was installed.',
              ]),
            };
          }
        }
      }
      if (reqs.length === 0) {
        return { state, result: fail(['ERROR: You must give at least one requirement to install']) };
      }
      // Fidelity gate (Phase 0c): real pip NEVER upgrades a bare requirement —
      // `pip install pkg` with pkg installed prints "Requirement already
      // satisfied" and changes nothing. Changing a version requires
      // -U/--upgrade or an explicit spec. See docs/ENGINE-FIDELITY.md.
      const wantUpgrade = cmd.flags['upgrade'] === true || cmd.flags['U'] === true;
      const satisfied: string[] = [];
      if (!wantUpgrade) {
        const remaining: string[] = [];
        for (const r of reqs) {
          const { name, specs } = parseRequirement(r);
          const inst = env.packages[normalizeName(name)];
          if (specs.length === 0 && inst) {
            satisfied.push(
              `Requirement already satisfied: ${name} in ${sitePackagesPath(state, env)} (${inst.version})`,
            );
          } else {
            remaining.push(r);
          }
        }
        reqs.length = 0;
        reqs.push(...remaining);
      }
      if (reqs.length === 0) {
        // Only reachable when every requirement was "already satisfied".
        return {
          state,
          result: ok([
            ...satisfied,
            '(no changes — use -U to upgrade an installed package)',
          ]),
        };
      }
      const out = installInto(state, env, reqs, tool, { constraints, indexUrl, preamble });
      return satisfied.length > 0
        ? { state: out.state, result: { ...out.result, lines: [...satisfied, ...out.result.lines] } }
        : out;
    }
    case 'uninstall':
    case 'remove': {
      if (!env) return { state, result: needActive() };
      if (cmd.args.length === 0) {
        return { state, result: fail(['ERROR: You must give at least one requirement to uninstall']) };
      }
      // Real `pip uninstall` removes only the named package — transitive
      // deps are left behind (orphans are a teaching point, not a bug).
      const removed: string[] = [];
      let s = state;
      for (const name of cmd.args) {
        const out = uninstallPackage(s, name);
        s = out.state;
        removed.push(...out.removed);
      }
      const lines =
        removed.length > 0
          ? removed.map((r) => `Successfully uninstalled ${r}`)
          : ['WARNING: Skipping {p} as it is not installed.'];
      return { state: s, result: ok(lines) };
    }
    case 'list':
    case 'freeze': {
      if (!env) return { state, result: needActive() };
      const pkgs = listInstalled(env);
      // `pip list --outdated` (Phase 1): installed vs newest in the index.
      if (cmd.action === 'list' && cmd.flags['outdated'] === true) {
        const rows: string[] = [];
        for (const p of pkgs) {
          const latest = getPackage(p.name)?.versions[0];
          if (latest && latest !== p.version) {
            rows.push(`${pad(p.name, 10)} ${pad(p.version, 8)} ${pad(latest, 8)} wheel`);
          }
        }
        return {
          state,
          result: ok([
            'Package    Version  Latest  Type',
            '---------- -------  ------  ----',
            ...rows,
          ]),
        };
      }
      if (cmd.action === 'freeze') {
        const lines = pkgs.map((p) => `${p.name}==${p.version}`);
        // Simulator convention: freeze always exports to requirements.txt
        // (equivalent to `pip freeze > requirements.txt`).
        const s = setFiles(state, { requirementsTxt: lines });
        return {
          state: s,
          result: ok([...lines, '# wrote requirements.txt']),
        };
      }
      if (pkgs.length === 0) {
        return {
          state,
          result: ok(['Package    Version', '---------- -------']),
        };
      }
      return {
        state,
        result: ok([
          'Package    Version',
          '---------- -------',
          ...pkgs.map((p) => `${pad(p.name, 10)} ${p.version}`),
        ]),
      };
    }
    case 'show': {
      if (!env) return { state, result: needActive() };
      const name = normalizeName(cmd.args[0] ?? '');
      const p = env.packages[name];
      if (!p) {
        return { state, result: fail([`WARNING: Package(s) not found: ${cmd.args[0]}`]) };
      }
      const reg = getPackage(name);
      return {
        state,
        result: ok([
          `Name: ${reg?.display ?? name}`,
          `Version: ${p.version}`,
          `Summary: ${reg?.blurb ?? ''}`,
          `Location: ${sitePackagesPath(state, env)}`,
          `Requires: ${Object.keys(reg?.deps[p.version] ?? {}).join(', ') || 'none'}`,
          `Required-by: ${p.pulledBy.join(', ') || (p.requested ? '(top-level)' : 'none')}`,
          `Installed-by: ${p.source}`,
        ]),
      };
    }
    case 'check': {
      // Real `pip check`: verify every installed package's dependency
      // constraints are satisfied by what is actually installed.
      if (!env) return { state, result: needActive() };
      const problems: string[] = [];
      for (const p of listInstalled(env)) {
        const reg = getPackage(p.name);
        if (!reg) continue;
        const depMap = reg.deps[p.version] ?? {};
        for (const [depName, spec] of Object.entries(depMap)) {
          const n = normalizeName(depName);
          const dep = env.packages[n];
          if (!dep) {
            problems.push(`${p.name} ${p.version} requires ${n}, but it is not installed.`);
            continue;
          }
          const specs = splitSpecs(spec);
          if (!specs.every((sp) => versionSatisfies(dep.version, sp))) {
            problems.push(
              `${p.name} ${p.version} requires ${n}${spec}, but you have ${n} ${dep.version}.`,
            );
          }
        }
      }
      if (problems.length === 0) {
        return { state, result: ok(['No broken requirements found.']) };
      }
      return {
        state,
        result: fail([...problems, `${problems.length} broken requirement(s) found.`]),
      };
    }
    case 'index': {
      // `pip index versions PKG` (Phase 4) — experimental in real pip; the
      // index-awareness habit is the lesson (sec-05).
      const sub = (cmd.args[0] ?? '').toLowerCase();
      const argName = cmd.args[1] ?? '';
      if (sub !== 'versions' || !argName) {
        return { state, result: fail(['Usage: pip index versions PACKAGE']) };
      }
      const name = normalizeName(argName);
      const reg = getPackage(name);
      if (!reg) {
        return {
          state,
          result: fail([`ERROR: No matching distribution found for ${argName}`]),
        };
      }
      const installed = env?.packages[name]?.version;
      return {
        state,
        result: ok([
          `${reg.display ?? name} (${reg.versions.length} versions)`,
          `Available versions: ${reg.versions.join(', ')}`,
          `  INSTALLED: ${installed ?? 'not installed'}`,
          `  LATEST:    ${reg.versions[0]}`,
        ]),
      };
    }
    case 'help':
      return { state, result: ok(pipHelp()) };
    default:
      return {
        state,
        result: fail([
          `Unknown pip command: ${cmd.action || '(none)'}`,
          'Try: install, uninstall, list, freeze, show, check',
        ]),
      };
  }
}

function execConda(state: ProjectState, cmd: ParsedCommand): ExecOutcome {
  const tool: SourceTool = 'conda';

  switch (cmd.action) {
    case 'create': {
      const name =
        (cmd.flags['name'] as string) ??
        (cmd.flags['n'] as string) ??
        cmd.args.find((a) => !a.includes('=')) ??
        '';
      if (!name) {
        return { state, result: fail(['ERROR: conda create requires -n NAME']) };
      }
      if (findEnv(state, name)) {
        return { state, result: fail([`CondaValueError: prefix already exists: ${name}`]) };
      }
      // python=X.Y among positional args
      let python = '3.12';
      const pkgs: string[] = [];
      for (const a of cmd.args) {
        if (a.startsWith('python=')) {
          python = a.slice('python='.length);
        } else if (a !== name && a !== '-n') {
          pkgs.push(a);
        }
      }
      const pyFlag = cmd.flags['python'] ?? cmd.flags['p'];
      if (typeof pyFlag === 'string' && pyFlag.includes('=')) {
        python = pyFlag.split('=')[1] ?? python;
      } else if (cmd.flags['python'] && typeof cmd.flags['python'] === 'string') {
        const p = cmd.flags['python'] as string;
        if (p.match(/^\d+\.\d+$/)) python = p;
      }

      let env = makeEnv({ name, kind: 'conda', python });
      let s = cloneState(state);
      s.envs.push(env);
      s = setActiveEnv(s, name);

      // install requested packages at create time
      const filterPkgs = pkgs.filter((p) => !p.startsWith('python'));
      if (filterPkgs.length > 0) {
        const inst = installInto(s, env, filterPkgs, tool);
        return {
          state: inst.state,
          result: ok([
            `Collecting package metadata (current_repodata.json): done`,
            `Solving environment: done`,
            ``,
            `## Package Plan ##`,
            `  environment location: ~/miniconda3/envs/${name}`,
            `  added / updated specs:`,
            `    - python=${python}`,
            ...filterPkgs.map((p) => `    - ${p}`),
            ``,
            ...inst.result.lines,
            ``,
            `# To activate this environment, use:`,
            `#     conda activate ${name}`,
          ]),
        };
      }

      return {
        state: s,
        result: ok([
          `Collecting package metadata (current_repodata.json): done`,
          `Solving environment: done`,
          ``,
          `## Package Plan ##`,
          `  environment location: ~/miniconda3/envs/${name}`,
          `  added / updated specs:`,
          `    - python=${python}`,
          ``,
          `Preparing transaction: done`,
          `Verifying transaction: done`,
          `Executing transaction: done`,
          ``,
          `# To activate this environment, use:`,
          `#     conda activate ${name}`,
        ]),
      };
    }
    case 'install': {
      const env = getActiveEnv(state);
      if (!env) {
        return {
          state,
          result: fail([
            'CommandNotFoundError: No active environment found.',
            'Create one: conda create -n NAME python=3.12',
          ]),
        };
      }
      if (cmd.args.length === 0) {
        return { state, result: fail(['CondaError: nothing to install']) };
      }
      // Channel extraction (Phase 5): `channel::pkg` syntax wins per-package;
      // otherwise `-c CHANNEL` applies to the whole command. (conda's -c is a
      // channel; pip's -c is a constraints file — the parser maps both to the
      // same flag, so each tool reads it its own way. One channel per command
      // is recorded — real conda tracks it per package; disclosed.)
      const flagChannel = cmd.flags['constraint'];
      const reqs: string[] = [];
      let channel: string | undefined;
      for (const a of cmd.args) {
        // The -c value rides in args like the -r filename does (parser quirk).
        if (typeof flagChannel === 'string' && a === flagChannel) continue;
        if (a.includes('::')) {
          const [ch, pkg] = a.split('::');
          channel = ch;
          reqs.push(pkg);
        } else {
          reqs.push(a);
        }
      }
      if (!channel && typeof flagChannel === 'string') channel = flagChannel;
      return installInto(state, env, reqs, tool, { condaStyle: true, channel });
    }
    case 'remove':
    case 'uninstall': {
      const env = getActiveEnv(state);
      if (!env) return { state, result: fail(['CommandNotFoundError: No active environment found.']) };
      let s = state;
      const removed: string[] = [];
      for (const name of cmd.args) {
        const out = uninstallPackage(s, name);
        s = out.state;
        removed.push(...out.removed);
      }
      return {
        state: s,
        result: ok([
          'Collecting package metadata (current_repodata.json): done',
          'Solving environment: done',
          ...removed.map((r) => `Removed: ${r}`),
        ]),
      };
    }
    case 'list': {
      // `conda list` or `conda env list`
      const envSub = (cmd.args[0] ?? '').toLowerCase();
      if (envSub === 'env' || (cmd.flags['envs'] as boolean) === true) {
        return { state, result: ok(formatEnvList(state)) };
      }
      // if first token was `env`, action might have been wrong — handle `conda env list`
      const env = getActiveEnv(state);
      if (!env) {
        // conda env list with no env
        return { state, result: ok(formatEnvList(state)) };
      }
      const pkgs = listInstalled(env);
      return {
        state,
        result: ok([
          '# packages in environment at ~/miniconda3/envs/' + env.name + ':',
          '#',
          '# Name                    Version                   Build  Channel',
          ...pkgs.map(
            (p) =>
              `${pad(p.name, 22)}${pad(p.version, 26)}          ${p.channel ?? (p.source === 'conda' ? 'defaults' : 'pypi')}`,
          ),
        ]),
      };
    }
    case 'env': {
      // conda env list | create | export
      const sub = (cmd.args[0] ?? '').toLowerCase();
      if (sub === 'list') {
        return { state, result: ok(formatEnvList(state)) };
      }
      if (sub === 'export') {
        const env = getActiveEnv(state);
        if (!env) return { state, result: fail(['No active environment to export.']) };
        const deps = listInstalled(env).map((p) => `${p.name}=${p.version}`);
        const yml = { name: env.name, dependencies: [...deps, 'python=' + env.python] };
        const s = setFiles(state, { environmentYml: yml });
        return {
          state: lockEnv(s),
          result: ok([
            `name: ${env.name}`,
            'channels:',
            '  - defaults',
            'dependencies:',
            `  - python=${env.python}`,
            ...deps.map((d) => `  - ${d}`),
            'prefix: ~/miniconda3/envs/' + env.name,
            '',
            'Exported to environment.yml',
          ]),
        };
      }
      if (sub === 'create') {
        // conda env create -n NAME -f environment.yml  OR  -f environment.yml
        const fname = (cmd.flags['file'] ?? cmd.flags['f']) as string | undefined;
        if (fname && (fname === 'environment.yml' || fname === 'environment.yaml')) {
          const yml = state.files.environmentYml;
          if (!yml) {
            return { state, result: fail([`Could not open ${fname}`]) };
          }
          const name = (cmd.flags['name'] ?? cmd.flags['n'] ?? yml.name) as string;
          if (findEnv(state, name)) {
            return { state, result: fail([`CondaValueError: prefix already exists: ${name}`]) };
          }
          let env = makeEnv({ name, kind: 'conda', python: '3.12' });
          // parse deps from yml strings (`flask=3.0.3` conda-style pins)
          const pythonDep = yml.dependencies.find((d) => d.startsWith('python='));
          if (pythonDep) env.python = pythonDep.slice('python='.length);
          const filtered = yml.dependencies.filter((d) => !d.startsWith('python'));
          let s = cloneState(state);
          s.envs.push(env);
          s = setActiveEnv(s, name);
          if (filtered.length) {
            const inst = installInto(s, env, filtered, tool, { condaStyle: true });
            return {
              state: inst.state,
              result: ok([
                `Collecting package metadata: done`,
                `Solving environment: done`,
                ``,
                `Created env ${name} from ${fname}`,
                ...inst.result.lines,
              ]),
            };
          }
          return {
            state: s,
            result: ok([`Created env ${name} from ${fname}`]),
          };
        }
        return { state, result: fail(['conda env create needs -f environment.yml']) };
      }
      if (sub === 'remove' || sub === 'delete') {
        // conda env remove -n NAME (Phase 1). Real conda refuses the active env.
        const name = (cmd.flags['name'] ?? cmd.flags['n']) as string | undefined;
        if (!name) {
          return { state, result: fail(['conda env remove needs -n NAME']) };
        }
        const target = findEnv(state, name);
        if (!target) {
          return { state, result: fail([`CondaValueError: environment not found: ${name}`]) };
        }
        if (target.id === state.activeEnvId) {
          return {
            state,
            result: fail([
              `CondaActiveEnvironmentError: cannot remove the active env '${name}' — switch or deactivate first`,
            ]),
          };
        }
        const s = cloneState(state);
        s.envs = s.envs.filter((e) => e.id !== target.id);
        return {
          state: s,
          result: ok([
            'Collecting package metadata (current_repodata.json): done',
            'Solving environment: done',
            '',
            '## Package Plan ##',
            `  environment location: ~/miniconda3/envs/${name}`,
            '',
            `Removing env ${name}... done`,
          ]),
        };
      }
      return { state, result: fail([`Unknown conda env subcommand: ${sub}`]) };
    }
    case 'activate':
    case 'deactivate':
      // dispatched via shell too; accept here
      return execShell(state, cmd);
    case 'help':
      return { state, result: ok(condaHelp()) };
    default:
      // `conda env list` arrives as action=env — handled above.
      // Fallback: action might be 'env' from `conda env ...` already handled.
      return {
        state,
        result: fail([
          `Unknown conda command: ${cmd.action || '(none)'}`,
          'Try: create, install, remove, list, env list, env export, env create, activate',
        ]),
      };
  }
}

function execUv(state: ProjectState, cmd: ParsedCommand): ExecOutcome {
  const tool: SourceTool = 'uv';

  switch (cmd.action) {
    case 'venv': {
      // `uv venv --python 3.11`: parseFlags consumes the value for the flag
      // but it still appears in args — exclude flag values so the env is not
      // named "3.11".
      const flagValues = new Set<string>();
      for (const key of ['python', 'p']) {
        const v = cmd.flags[key];
        if (typeof v === 'string') flagValues.add(v);
      }
      const name =
        cmd.args.find((a) => !a.startsWith('-') && !flagValues.has(a)) ?? '.venv';
      if (findEnv(state, name)) {
        return { state, result: fail([`error: virtualenv already exists at ${name}`]) };
      }
      let py = '3.12';
      const pyFlag = (cmd.flags['python'] ?? cmd.flags['p']) as string | undefined;
      if (typeof pyFlag === 'string' && /^\d+\.\d+$/.test(pyFlag)) py = pyFlag;
      const env = makeEnv({ name, kind: 'uv', python: py });
      const s = cloneState(state);
      s.envs.push(env);
      s.activeEnvId = env.id;
      return {
        state: s,
        result: ok([
          `Using CPython ${py}`,
          `Creating virtual environment at: ${name}`,
          `Activate with: ${activateHint(name, getOs())}`,
        ]),
      };
    }
    case 'python': {
      // `uv python list` / `uv python install` (Phase 5) — the managed
      // interpreter shelf. Real uv auto-downloads missing interpreters on
      // demand; the explicit commands give learners control.
      const sub = (cmd.args[0] ?? '').toLowerCase();
      if (sub === 'list' || sub === '') {
        return {
          state,
          result: ok([
            'Available managed CPython builds (simulated shelf):',
            ...MANAGED_PYTHONS.map((v) => `  CPython ${v}`),
            '(uv auto-downloads missing interpreters on demand; `uv python install` prefetches)',
          ]),
        };
      }
      if (sub === 'install') {
        const ver = cmd.args[1];
        if (!ver || !/^\d+\.\d+$/.test(ver)) {
          return { state, result: fail(['error: `uv python install` needs a version, e.g. 3.11']) };
        }
        if (!MANAGED_PYTHONS.includes(ver)) {
          return {
            state,
            result: fail([`error: no managed CPython ${ver} (known: ${MANAGED_PYTHONS.join(', ')})`]),
          };
        }
        return {
          state,
          result: ok([
            `Search for CPython ${ver}...`,
            `Downloading CPython ${ver} (managed install, simulated)`,
            `Installed Python ${ver}.0 (simulated)`,
          ]),
        };
      }
      return {
        state,
        result: fail([`Unknown uv python subcommand: ${sub}. Try: list, install`]),
      };
    }
    case 'pip': {
      // uv pip install/list/freeze/uninstall
      const sub = (cmd.args[0] ?? '').toLowerCase();
      const rest = cmd.args.slice(1);
      const env = getActiveEnv(state);
      if (sub === 'install' || sub === 'i') {
        if (!env) {
          return {
            state,
            result: fail(['error: No virtual environment found. Run `uv venv` first.']),
          };
        }
        return installInto(state, env, rest, tool, { uvStyle: true });
      }
      if (sub === 'uninstall') {
        if (!env) return { state, result: fail(['error: No virtual environment found.']) };
        let s = state;
        const removed: string[] = [];
        for (const name of rest) {
          const out = uninstallPackage(s, name);
          s = out.state;
          removed.push(...out.removed);
        }
        return { state: s, result: ok(removed.map((r) => `Uninstalled ${r}`)) };
      }
      if (sub === 'list' || sub === 'freeze') {
        if (!env) return { state, result: fail(['error: No virtual environment found.']) };
        const pkgs = listInstalled(env);
        if (sub === 'freeze') {
          const lines = pkgs.map((p) => `${p.name}==${p.version}`);
          const s = setFiles(state, { requirementsTxt: lines });
          return { state: s, result: ok([...lines, '# wrote requirements.txt']) };
        }
        return {
          state,
          result: ok([
            'Package           Version',
            '----------------- -------',
            ...pkgs.map((p) => `${pad(p.name, 17)} ${p.version}`),
          ]),
        };
      }
      return { state, result: fail([`Unknown uv pip subcommand: ${sub}`]) };
    }
    case 'add': {
      // Project mode: needs pyproject.toml
      let s = state;
      if (!s.files.pyprojectToml) {
        s = setFiles(s, {
          pyprojectToml: { name: 'project', dependencies: [] },
        });
      }
      s = ensureUvProjectEnv(s);
      return execUvAdd(s, cmd.args, tool, cmd.flags['dev'] === true);
    }
    case 'remove': {
      const proj = state.files.pyprojectToml;
      if (!proj) return { state, result: fail(['error: No pyproject.toml found.']) };
      const names = cmd.args.map((a) => parseRequirement(a).name);
      const deps = proj.dependencies.filter((d) => {
        const n = parseRequirement(d).name;
        return !names.includes(n);
      });
      let s = setFiles(state, { pyprojectToml: { ...proj, dependencies: deps } });
      s = ensureUvProjectEnv(s);
      const env = getUvProjectEnv(s);
      if (env) {
        for (const n of names) {
          const out = uninstallPackageFrom(s, env.id, n);
          s = out.state;
        }
      }
      s = cloneState(s);
      s.files.uvLock = undefined;
      const e = getUvProjectEnv(s);
      if (e) e.locked = false;
      return {
        state: s,
        result: ok([
          `Removed ${names.join(', ')}`,
          'Resolved with uv (lock refreshed on next sync)',
        ]),
      };
    }
    case 'tool': {
      // uv tool / uvx (Phase 3b) — pipx's successor: isolated tool envs.
      const sub = (cmd.args[0] ?? '').toLowerCase();
      if (sub === 'install' || sub === 'i') {
        const rawName = cmd.args[1];
        if (!rawName) {
          return { state, result: fail(['error: `uv tool install` needs a package name']) };
        }
        const at = rawName.indexOf('@');
        const pkgName = normalizeName(at > 0 ? rawName.slice(0, at) : rawName);
        const reg = getPackage(pkgName);
        if (!reg) {
          return { state, result: fail([`error: Package not found: ${rawName}`]) };
        }
        if (reg.condaOnly) {
          return {
            state,
            result: fail([`error: ${pkgName} is conda-only — uv tool installs Python packages.`]),
          };
        }
        const envName = `tool-${pkgName}`;
        if (findEnv(state, envName)) {
          return {
            state,
            result: ok([`${pkgName} is already installed (isolated venv ${envName})`]),
          };
        }
        const pinned = at > 0 ? rawName.slice(at + 1) : '';
        const version = pinned && reg.versions.includes(pinned) ? pinned : reg.versions[0];
        const s = cloneState(state);
        const e = makeEnv({ name: envName, kind: 'venv', python: '3.12' });
        s.envs.push(e);
        e.packages[pkgName] = {
          name: pkgName,
          version,
          requested: true,
          source: 'uv',
          pulledBy: [],
        };
        return {
          state: s,
          result: ok([
            'Installed 1 package',
            ` + ${pkgName}==${version}`,
            `Installed 1 executable: ${pkgName}`,
            `(isolated venv ${envName} — your project environments are untouched)`,
          ]),
        };
      }
      if (sub === 'list' || sub === '') {
        const tools = state.envs.filter((e) => e.name.startsWith('tool-'));
        if (tools.length === 0) {
          return {
            state,
            result: ok(['uv: no tools installed yet — try: uv tool install rich']),
          };
        }
        return {
          state,
          result: ok([
            'uv tools',
            ...tools.map(
              (t) =>
                `  ${t.name.slice('tool-'.length)} — isolated venv ${t.name} (${Object.keys(t.packages).length} packages)`,
            ),
          ]),
        };
      }
      if (sub === 'run' || sub === 'exec') {
        const rawName = cmd.args[1];
        if (!rawName) {
          return { state, result: fail(['error: `uv tool run` needs a package name']) };
        }
        const pkgName = normalizeName(rawName.split('@')[0]);
        const env = findEnv(state, `tool-${pkgName}`);
        return {
          state,
          result: ok([
            env
              ? `(simulated) running ${pkgName} from isolated env ${env.name}`
              : `(simulated) running ${pkgName} in an ephemeral uv-managed env`,
          ]),
        };
      }
      return {
        state,
        result: fail([`Unknown uv tool subcommand: ${sub}. Try: install, list, run`]),
      };
    }
    case 'lock': {
      const proj = state.files.pyprojectToml;
      if (!proj) {
        return { state, result: fail(['error: No pyproject.toml found. Create one with `uv add`.']) };
      }
      const resolved = resolveAllDeps(proj.dependencies, tool);
      if (!resolved.ok) {
        return { state, result: fail([resolved.message]) };
      }
      let s = setFiles(state, {
        uvLock: {
          packages: resolved.packages.map((p) => ({ name: p.name, version: p.version })),
        },
      });
      s = ensureUvProjectEnv(s);
      const env = getUvProjectEnv(s);
      if (env) {
        s = cloneState(s);
        getUvProjectEnv(s)!.locked = true;
      }
      return {
        state: s,
        result: ok([
          `Resolved ${resolved.packages.length + proj.dependencies.length} packages in 12ms`,
          `Wrote uv.lock`,
        ]),
      };
    }
    case 'sync': {
      const proj = state.files.pyprojectToml;
      if (!proj) {
        return { state, result: fail(['error: No pyproject.toml found.']) };
      }
      const frozen = cmd.flags['frozen'] === true;
      const lockRequired = cmd.flags['locked'] === true;
      const noDev = cmd.flags['no-dev'] === true;

      let s = ensureUvProjectEnv(state);
      let banner: string[] = [];

      // `--python X`: uv fetches/switches to a managed interpreter.
      const pyFlag = (cmd.flags['python'] ?? cmd.flags['p']) as string | undefined;
      if (pyFlag && /^\d+\.\d+$/.test(pyFlag)) {
        const target = getUvProjectEnv(s);
        if (target && target.python !== pyFlag) {
          s = cloneState(s);
          getUvProjectEnv(s)!.python = pyFlag;
          banner = [
            `Searching for Python ${pyFlag}...`,
            `Downloading CPython ${pyFlag} (managed install, simulated)`,
            `Using CPython ${pyFlag}`,
          ];
        }
      }

      // requires-python gate — fails fast, before any lock semantics.
      const rpErr = requiresPythonError(s, proj);
      if (rpErr) return { state: s, result: fail([rpErr]) };

      const lock = s.files.uvLock;
      if (!noDev && !lock) {
        return {
          state: s,
          result: fail(['error: uv.lock is missing. Run `uv lock` first (or use `uv add`).']),
        };
      }

      // --no-dev: install the non-dev graph, then exact-prune everything else.
      if (noDev) {
        const res = resolve({ roots: proj.dependencies, existing: {}, tool });
        if (!res.ok) return { state: s, result: fail([res.message]) };
        s = installInto(s, getUvProjectEnv(s)!, proj.dependencies, tool, {
          uvStyle: true,
        }).state;
        const target = getUvProjectEnv(s)!;
        const keep = new Set(res.packages.map((p) => p.name));
        const pruned: string[] = [];
        for (const n of Object.keys(target.packages)) {
          if (!keep.has(n)) {
            delete target.packages[n];
            pruned.push(n);
          }
        }
        target.locked = true;
        return {
          state: s,
          result: ok([
            ...banner,
            'Syncing without dev dependencies (--no-dev)',
            ...(pruned.length > 0
              ? [`Removed ${pruned.length} dev package(s): ${pruned.join(', ')}`]
              : []),
          ]),
        };
      }

      // Lock semantics: default auto re-locks stale lockfiles; --frozen never
      // touches the lock; --locked refuses when stale. Staleness = re-resolving
      // the FULL declared graph (runtime + dev) disagrees with the lock.
      if (lock) {
        const declared = [...proj.dependencies, ...(proj.devDependencies ?? [])];
        const fresh = resolve({ roots: declared, existing: {}, tool });
        const stale =
          !fresh.ok ||
          lock.packages.length !== fresh.packages.length ||
          fresh.packages.some(
            (p) => lock.packages.find((l) => l.name === p.name)?.version !== p.version,
          );
        if (stale) {
          if (lockRequired) {
            return {
              state: s,
              result: fail([
                'error: uv.lock is outdated — it does not match pyproject.toml.',
                'Run `uv lock` to update it, or `uv sync --frozen` to install the lock as-is.',
              ]),
            };
          }
          if (!frozen && fresh.ok) {
            s = setFiles(s, {
              uvLock: {
                packages: fresh.packages.map((p) => ({ name: p.name, version: p.version })),
              },
            });
            banner = [...banner, 'uv.lock was outdated — re-locked (simulated)'];
          }
        }
      }

      const finalLock = s.files.uvLock!;
      s = installInto(
        s,
        getUvProjectEnv(s)!,
        finalLock.packages.map((p) => `${p.name}==${p.version}`),
        tool,
        { uvStyle: true },
      ).state;
      s = cloneState(s);
      const target = getUvProjectEnv(s)!;
      for (const p of finalLock.packages) {
        target.packages[p.name] = {
          name: p.name,
          version: p.version,
          requested: proj.dependencies.some((d) => parseRequirement(d).name === p.name),
          source: 'uv',
          pulledBy: [],
        };
      }
      // Exact sync (Phase 2): drop extraneous packages that are not in the
      // lock — the orphan cleanup pip never gave you. Modeled as exact sync;
      // uv's extraneous-handling default changed across releases (see
      // docs/ENGINE-FIDELITY.md).
      const lockNames = new Set(finalLock.packages.map((p) => normalizeName(p.name)));
      const pruned: string[] = [];
      for (const n of Object.keys(target.packages)) {
        if (!lockNames.has(n)) {
          delete target.packages[n];
          pruned.push(n);
        }
      }
      target.locked = true;
      return {
        state: s,
        result: ok([
          ...banner,
          `Resolved ${finalLock.packages.length} packages in 8ms`,
          `Installed ${finalLock.packages.length} packages in 20ms`,
          ...finalLock.packages.map((p) => ` + ${p.name}==${p.version}`),
          ...(pruned.length > 0
            ? [`Removed ${pruned.length} extraneous package(s): ${pruned.join(', ')}`]
            : []),
        ]),
      };
    }
    case 'run': {
      const env = getActiveEnv(state);
      if (!env) return { state, result: fail(['error: No virtual environment found. Run `uv venv`.']) };
      return {
        state,
        result: ok([
          `(simulated) running in ${env.name}: ${cmd.args.join(' ')}`,
          `python ${env.python} · ${Object.keys(env.packages).length} packages`,
        ]),
      };
    }
    case 'init': {
      const name = cmd.args[0] ?? 'project';
      const s = setFiles(state, {
        pyprojectToml: { name, dependencies: [] },
      });
      return {
        state: s,
        result: ok([
          `Initialized project \`${name}\` at ${state.cwd}`,
          `Wrote pyproject.toml`,
          `Next: uv add requests`,
        ]),
      };
    }
    case 'help':
      return { state, result: ok(uvHelp()) };
    default:
      return {
        state,
        result: fail([
          `Unknown uv command: ${cmd.action || '(none)'}`,
          'Try: venv, pip install, add, remove, lock, sync, run, init',
        ]),
      };
  }
}

function execUvAdd(
  state: ProjectState,
  reqs: string[],
  tool: SourceTool,
  isDev = false,
): ExecOutcome {
  const proj = state.files.pyprojectToml;
  if (!proj) return { state, result: fail(['error: No pyproject.toml found.']) };
  if (reqs.length === 0) {
    return { state, result: fail(['error: `uv add` needs at least one package']) };
  }

  const newDeps = isDev ? [...(proj.devDependencies ?? [])] : [...proj.dependencies];
  for (const r of reqs) {
    const { name, specs } = parseRequirement(r);
    const spec = specs.length ? specs[0] : '';
    // replace existing
    const idx = newDeps.findIndex((d) => parseRequirement(d).name === name);
    const line = spec ? `${name}${spec.startsWith('==') || spec.startsWith('>=') || spec.startsWith('~') || spec.startsWith('<') || spec.startsWith('>') ? spec : `==${spec}`}` : name;
    if (idx >= 0) newDeps[idx] = line;
    else newDeps.push(line);
  }

  const deps = isDev ? proj.dependencies : newDeps;
  const devs = isDev ? newDeps : proj.devDependencies;
  let s = setFiles(state, {
    pyprojectToml: { ...proj, dependencies: deps, devDependencies: devs },
  });
  s = ensureUvProjectEnv(s);
  const env = getUvProjectEnv(s)!;

  const inst = installInto(s, env, reqs, tool, { uvStyle: true });
  if (!inst.result.ok) return inst;

  // auto-lock after add
  s = inst.state;
  const resolved = resolveAllDeps([...deps, ...(devs ?? [])], tool);
  if (resolved.ok) {
    s = setFiles(s, {
      uvLock: {
        packages: resolved.packages.map((p) => ({ name: p.name, version: p.version })),
      },
    });
    s = cloneState(s);
    const e = getUvProjectEnv(s);
    if (e) e.locked = true;
  }

  return {
    state: s,
    result: ok([
      `Resolved ${reqs.length} package(s) in 11ms`,
      `Updated pyproject.toml`,
      ...inst.result.lines,
      resolved.ok ? `Wrote uv.lock` : resolved.message,
    ]),
  };
}

/** Ensure a project `.venv` (uv kind) exists and is the project env. */
function ensureUvProjectEnv(state: ProjectState): ProjectState {
  const existing = state.envs.find((e) => e.kind === 'uv' && e.isProject);
  if (existing) {
    const s = cloneState(state);
    s.activeEnvId = existing.id;
    return s;
  }
  const byName = state.envs.find((e) => e.name === '.venv');
  if (byName) {
    const s = cloneState(state);
    byName.kind = 'uv';
    byName.isProject = true;
    s.activeEnvId = byName.id;
    return s;
  }
  const e = makeEnv({ name: '.venv', kind: 'uv', python: '3.12' });
  const s = cloneState(state);
  s.envs.push(e);
  s.activeEnvId = e.id;
  return s;
}

function getUvProjectEnv(state: ProjectState): Environment | undefined {
  return state.envs.find((e) => e.kind === 'uv' && e.isProject);
}

/** PEP 621 requires-python gate for `uv sync` (Phase 3b). */
function requiresPythonError(
  state: ProjectState,
  proj: { requiresPython?: string },
): string | null {
  if (!proj.requiresPython) return null;
  const env = getUvProjectEnv(state) ?? getActiveEnv(state);
  if (!env) return null;
  const specs = proj.requiresPython
    .split(',')
    .map((sp) => sp.trim())
    .filter(Boolean);
  if (specs.length === 0) return null;
  const okAll = specs.every((sp) => versionSatisfies(env.python, sp));
  if (!okAll) {
    return (
      `error: The requested Python interpreter (${env.python}) does not satisfy ` +
      `the project's requires-python (${proj.requiresPython})`
    );
  }
  return null;
}

function uninstallPackageFrom(
  state: ProjectState,
  envId: string,
  name: string,
): { state: ProjectState; removed: string[] } {
  const next = cloneState(state);
  const env = next.envs.find((e) => e.id === envId);
  if (!env) return { state, removed: [] };
  const n = normalizeName(name);
  const removed: string[] = [];
  if (env.packages[n]) {
    delete env.packages[n];
    removed.push(n);
  }
  return { state: next, removed };
}

/**
 * Poetry engine (Phase 3a). Locked design decisions (ENRICHMENT-ROADMAP 3.2):
 * poetry reuses the pyprojectToml file slot; no level mixes poetry and uv
 * project state in one goal. The project env is `.venv` (kind 'venv') so
 * pip freeze / pip list introspection works afterwards. poetry.lock carries
 * the full resolved set, same shape as uv.lock.
 */
function execPoetry(state: ProjectState, cmd: ParsedCommand): ExecOutcome {
  const missingProject = (): ExecOutcome => ({
    state,
    result: fail([
      'Poetry could not find a pyproject.toml file in /project.',
      'Bootstrap one first:  poetry new NAME',
    ]),
  });

  switch (cmd.action) {
    case 'new':
    case 'init': {
      if (state.files.pyprojectToml) {
        return {
          state,
          result: fail(['Poetry: a pyproject.toml already exists in this project.']),
        };
      }
      const name =
        cmd.action === 'new'
          ? (cmd.args[0] ?? 'project')
          : (state.cwd.split('/').filter(Boolean).pop() ?? 'project');
      const s = setFiles(state, { pyprojectToml: { name, dependencies: [] } });
      return {
        state: s,
        result: ok([
          cmd.action === 'new' ? `Created directory ${name}/` : `Initialized project '${name}'`,
          `(simulated) Wrote pyproject.toml for '${name}' in the project root`,
          'Next: poetry add <package>',
        ]),
      };
    }
    case 'add': {
      const proj = state.files.pyprojectToml;
      if (!proj) return missingProject();
      if (cmd.args.length === 0) {
        return { state, result: fail(['Poetry: `poetry add` needs at least one package']) };
      }
      // poetry syntax: PKG, PKG@X.Y.Z, or PKG==spec — normalize to resolver pins.
      const reqs = cmd.args.map((a) => {
        const at = a.indexOf('@');
        if (at > 0 && !a.includes('==')) return `${a.slice(0, at)}==${a.slice(at + 1)}`;
        return a;
      });
      let s = ensurePoetryEnv(state);
      const newDeps = [...proj.dependencies];
      for (const r of reqs) {
        const { name } = parseRequirement(r);
        const idx = newDeps.findIndex((d) => parseRequirement(d).name === name);
        if (idx >= 0) newDeps[idx] = r;
        else newDeps.push(r);
      }
      s = setFiles(s, { pyprojectToml: { name: proj.name, dependencies: newDeps } });
      const env = getPoetryEnv(s)!;
      const inst = installInto(s, env, reqs, 'poetry', { poetryStyle: true });
      if (!inst.result.ok) return inst;
      s = inst.state;
      const resolved = resolve({ roots: newDeps, existing: {}, tool: 'pip' });
      if (resolved.ok) {
        s = setFiles(s, {
          poetryLock: {
            packages: resolved.packages.map((p) => ({ name: p.name, version: p.version })),
          },
        });
      }
      return {
        state: s,
        result: ok([
          `Poetry is adding ${reqs.join(', ')}`,
          ...inst.result.lines,
          resolved.ok ? 'Writing lock file' : resolved.message,
        ]),
      };
    }
    case 'install': {
      const proj = state.files.pyprojectToml;
      if (!proj) return missingProject();
      let s = ensurePoetryEnv(state);
      const env = getPoetryEnv(s)!;
      const lock = state.files.poetryLock;
      // With a lock: install EXACTLY the locked set (pinned roots). Without:
      // resolve from pyproject and write the lock (poetry does lock implicitly;
      // disclosed in ENGINE-FIDELITY).
      const roots = lock
        ? lock.packages.map((p) => `${p.name}==${p.version}`)
        : proj.dependencies;
      const inst = installInto(s, env, roots, 'poetry', { poetryStyle: true });
      if (!inst.result.ok) return inst;
      s = inst.state;
      if (!lock) {
        const resolved = resolve({ roots: proj.dependencies, existing: {}, tool: 'pip' });
        if (resolved.ok) {
          s = setFiles(s, {
            poetryLock: {
              packages: resolved.packages.map((p) => ({ name: p.name, version: p.version })),
            },
          });
        }
      }
      return {
        state: s,
        result: ok([
          lock
            ? 'Installing dependencies from lock file'
            : 'No lock file found — solving from pyproject.toml (simulated)',
          ...inst.result.lines,
        ]),
      };
    }
    case 'lock': {
      const proj = state.files.pyprojectToml;
      if (!proj) return missingProject();
      const resolved = resolve({ roots: proj.dependencies, existing: {}, tool: 'pip' });
      if (!resolved.ok) {
        return { state, result: fail([resolved.message]) };
      }
      const s = setFiles(state, {
        poetryLock: {
          packages: resolved.packages.map((p) => ({ name: p.name, version: p.version })),
        },
      });
      return {
        state: s,
        result: ok([
          'Poetry is solving package dependencies (simulated)',
          `Resolved ${resolved.packages.length} packages`,
          'Writing lock file',
        ]),
      };
    }
    case 'remove': {
      const proj = state.files.pyprojectToml;
      if (!proj) return missingProject();
      if (cmd.args.length === 0) {
        return { state, result: fail(['Poetry: `poetry remove` needs at least one package']) };
      }
      const names = cmd.args.map((a) => parseRequirement(a.split('@')[0]).name);
      const deps = proj.dependencies.filter((d) => !names.includes(parseRequirement(d).name));
      let s = setFiles(state, { pyprojectToml: { name: proj.name, dependencies: deps } });
      // Invalidate the lock — same lesson as `uv remove`.
      s.files.poetryLock = undefined;
      const env = getPoetryEnv(s);
      if (env) {
        for (const n of names) {
          const out = uninstallPackageFrom(s, env.id, n);
          s = out.state;
        }
      }
      return {
        state: s,
        result: ok([
          `Removed ${names.join(', ')}`,
          'poetry.lock invalidated (regenerated on next lock/install)',
        ]),
      };
    }
    case 'show': {
      const env = getPoetryEnv(state) ?? getActiveEnv(state);
      if (!env) {
        return {
          state,
          result: fail(['Poetry: no environment found. Run `poetry install` first.']),
        };
      }
      const tree = cmd.flags['tree'] === true || cmd.args.includes('--tree');
      const pkgs = listInstalled(env);
      if (tree) {
        return { state, result: ok(poetryTreeLines(env)) };
      }
      return {
        state,
        result: ok([
          'Package              Version',
          '------------------   -------',
          ...pkgs.map((p) => `${pad(p.name, 20)} ${p.version}`),
        ]),
      };
    }
    default:
      return {
        state,
        result: fail([
          `Unknown poetry command: ${cmd.action || '(none)'}`,
          'Try: new, init, add, install, lock, remove, show, show --tree',
        ]),
      };
  }
}

/** Poetry's project env: `.venv` (any kind) — created on first add/install. */
function getPoetryEnv(state: ProjectState): Environment | undefined {
  return state.envs.find((e) => e.name === '.venv');
}

function ensurePoetryEnv(state: ProjectState): ProjectState {
  const existing = getPoetryEnv(state);
  if (existing) {
    const s = cloneState(state);
    s.activeEnvId = existing.id;
    return s;
  }
  const e = makeEnv({ name: '.venv', kind: 'venv', python: '3.12' });
  const s = cloneState(state);
  s.envs.push(e);
  s.activeEnvId = e.id;
  return s;
}

/** `poetry show --tree` — one-level dependency indent (simplification, disclosed). */
function poetryTreeLines(env: Environment): string[] {
  const lines: string[] = [];
  for (const p of listInstalled(env)) {
    lines.push(`${p.name} ${p.version}`);
    const depMap = getPackage(p.name)?.deps[p.version] ?? {};
    for (const d of Object.keys(depMap)) {
      const n = normalizeName(d);
      const dep = env.packages[n];
      if (dep) lines.push(`  ${n} ${dep.version}`);
    }
  }
  return lines;
}

function resolveAllDeps(
  deps: string[],
  tool: SourceTool,
):
  | { ok: true; packages: Array<{ name: string; version: string; requested: boolean; pulledBy: string[]; deps: Array<{ name: string; version: string }> }> }
  | { ok: false; message: string } {
  return resolve({ roots: deps, existing: {}, tool });
}

/** `pip install -e .` — install the local project editable + its deps. */
function installEditable(state: ProjectState): ExecOutcome {
  const proj = state.files.pyprojectToml;
  if (!proj) {
    return {
      state,
      result: fail([
        'ERROR: No pyproject.toml (or setup.py) found in the project root.',
        'Editable installs need a project — bootstrap one with `uv init`.',
      ]),
    };
  }
  const name = normalizeName(proj.name);
  let s = cloneState(state);
  const e = getActiveEnv(s)!;
  e.packages[name] = {
    name,
    version: '0.1.0',
    requested: true,
    source: 'pip',
    pulledBy: [],
    editable: true,
  };
  const lines = [
    `Obtaining file://${state.cwd}`,
    '  Installing build dependencies: done',
    '  Checking if build backend supports build_editable: done',
    '  Preparing editable metadata (pyproject.toml): done',
    `  Building editable for ${proj.name} (pyproject.toml): finished with status "done"`,
    `Successfully installed ${proj.name}-0.1.0`,
    '(editable: source changes take effect without reinstalling)',
  ];
  if (proj.dependencies.length > 0) {
    const out = installInto(s, e, proj.dependencies, 'pip');
    if (!out.result.ok) return out;
    s = out.state;
    lines.push(...out.result.lines);
  }
  return { state: s, result: ok(lines) };
}

/**
 * `pip install .` — regular local project install (Phase 2): builds the
 * project (wheel narrative) and installs the copy. Source changes need a
 * reinstall — that contrast with `pip install -e .` is the lesson (adv-11).
 */
function installLocal(state: ProjectState): ExecOutcome {
  const proj = state.files.pyprojectToml;
  if (!proj) {
    return {
      state,
      result: fail([
        'ERROR: No pyproject.toml (or setup.py) found in the project root.',
        'Local installs need a project — bootstrap one with `uv init`.',
      ]),
    };
  }
  const name = normalizeName(proj.name);
  let s = cloneState(state);
  const e = getActiveEnv(s)!;
  e.packages[name] = {
    name,
    version: '0.1.0',
    requested: true,
    source: 'pip',
    pulledBy: [],
    editable: false,
  };
  const lines = [
    `Processing ${state.cwd} (pyproject.toml)`,
    '  Installing build dependencies: done',
    '  Checking if build backend supports build_wheel: done',
    `  Building wheel for ${proj.name} (pyproject.toml): finished with status "done"`,
    `Successfully installed ${proj.name}-0.1.0`,
    '(regular install: a built copy — source changes need a reinstall; use -e for editable)',
  ];
  if (proj.dependencies.length > 0) {
    const out = installInto(s, e, proj.dependencies, 'pip');
    if (!out.result.ok) return out;
    s = out.state;
    lines.push(...out.result.lines);
  }
  return { state: s, result: ok(lines) };
}

function installInto(
  state: ProjectState,
  env: Environment,
  reqs: string[],
  tool: SourceTool,
  opts: {
    condaStyle?: boolean;
    uvStyle?: boolean;
    constraints?: string[];
    indexUrl?: string;
    poetryStyle?: boolean;
    preamble?: string[];
    channel?: string;
  } = {},
): ExecOutcome {
  const result = resolve({
    roots: reqs,
    existing: env.packages,
    tool,
    constraints: opts.constraints,
  });
  if (!result.ok) {
    return {
      state,
      result: fail([
        `ERROR: Could not find a version that satisfies the requirement (conflict)`,
        result.message,
        '',
        'Hint: relax pins, or install an older compatible stack.',
      ]),
    };
  }

  const nextState = applyResolved(state, result.packages, tool, opts.channel);
  const lines: string[] = [];

  if (opts.condaStyle) {
    lines.push('Collecting package metadata (current_repodata.json): done');
    lines.push('Solving environment: done');
    lines.push('');
  } else if (opts.uvStyle) {
    lines.push(`Resolved ${result.packages.length + result.kept.length} packages in 10ms`);
  } else if (opts.poetryStyle) {
    lines.push('Poetry is solving dependencies (simulated resolver)');
  } else {
    lines.push(`Looking in indexes: ${opts.indexUrl ?? 'https://pypi.org/simple'}`);
  }

  for (const p of result.packages) {
    if (opts.poetryStyle) {
      lines.push(`  - Installing ${p.name} (${p.version}): Extracting archive`);
      continue;
    }
    lines.push(`Collecting ${p.name}${p.requested ? '' : ''}`);
    lines.push(`  Downloading ${p.name}-${p.version}-py3-none-any.whl`);
    lines.push(`Installing collected packages: ${p.name}`);
    lines.push(`Successfully installed ${p.name}-${p.version}`);
    for (const d of p.deps) {
      lines.push(`  · dependency ${d.name}==${d.version}`);
    }
  }
  for (const k of result.kept) {
    lines.push(`Requirement already satisfied: ${k}`);
  }
  for (const u of result.upgraded) {
    lines.push(`Attempting uninstall: ${u.name}`);
    lines.push(`  Successfully uninstalled ${u.name}-${u.from}`);
    lines.push(`Successfully installed ${u.name}-${u.to}`);
  }

  // WP-H: typosquatting warnings (educational — never block the install).
  const warnings: string[] = [];
  for (const r of reqs) {
    const w = typosquatWarning(parseRequirement(r).name);
    if (w) warnings.push(w);
  }
  lines.unshift(...warnings);
  lines.unshift(...(opts.preamble ?? []));

  return { state: nextState, result: ok(lines) };
}

function execShell(state: ProjectState, cmd: ParsedCommand): ExecOutcome {
  switch (cmd.action) {
    case 'venv': {
      const name = cmd.args[0] ?? '.venv';
      if (findEnv(state, name)) {
        return { state, result: fail([`Error: [Errno 17] File exists: '${name}'`]) };
      }
      // `--system-site-packages` (Phase 5): the flag is recorded on the env
      // (PATH visibility itself is not modeled — disclosed in ENGINE-FIDELITY).
      const sysPkgs = cmd.args.includes('--system-site-packages');
      const env = makeEnv({ name, kind: 'venv', python: '3.12' });
      if (sysPkgs) env.systemSite = true;
      const s = cloneState(state);
      s.envs.push(env);
      return {
        state: s,
        result: ok([
          `Creating virtual environment at: ${name}`,
          ...(sysPkgs ? ['(simulated) system site packages: visible via PATH'] : []),
          `Activate with: ${activateHint(name, getOs())}  (or: activate ${name})`,
        ]),
      };
    }
    case 'activate':
    case 'activate-path': {
      let name = cmd.args[0] ?? '';
      if (cmd.action === 'activate-path') {
        // source .venv/bin/activate
        name = name.replace(/\/bin\/activate$/, '').replace(/\\/g, '/');
        const parts = name.split('/');
        name = parts[parts.length - 1] || name;
      }
      const env = findEnv(state, name);
      if (!env) {
        return { state, result: fail([`activate: no such environment: ${name}`]) };
      }
      return {
        state: setActiveEnv(state, name),
        result: ok([`(${name}) $  # active`]),
      };
    }
    case 'deactivate': {
      return {
        state: setActiveEnv(state, null),
        result: ok(['deactivated']),
      };
    }
    case 'conda': {
      // allow `conda activate x` through shell map — shouldn't hit here often
      return execConda(state, cmd);
    }
    case 'ls':
    case 'list': {
      return { state, result: ok(formatEnvList(state)) };
    }
    case 'pipx': {
      // pipx: each CLI tool gets its own isolated venv (tool-<pkg> envs).
      const sub = (cmd.args[0] ?? '').toLowerCase();
      if (sub === 'install') {
        const rawName = cmd.args[1];
        if (!rawName) {
          return { state, result: fail(['pipx: need a package name — e.g. pipx install rich']) };
        }
        const pkgName = normalizeName(rawName);
        const reg = getPackage(pkgName);
        if (!reg) {
          return { state, result: fail([`pipx: package not found in the index: ${rawName}`]) };
        }
        if (reg.condaOnly) {
          return {
            state,
            result: fail([`pipx: ${pkgName} is conda-only — not a pip-installable tool.`]),
          };
        }
        const envName = `tool-${pkgName}`;
        if (findEnv(state, envName)) {
          return {
            state,
            result: ok([`package ${pkgName} is already installed (isolated venv ${envName})`]),
          };
        }
        const version = reg.versions[0];
        const s = cloneState(state);
        const e = makeEnv({ name: envName, kind: 'venv', python: '3.12' });
        s.envs.push(e);
        e.packages[pkgName] = {
          name: pkgName,
          version,
          requested: true,
          source: 'pip',
          pulledBy: [],
        };
        return {
          state: s,
          result: ok([
            `pipx: creating virtualenv ${envName} ...`,
            `pipx: installing '${pkgName}' ...`,
            `pipx: done! Package ${pkgName} (version ${version}) installed in venv ${envName}.`,
            '  isolated — your project environments are untouched',
          ]),
        };
      }
      if (sub === 'list' || sub === '') {
        const tools = state.envs.filter((e) => e.name.startsWith('tool-'));
        if (tools.length === 0) {
          return { state, result: ok(['pipx: no tools installed yet — try: pipx install rich']) };
        }
        return {
          state,
          result: ok([
            'pipx: installed tools',
            ...tools.map(
              (t) =>
                `  ${t.name.slice('tool-'.length)} — isolated venv ${t.name} (${Object.keys(t.packages).length} packages)`,
            ),
          ]),
        };
      }
      return {
        state,
        result: fail([`Unknown pipx subcommand: ${sub}. Try: pipx install PKG · pipx list`]),
      };
    }
    case 'pip-audit': {
      // pip-audit (Phase 4): advisory-database scan of the active env.
      // Findings make the command FAIL (a red gate, like pip check on broken
      // deps) — fix availability is reported per advisory.
      const auditEnv = getActiveEnv(state);
      if (!auditEnv) {
        return { state, result: fail(['pip-audit: no active environment to audit.']) };
      }
      const findings = listInstalled(auditEnv).flatMap((p) =>
        auditPackage(p.name, p.version),
      );
      if (findings.length === 0) {
        return { state, result: ok(['No known vulnerabilities found.']) };
      }
      const packages = new Set(findings.map((f) => f.advisory.package)).size;
      return {
        state,
        result: fail([
          'Name       Version    ID                  Fix Available',
          ...findings.map(
            (f) =>
              `${pad(f.advisory.package, 10)} ${pad(f.version, 8)} ${pad(f.advisory.cve, 20)} ${f.advisory.fixed}${f.fixInIndex ? '' : ' (not in index)'}`,
          ),
          `Found ${findings.length} known vulnerabilities in ${packages} package(s).`,
        ]),
      };
    }
    case 'echo': {
      return { state, result: ok([cmd.args.join(' ')]) };
    }
    case 'python': {
      return {
        state,
        result: ok([
          `Python 3.12.7 (simulated)`,
          `env: ${getActiveEnv(state)?.name ?? '(none)'}`,
          ...(cmd.args.includes('-c')
            ? [
                getActiveEnv(state)
                  ? `sys.executable → ${venvPythonPath(
                      state.cwd,
                      getActiveEnv(state)!.name,
                      getOs(),
                    )}`
                  : `sys.executable → ${systemPythonPath(getOs())} (system — no active env!)`,
              ]
            : []),
        ]),
      };
    }
    case 'clear':
      return { state, result: ok([]) };
    default:
      // unknown — soft message so sandbox feels forgiving
      return {
        state,
        result: fail([
          `command not found: ${cmd.raw.split(/\s+/)[0]}`,
          'Type `help` for available commands.',
        ]),
      };
  }
}

function formatEnvList(state: ProjectState): string[] {
  if (state.envs.length === 0) {
    return ['# environments', '# (none — create one with venv / conda create / uv venv)'];
  }
  const lines = ['# environments', '#'];
  for (const e of state.envs) {
    const star = e.id === state.activeEnvId ? '*' : ' ';
    lines.push(`${star} ${pad(e.name, 16)} ${pad(e.kind, 8)} python=${e.python}`);
  }
  return lines;
}

function pad(s: string, n: number): string {
  return s.length >= n ? s : s + ' '.repeat(n - s.length);
}

function pipHelp(): string[] {
  return [
    'pip — Python package installer (needs an active venv)',
    '',
    '  pip install <pkg>[==ver] ...    install packages + dependencies',
    '  pip install -r requirements.txt  install from a requirements file',
    '  pip uninstall <pkg>            remove a package',
    '  pip list                       table of installed packages',
    '  pip freeze                     pinned list (name==version)',
    '  pip show <pkg>                 metadata for one package',
  ];
}

function condaHelp(): string[] {
  return [
    'conda — cross-language env + package manager',
    '',
    '  conda create -n NAME python=3.12 [pkg...]',
    '  conda activate NAME',
    '  conda install <pkg>            install into active env',
    '  conda remove <pkg>             remove from active env',
    '  conda list | conda env list',
    '  conda env export               write environment.yml + lock',
    '  conda env create -f environment.yml',
    '',
    'Conda can install non-Python stacks (gdal, libgdal, ...).',
  ];
}

function uvHelp(): string[] {
  return [
    'uv — fast Python package & project manager',
    '',
    '  uv venv [NAME]                 create a virtualenv',
    '  uv pip install <pkg>           install into active env (no project)',
    '  uv init [NAME]                 bootstrap pyproject.toml',
    '  uv add <pkg>                   add to project + install + lock',
    '  uv remove <pkg>                drop from project',
    '  uv lock                        resolve & write uv.lock',
    '  uv sync                        install exact locked versions',
    '  uv run <cmd>                   run inside the project env',
  ];
}

export { pipHelp, condaHelp, uvHelp };
