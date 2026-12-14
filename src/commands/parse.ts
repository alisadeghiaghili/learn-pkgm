/**
 * Command-line parser for the simulated shell.
 *
 * Accepts real-world-ish forms:
 *   pip install flask==3.0.3
 *   python -m venv .venv
 *   conda create -n demo python=3.12
 *   uv add requests
 *   activate demo
 *   help / levels / goal / undo / reset
 */

import type { ParsedCommand, ToolKind } from '../core/types';

const TOOL_NAMES: Record<string, ToolKind | 'shell'> = {
  pip: 'pip',
  conda: 'conda',
  uv: 'uv',
  poetry: 'poetry',
  'pip-audit': 'shell',
  python: 'shell',
  python3: 'shell',
  source: 'shell',
  activate: 'shell',
  deactivate: 'shell',
  help: 'shell',
  levels: 'shell',
  level: 'shell',
  goal: 'shell',
  show: 'shell',
  undo: 'shell',
  reset: 'shell',
  solution: 'shell',
  hint: 'shell',
  clear: 'shell',
  ls: 'shell',
  list: 'shell',
  sandbox: 'shell',
  echo: 'shell',
  pipx: 'shell',
  '#': 'shell',
};

/** Tokenize respecting simple quotes. */
export function tokenize(input: string): string[] {
  const tokens: string[] = [];
  let current = '';
  let quote: '"' | "'" | null = null;
  for (const ch of input.trim()) {
    if (quote) {
      if (ch === quote) quote = null;
      else current += ch;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (/\s/.test(ch)) {
      if (current) tokens.push(current);
      current = '';
      continue;
    }
    current += ch;
  }
  if (current) tokens.push(current);
  return tokens;
}

/**
 * Parse a single command line into a structured ParsedCommand.
 *
 * Args:
 *   line: raw user input
 *
 * Returns:
 *   ParsedCommand with tool, action, positional args, and flags.
 *
 * Raises:
 *   Never — unknown verbs become tool=shell action=unknown.
 */
export function parseCommand(line: string): ParsedCommand | null {
  const raw = line.trim();
  if (!raw || raw.startsWith('#')) return null;

  const tokens = tokenize(raw);
  if (tokens.length === 0) return null;

  // `python -m venv name`
  if (tokens[0] === 'python' || tokens[0] === 'python3') {
    return parsePython(tokens, raw);
  }

  // `source .venv/bin/activate`
  if (tokens[0] === 'source') {
    return {
      raw,
      tool: 'shell',
      action: 'activate-path',
      args: tokens.slice(1),
      flags: {},
    };
  }

  // `.venv\Scripts\activate` · `.venv/Scripts/activate.bat` · `.\.venv\Scripts\Activate.ps1`
  // · `.venv/bin/activate` — real per-OS activation forms (Phase 0b).
  const actDir = activatePathName(tokens[0]);
  if (actDir) {
    return { raw, tool: 'shell', action: 'activate', args: [actDir], flags: {} };
  }

  const head = tokens[0].toLowerCase();
  // uvx is sugar for `uv tool run`.
  if (head === 'uvx') {
    return {
      raw,
      tool: 'uv',
      action: 'tool',
      args: ['run', ...tokens.slice(1)],
      flags: {},
    };
  }
  const tool = TOOL_NAMES[head];
  if (!tool) {
    return {
      raw,
      tool: 'shell',
      action: 'unknown',
      args: tokens,
      flags: {},
    };
  }

  if (tool === 'shell') {
    return {
      raw,
      tool: 'shell',
      action: head,
      args: tokens.slice(1),
      flags: parseFlags(tokens.slice(1)),
    };
  }

  // pip / conda / uv — next non-flag token is the subcommand
  let i = 1;
  while (i < tokens.length && tokens[i].startsWith('-') && tokens[i] !== '-') {
    i++;
  }
  const action = (tokens[i] ?? '').toLowerCase();
  const rest = tokens.slice(i + 1);
  return {
    raw,
    tool,
    action,
    args: rest.filter((t) => !t.startsWith('-')),
    flags: parseFlags(tokens.slice(1)),
  };
}

function parsePython(tokens: string[], raw: string): ParsedCommand {
  // python -m venv NAME
  const mIdx = tokens.indexOf('-m');
  if (mIdx >= 0 && tokens[mIdx + 1] === 'venv') {
    return {
      raw,
      tool: 'shell',
      action: 'venv',
      args: tokens.slice(mIdx + 2),
      flags: {},
    };
  }
  // python -m pip … — the most common real invocation form (Phase 0b).
  // Re-parse WITH the pip prefix so `python -m pip check` routes to pip check,
  // not to an unknown shell command.
  if (mIdx >= 0 && (tokens[mIdx + 1] === 'pip' || tokens[mIdx + 1] === 'pip3')) {
    const rest = tokens.slice(mIdx + 2);
    if (rest.length > 0) {
      const routed = parseCommand(`pip ${rest.join(' ')}`);
      if (routed) return { ...routed, raw };
    }
    return { raw, tool: 'pip', action: '', args: [], flags: {} };
  }
  return {
    raw,
    tool: 'shell',
    action: 'python',
    args: tokens.slice(1),
    flags: {},
  };
}

/**
 * Extract the env directory name from a real activation path:
 *   `dir/Scripts/activate`, `dir\Scripts\activate.bat`,
 *   `.\dir\Scripts\Activate.ps1`, `dir/bin/activate`.
 * Returns null when the token is not an activation path.
 */
function activatePathName(token: string): string | null {
  const parts = token.split(/[/\\]/);
  for (let i = 1; i < parts.length; i++) {
    const seg = parts[i].toLowerCase();
    if ((seg === 'scripts' || seg === 'bin') && i + 1 < parts.length) {
      const next = parts[i + 1].toLowerCase();
      if (next.startsWith('activate')) return parts[i - 1] || null;
    }
  }
  return null;
}

/** Long flags that are pure switches — they must never consume the next token. */
const BOOLEAN_LONG_FLAGS = new Set([
  'require-hashes',
  'require-attestations',
  'no-deps',
  'upgrade',
  'force-reinstall',
  'dev',
  'no-dev',
  'frozen',
  'locked',
]);

function parseFlags(tokens: string[]): Record<string, string | boolean> {
  const flags: Record<string, string | boolean> = {};
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (!t.startsWith('-')) continue;
    if (t.startsWith('--')) {
      const eq = t.indexOf('=');
      if (eq > 0) {
        flags[t.slice(2, eq)] = t.slice(eq + 1);
      } else {
        const key = t.slice(2);
        if (BOOLEAN_LONG_FLAGS.has(key)) {
          flags[key] = true;
          continue;
        }
        const next = tokens[i + 1];
        if (next && !next.startsWith('-')) {
          flags[key] = next;
          i++;
        } else {
          flags[key] = true;
        }
      }
    } else {
      // short flags: -n name, -r file, -f, -c constraint, -p python
      const key = t.slice(1);
      const next = tokens[i + 1];
      if (key === 'n' || key === 'r' || key === 'f' || key === 'p' || key === 'c') {
        if (next && !next.startsWith('-')) {
          flags[key] = next;
          flags[
            { n: 'name', r: 'requirement', f: 'file', p: 'python', c: 'constraint' }[key]!
          ] = next;
          i++;
        }
      } else {
        flags[key] = true;
      }
    }
  }
  return flags;
}

/** Split `;`-separated command lists. */
export function splitCommands(line: string): string[] {
  return line
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && !s.startsWith('#'));
}
