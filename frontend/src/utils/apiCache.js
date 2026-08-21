/**
 * In-Flight Request Deduplicator & Lightweight SWR Cache for AttendOS
 * Prevents identical duplicate requests from hitting the backend simultaneously
 * when multiple UI components mount or render concurrently.
 */

const inFlightPromises = new Map();
const memoryCache = new Map();

/**
 * Deduplicated fetch helper with optional cache TTL
 * @param {string} key - Unique cache/request key (e.g. url + auth token hash)
 * @param {Function} fetcher - Async function returning the promise
 * @param {number} ttlMs - Optional cache time-to-live in ms (default: 0 = in-flight only)
 */
export async function deduplicatedFetch(key, fetcher, ttlMs = 0) {
  const now = Date.now();

  // 1. Check valid memory cache
  if (ttlMs > 0 && memoryCache.has(key)) {
    const cached = memoryCache.get(key);
    if (now - cached.time < ttlMs) {
      return cached.data;
    }
    memoryCache.delete(key);
  }

  // 2. Check currently running in-flight request
  if (inFlightPromises.has(key)) {
    return inFlightPromises.get(key);
  }

  // 3. Launch new request and share promise
  const promise = (async () => {
    try {
      const data = await fetcher();
      if (ttlMs > 0 && data !== undefined && data !== null) {
        memoryCache.set(key, { data, time: Date.now() });
      }
      return data;
    } finally {
      inFlightPromises.delete(key);
    }
  })();

  inFlightPromises.set(key, promise);
  return promise;
}

/**
 * Invalidate specific cache key or prefix
 */
export function invalidateApiCache(prefix = '') {
  if (!prefix) {
    memoryCache.clear();
    return;
  }
  for (const key of memoryCache.keys()) {
    if (key.includes(prefix)) {
      memoryCache.delete(key);
    }
  }
}
