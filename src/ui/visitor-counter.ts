/**
 * Unique-visitor counter for the toolbar (ported from learn-sql).
 *
 * Presentation mirrors learn-sql / learn-dvc (a small person-icon + count in
 * the toolbar). The counting backend is abacus.jasoncameron.dev — the same
 * service learn-sql uses: one shared counter per namespace/key with explicit
 * `get` (read-only) and `hit` (increment) endpoints, verified reachable from
 * GitHub CI with `access-control-allow-origin: *`.
 *
 * Uniqueness: each browser is counted once per local calendar day (`YYYY-MM-DD`).
 * A localStorage date stamp decides between `hit` (first visit today, one
 * request) and `get` (already counted today, read-only); if the increment
 * fails, the previous stamp is restored so it can be retried later today.
 *
 * Fallbacks when the live service is unreachable (e.g. regional filtering of
 * Cloudflare ranges, which blocks abacus for many visitors in Iran): the
 * deploy workflow bakes a snapshot into `counter.json` next to the app (same
 * origin, always reachable) as the strongest of three signals — the live
 * abacus count read from CI, GitHub Pages traffic uniques (14-day window, the
 * only signal that sees filtered-network visitors), and the previously baked
 * value so the fallback never drops. Per product decision the counter starts
 * at SEED_COUNT (added as an offset to the raw backend count, so the very
 * first Abacus hit moves the display from 11 to 12).
 */

const STORAGE_KEY = 'learn-pkgm:visitors:v1';
const COUNTED_FLAG_KEY = 'learn-pkgm:visitor-counted:v1';

/** Product decision (2026-12): the counter starts at 11 (offset above raw Abacus count). */
export const SEED_COUNT = 11;

const COUNTER_API = 'https://abacus.jasoncameron.dev';
const COUNTER_NAMESPACE = 'alisadeghiaghili.github.io';
const COUNTER_KEY = 'learn-pkgm-unique-visitors';

export const GET_URL = `${COUNTER_API}/get/${COUNTER_NAMESPACE}/${COUNTER_KEY}`;
export const HIT_URL = `${COUNTER_API}/hit/${COUNTER_NAMESPACE}/${COUNTER_KEY}`;

const REQUEST_TIMEOUT_MS = 5000;

export interface CachedCount {
  count: number;
  at: number;
}

function getStorage(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function isCount(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0;
}

/** Local calendar day stamp (`YYYY-MM-DD`) used to count once per browser per day. */
export function todayKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Last known displayed count, used as a first-paint value and a "never drop"
 * floor. Returns `null` when this browser has never recorded a count yet.
 */
export function readCachedCount(): number | null {
  const storage = getStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedCount | null;
    return isCount(parsed?.count) ? parsed.count : null;
  } catch {
    return null;
  }
}

function writeCachedCount(count: number): void {
  try {
    getStorage()?.setItem(STORAGE_KEY, JSON.stringify({ count, at: Date.now() }));
  } catch {
    // storage unavailable (private mode / quota)
  }
}

/**
 * Tolerant parser for a counter value: a bare number, or JSON of the form
 * `{ "value": n }` / `{ "count": n }` / `{ "visitors": n }`.
 */
export function parseCountText(text: string): number | null {
  const trimmed = (text ?? '').trim();
  let n: number;
  if (/^\d+$/.test(trimmed)) {
    n = Number(trimmed);
  } else {
    try {
      const j: unknown = JSON.parse(trimmed);
      const rec = (j ?? {}) as Record<string, unknown>;
      n = Number(rec.value ?? rec.count ?? rec.visitors ?? j);
    } catch {
      const m = trimmed.match(/\d+/);
      n = m ? Number(m[0]) : NaN;
    }
  }
  return isCount(n) ? n : null;
}

/**
 * GET a counter URL. A 404 resolves to `notFoundValue` (abacus answers 404
 * for a key that was never set; the baked-file caller passes `null` so a
 * missing file stays "unknown"). Any other failure resolves to `null`.
 */
async function fetchCount(url: string, notFoundValue: number | null = null): Promise<number | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      cache: 'no-store',
      signal: controller.signal,
    });
    if (res.status === 404) return notFoundValue;
    if (!res.ok) return null;
    const text = await res.text();
    return parseCountText(text);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * The build-time baked counter shipped next to the app (same origin).
 * Normalizes directory paths without a trailing slash (e.g. `/learn-pkgm`)
 * so `counter.json` resolves inside the app directory rather than the root.
 * Returns `null` when there is no page URL (e.g. unit tests).
 */
export function bakedCountUrl(): string | null {
  try {
    const href = globalThis.location?.href;
    if (!href) return null;
    const pageUrl = new URL(href);
    const hasTrailingSlashOrFile = /\/$|\/[^/]+\.[^/]+$/.test(pageUrl.pathname);
    if (!hasTrailingSlashOrFile) {
      pageUrl.pathname = `${pageUrl.pathname}/`;
    }
    return new URL('counter.json', pageUrl).href;
  } catch {
    return null;
  }
}

/**
 * Returns the visitor count to display. Never `null`: the raw backend count
 * is offset by SEED_COUNT and clamped against the local floor, so the first
 * Abacus hit moves the display from 11 to 12 immediately.
 *
 * Flow: hit directly on the first visit today (or get if already counted
 * today) → fall back to get if hit failed → fall back to the baked file when
 * unreachable → add SEED_COUNT offset and hold at least the local floor.
 */
export async function loadVisitorCount(): Promise<number> {
  const storage = getStorage();
  const floor = readCachedCount();
  const today = todayKey();

  // 1. First visit today from this browser → increment directly in one request.
  //    Today's date stamp is written before the request so a fast reload
  //    cannot double-bump; if the increment fails, the previous stamp is
  //    restored so it can be retried later today.
  let shouldHit = false;
  let prevFlag: string | null = null;
  if (storage) {
    try {
      prevFlag = storage.getItem(COUNTED_FLAG_KEY);
      if (prevFlag !== today) {
        storage.setItem(COUNTED_FLAG_KEY, today);
        shouldHit = true;
      }
    } catch {
      shouldHit = false;
    }
  }

  let value: number | null = null;
  if (shouldHit) {
    value = await fetchCount(HIT_URL, null);
    if (value === null) {
      try {
        if (prevFlag === null) {
          storage?.removeItem(COUNTED_FLAG_KEY);
        } else {
          storage?.setItem(COUNTED_FLAG_KEY, prevFlag);
        }
      } catch {
        // storage became unavailable; nothing to undo
      }
    }
  }

  // 2. Already counted today (or hit failed) → read the shared counter
  //    (abacus: 404 means "never counted" = 0).
  if (value === null) {
    value = await fetchCount(GET_URL, 0);
  }

  // 3. Live service unreachable (filtered network, outage, adblock) → fall
  //    back to the raw count baked into the deployed site at build time.
  if (value === null) {
    const bakedUrl = bakedCountUrl();
    if (bakedUrl) value = await fetchCount(bakedUrl);
  }

  // 4. Offset by SEED_COUNT and never show less than the last value we
  //    already displayed.
  if (value !== null) {
    const total = Math.max(SEED_COUNT + value, floor ?? 0);
    writeCachedCount(total);
    return total;
  }

  // 5. Nothing reachable: hold the floor (seeded) so the stat still shows.
  return Math.max(floor ?? 0, SEED_COUNT);
}