/**
 * Real-world Python packaging troubleshooting diagnostic engine (Phase 14).
 *
 * Pure domain module (no DOM): classifies common real-world error outputs
 * (PEP 668 externally-managed-environment, Jupyter kernel mismatch,
 * wrong-interpreter ModuleNotFoundError, and corporate proxy SSL errors)
 * and returns root-cause explanations + safe remediation commands.
 */

export type DiagnosticId =
  | 'pep-668'
  | 'jupyter-kernel-mismatch'
  | 'wrong-env-import'
  | 'ssl-proxy-cert'
  | 'unknown';

export interface DiagnosticReport {
  id: DiagnosticId;
  title: string;
  cause: string;
  fixCommands: string[];
  avoid: string;
}

/** Diagnose a real-world Python packaging error message or symptom. */
export function diagnosePackagingError(symptom: string): DiagnosticReport {
  const s = symptom.toLowerCase();

  if (s.includes('externally-managed-environment') || s.includes('pep 668')) {
    return {
      id: 'pep-668',
      title: 'PEP 668: Externally Managed System Python',
      cause:
        'Your OS package manager (apt, brew, dnf) owns the system Python environment and blocks bare `pip install` to prevent breaking system tools.',
      fixCommands: [
        'python -m venv .venv && source .venv/bin/activate',
        'uv venv && uv pip install <pkg>',
        'pipx install <cli-tool>',
      ],
      avoid: 'Do not pass `--break-system-packages` as a daily habit.',
    };
  }

  if (
    (s.includes('jupyter') || s.includes('notebook') || s.includes('ipykernel')) &&
    (s.includes('modulenotfounderror') || s.includes('kernel') || s.includes('not found'))
  ) {
    return {
      id: 'jupyter-kernel-mismatch',
      title: 'Jupyter Kernel Mismatch',
      cause:
        'You installed the package in a virtual environment, but the Jupyter notebook is running a different kernel (often system or base conda Python).',
      fixCommands: [
        'python -m ipykernel install --user --name my-venv --display-name "Python (my-venv)"',
        '%pip install <pkg>  # inside a notebook cell to target the active kernel',
      ],
      avoid: 'Avoid `!pip install` inside notebooks; it may invoke a different `pip` than the running kernel.',
    };
  }

  if (s.includes('modulenotfounderror') || s.includes('no module named')) {
    return {
      id: 'wrong-env-import',
      title: 'Interpreter / pip Environment Mismatch',
      cause:
        'The `pip` binary on your PATH installed into a different Python environment than the `python` interpreter running your script.',
      fixCommands: [
        'python -c "import sys; print(sys.executable)"',
        'python -m pip install <pkg>',
      ],
      avoid: 'Do not assume bare `pip` and bare `python` belong to the same environment.',
    };
  }

  if (
    s.includes('sslcertverificationerror') ||
    s.includes('certificate_verify_failed') ||
    s.includes('self-signed certificate')
  ) {
    return {
      id: 'ssl-proxy-cert',
      title: 'Corporate Proxy / Custom CA Certificate Error',
      cause:
        'TLS inspection or an internal PyPI mirror uses a custom root CA that pip/uv does not trust by default.',
      fixCommands: [
        'pip install --cert /path/to/corp-ca.pem <pkg>',
        'uv --native-tls pip install <pkg>',
      ],
      avoid: 'Avoid `--trusted-host` in CI or production; it disables TLS verification completely.',
    };
  }

  return {
    id: 'unknown',
    title: 'Unclassified Packaging Error',
    cause: 'Could not match a known packaging error signature from the provided text.',
    fixCommands: ['python -m pip check', 'python -c "import sys; print(sys.executable)"'],
    avoid: 'Avoid randomly reinstalling packages before checking which environment is active.',
  };
}
