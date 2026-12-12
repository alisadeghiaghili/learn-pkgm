/**
 * Simulator-internal content digests (WP-H security series).
 *
 * These are NOT real PyPI hashes — they are deterministic stand-ins so the
 * `--require-hashes` teaching flow works offline: same name@version always
 * yields the same `sha256:<64 hex>` digest, so level files can pin "verified"
 * hashes and tampered files can be detected.
 */

/** FNV-1a 64-bit over the input string. */
function fnv1a64(input: string): bigint {
  let hash = 0xcbf29ce484222325n;
  const prime = 0x100000001b3n;
  for (let i = 0; i < input.length; i++) {
    hash ^= BigInt(input.charCodeAt(i));
    hash = (hash * prime) % 0x10000000000000000n;
  }
  return hash;
}

/**
 * Deterministic fake digest for a package@version, in pip's
 * `sha256:<hex>` form. Stable across runs — safe to embed in level files.
 */
export function simulatedHash(name: string, version: string): string {
  let out = '';
  let salt = 0;
  while (out.length < 64) {
    const h = fnv1a64(`${salt}|${name}@${version}`);
    out += h.toString(16).padStart(16, '0');
    salt++;
  }
  return `sha256:${out.slice(0, 64)}`;
}

/** Parse `--hash=sha256:...` tokens out of a requirement line. */
export function parseHashes(line: string): { req: string; hashes: string[] } {
  const hashRe = /--hash=([A-Za-z0-9-]+:[0-9A-Fa-f]+)/g;
  const hashes: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = hashRe.exec(line)) !== null) hashes.push(m[1]);
  const req = line.replace(hashRe, '').replace(/\s+/g, ' ').trim();
  return { req, hashes };
}
