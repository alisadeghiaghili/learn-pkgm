/**
 * OS picker (learn-sql dialect-modal parity): path addressing differs per
 * operating system, so the learner picks Windows / macOS / Linux and the
 * simulator shows that OS's activation & interpreter paths. This file covers
 * the pure core module `src/core/os.ts`; engine wiring is in os-engine.test.ts
 * and the picker UI in app-smoke.test.ts.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  OS_KEY,
  OSES,
  activateHint,
  condaSitePackages,
  detectOs,
  getOs,
  isOs,
  loadOs,
  resetOs,
  saveOs,
  setOs,
  venvPythonPath,
  venvSitePackages,
  type Os,
} from '../src/core/os';

/** Minimal localStorage stub for the node test environment. */
function stubStorage(): Map<string, string> {
  const store = new Map<string, string>();
  (globalThis as Record<string, unknown>).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, String(v)),
    removeItem: (k: string) => void store.delete(k),
  };
  return store;
}

function clearStorage(): void {
  delete (globalThis as Record<string, unknown>).localStorage;
}

beforeEach(() => {
  resetOs();
  stubStorage();
});

afterEach(() => {
  clearStorage();
});

describe('OS catalogue', () => {
  it('offers exactly windows / macos / linux', () => {
    expect([...OSES]).toEqual(['windows', 'macos', 'linux']);
  });

  it('isOs narrows valid ids only', () => {
    expect(isOs('windows')).toBe(true);
    expect(isOs('macos')).toBe(true);
    expect(isOs('linux')).toBe(true);
    expect(isOs('plan9')).toBe(false);
    expect(isOs('')).toBe(false);
  });
});

describe('detectOs', () => {
  it('maps user-agent strings to an OS', () => {
    expect(
      detectOs('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'),
    ).toBe('windows');
    expect(
      detectOs('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15'),
    ).toBe('macos');
    expect(detectOs('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36')).toBe('linux');
  });

  it('falls back to linux for unknown / empty agents', () => {
    expect(detectOs('')).toBe('linux');
    expect(detectOs('curl/8.4.0')).toBe('linux');
  });
});

describe('persistence (localStorage)', () => {
  it('saveOs writes the chosen id under the project key', () => {
    saveOs('macos');
    const store = (globalThis as Record<string, unknown>).localStorage as {
      getItem: (k: string) => string | null;
    };
    expect(store.getItem(OS_KEY)).toBe('macos');
  });

  it('setOs updates the in-memory choice and persists it', () => {
    setOs('windows');
    expect(getOs()).toBe('windows');
    expect(loadOs()).toBe('windows');
  });

  it('loadOs falls back to detection when nothing (or junk) is stored', () => {
    expect(loadOs()).toBe(detectOs(''));
    // A junk value in storage (e.g. written by an older build) must not stick.
    saveOs('solaris' as Os);
    expect(loadOs()).toBe(detectOs(''));
  });

  it('resetOs drops the cached choice so loadOs re-reads storage', () => {
    setOs('macos');
    resetOs();
    saveOs('linux');
    expect(getOs()).toBe('linux');
  });
});

describe('per-OS path helpers', () => {
  it('activateHint: Windows uses Scripts\\activate, unix uses source …/bin/activate', () => {
    expect(activateHint('.venv', 'windows')).toBe('.venv\\Scripts\\activate');
    expect(activateHint('.venv', 'macos')).toBe('source .venv/bin/activate');
    expect(activateHint('.venv', 'linux')).toBe('source .venv/bin/activate');
    expect(activateHint('prod', 'windows')).toBe('prod\\Scripts\\activate');
  });

  it('venvPythonPath: Scripts\\python.exe on Windows, bin/python on unix', () => {
    // Windows form: every separator is a backslash (the sandbox cwd '/project'
    // renders as the rooted '\\project').
    expect(venvPythonPath('/project', '.venv', 'windows')).toBe(
      '\\project\\.venv\\Scripts\\python.exe',
    );
    expect(venvPythonPath('/project', '.venv', 'macos')).toBe('/project/.venv/bin/python');
    expect(venvPythonPath('/project', '.venv', 'linux')).toBe('/project/.venv/bin/python');
  });

  it('venvSitePackages: Lib\\site-packages on Windows, lib/pythonX.Y/site-packages on unix', () => {
    expect(venvSitePackages('/project', '.venv', '3.12', 'windows')).toBe(
      '\\project\\.venv\\Lib\\site-packages',
    );
    expect(venvSitePackages('/project', '.venv', '3.12', 'linux')).toBe(
      '/project/.venv/lib/python3.12/site-packages',
    );
  });

  it('condaSitePackages: Lib\\site-packages on Windows, lib/pythonX.Y/site-packages on unix', () => {
    expect(condaSitePackages('demo', '3.12', 'windows')).toBe(
      '~\\miniconda3\\envs\\demo\\Lib\\site-packages',
    );
    expect(condaSitePackages('demo', '3.12', 'macos')).toBe(
      '~/miniconda3/envs/demo/lib/python3.12/site-packages',
    );
  });
});
