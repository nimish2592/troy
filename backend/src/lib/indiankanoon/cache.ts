type CacheEntry<T> = {
    expiresAt: number;
    value: T;
};

const store = new Map<string, CacheEntry<unknown>>();

export function getCached<T>(key: string): T | null {
    const entry = store.get(key);
    if (!entry) return null;
    if (Date.now() >= entry.expiresAt) {
        store.delete(key);
        return null;
    }
    return entry.value as T;
}

export function setCached<T>(
    key: string,
    value: T,
    ttlMs: number,
): void {
    store.set(key, { value, expiresAt: Date.now() + ttlMs });
}

export function cacheKey(prefix: string, payload: unknown): string {
    return `${prefix}:${JSON.stringify(payload)}`;
}

export const CACHE_TTL = {
    searchMs: 15 * 60 * 1000,
    metadataMs: 24 * 60 * 60 * 1000,
} as const;
