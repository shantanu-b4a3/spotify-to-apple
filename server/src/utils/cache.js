/**
 * Minimal in-memory TTL cache.
 * Safe for single-process dev/prod; replace with Redis for multi-instance.
 */

export class TtlCache {
  /**
   * @param {{ defaultTtlMs?: number, maxEntries?: number }} [opts]
   */
  constructor(opts = {}) {
    this.defaultTtlMs = Number.isFinite(opts.defaultTtlMs) ? opts.defaultTtlMs : 60_000;
    this.maxEntries = Number.isFinite(opts.maxEntries) ? opts.maxEntries : 500;
    /** @type {Map<string, { expiresAt: number, value: any }>} */
    this.store = new Map();
  }

  /**
   * @param {string} key
   * @returns {any | undefined}
   */
  get(key) {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }
    return entry.value;
  }

  /**
   * @param {string} key
   * @param {any} value
   * @param {number} [ttlMs]
   */
  set(key, value, ttlMs) {
    const effectiveTtlMs = Number.isFinite(ttlMs) ? ttlMs : this.defaultTtlMs;
    const expiresAt = Date.now() + Math.max(0, effectiveTtlMs);

    // naive eviction: delete oldest inserted entry
    if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey) this.store.delete(oldestKey);
    }

    this.store.set(key, { expiresAt, value });
  }

  /**
   * @param {string} key
   */
  delete(key) {
    this.store.delete(key);
  }

  clear() {
    this.store.clear();
  }
}

