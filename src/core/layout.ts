/**
 * Project Layout & Entry-Point Engines (P2.4).
 *
 * Pure domain module (no DOM) simulating two packaging-structure topics:
 * - The `src/` layout audit: why keeping the package inside `src/` prevents
 *   accidental imports of uninstalled local code during pytest, while a flat
 *   layout can shadow installed wheels.
 * - `[project.scripts]` console entry points: TOML rendering plus a simulated
 *   `uv run <cliName>` execution.
 */

export interface LayoutResult {
  ok: boolean;
  lines: string[];
  /** Updated entry-point map (cliName -> module:func); present when ok. */
  scripts?: Map<string, string>;
}

export type ProjectLayout = 'flat' | 'src';

const SCRIPTS_USAGE = 'Usage: script add <cliName> <module:func>';

/**
 * Audit a project layout, explaining the import-shadowing tradeoff between
 * `src/` and flat layouts during test runs.
 */
export function auditProjectLayout(mode: ProjectLayout): LayoutResult {
  if (mode === 'src') {
    const lines = [
      'Layout audit: src/ layout (project root holds src/<pkg>/ and tests/)',
      '✓ The package lives OUTSIDE the project root, so pytest cannot import it',
      '  directly from the working directory — only the INSTALLED distribution',
      '  is importable during the test run.',
      '✓ Accidental imports of uninstalled local code are impossible: `import mypkg`',
      '  resolves to site-packages, so a missing artifact, missing package data, or',
      '  wrong entry point fails the run instead of hiding behind a local directory.',
      '✓ Kills the "passes before `pip install .`, breaks after" false-green class.',
      'Verdict: src/ layout RECOMMENDED for libraries — it tests the artifact users get.',
    ];
    return { ok: true, lines };
  }
  if (mode === 'flat') {
    const lines = [
      'Layout audit: flat layout (pkg/ at the project root)',
      '⚠ The project root is on sys.path during pytest, so `import mypkg` resolves',
      '  to the LOCAL directory first — it can SHADOW an installed wheel of the same name.',
      '⚠ Tests can pass against uninstalled local code while the built wheel is broken',
      '  (missing package data, wrong entry points): the classic false-green.',
      '⚠ `pip install -e .` reproduces the same shadowing, so dev and prod diverge.',
      'Verdict: flat/ layout is acceptable for applications & scripts — RISKY for libraries.',
    ];
    return { ok: true, lines };
  }
  return {
    ok: false,
    lines: [
      `error: unknown layout mode "${mode}".`,
      'Usage: auditProjectLayout("flat" | "src")',
    ],
  };
}

/**
 * Render a `[project.scripts]` console entry point (`<cliName> = "<target>"`)
 * and simulate running it via `uv run <cliName>`.
 */
export function defineEntryPoint(
  cliName: string,
  target: string,
  existing: ReadonlyMap<string, string> = new Map(),
): LayoutResult {
  const cli = cliName.trim();
  const tgt = target.trim();

  if (!cli) {
    return { ok: false, lines: ['error: a CLI name is required.', SCRIPTS_USAGE] };
  }
  if (!/^[\w.-]+:[\w.]+$/.test(tgt)) {
    return {
      ok: false,
      lines: [
        `error: invalid entry-point target "${tgt || '(empty)'}" — expected <module:func>, e.g. demo.cli:main.`,
        SCRIPTS_USAGE,
      ],
    };
  }

  const next = new Map<string, string>();
  for (const [name, t] of existing) next.set(name, t);
  next.set(cli, tgt);

  const table = [...next.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, t]) => `${name} = "${t}"`);

  const lines: string[] = [
    `Registering console script "${cli}" -> ${tgt}...`,
    '',
    '# ./pyproject.toml',
    '[project]',
    'name = "demo-pkg"',
    'version = "0.1.0"',
    '',
    '[project.scripts]',
    ...table,
    '',
    `Wrote [project.scripts]: ${cli} = "${tgt}"`,
    'uv places the script next to the environment interpreter, so it is on PATH',
    'inside the project env (and in ~/.local/bin for `uv tool install`).',
    '',
    `$ uv run ${cli}`,
    `Hello from ${cli}! (entry point ${tgt}, simulated execution)`,
    `${cli} finished with exit code 0.`,
  ];
  return { ok: true, lines, scripts: next };
}