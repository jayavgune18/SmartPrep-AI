"use strict";
// ============================================================
// src/services/cacheService.ts  — Generic Redis cache helper
// Gracefully falls back to no-op when Redis is unavailable.
// ============================================================
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.cacheGetOrSet = exports.cacheDelByPattern = exports.cacheDel = exports.cacheSet = exports.cacheGet = exports.hashKey = exports.buildCacheKey = void 0;
const redis_1 = require("../config/redis");
const crypto_1 = __importDefault(require("crypto"));
const DEFAULT_TTL = 3600; // 1 hour
/** Build a namespaced cache key */
const buildCacheKey = (...parts) => {
    return `smartprep:${parts.map((p) => p.toLowerCase().trim().replace(/\s+/g, "_")).join(":")}`;
};
exports.buildCacheKey = buildCacheKey;
/** Hash a long string (e.g. prompt) for use as a cache key segment */
const hashKey = (value) => {
    return crypto_1.default.createHash("sha256").update(value).digest("hex").slice(0, 16);
};
exports.hashKey = hashKey;
/**
 * Get a cached value by key.
 * Returns null on cache miss or Redis unavailability.
 */
const cacheGet = async (key) => {
    const redis = (0, redis_1.getRedisClient)();
    if (!redis)
        return null;
    try {
        const raw = await redis.get(key);
        if (!raw)
            return null;
        return JSON.parse(raw);
    }
    catch (err) {
        console.warn("[Cache] GET error:", err.message);
        return null;
    }
};
exports.cacheGet = cacheGet;
/**
 * Set a value in cache with optional TTL (seconds).
 * Silently no-ops when Redis is unavailable.
 */
const cacheSet = async (key, value, options = {}) => {
    const redis = (0, redis_1.getRedisClient)();
    if (!redis)
        return;
    const ttl = options.ttl ?? DEFAULT_TTL;
    try {
        await redis.setEx(key, ttl, JSON.stringify(value));
    }
    catch (err) {
        console.warn("[Cache] SET error:", err.message);
    }
};
exports.cacheSet = cacheSet;
/**
 * Delete a specific cache key.
 */
const cacheDel = async (key) => {
    const redis = (0, redis_1.getRedisClient)();
    if (!redis)
        return;
    try {
        await redis.del(key);
    }
    catch (err) {
        console.warn("[Cache] DEL error:", err.message);
    }
};
exports.cacheDel = cacheDel;
/**
 * Delete all cache keys matching a pattern (e.g. invalidate all papers).
 * Uses SCAN to avoid blocking Redis.
 */
const cacheDelByPattern = async (pattern) => {
    const redis = (0, redis_1.getRedisClient)();
    if (!redis)
        return 0;
    let deleted = 0;
    try {
        let cursor = 0;
        do {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const scanRes = await redis.scan(cursor, { MATCH: pattern, COUNT: 100 });
            cursor = scanRes.cursor;
            if (scanRes.keys && scanRes.keys.length > 0) {
                await redis.del(scanRes.keys);
                deleted += scanRes.keys.length;
            }
        } while (cursor !== 0 && cursor !== "0");
    }
    catch (err) {
        console.warn("[Cache] DEL pattern error:", err.message);
    }
    return deleted;
};
exports.cacheDelByPattern = cacheDelByPattern;
/**
 * Cache-aside helper: try cache first, call factory on miss, cache the result.
 */
const cacheGetOrSet = async (key, factory, options = {}) => {
    const cached = await (0, exports.cacheGet)(key);
    if (cached !== null)
        return cached;
    const fresh = await factory();
    // Only cache non-null, non-empty results
    if (fresh !== null && fresh !== undefined) {
        await (0, exports.cacheSet)(key, fresh, options);
    }
    return fresh;
};
exports.cacheGetOrSet = cacheGetOrSet;
