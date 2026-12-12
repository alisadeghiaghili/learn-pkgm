import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  bakedCountUrl,
  GET_URL,
  HIT_URL,
  loadVisitorCount,
  parseCountText,
  readCachedCount,
  SEED_COUNT,
  todayKey,
} from '../src/ui/visitor-counter';

const STORAGE_KEY = 'learn-pkgm:visitors:v1';
const COUNTED_FLAG_KEY = 'learn-pkgm:visitor-counted:v1';
const PAGE = 'https://alisadeghiaghili.github.io/learn-pkgm/';
const BAKED_URL = 'https://alisadeghiaghili.github.io/learn-pkgm/counter.json';

function memoryStorage(): Storage {
  const data = new Map<string, string>();
  return {
    get length() {
      return data.size;
    },
    clear: () => data.clear(),
    getItem: (k) => (data.has(k) ? data.get(k)! : null),
    key: (i) => [...data.keys()][i] ?? null,
    removeItem: (k) => void data.delete(k),
    setItem: (k, v) => void data.set(k, String(v)),
  };
}

type Handler = (url: string) => Response | Promise<Response>;

let storage: Storage;
let fetchMock: ReturnType<typeof vi.fn>;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function textResponse(body: string, status = 200): Response {
  return new Response(body, {
    status,
    headers: { 'content-type': 'text/plain' },
  });
}

function mockServer(handler: Handler): void {
  fetchMock = vi.fn((input: RequestInfo | URL) => Promise.resolve(handler(String(input))));
  vi.stubGlobal('fetch', fetchMock);
}

function callsTo(url: string): number {
  return fetchMock.mock.calls.filter(([u]) => String(u) === url).length;
}

function callOrder(): string[] {
  return fetchMock.mock.calls.map(([u]) => String(u));
}

function seedCache(count: number): void {
  storage.setItem(STORAGE_KEY, JSON.stringify({ count, at: 0 }));
}

function markCounted(day = todayKey()): void {
  storage.setItem(COUNTED_FLAG_KEY, day);
}

function stubPage(url = PAGE): void {
  vi.stubGlobal('location', new URL(url));
}

beforeEach(() => {
  storage = memoryStorage();
  vi.stubGlobal('localStorage', storage);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('parseCountText', () => {
  it('parses a bare number', () => {
    expect(parseCountText('123')).toBe(123);
  });

  it('parses JSON { value } / { count } / { visitors }', () => {
    expect(parseCountText(JSON.stringify({ value: 42 }))).toBe(42);
    expect(parseCountText(JSON.stringify({ count: 7 }))).toBe(7);
    expect(parseCountText(JSON.stringify({ visitors: 99 }))).toBe(99);
  });

  it('falls back to the first number in free text', () => {
    expect(parseCountText('visitors: 456 today')).toBe(456);
  });

  it('returns null on unparseable input', () => {
    expect(parseCountText('')).toBeNull();
    expect(parseCountText('not a number')).toBeNull();
  });
});

describe('readCachedCount', () => {
  it('returns null when nothing is cached', () => {
    expect(readCachedCount()).toBeNull();
  });

  it('returns the cached count', () => {
    seedCache(321);
    expect(readCachedCount()).toBe(321);
  });
});

describe('loadVisitorCount', () => {
  it('counted today: reads via GET only, never HITs again the same day', async () => {
    markCounted();
    mockServer((url) => (url === GET_URL ? json({ value: 500 }) : json({ value: 501 })));

    await expect(loadVisitorCount()).resolves.toBe(SEED_COUNT + 500);
    expect(callsTo(GET_URL)).toBe(1);
    expect(callsTo(HIT_URL)).toBe(0);
    expect(readCachedCount()).toBe(SEED_COUNT + 500);
  });

  it('first visit today: HITs directly in one request and offsets by SEED_COUNT', async () => {
    mockServer((url) => (url === HIT_URL ? json({ value: 1 }) : json({ value: 0 })));

    await expect(loadVisitorCount()).resolves.toBe(SEED_COUNT + 1);
    expect(callOrder()).toEqual([HIT_URL]);
    expect(storage.getItem(COUNTED_FLAG_KEY)).toBe(todayKey());
  });

  it('counts again on a new day (previous-day stamp → HIT)', async () => {
    markCounted('2020-01-01');
    mockServer((url) => (url === HIT_URL ? json({ value: 501 }) : json({ value: 500 })));

    await expect(loadVisitorCount()).resolves.toBe(SEED_COUNT + 501);
    expect(callOrder()).toEqual([HIT_URL]);
    expect(storage.getItem(COUNTED_FLAG_KEY)).toBe(todayKey());
  });

  it('legacy ISO timestamp triggers a fresh HIT and normalizes to YYYY-MM-DD', async () => {
    markCounted('2026-10-20T12:00:00.000Z');
    mockServer((url) => (url === HIT_URL ? json({ value: 42 }) : json({ value: 41 })));

    await expect(loadVisitorCount()).resolves.toBe(SEED_COUNT + 42);
    expect(callOrder()).toEqual([HIT_URL]);
    expect(storage.getItem(COUNTED_FLAG_KEY)).toBe(todayKey());
  });

  it('hit failure on a new day restores the previous stamp so it can retry today', async () => {
    markCounted('2020-01-01');
    mockServer((url) => {
      if (url === HIT_URL) throw new Error('hit failed');
      return json({ value: 500 });
    });

    await expect(loadVisitorCount()).resolves.toBe(SEED_COUNT + 500);
    expect(callOrder()).toEqual([HIT_URL, GET_URL]);
    expect(storage.getItem(COUNTED_FLAG_KEY)).toBe('2020-01-01');
  });

  it('does not double-bump on a fast reload', async () => {
    mockServer((url) => (url === HIT_URL ? json({ value: 11 }) : json({ value: 11 })));

    await loadVisitorCount(); // first visit → one HIT
    await loadVisitorCount(); // flag present → GET only

    expect(callsTo(HIT_URL)).toBe(1);
    expect(callsTo(GET_URL)).toBe(1);
  });

  it('hit failure clears the counted flag and falls back to the GET value', async () => {
    mockServer((url) => {
      if (url === HIT_URL) throw new Error('hit failed');
      return json({ value: 500 });
    });

    await expect(loadVisitorCount()).resolves.toBe(SEED_COUNT + 500);
    expect(callOrder()).toEqual([HIT_URL, GET_URL]);
    expect(storage.getItem(COUNTED_FLAG_KEY)).toBeNull();
  });

  it('unreachable counter: does not consume the counted flag', async () => {
    mockServer(() => {
      throw new Error('offline');
    });

    await loadVisitorCount();
    expect(storage.getItem(COUNTED_FLAG_KEY)).toBeNull();
  });

  it('never shows less than the last-seen value (floor)', async () => {
    markCounted();
    seedCache(900);
    mockServer((url) => (url === GET_URL ? json({ value: 100 }) : json({ value: 101 })));

    await expect(loadVisitorCount()).resolves.toBe(900);
    expect(readCachedCount()).toBe(900);
  });

  it('holds the floor when the counter is unreachable', async () => {
    seedCache(250);
    mockServer(() => {
      throw new Error('offline');
    });

    await expect(loadVisitorCount()).resolves.toBe(250);
  });

  it('seeds at 11 when unreachable and nothing is cached (never hidden)', async () => {
    mockServer(() => {
      throw new Error('offline');
    });

    await expect(loadVisitorCount()).resolves.toBe(SEED_COUNT);
  });

  it('adds SEED_COUNT as an offset so early hits move past 11 immediately', async () => {
    markCounted();
    mockServer((url) => (url === GET_URL ? json({ value: 5 }) : json({ value: 6 })));

    await expect(loadVisitorCount()).resolves.toBe(SEED_COUNT + 5);
  });

  it('treats a 404 GET as zero, not as a failure', async () => {
    stubPage();
    markCounted();
    mockServer((url) => {
      if (url === GET_URL) return json({ error: 'Key not found' }, 404);
      return json({ count: 999 }); // baked: must NOT be consulted
    });

    // Live "success" (404 → 0) yields SEED_COUNT + 0; the baked file would
    // have produced 999 + SEED_COUNT if the 404 were misread as unreachable.
    await expect(loadVisitorCount()).resolves.toBe(SEED_COUNT);
    expect(callsTo(BAKED_URL)).toBe(0);
  });

  it('tolerates a bare-number GET response', async () => {
    markCounted();
    mockServer((url) => (url === GET_URL ? textResponse('75') : textResponse('76')));

    await expect(loadVisitorCount()).resolves.toBe(SEED_COUNT + 75);
  });
});

describe('baked counter.json fallback', () => {
  it('falls back to the baked file when the live service is unreachable', async () => {
    stubPage();
    mockServer((url) => {
      if (url === BAKED_URL) return json({ count: 42, source: 'abacus.jasoncameron.dev' });
      throw new Error('offline');
    });

    await expect(loadVisitorCount()).resolves.toBe(SEED_COUNT + 42);
    expect(callsTo(BAKED_URL)).toBe(1);
  });

  it('prefers the live count and never fetches the baked file when it works', async () => {
    stubPage();
    markCounted();
    mockServer((url) => (url === GET_URL ? json({ value: 7 }) : json({ count: 999 })));

    await expect(loadVisitorCount()).resolves.toBe(SEED_COUNT + 7);
    expect(callsTo(BAKED_URL)).toBe(0);
  });

  it('never drops below the floor when the baked count is lower', async () => {
    stubPage();
    seedCache(300);
    mockServer((url) => {
      if (url === BAKED_URL) return json({ count: 12 });
      throw new Error('offline');
    });

    await expect(loadVisitorCount()).resolves.toBe(300);
  });

  it('holds the floor when both the live service and the baked file fail', async () => {
    stubPage();
    seedCache(80);
    mockServer(() => {
      throw new Error('offline');
    });

    await expect(loadVisitorCount()).resolves.toBe(80);
  });

  it('seeds at 11 when both the live service and the baked file fail', async () => {
    stubPage();
    mockServer(() => {
      throw new Error('offline');
    });

    await expect(loadVisitorCount()).resolves.toBe(SEED_COUNT);
  });
});

describe('bakedCountUrl', () => {
  it('resolves counter.json against the current page URL', () => {
    stubPage('https://example.test/learn-pkgm/');
    expect(bakedCountUrl()).toBe('https://example.test/learn-pkgm/counter.json');
  });

  it('normalizes a directory URL without a trailing slash', () => {
    stubPage('https://example.test/learn-pkgm');
    expect(bakedCountUrl()).toBe('https://example.test/learn-pkgm/counter.json');
  });

  it('resolves counter.json next to an HTML file path', () => {
    stubPage('https://example.test/learn-pkgm/index.html');
    expect(bakedCountUrl()).toBe('https://example.test/learn-pkgm/counter.json');
  });

  it('returns null without a page URL (e.g. unit-test environment)', () => {
    expect(bakedCountUrl()).toBeNull();
  });
});