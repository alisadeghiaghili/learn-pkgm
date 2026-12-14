import { describe, expect, it } from 'vitest';
import { diagnosePackagingError } from '../src/core/troubleshoot';

describe('Real-world packaging troubleshooting engine (Phase 14)', () => {
  it('diagnoses PEP 668 externally-managed-environment', () => {
    const r = diagnosePackagingError('error: externally-managed-environment');
    expect(r.id).toBe('pep-668');
    expect(r.avoid).toContain('--break-system-packages');
  });

  it('diagnoses Jupyter kernel mismatch', () => {
    const r = diagnosePackagingError(
      'ModuleNotFoundError: No module named pandas inside Jupyter notebook kernel',
    );
    expect(r.id).toBe('jupyter-kernel-mismatch');
    expect(r.fixCommands.join('\n')).toContain('ipykernel');
  });

  it('diagnoses wrong-env ModuleNotFoundError', () => {
    const r = diagnosePackagingError("ModuleNotFoundError: No module named 'requests'");
    expect(r.id).toBe('wrong-env-import');
    expect(r.fixCommands).toContain('python -m pip install <pkg>');
  });

  it('diagnoses corporate proxy SSL certificate errors', () => {
    const r = diagnosePackagingError('SSLCertVerificationError: CERTIFICATE_VERIFY_FAILED');
    expect(r.id).toBe('ssl-proxy-cert');
    expect(r.avoid).toContain('--trusted-host');
  });
});
