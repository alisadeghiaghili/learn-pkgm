/**
 * PEP Standards Engines (P2.3): PEP 735 dependency groups & PEP 723 inline script metadata.
 *
 * Pure domain module (no DOM) simulating two modern Python packaging standards:
 * - PEP 735 `[dependency-groups]` in pyproject.toml — dev/CI tooling (lint, test)
 *   kept separate from user-facing `[project.optional-dependencies]`, installed
 *   on demand with `uv sync --group <group>`.
 * - PEP 723 inline script metadata — a `# /// script` block inside a .py file,
 *   so `uv run --script` can build an ephemeral, isolated environment from the
 *   dependencies declared in the script itself.
 */

export interface PepResult {
  ok: boolean;
  lines: string[];
}

/** PEP 735 session state: dependency group name -> packages. */
export type DependencyGroups = ReadonlyMap<string, readonly string[]>;

/** PEP 723 session state entry: one script's inline metadata. */
export interface InlineScript {
  deps: string[];
  requiresPython: string;
}

/** PEP 723 session state: script filename -> inline metadata. */
export type InlineScripts = ReadonlyMap<string, InlineScript>;

export interface GroupAddResult extends PepResult {
  /** Updated groups map; present when ok. */
  groups?: Map<string, string[]>;
}

export interface ScriptInitResult extends PepResult {
  /** Updated scripts map; present when ok. */
  scripts?: Map<string, InlineScript>;
}

const GROUP_ADD_USAGE = 'Usage: uv add --group <group> <pkg>';

const SEPARATION_NOTE = [
  'Why [dependency-groups] is separate from [project.optional-dependencies]:',
  '  - dependency-groups (PEP 735): dev/CI tooling like lint & test — installed',
  '    only on demand with `uv sync --group`, never published to or installed by users.',
  '  - optional-dependencies: user-facing extras — shipped with the package and',
  '    selected at install time (`pip install pkg[extra]`, `uv add "pkg[extra]"`).',
];

function renderGroupsToml(groups: DependencyGroups): string[] {
  const lines: string[] = ['[dependency-groups]'];
  for (const name of [...groups.keys()].sort()) {
    const list = groups.get(name) ?? [];
    lines.push(`${name} = [${list.map((p) => `"${p}"`).join(', ')}]`);
  }
  return lines;
}

/**
 * Simulate `uv add --group <group> <pkg>`: add packages to a PEP 735
 * dependency group and render the resulting `[dependency-groups]` TOML.
 */
export function simulateGroupAdd(
  group: string,
  packages: readonly string[],
  groups: DependencyGroups = new Map(),
): GroupAddResult {
  const name = group.trim();
  const pkgs = packages.map((p) => p.trim()).filter((p) => p.length > 0);

  if (!name) {
    return { ok: false, lines: ['error: `uv add --group` requires a group name.', GROUP_ADD_USAGE] };
  }
  if (pkgs.length === 0) {
    return {
      ok: false,
      lines: [`error: no package given for group "${name}".`, GROUP_ADD_USAGE],
    };
  }

  const next = new Map<string, string[]>();
  for (const [g, list] of groups) next.set(g, [...list]);
  const merged = [...new Set([...(next.get(name) ?? []), ...pkgs])];
  next.set(name, merged);

  const lines: string[] = [
    `Adding ${pkgs.join(', ')} to dependency group "${name}"...`,
    '',
    '# ./pyproject.toml',
    '[project]',
    'name = "demo-pkg"',
    'version = "0.1.0"',
    '',
    ...renderGroupsToml(next),
    '',
    ...SEPARATION_NOTE,
    '',
    `Added ${pkgs.join(', ')} to group "${name}" (${merged.length} package(s) in group).`,
    `Run \`uv sync --group ${name}\` to install the base project plus this group.`,
  ];
  return { ok: true, lines, groups: next };
}

/**
 * Simulate `uv sync --group <group>`: install the base project dependencies
 * plus the requested PEP 735 dependency group.
 */
export function simulateGroupSync(group: string, groups: DependencyGroups): PepResult {
  const name = group.trim();
  if (!name) {
    return {
      ok: false,
      lines: ['error: `uv sync --group` requires a group name.', 'Usage: uv sync --group <group>'],
    };
  }

  const members = groups.get(name);
  if (!members || members.length === 0) {
    const known = [...groups.keys()].sort();
    return {
      ok: false,
      lines: [
        `error: dependency group "${name}" is not defined in [dependency-groups].`,
        known.length > 0
          ? `Known groups: ${known.join(', ')}.`
          : 'No groups defined yet — use `uv add --group <group> <pkg>` first.',
      ],
    };
  }

  const lines: string[] = [
    `Resolving base dependencies + group "${name}" against uv.lock...`,
    'Installed base project dependencies.',
    ...members.map((p) => `Installed/verified ${p} (dependency group "${name}")`),
    `Sync complete: base + ${members.length} package(s) from group "${name}" are installed.`,
  ];
  return { ok: true, lines };
}

/** Render a PEP 723 `# /// script` block plus a minimal script body. */
export function renderInlineScript(
  filename: string,
  deps: readonly string[],
  requiresPython: string,
): string[] {
  const stem = filename.replace(/\.py$/i, '');
  const depBlock =
    deps.length === 0
      ? ['# dependencies = []']
      : ['# dependencies = [', ...deps.map((d) => `#   "${d}",`), '# ]'];
  return [
    '# /// script',
    `# requires-python = ">=${requiresPython}"`,
    ...depBlock,
    '# ///',
    '',
    'def main() -> None:',
    `    print("Hello from ${stem}!")`,
    '',
    '',
    'if __name__ == "__main__":',
    '    main()',
  ];
}

/**
 * Simulate `uv init --script <file.py> [--python X]` and
 * `uv add --script <file.py> <pkg>`: create or update the PEP 723 inline
 * metadata block of a script.
 */
export function simulateScriptInit(
  filename: string,
  deps: readonly string[],
  scripts: InlineScripts = new Map(),
  opts: { python?: string; requireDeps?: boolean } = {},
): ScriptInitResult {
  const file = filename.trim();
  const pkgs = deps.map((d) => d.trim()).filter((d) => d.length > 0);

  if (!file) {
    return {
      ok: false,
      lines: [
        'error: a script filename is required.',
        'Usage: uv init --script <file.py> [--python 3.12] · uv add --script <file.py> <pkg>',
      ],
    };
  }
  if (opts.requireDeps && pkgs.length === 0) {
    return {
      ok: false,
      lines: [`error: no package given for ${file}.`, `Usage: uv add --script <file.py> <pkg>`],
    };
  }

  const existing = scripts.get(file);
  const python = (opts.python ?? '').trim() || existing?.requiresPython || '3.12';
  const merged = [...new Set([...(existing?.deps ?? []), ...pkgs])];

  const next = new Map<string, InlineScript>();
  for (const [name, meta] of scripts) {
    next.set(name, { deps: [...meta.deps], requiresPython: meta.requiresPython });
  }
  next.set(file, { deps: merged, requiresPython: python });

  const lines: string[] = [
    existing ? `Updating inline script metadata for ${file}...` : `Initializing inline script metadata for ${file}...`,
    '',
    `# ./${file}`,
    ...renderInlineScript(file, merged, python),
    '',
    pkgs.length > 0
      ? `Added ${pkgs.join(', ')} to the inline dependencies of ${file}.`
      : `Created ${file} with an empty inline dependency list.`,
    `Run it with \`uv run --script ${file}\`.`,
  ];
  return { ok: true, lines, scripts: next };
}

/**
 * Simulate `uv run --script <file.py>`: build an ephemeral, isolated
 * environment from the script's inline metadata and run it.
 */
export function simulateScriptRun(filename: string, scripts: InlineScripts): PepResult {
  const file = filename.trim();
  if (!file) {
    return {
      ok: false,
      lines: ['error: a script filename is required.', 'Usage: uv run --script <file.py>'],
    };
  }

  const meta = scripts.get(file);
  if (!meta) {
    return {
      ok: false,
      lines: [
        `error: ${file} has no inline script metadata (or does not exist).`,
        `Create it with \`uv init --script ${file}\` or \`uv add --script ${file} <pkg>\` (PEP 723).`,
      ],
    };
  }

  const stem = file.replace(/\.py$/i, '');
  const resolved =
    meta.deps.length > 0
      ? `Resolved ${meta.deps.length} direct package(s) (${meta.deps.join(', ')}) + transitive in 12ms.`
      : 'Resolved 0 direct packages in 12ms.';

  const lines: string[] = [
    `Reading inline script metadata from ${file}...`,
    `requires-python = ">=${meta.requiresPython}", ${meta.deps.length} inline dependency(ies).`,
    'Creating ephemeral environment isolated from the project...',
    resolved,
    'Installed packages in 45ms.',
    `Running ${file}...`,
    `Hello from ${stem}!`,
    'Script finished with exit code 0.',
  ];
  return { ok: true, lines };
}