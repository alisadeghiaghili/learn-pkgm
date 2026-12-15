/**
 * Python Dockerfile linter & multi-stage uv generator (Phase 13).
 *
 * Pure domain module (no DOM): diagnoses real-world Python containerization
 * pitfalls (layer-cache busting, Alpine musl wheel compilation, unpinned
 * installs, root execution) and generates production-ready multi-stage uv
 * Dockerfiles.
 */

export interface DockerLintFinding {
  id: 'cache-bust' | 'alpine-musl' | 'unfrozen-install' | 'root-user';
  severity: 'warn' | 'error';
  message: string;
}

/** Lint a Python Dockerfile for common packaging & layer-caching pitfalls. */
export function lintPythonDockerfile(dockerfile: string): DockerLintFinding[] {
  const findings: DockerLintFinding[] = [];
  const lines = dockerfile.split(/\r?\n/).map((l) => l.trim());

  const copyAllIdx = lines.findIndex((l) => /^COPY\s+\.\s+\./i.test(l));
  const installIdx = lines.findIndex((l) =>
    /^RUN\s+.*(pip\s+install|uv\s+sync|poetry\s+install)/i.test(l),
  );

  if (copyAllIdx !== -1 && installIdx !== -1 && copyAllIdx < installIdx) {
    findings.push({
      id: 'cache-bust',
      severity: 'error',
      message:
        'COPY . . appears before dependency installation — every source edit will invalidate the dependency layer cache. Copy pyproject.toml / lockfile first.',
    });
  }

  if (lines.some((l) => /^FROM\s+python:.*alpine/i.test(l))) {
    findings.push({
      id: 'alpine-musl',
      severity: 'warn',
      message:
        'Alpine Linux uses musl libc; manylinux binary wheels will not match and pip may compile C extensions from source. Prefer python:3.12-slim.',
    });
  }

  const uvSyncLine = lines.find((l) => /^RUN\s+.*uv\s+sync/i.test(l));
  if (uvSyncLine && !/--frozen|--locked/.test(uvSyncLine)) {
    findings.push({
      id: 'unfrozen-install',
      severity: 'warn',
      message:
        'Use `uv sync --frozen --no-dev` in Docker builds so the container installs exact lockfile versions.',
    });
  }

  if (!lines.some((l) => /^USER\s+\S+/i.test(l))) {
    findings.push({
      id: 'root-user',
      severity: 'warn',
      message:
        'No non-root USER instruction found — add a dedicated unprivileged user before CMD/ENTRYPOINT.',
    });
  }

  return findings;
}

/** Generate a cache-friendly multi-stage Python Dockerfile using uv. */
export function generateUvDockerfile(opts: {
  pythonVersion?: string;
  entrypoint?: string;
} = {}): string {
  const py = opts.pythonVersion ?? '3.12';
  const entry = opts.entrypoint ?? 'app.main:app';

  return [
    `FROM python:${py}-slim AS builder`,
    'COPY --from=ghcr.io/astral-sh/uv:latest /uv /usr/local/bin/uv',
    'WORKDIR /app',
    'COPY pyproject.toml uv.lock ./',
    'RUN uv sync --frozen --no-dev --no-install-project',
    'COPY . .',
    'RUN uv sync --frozen --no-dev',
    '',
    `FROM python:${py}-slim AS runtime`,
    'RUN useradd --create-home appuser',
    'WORKDIR /app',
    'COPY --from=builder /app /app',
    'ENV PATH="/app/.venv/bin:$PATH"',
    'USER appuser',
    `CMD ["python", "-m", "${entry}"]`,
    '',
  ].join('\n');
}

export interface DockerCacheAuditResult {
  ok: boolean;
  lines: string[];
}

/**
 * Audit a Dockerfile layer strategy (P5.3): explain why `COPY . .` before
 * `uv sync` busts the dependency layer cache on every code edit, and show
 * the cache-safe two-step pattern (manifests first, BuildKit cache mount +
 * `--no-install-project`, then source).
 */
export function auditDockerCache(
  mode: 'naive' | 'optimized',
): DockerCacheAuditResult {
  if (mode === 'naive') {
    const lines = [
      'Docker layer-cache audit: NAIVE Dockerfile (COPY . . before uv sync)',
      '',
      '# ./Dockerfile (naive)',
      'FROM python:3.12-slim',
      'WORKDIR /app',
      'COPY . .                        <-- every code edit changes this layer',
      'RUN uv sync --frozen --no-dev   <-- ...and invalidates everything after it',
      '',
      '[ERROR] cache-bust: COPY . . appears before dependency installation.',
      '        Docker caches layers by content hash — any source edit changes',
      '        the COPY layer, so uv sync re-runs from scratch on every build.',
      '[ERROR] result: a one-line change in src/ re-downloads and re-installs',
      '        every dependency (minutes per build instead of seconds).',
      'Fix: copy pyproject.toml + uv.lock first, install dependencies, then',
      'copy the source. Run `docker audit-cache --optimized` for the pattern.',
    ];
    return { ok: true, lines };
  }
  if (mode === 'optimized') {
    const lines = [
      'Docker layer-cache audit: OPTIMIZED pattern (dependency layer is cache-safe)',
      '',
      '# ./Dockerfile (cache-safe)',
      'FROM python:3.12-slim AS builder',
      'WORKDIR /app',
      'COPY pyproject.toml uv.lock ./',
      'RUN --mount=type=cache,target=/root/.cache/uv uv sync --frozen --no-install-project --no-dev',
      'COPY src/ ./src/',
      'RUN --mount=type=cache,target=/root/.cache/uv uv sync --frozen --no-dev',
      '',
      '✓ Step 1 changes only when pyproject.toml / uv.lock change.',
      '✓ --mount=type=cache reuses uv downloads/builds across builds (/root/.cache/uv).',
      '✓ --no-install-project skips the project itself — its source does not exist yet.',
      '✓ Step 2 (COPY src/) changes on every code edit, but only re-runs the final',
      '  sync: dependencies come from the cached layer, so builds take seconds.',
      'Result: code edits rebuild fast; dependency changes rebuild correctly.',
    ];
    return { ok: true, lines };
  }
  return {
    ok: false,
    lines: [
      `error: unknown audit mode "${mode}".`,
      'Usage: docker audit-cache --naive | docker audit-cache --optimized',
    ],
  };
}
