/**
 * OS picker (learn-sql dialect-modal parity): path addressing differs per
 * operating system — `source .venv/bin/activate` on macOS/Linux,
 * `.venv\Scripts\activate` on Windows — so the learner picks their system and
 * the simulator shows that OS's activation, interpreter, and site-packages
 * paths. The choice is a UI preference (localStorage), NOT project state:
 * every activation form keeps parsing regardless of the pick (see
 * commands/parse.ts — per-OS activation forms, Phase 0b).
 */

export type Os = 'windows' | 'macos' | 'linux';

/** Picker order: Windows, macOS, Linux. */
export const OSES: readonly Os[] = ['windows', 'macos', 'linux'];

/** Display labels — locale-independent (proper nouns). */
export const OS_LABELS: Record<Os, string> = {
  windows: 'Windows',
  macos: 'macOS',
  linux: 'Linux',
};

/** localStorage key for the persisted choice. */
export const OS_KEY = 'learn-pkgm-os';

export function isOs(value: string | null | undefined): value is Os {
  return !!value && (OSES as readonly string[]).includes(value);
}

/**
 * Best-effort OS guess from a user-agent string. Unknown agents (and the node
 * test environment) fall back to 'linux' — the picker lets the learner fix it.
 */
export function detectOs(
  userAgent: string = typeof navigator !== 'undefined' ? navigator.userAgent : '',
): Os {
  const ua = userAgent.toLowerCase();
  if (ua.includes('windows') || ua.includes('win32') || ua.includes('win64')) return 'windows';
  if (ua.includes('mac os') || ua.includes('macintosh') || ua.includes('mac_powerpc')) {
    return 'macos';
  }
  return 'linux';
}

/** Saved choice when valid, otherwise the detection fallback. */
export function loadOs(): Os {
  try {
    const saved = localStorage.getItem(OS_KEY);
    if (isOs(saved)) return saved;
  } catch {
    /* private mode / node — fall through to detection */
  }
  return detectOs();
}

export function saveOs(os: Os): void {
  try {
    localStorage.setItem(OS_KEY, os);
  } catch {
    /* ignore quota / blocked storage — the choice stays in memory */
  }
}

let current: Os | null = null;

/** The active OS choice (lazily loaded from storage / detection). */
export function getOs(): Os {
  if (current === null) current = loadOs();
  return current;
}

/** Change the active OS and persist it. */
export function setOs(os: Os): void {
  current = os;
  saveOs(os);
}

/** Drop the cached choice (tests; next getOs() re-reads storage). */
export function resetOs(): void {
  current = null;
}

// ── Per-OS path forms ──────────────────────────────────────────────────────
// Windows joins with backslashes (the sandbox cwd '/project' renders as the
// rooted '\project'); unix keeps forward slashes.

/** The activation command real terminals print after creating an env. */
export function activateHint(envName: string, os: Os): string {
  return os === 'windows'
    ? `${envName}\\Scripts\\activate`
    : `source ${envName}/bin/activate`;
}

/** `sys.executable` inside an env. */
export function venvPythonPath(cwd: string, envName: string, os: Os): string {
  return os === 'windows'
    ? `${cwd.replace(/\//g, '\\')}\\${envName}\\Scripts\\python.exe`
    : `${cwd}/${envName}/bin/python`;
}

/** System python when no env is active (Windows ships a drive-style path). */
export function systemPythonPath(os: Os): string {
  return os === 'windows' ? 'C:\\Python312\\python.exe' : '/usr/bin/python';
}

/** venv site-packages: `Lib\site-packages` (Win) vs `lib/pythonX.Y/…` (unix). */
export function venvSitePackages(
  cwd: string,
  envName: string,
  python: string,
  os: Os,
): string {
  return os === 'windows'
    ? `${cwd.replace(/\//g, '\\')}\\${envName}\\Lib\\site-packages`
    : `${cwd}/${envName}/lib/python${python}/site-packages`;
}

/** conda env site-packages (miniconda shelf). */
export function condaSitePackages(envName: string, python: string, os: Os): string {
  return os === 'windows'
    ? `~\\miniconda3\\envs\\${envName}\\Lib\\site-packages`
    : `~/miniconda3/envs/${envName}/lib/python${python}/site-packages`;
}

// ── Activation equivalence (hint/solution progress) ────────────────────────

/**
 * Canonical key for an activation step — every real form collapses to
 * `activate:<env>` so solution progress treats them as the same step:
 * parse.ts accepts all of them (per-OS activation forms, Phase 0b), and the
 * terminal "next command" hint must follow the learner's form, not the
 * solution array's spelling.
 *
 * Returns null for anything that is not an activation command.
 */
export function canonicalActivation(command: string): string | null {
  const n = command.trim().toLowerCase();
  // source .venv/bin/activate · .venv\Scripts\activate · .venv/Scripts/activate.bat
  // · .\.venv\Scripts\Activate.ps1 · .venv/bin/activate
  // The prefix is `source ` or a `.\`/`./` drive-dot prefix — never a bare
  // `.`, which would eat the leading dot of `.venv`.
  let m = n.match(
    /^(?:source\s+|\.[\\\/])?([^\s]+)[\\\/](?:bin|scripts)[\\\/]activate(?:\.[a-z0-9]+)?$/,
  );
  if (m) return `activate:${m[1]}`;
  // Short form: activate .venv
  m = n.match(/^activate\s+([^\s]+)$/);
  if (m) return `activate:${m[1]}`;
  return null;
}

/**
 * Display-only: rewrite unix activation forms into the picked OS's form so
 * hints and the solution reveal show the command the learner will actually
 * type (learn-sql dialect-display parity). Windows: `source X/bin/activate`
 * → `X\Scripts\activate`. Identity on unix picks; works inside ·-separated
 * hint lines.
 */
export function adaptCommandDisplay(text: string, os: Os): string {
  if (os !== 'windows') return text;
  return text.replace(
    /source\s+([^\s·|]+)\/bin\/activate/g,
    (_m, env: string) => `${env}\\Scripts\\activate`,
  );
}
