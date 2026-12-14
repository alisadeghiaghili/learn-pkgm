/**
 * OS-aware engine output (learn-sql dialect parity): the terminal shows the
 * activation / interpreter / site-packages paths of the OS the learner picked
 * (OS picker). Every activation FORM still parses regardless of the choice —
 * the picker only shapes what the simulator prints.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { execute } from '../src/commands/exec';
import { parseCommand } from '../src/commands/parse';
import { resetOs, setOs } from '../src/core/os';
import { stateFromStart } from '../src/core/state';
import { emptyState, venv } from './helpers';
import type { ProjectState } from '../src/core/types';

function run(state: ProjectState, line: string) {
  const cmd = parseCommand(line);
  if (!cmd) throw new Error(`test bug: unparseable line: ${line}`);
  return execute(state, cmd);
}

function text(out: ReturnType<typeof run>): string {
  return out.result.lines.join('\n');
}

beforeEach(() => {
  resetOs();
});

describe('OS picker → engine output', () => {
  it('uv venv prints the activation hint of the chosen OS', () => {
    setOs('windows');
    expect(text(run(emptyState(), 'uv venv'))).toContain(
      'Activate with: .venv\\Scripts\\activate',
    );
    setOs('linux');
    expect(text(run(emptyState(), 'uv venv'))).toContain(
      'Activate with: source .venv/bin/activate',
    );
    setOs('macos');
    expect(text(run(emptyState(), 'uv venv'))).toContain(
      'Activate with: source .venv/bin/activate',
    );
  });

  it('python -m venv prints the activation hint of the chosen OS', () => {
    setOs('macos');
    expect(text(run(emptyState(), 'python -m venv .venv'))).toContain(
      'Activate with: source .venv/bin/activate',
    );
    setOs('windows');
    expect(text(run(emptyState(), 'python -m venv .venv'))).toContain(
      '.venv\\Scripts\\activate',
    );
  });

  it('the no-active-env hint shows the chosen OS activation form', () => {
    setOs('windows');
    expect(text(run(emptyState(), 'pip install requests'))).toContain(
      '.venv\\Scripts\\activate',
    );
    setOs('linux');
    expect(text(run(emptyState(), 'pip install requests'))).toContain(
      'source .venv/bin/activate',
    );
  });

  it('python -c prints the interpreter path of the chosen OS', () => {
    setOs('windows');
    expect(text(run(venv('.venv'), 'python -c "import sys"'))).toContain(
      '\\project\\.venv\\Scripts\\python.exe',
    );
    setOs('linux');
    expect(text(run(venv('.venv'), 'python -c "import sys"'))).toContain(
      '/project/.venv/bin/python',
    );
  });

  it('pip show Location follows the OS site-packages layout', () => {
    const state = stateFromStart({
      envs: [
        {
          name: '.venv',
          kind: 'venv',
          python: '3.12',
          packages: [{ name: 'requests', version: '2.32.3' }],
        },
      ],
      activeEnv: '.venv',
    });
    setOs('windows');
    expect(text(run(state, 'pip show requests'))).toContain(
      'Location: \\project\\.venv\\Lib\\site-packages',
    );
    setOs('linux');
    expect(text(run(state, 'pip show requests'))).toContain(
      'Location: /project/.venv/lib/python3.12/site-packages',
    );
  });

  it('conda env site-packages follows the OS layout too', () => {
    const state = stateFromStart({
      envs: [
        {
          name: 'demo',
          kind: 'conda',
          python: '3.12',
          packages: [{ name: 'requests', version: '2.32.3' }],
        },
      ],
      activeEnv: 'demo',
    });
    setOs('windows');
    expect(text(run(state, 'pip show requests'))).toContain(
      'Location: ~\\miniconda3\\envs\\demo\\Lib\\site-packages',
    );
    setOs('linux');
    expect(text(run(state, 'pip show requests'))).toContain(
      'Location: ~/miniconda3/envs/demo/lib/python3.12/site-packages',
    );
  });

  it('every activation form still works under any OS choice (paths are accepted, not enforced)', () => {
    for (const os of ['windows', 'macos', 'linux'] as const) {
      setOs(os);
      const s1 = run(emptyState(), 'python -m venv .venv');
      expect(s1.result.ok, `venv create under ${os}`).toBe(true);
      const s2 = execute(s1.state, parseCommand('source .venv/bin/activate')!);
      expect(s2.result.ok, `unix form under ${os}`).toBe(true);
      const s3 = execute(s2.state, parseCommand('.venv\\Scripts\\activate')!);
      expect(s3.result.ok, `windows form under ${os}`).toBe(true);
      const s4 = execute(s3.state, parseCommand('.venv/Scripts/activate.bat')!);
      expect(s4.result.ok, `cmd form under ${os}`).toBe(true);
      const s5 = execute(s4.state, parseCommand('.\\.venv\\Scripts\\Activate.ps1')!);
      expect(s5.result.ok, `powershell form under ${os}`).toBe(true);
    }
  });
});
