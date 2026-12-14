import { describe, expect, it } from 'vitest';
import {
  generateUvDockerfile,
  lintPythonDockerfile,
} from '../src/core/docker';

describe('Python Dockerfile linter & uv generator (Phase 13)', () => {
  it('flags cache-busting, Alpine musl, unfrozen uv sync, and root user', () => {
    const bad = [
      'FROM python:3.12-alpine',
      'WORKDIR /app',
      'COPY . .',
      'RUN uv sync',
      'CMD ["python", "app.py"]',
    ].join('\n');

    const ids = lintPythonDockerfile(bad).map((f) => f.id);
    expect(ids).toContain('cache-bust');
    expect(ids).toContain('alpine-musl');
    expect(ids).toContain('unfrozen-install');
    expect(ids).toContain('root-user');
  });

  it('generates a clean multi-stage uv Dockerfile with zero lint findings', () => {
    const df = generateUvDockerfile({ pythonVersion: '3.12', entrypoint: 'my_app' });
    expect(df).toContain('FROM python:3.12-slim AS builder');
    expect(df).toContain('uv sync --frozen --no-dev');
    expect(df).toContain('USER appuser');
    expect(lintPythonDockerfile(df)).toEqual([]);
  });
});
