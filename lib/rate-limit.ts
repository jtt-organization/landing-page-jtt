// Rate limiter: in-memory sliding window per key, with a hard cap on the number of tracked keys

export type RateLimiter = {
  /** Records an attempt for the key. Returns false, without recording it, when the key is over the limit. */
  tryAcquire(key: string): boolean;
};

export type RateLimiterOptions = {
  /** Attempts allowed per key inside the window */
  limit: number;
  windowMs: number;
  /** Upper bound on tracked keys, so memory stays bounded under a flood of distinct keys */
  maxKeys: number;
  /** Clock, injectable for tests */
  now?: () => number;
};

export function createRateLimiter({
  limit,
  windowMs,
  maxKeys,
  now = Date.now,
}: RateLimiterOptions): RateLimiter {
  // Map keeps insertion order, so the first key is the least recently used one
  const attemptsByKey = new Map<string, number[]>();

  function dropExpiredKeys(windowStart: number) {
    for (const [key, attempts] of attemptsByKey) {
      if (attempts[attempts.length - 1] <= windowStart) {
        attemptsByKey.delete(key);
      }
    }
  }

  function evictOldestKeys() {
    for (const key of attemptsByKey.keys()) {
      if (attemptsByKey.size <= maxKeys) return;
      attemptsByKey.delete(key);
    }
  }

  return {
    tryAcquire(key) {
      const currentTime = now();
      const windowStart = currentTime - windowMs;
      const recentAttempts = (attemptsByKey.get(key) ?? []).filter(
        (attemptTime) => attemptTime > windowStart
      );

      if (recentAttempts.length >= limit) {
        attemptsByKey.set(key, recentAttempts);
        return false;
      }

      recentAttempts.push(currentTime);
      attemptsByKey.delete(key);
      attemptsByKey.set(key, recentAttempts);

      if (attemptsByKey.size > maxKeys) {
        dropExpiredKeys(windowStart);
        evictOldestKeys();
      }
      return true;
    },
  };
}
