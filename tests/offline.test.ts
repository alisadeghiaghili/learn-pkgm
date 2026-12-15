import { beforeEach, describe, expect, it } from 'vitest';
import { resetOfflineWheelhouses, runExtendedCommand } from '../src/commands/extended';
import { createEmptyState } from '../src/core/state';

describe('Air-gapped offline installation (P1.1)', () => {
  beforeEach(() => {
    resetOfflineWheelhouses();
  });

  it('downloads transitive wheels into wheelhouse and installs strictly offline', () => {
    const state = createEmptyState();
    const dl = runExtendedCommand('pip download -d wheelhouse requests', state);
    expect(dl.handled).toBe(true);
    expect(dl.ok).toBe(true);
    expect(dl.lines.join('\n')).toContain('requests-2.32.3-py3-none-any.whl');
    expect(dl.lines.join('\n')).toContain('urllib3-2.2.3-py3-none-any.whl');

    const inst = runExtendedCommand('pip install --no-index --find-links wheelhouse requests', state);
    expect(inst.handled).toBe(true);
    expect(inst.ok).toBe(true);
    expect(inst.lines.join('\n')).toContain('Successfully installed');
    expect(inst.lines.join('\n')).toContain('requests-2.32.3');
  });

  it('fails when installing offline from an empty wheelhouse', () => {
    const state = createEmptyState();
    const inst = runExtendedCommand('pip install --no-index --find-links wheelhouse flask', state);
    expect(inst.handled).toBe(true);
    expect(inst.ok).toBe(false);
    expect(inst.lines.join('\n')).toContain('No matching distribution found');
  });

  it('blocks sdist packages when --only-binary=:all: is passed', () => {
    const state = createEmptyState();
    const dl = runExtendedCommand(
      'pip download -d wheelhouse --only-binary=:all: legacy-sdist-pkg',
      state,
    );
    expect(dl.handled).toBe(true);
    expect(dl.ok).toBe(false);
    expect(dl.lines.join('\n')).toContain('--only-binary=:all:');
  });
});
