const { Redis } = require("@upstash/redis");

const hasRedisConfig = Boolean(
    process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
);

const redis = hasRedisConfig
    ? new Redis({
          url: process.env.UPSTASH_REDIS_REST_URL,
          token: process.env.UPSTASH_REDIS_REST_TOKEN,
      })
    : null;

// In-memory fallback cache + circuit breaker so an unreachable Redis host never stalls API requests
const memoryCache = new Map();
const MAX_MEMORY_CACHE_ENTRIES = 2000;
const REDIS_TIMEOUT_MS = 1500;
const REDIS_COOLDOWN_MS = 5 * 60 * 1000;
let redisDisabledUntil = 0;

function isRedisAvailable() {
    return Boolean(redis) && Date.now() >= redisDisabledUntil;
}

function tripRedisCircuitBreaker(err) {
    redisDisabledUntil = Date.now() + REDIS_COOLDOWN_MS;
    console.error("Redis unreachable, switching to in-memory cache fallback for 5m:", err?.message || err);
}

function withTimeout(promise, ms) {
    let timer;
    return Promise.race([
        promise,
        new Promise((_, reject) => {
            timer = setTimeout(() => reject(new Error("Redis request timeout")), ms);
        }),
    ]).finally(() => clearTimeout(timer));
}

function getMemoryCache(key) {
    const entry = memoryCache.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
        memoryCache.delete(key);
        return null;
    }
    return entry.value;
}

function setMemoryCache(key, data, ttlSeconds) {
    if (memoryCache.size >= MAX_MEMORY_CACHE_ENTRIES) {
        const oldestKey = memoryCache.keys().next().value;
        if (oldestKey !== undefined) memoryCache.delete(oldestKey);
    }
    memoryCache.set(key, {
        value: data,
        expiresAt: Date.now() + (ttlSeconds || 3600) * 1000,
    });
}

// TTL values (in seconds)
const TTL = {
    states:       86400,    // 24 hours — states never change
    districts:    86400,    // 24 hours — districts never change
    subdistricts: 86400,    // 24 hours — subdistricts never change
    villages:     3600,     // 1 hour
    search:       1800,     // 30 minutes
    autocomplete: 900       // 15 minutes
};

// Get from cache
async function getCache(key) {
    const memHit = getMemoryCache(key);
    if (memHit !== null) {
        return memHit;
    }

    if (!isRedisAvailable()) {
        return null;
    }

    try {
        const data = await withTimeout(redis.get(key), REDIS_TIMEOUT_MS);
        if (data !== null && data !== undefined) {
            setMemoryCache(key, data, 3600);
        }
        return data;
    } catch (err) {
        tripRedisCircuitBreaker(err);
        return null;
    }
}

// Set to Cache
async function setCache(key, data, ttl) {
    setMemoryCache(key, data, ttl);

    if (!isRedisAvailable()) {
        return;
    }

    try {
        await withTimeout(redis.set(key, JSON.stringify(data), { ex: ttl }), REDIS_TIMEOUT_MS);
    } catch (err) {
        tripRedisCircuitBreaker(err);
    }
}

// Delete from cache
async function deleteCache(key) {
    memoryCache.delete(key);

    if (!isRedisAvailable()) {
        return;
    }

    try {
        await withTimeout(redis.del(key), REDIS_TIMEOUT_MS);
    } catch (err) {
        tripRedisCircuitBreaker(err);
    }
}

module.exports = { getCache, setCache, deleteCache, TTL };
