/**
 * Minimal ambient types for the two node built-ins the contract tests use to
 * read index.html / main.css from disk (vite's `?raw` import returns an empty
 * module for .css under vitest). The project deliberately ships without
 * @types/node — learn-sql parity — so only the surface we need is declared.
 */
declare module 'node:fs' {
  export function readFileSync(path: string, encoding: string): string;
}

declare module 'node:path' {
  export function resolve(...parts: string[]): string;
}

declare const process: {
  cwd(): string;
};