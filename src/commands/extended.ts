/**
 * Extended terminal command router (Phase 17+).
 *
 * Bridges the v1.14+ pure-domain engines (`publish`, `wheels`, `pixi`,
 * `docker`, `troubleshoot`, `advisor`, `supply-chain`, `offline`, `pip-tools`,
 * `workspace`, `pep-standards`, `layout`, `policy`, `pylock`, `sbom`,
 * `pyproject-audit`)
 * to interactive terminal commands without modifying the core command executor.
 */

import { recommendTool } from '../core/advisor';
import {
  simulateCondaClean,
  simulateCondaEnvExportFromHistory,
  simulateCondaEnvList,
  simulateCondaEnvRemove,
  simulatePipMaintenance,
  simulatePoetryOps,
  simulateUvTree,
  simulateUvUpgradePackage,
} from '../core/daily-ops';
import { auditDockerCache, generateUvDockerfile } from '../core/docker';
import {
  simulateOfflineInstall,
  simulatePipDownload,
} from '../core/offline';
import {
  simulatePipCompile,
  simulatePipSync,
} from '../core/pip-tools';
import {
  addPixiDependency,
  addPixiTask,
  initPixiManifest,
  renderPixiToml,
  simulatePixiLock,
  simulatePixiRun,
} from '../core/pixi';
import {
  buildArtifacts,
  checkDistributions,
  generateOidcPublishWorkflow,
  simulatePublish,
} from '../core/publish';
import { auditSupplyChain } from '../core/supply-chain';
import {
  auditDependencyPolicy,
  checkBinaryOnlyPolicy,
  shipsBinary,
} from '../core/policy';
import { exportPylockToml, verifyPylockToml } from '../core/pylock';
import { generateCycloneDxSbom } from '../core/sbom';
import {
  auditPep621,
  migrateSetupPy,
  selectBuildBackend,
} from '../core/pyproject-audit';
import { diagnosePackagingError } from '../core/troubleshoot';
import {
  simulateWorkspaceInit,
  simulateWorkspaceSync,
} from '../core/workspace';
import {
  simulateGroupAdd,
  simulateGroupSync,
  simulateScriptInit,
  simulateScriptRun,
} from '../core/pep-standards';
import { auditProjectLayout, defineEntryPoint } from '../core/layout';
import {
  checkWheelCompatibility,
  inspectWheelTags,
  parseWheelFilename,
} from '../core/wheels';
import type { ExtendedState, ProjectState } from '../core/types';

export interface ExtendedCommandResult {
  handled: boolean;
  ok: boolean;
  lines: string[];
}

/**
 * Create a fresh extended-command session state (P0-3). Attached lazily to
 * `ProjectState.extended` by the first extended command, so the session state
 * rides the normal ProjectState lifecycle: `cloneState()` snapshots it for
 * undo, and `stateFromStart()` leaves it unset so a fresh level/reset starts
 * clean — no module-level singletons, no cross-test or cross-level leakage.
 */
export function createExtendedState(): ExtendedState {
  return {
    wheelhouses: new Map(),
    compiledLocks: new Map(),
    workspace: null,
    dependencyGroups: new Map(),
    scriptMetadata: new Map(),
    projectScripts: new Map(),
    pylockToml: null,
    workingPyproject: null,
    pixi: initPixiManifest('sci-app'),
  };
}

/** The extended session state attached to this ProjectState (created lazily). */
function ext(state: ProjectState): ExtendedState {
  if (!state.extended) state.extended = createExtendedState();
  return state.extended;
}

function flagValue(tokens: string[], names: string[]): string | undefined {
  for (let i = 0; i < tokens.length; i += 1) {
    const t = tokens[i]!;
    for (const name of names) {
      if (t === name && tokens[i + 1]) return tokens[i + 1];
      if (t.startsWith(`${name}=`)) return t.slice(name.length + 1);
    }
  }
  return undefined;
}

function positionalAfterFlags(tokens: string[], valueFlags: string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < tokens.length; i += 1) {
    const t = tokens[i]!;
    if (valueFlags.includes(t)) {
      i += 1;
      continue;
    }
    if (t.startsWith('-')) continue;
    out.push(t);
  }
  return out;
}

/** True when a `--flag` or `--flag=value` token is present. */
function hasFlag(tokens: string[], name: string): boolean {
  return tokens.some((t) => t === name || t.startsWith(`${name}=`));
}

/** Try to execute an extended terminal command. */
export function runExtendedCommand(line: string, state: ProjectState): ExtendedCommandResult {
  const trimmed = line.trim();
  if (!trimmed) return { handled: false, ok: true, lines: [] };
  const tokens = trimmed.split(/\s+/);
  const [cmd, sub, ...rest] = tokens;

  // 1. uv build / twine check / uv publish
  if (cmd === 'uv' && sub === 'build') {
    const res = buildArtifacts(state.files);
    return { handled: true, ok: res.ok, lines: res.lines };
  }
  if (cmd === 'twine' && sub === 'check') {
    const built = buildArtifacts(state.files);
    if (!built.ok) return { handled: true, ok: false, lines: built.lines };
    const checked = checkDistributions(built.artifacts, {
      strict: rest.includes('--strict'),
    });
    return { handled: true, ok: checked.ok, lines: checked.lines };
  }

  // 1b. OIDC publish workflow generator (P5.4)
  if (cmd === 'publish' && sub === 'init-oidc') {
    const name =
      positionalAfterFlags(rest, [])[0] ??
      state.files.pyprojectToml?.name ??
      'demo-pkg';
    const res = generateOidcPublishWorkflow(name);
    return { handled: true, ok: res.ok, lines: res.lines };
  }
  if (cmd === 'uv' && sub === 'publish') {
    const built = buildArtifacts(state.files);
    if (!built.ok) return { handled: true, ok: false, lines: built.lines };
    const target = rest.includes('--testpypi') ? 'testpypi' : 'pypi';
    const auth = rest.includes('--oidc') ? 'oidc' : rest.includes('--token') ? 'token' : 'none';
    const pub = simulatePublish(built.artifacts, { target, auth });
    return { handled: true, ok: pub.ok, lines: pub.lines };
  }

  // 2. wheel check <filename> [--alpine] [--macos] [--windows]
  if (cmd === 'wheel' && sub === 'check' && rest[0]) {
    const wheel = parseWheelFilename(rest[0]);
    if (!wheel) {
      return { handled: true, ok: false, lines: [`Invalid wheel filename: "${rest[0]}"`] };
    }
    const os = rest.includes('--windows') ? 'windows' : rest.includes('--macos') ? 'macos' : 'linux';
    const libc = rest.includes('--alpine') ? 'musl' : 'glibc';
    const match = checkWheelCompatibility(wheel, { python: '3.12', os, libc });
    return {
      handled: true,
      ok: match.compatible,
      lines: [
        `Wheel: ${wheel.filename} (${wheel.pythonTag}-${wheel.abiTag}-${wheel.platformTag})`,
        `Target: Python 3.12 on ${os} (${libc})`,
        `${match.compatible ? 'COMPATIBLE' : 'INCOMPATIBLE'}: ${match.reason}`,
      ],
    };
  }

  // 2b. Deep wheel & ABI inspector (P5.5)
  if (cmd === 'wheel' && sub === 'inspect' && rest[0]) {
    const res = inspectWheelTags(rest[0]);
    return { handled: true, ok: res.ok, lines: res.lines };
  }

  // 3. pixi init <name>
  if (cmd === 'pixi' && sub === 'init') {
    const m = initPixiManifest(rest[0] ?? 'my-sci-app');
    return { handled: true, ok: true, lines: renderPixiToml(m).trimEnd().split('\n') };
  }
  if (cmd === 'pixi' && sub === 'add' && rest[0]) {
    const pypi = rest.includes('--pypi');
    const pkg = rest.find((t) => !t.startsWith('--')) ?? 'numpy';
    const m = addPixiDependency(initPixiManifest('app'), pkg, '>=1.0', { pypi });
    return { handled: true, ok: true, lines: renderPixiToml(m).trimEnd().split('\n') };
  }

  // 4. docker init-uv
  if (cmd === 'docker' && sub === 'init-uv') {
    return {
      handled: true,
      ok: true,
      lines: generateUvDockerfile().trimEnd().split('\n'),
    };
  }

  // 4b. Docker layer-cache audit (P5.3)
  if (cmd === 'docker' && sub === 'audit-cache') {
    const hasNaive = hasFlag(rest, '--naive');
    const hasOptimized = hasFlag(rest, '--optimized');
    if (hasNaive && hasOptimized) {
      return {
        handled: true,
        ok: false,
        lines: [
          'error: choose exactly one mode: --naive or --optimized.',
          'Usage: docker audit-cache --naive | docker audit-cache --optimized',
        ],
      };
    }
    if (!hasNaive && !hasOptimized) {
      return {
        handled: true,
        ok: false,
        lines: [
          'error: `docker audit-cache` needs a mode flag.',
          'Usage: docker audit-cache --naive | docker audit-cache --optimized',
        ],
      };
    }
    const res = auditDockerCache(hasNaive ? 'naive' : 'optimized');
    return { handled: true, ok: res.ok, lines: res.lines };
  }

  // 5. diagnose <error text...>
  if (cmd === 'diagnose') {
    const symptom = tokens.slice(1).join(' ');
    const report = diagnosePackagingError(symptom);
    return {
      handled: true,
      ok: report.id !== 'unknown',
      lines: [
        `[${report.id}] ${report.title}`,
        `Cause: ${report.cause}`,
        ...report.fixCommands.map((c) => `  Fix: ${c}`),
        `Avoid: ${report.avoid}`,
      ],
    };
  }

  // 6. advise [--native] [--conda] [--monorepo] [--library] [--legacy]
  if (cmd === 'advise') {
    const rec = recommendTool({
      needsNonPythonLibs: tokens.includes('--native'),
      teamUsesConda: tokens.includes('--conda'),
      monorepo: tokens.includes('--monorepo'),
      isLibrary: tokens.includes('--library'),
      hasLegacyRequirements: tokens.includes('--legacy'),
      minimalZeroInstall: tokens.includes('--minimal'),
    });
    return {
      handled: true,
      ok: true,
      lines: [
        `Recommended tool: ${rec.tool}`,
        rec.summary,
        ...rec.starterCommands.map((c) => `  $ ${c}`),
        `Tradeoff: ${rec.tradeoff}`,
      ],
    };
  }

  // 7. audit-policy <pkg...> [--extra-index-url]
  if (cmd === 'audit-policy') {
    const flags = tokens.slice(1);
    const packages = flags.filter((t) => !t.startsWith('--'));
    const findings = auditSupplyChain({
      packages,
      usesExtraIndexUrl: flags.includes('--extra-index-url'),
      requireHashes: !flags.includes('--no-hashes'),
      frozenCi: !flags.includes('--unfrozen'),
    });
    if (findings.length === 0) {
      return { handled: true, ok: true, lines: ['Supply-chain policy: PASSED (0 findings).'] };
    }
    return {
      handled: true,
      ok: false,
      lines: findings.map((f) => `[${f.severity.toUpperCase()}:${f.id}] ${f.message}`),
    };
  }

  // 8. Air-gapped offline wheelhouse: `pip download` & `pip install --no-index`
  if (cmd === 'pip' && sub === 'download') {
    const destDir = (flagValue(rest, ['-d', '--dest']) ?? 'wheelhouse').replace(/\/+$/, '');
    const onlyBinary = rest.some((t) => t.startsWith('--only-binary'));
    const pkgs = positionalAfterFlags(rest, ['-d', '--dest', '-r', '--requirement']);
    const res = simulatePipDownload(pkgs, { destDir, onlyBinary });
    if (res.ok && res.downloaded) {
      const store = ext(state);
      const prev = store.wheelhouses.get(destDir) ?? [];
      const merged = new Map(prev.map((w) => [w.name, w]));
      for (const w of res.downloaded) merged.set(w.name, w);
      store.wheelhouses.set(destDir, [...merged.values()]);
    }
    return { handled: true, ok: res.ok, lines: res.lines };
  }

  if (cmd === 'pip' && sub === 'install' && rest.includes('--no-index')) {
    const findLinks = flagValue(rest, ['-f', '--find-links'])?.replace(/\/+$/, '');
    const onlyBinary = rest.some((t) => t.startsWith('--only-binary'));
    const pkgs = positionalAfterFlags(rest, ['-f', '--find-links', '-r', '--requirement']);
    const entries = findLinks ? (ext(state).wheelhouses.get(findLinks) ?? []) : [];
    const res = simulateOfflineInstall(pkgs, entries, { findLinks, onlyBinary });
    return { handled: true, ok: res.ok, lines: res.lines };
  }

  // 9. pip-tools: `pip-compile` & `pip-sync`
  if (cmd === 'pip-compile') {
    const allArgs = tokens.slice(1);
    const outputFile = flagValue(allArgs, ['-o', '--output-file']) ?? 'requirements.txt';
    const generateHashes = allArgs.includes('--generate-hashes');
    const pos = positionalAfterFlags(allArgs, ['-o', '--output-file']);
    const inputFile = pos[0] ?? 'requirements.in';
    const directDeps = state.files.requirementsIn ?? state.files.pyprojectToml?.dependencies ?? ['requests'];
    const res = simulatePipCompile(directDeps, { inputFile, outputFile, generateHashes });
    if (res.ok && res.pins) {
      ext(state).compiledLocks.set(outputFile, res.pins);
    }
    return { handled: true, ok: res.ok, lines: res.lines };
  }

  if (cmd === 'pip-sync') {
    const allArgs = tokens.slice(1);
    const pos = positionalAfterFlags(allArgs, []);
    const lockFile = pos[0] ?? 'requirements.txt';
    const pins = ext(state).compiledLocks.get(lockFile) ?? [];
    const res = simulatePipSync(pins, { lockFile });
    return { handled: true, ok: res.ok, lines: res.lines };
  }

  // 10. uv workspaces: `uv workspace init <root> --members m1,m2` &
  //     `uv sync --package <member>` (plain `uv sync` stays in the core engine)
  if (cmd === 'uv' && sub === 'workspace' && rest[0] === 'init') {
    const args = rest.slice(1);
    const rootName = positionalAfterFlags(args, ['--members'])[0] ?? '';
    const membersRaw = flagValue(args, ['--members']) ?? '';
    const memberArgs = membersRaw.split(',');
    const res = simulateWorkspaceInit(rootName, memberArgs);
    if (res.ok && res.state) {
      ext(state).workspace = res.state;
    }
    return { handled: true, ok: res.ok, lines: res.lines };
  }

  if (
    cmd === 'uv' &&
    sub === 'sync' &&
    hasFlag(rest, '--package')
  ) {
    const member = flagValue(rest, ['--package']) ?? '';
    const res = simulateWorkspaceSync(member, ext(state).workspace);
    return { handled: true, ok: res.ok, lines: res.lines };
  }

  // 11. PEP 735 dependency groups: `uv add --group <group> <pkg>` &
  //     `uv sync --group <group>` (plain `uv add`/`uv sync` stay in the core engine)
  if (cmd === 'uv' && sub === 'add' && hasFlag(rest, '--group')) {
    const group = flagValue(rest, ['--group']) ?? '';
    const pkgs = positionalAfterFlags(rest, ['--group']);
    const res = simulateGroupAdd(group, pkgs, ext(state).dependencyGroups);
    if (res.ok && res.groups) {
      ext(state).dependencyGroups = res.groups;
    }
    return { handled: true, ok: res.ok, lines: res.lines };
  }

  if (cmd === 'uv' && sub === 'sync' && hasFlag(rest, '--group')) {
    const group = flagValue(rest, ['--group']) ?? '';
    const res = simulateGroupSync(group, ext(state).dependencyGroups);
    return { handled: true, ok: res.ok, lines: res.lines };
  }

  // 12. PEP 723 inline scripts: `uv init --script`, `uv add --script`,
  //     `uv run --script` (plain `uv init`/`uv run` stay in the core engine)
  if (cmd === 'uv' && sub === 'init' && hasFlag(rest, '--script')) {
    const file = flagValue(rest, ['--script']) ?? '';
    const python = flagValue(rest, ['--python', '-p']);
    const res = simulateScriptInit(file, [], ext(state).scriptMetadata, { python });
    if (res.ok && res.scripts) {
      ext(state).scriptMetadata = res.scripts;
    }
    return { handled: true, ok: res.ok, lines: res.lines };
  }

  if (cmd === 'uv' && sub === 'add' && hasFlag(rest, '--script')) {
    const file = flagValue(rest, ['--script']) ?? '';
    const pkgs = positionalAfterFlags(rest, ['--script']);
    const res = simulateScriptInit(file, pkgs, ext(state).scriptMetadata, { requireDeps: true });
    if (res.ok && res.scripts) {
      ext(state).scriptMetadata = res.scripts;
    }
    return { handled: true, ok: res.ok, lines: res.lines };
  }

  if (cmd === 'uv' && sub === 'run' && hasFlag(rest, '--script')) {
    const file = flagValue(rest, ['--script']) ?? '';
    const res = simulateScriptRun(file, ext(state).scriptMetadata);
    return { handled: true, ok: res.ok, lines: res.lines };
  }

  // 13. Project layout audit & [project.scripts] entry points (P2.4)
  if (cmd === 'layout' && sub === 'check') {
    const hasSrc = hasFlag(rest, '--src');
    const hasFlat = hasFlag(rest, '--flat');
    if (hasSrc && hasFlat) {
      return {
        handled: true,
        ok: false,
        lines: [
          'error: choose exactly one layout: --src or --flat.',
          'Usage: layout check --src | layout check --flat',
        ],
      };
    }
    if (!hasSrc && !hasFlat) {
      return {
        handled: true,
        ok: false,
        lines: [
          'error: `layout check` needs a layout flag.',
          'Usage: layout check --src | layout check --flat',
        ],
      };
    }
    const res = auditProjectLayout(hasSrc ? 'src' : 'flat');
    return { handled: true, ok: res.ok, lines: res.lines };
  }

  if (cmd === 'script' && sub === 'add') {
    const pos = positionalAfterFlags(rest, []);
    if (pos.length < 2) {
      return {
        handled: true,
        ok: false,
        lines: [
          'error: `script add` needs a CLI name and a <module:func> target.',
          'Usage: script add <cliName> <module:func>',
        ],
      };
    }
    const res = defineEntryPoint(pos[0]!, pos[1]!, ext(state).projectScripts);
    if (res.ok && res.scripts) {
      ext(state).projectScripts = res.scripts;
    }
    return { handled: true, ok: res.ok, lines: res.lines };
  }

  // 14. Dependency & binary-only policy gates (P2.5)
  if (cmd === 'policy' && sub === 'check') {
    const isLibrary = hasFlag(rest, '--library');
    const isApp = hasFlag(rest, '--app');
    if (isLibrary === isApp) {
      return {
        handled: true,
        ok: false,
        lines: [
          'error: `policy check` needs exactly one mode: --library or --app.',
          'Usage: policy check --library <spec...> | policy check --app <spec...>',
        ],
      };
    }
    const kind = isLibrary ? 'library' : 'app';
    const specs = positionalAfterFlags(rest, []);
    if (specs.length === 0) {
      return {
        handled: true,
        ok: false,
        lines: [
          `error: no dependency specs given for --${kind}.`,
          `Usage: policy check --${kind} <spec...>`,
        ],
      };
    }
    const res = auditDependencyPolicy(kind, specs, {
      hasLockfile: Boolean(state.files.uvLock),
    });
    return { handled: true, ok: res.ok, lines: res.lines };
  }

  if (cmd === 'policy' && sub === 'binary-only') {
    const pkg = rest[0];
    if (!pkg) {
      return {
        handled: true,
        ok: false,
        lines: ['error: `policy binary-only` needs a package name.', 'Usage: policy binary-only <pkg>'],
      };
    }
    const res = checkBinaryOnlyPolicy(pkg, shipsBinary(pkg));
    return { handled: true, ok: res.ok, lines: res.lines };
  }

  // 15. PEP 751 pylock.toml export & verify (P2.6)
  if (cmd === 'uv' && sub === 'export' && hasFlag(rest, '--format')) {
    const format = flagValue(rest, ['--format']) ?? '';
    if (format !== 'pylock.toml') {
      return {
        handled: true,
        ok: false,
        lines: [
          `error: export format "${format || '(empty)'}" is not simulated.`,
          'Available: --format pylock.toml (PEP 751).',
        ],
      };
    }
    const deps = state.files.pyprojectToml?.dependencies ?? ['requests'];
    const res = exportPylockToml(deps);
    if (res.ok && res.toml !== undefined) {
      ext(state).pylockToml = res.toml;
    }
    return { handled: true, ok: res.ok, lines: res.lines };
  }

  if (cmd === 'pylock' && sub === 'verify') {
    const res = verifyPylockToml(ext(state).pylockToml !== null);
    return { handled: true, ok: res.ok, lines: res.lines };
  }

  // 16. SBOM generation (P3)
  if (cmd === 'sbom' && sub === 'generate') {
    const format = flagValue(rest, ['--format']) ?? 'cyclonedx';
    if (format !== 'cyclonedx') {
      return {
        handled: true,
        ok: false,
        lines: [
          `error: SBOM format "${format}" is not simulated.`,
          'Available: --format cyclonedx (CycloneDX 1.5 JSON).',
        ],
      };
    }
    const projectName = state.files.pyprojectToml?.name ?? 'demo-pkg';
    const deps = state.files.pyprojectToml?.dependencies ?? ['requests'];
    const res = generateCycloneDxSbom(projectName, deps);
    return { handled: true, ok: res.ok, lines: res.lines };
  }

  // 17. PEP 517/621 & setup.py migration (P5.1)
  if (cmd === 'pyproject' && sub === 'migrate-setup') {
    const name = positionalAfterFlags(rest, [])[0] ?? '';
    const res = migrateSetupPy(name);
    if (res.ok && res.project) {
      ext(state).workingPyproject = res.project;
    }
    return { handled: true, ok: res.ok, lines: res.lines };
  }

  if (cmd === 'pyproject' && sub === 'backend') {
    const backend = positionalAfterFlags(rest, [])[0] ?? '';
    const res = selectBuildBackend(backend);
    return { handled: true, ok: res.ok, lines: res.lines };
  }

  if (cmd === 'pyproject' && sub === 'audit') {
    if (!hasFlag(rest, '--pep621')) {
      return {
        handled: true,
        ok: false,
        lines: [
          'error: `pyproject audit` currently supports --pep621 only.',
          'Usage: pyproject audit --pep621',
        ],
      };
    }
    const res = auditPep621({
      pyprojectToml: ext(state).workingPyproject ?? state.files.pyprojectToml,
    });
    return { handled: true, ok: res.ok, lines: res.lines };
  }

  // 18. Pixi tasks & lockfile workflow (P5.2)
  if (cmd === 'pixi' && sub === 'task' && rest[0] === 'add') {
    const args = rest.slice(1);
    const taskName = args[0] ?? '';
    const command = args.slice(1).join(' ');
    const res = addPixiTask(ext(state).pixi, taskName, command);
    if (res.ok && res.manifest) {
      ext(state).pixi = res.manifest;
    }
    return { handled: true, ok: res.ok, lines: res.lines };
  }

  if (cmd === 'pixi' && sub === 'lock') {
    const res = simulatePixiLock(ext(state).pixi);
    return { handled: true, ok: res.ok, lines: res.lines };
  }

  if (cmd === 'pixi' && sub === 'run') {
    const taskName = rest[0] ?? '';
    const res = simulatePixiRun(taskName, ext(state).pixi.tasks);
    return { handled: true, ok: res.ok, lines: res.lines };
  }

  // 19. Daily-ops commands (conda, uv, pip, poetry)
  if (cmd === 'conda' && sub === 'env' && rest[0] === 'export' && rest.includes('--from-history')) {
    const activeEnv = state.envs.find((e) => e.id === state.activeEnvId);
    const envName = activeEnv?.name ?? state.envs[0]?.name ?? 'data-lab';
    const res = simulateCondaEnvExportFromHistory(envName);
    return { handled: true, ok: res.ok, lines: res.lines };
  }

  if (cmd === 'conda' && sub === 'env' && rest[0] === 'list') {
    const res = simulateCondaEnvList(state.envs.map((e) => e.name));
    return { handled: true, ok: res.ok, lines: res.lines };
  }

  if (cmd === 'conda' && sub === 'env' && rest[0] === 'remove') {
    const name = flagValue(rest.slice(1), ['-n', '--name']) ?? '';
    const res = simulateCondaEnvRemove(name);
    return { handled: true, ok: res.ok, lines: res.lines };
  }

  if (cmd === 'conda' && sub === 'clean' && rest.includes('--all')) {
    const res = simulateCondaClean();
    return { handled: true, ok: res.ok, lines: res.lines };
  }

  if (cmd === 'uv' && sub === 'tree') {
    const deps = state.files.pyprojectToml?.dependencies ?? ['requests', 'flask'];
    const res = simulateUvTree(deps);
    return { handled: true, ok: res.ok, lines: res.lines };
  }

  if (cmd === 'uv' && sub === 'lock' && hasFlag(rest, '--upgrade-package')) {
    const pkg = flagValue(rest, ['--upgrade-package']) ?? '';
    const res = simulateUvUpgradePackage(pkg);
    return { handled: true, ok: res.ok, lines: res.lines };
  }

  if (cmd === 'pip' && sub === 'list' && rest.includes('--outdated')) {
    const res = simulatePipMaintenance('outdated');
    return { handled: true, ok: res.ok, lines: res.lines };
  }

  if (cmd === 'pip' && sub === 'cache' && rest[0] === 'purge') {
    const res = simulatePipMaintenance('cache-purge');
    return { handled: true, ok: res.ok, lines: res.lines };
  }

  if (cmd === 'pip' && sub === 'debug' && rest.includes('--verbose')) {
    const res = simulatePipMaintenance('debug');
    return { handled: true, ok: res.ok, lines: res.lines };
  }

  if (cmd === 'poetry' && sub === 'check') {
    const res = simulatePoetryOps('check');
    return { handled: true, ok: res.ok, lines: res.lines };
  }

  if (cmd === 'poetry' && sub === 'export') {
    const fmt = flagValue(rest, ['-f', '--format']);
    if (fmt && fmt !== 'requirements.txt') {
      return {
        handled: true,
        ok: false,
        lines: [
          `error: unsupported export format "${fmt}".`,
          'Usage: poetry export -f requirements.txt [--without-hashes]',
        ],
      };
    }
    const res = simulatePoetryOps('export', {
      withoutHashes: rest.includes('--without-hashes'),
    });
    return { handled: true, ok: res.ok, lines: res.lines };
  }

  return { handled: false, ok: true, lines: [] };
}
