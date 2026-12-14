import { describe, expect, it } from 'vitest';
import { runExtendedCommand } from '../src/commands/extended';
import { createEmptyState } from '../src/core/state';

describe('Extended terminal command router (Phase 17)', () => {
  it('handles uv build, twine check, and uv publish --oidc', () => {
    const s = createEmptyState();
    s.files.pyprojectToml = { name: 'demo-pkg', dependencies: ['requests'] };

    expect(runExtendedCommand('uv build', s).ok).toBe(true);
    expect(runExtendedCommand('twine check', s).lines.join('\n')).toContain('PASSED');

    const pub = runExtendedCommand('uv publish --testpypi --oidc', s);
    expect(pub.ok).toBe(true);
    expect(pub.lines.join('\n')).toContain('test.pypi.org');
  });

  it('handles wheel check with --alpine musl diagnosis', () => {
    const s = createEmptyState();
    const res = runExtendedCommand(
      'wheel check numpy-2.1.3-cp312-cp312-manylinux_2_17_x86_64.whl --alpine',
      s,
    );
    expect(res.handled).toBe(true);
    expect(res.ok).toBe(false);
    expect(res.lines.join('\n')).toContain('musl');
  });

  it('handles diagnose, advise, pixi, docker, and audit-policy', () => {
    const s = createEmptyState();

    expect(runExtendedCommand('diagnose externally-managed-environment', s).lines[0]).toContain(
      'pep-668',
    );
    expect(runExtendedCommand('advise --native', s).lines[0]).toContain('pixi');
    expect(runExtendedCommand('pixi init sci-lab', s).lines.join('\n')).toContain('conda-forge');
    expect(runExtendedCommand('docker init-uv', s).lines.join('\n')).toContain('python:3.12-slim');

    const audit = runExtendedCommand('audit-policy request --extra-index-url', s);
    expect(audit.ok).toBe(false);
    expect(audit.lines.join('\n')).toContain('typosquat');
  });
});
