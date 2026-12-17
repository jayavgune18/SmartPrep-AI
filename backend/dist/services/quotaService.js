"use strict";
// ============================================================
// src/services/quotaService.ts
// Atomic quota enforcement via Redis INCR + expiry.
// Falls back to MongoDB-only enforcement when Redis is unavailable.
// ============================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.resetQuotaRedis = exports.syncQuotaToRedis = exports.atomicCheckAndIncrement = exports.getQuotaUsedRedis = exports.incrementQuotaRedis = void 0;
const redis_1 = require("../config/redis");
const QUOTA_KEY_PREFIX = "smartprep:quota";
const QUOTA_WINDOW_SECONDS = 30 * 24 * 60 * 60; // 30 days
/**
 * Build a Redis key for a user's quota resource in the current period.
 */
const quotaKey = (userId, resource) => {
    // Include a monthly slot so quotas auto-expire month to month
    const now = new Date();
    const slot = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    return `${QUOTA_KEY_PREFIX}:${userId}:${resource}:${slot}`;
};
/**
 * Atomically increment quota usage and return the new count.
 * Returns null if Redis is unavailable (fall back to DB).
 */
const incrementQuotaRedis = async (userId, resource, amount = 1) => {
    const redis = (0, redis_1.getRedisClient)();
    if (!redis)
        return null;
    const key = quotaKey(userId, resource);
    try {
        const newCount = await redis.incrBy(key, amount);
        // Set expiry only on first write (newCount === amount)
        if (newCount === amount) {
            await redis.expire(key, QUOTA_WINDOW_SECONDS);
        }
        return newCount;
    }
    catch (err) {
        console.warn("[Quota] Redis INCR error:", err.message);
        return null;
    }
};
exports.incrementQuotaRedis = incrementQuotaRedis;
/**
 * Get current quota usage from Redis for the current period.
 * Returns null if Redis is unavailable.
 */
const getQuotaUsedRedis = async (userId, resource) => {
    const redis = (0, redis_1.getRedisClient)();
    if (!redis)
        return null;
    const key = quotaKey(userId, resource);
    try {
        const val = await redis.get(key);
        return val !== null ? parseInt(val, 10) : 0;
    }
    catch {
        return null;
    }
};
exports.getQuotaUsedRedis = getQuotaUsedRedis;
/**
 * Lua script for atomic check-and-increment.
 * Returns the count BEFORE increment if the limit is not exceeded, or -1 if exceeded.
 * This prevents concurrent requests from sneaking past the limit.
 */
const CHECK_AND_INCREMENT_LUA = `
local key = KEYS[1]
local limit = tonumber(ARGV[1])
local amount = tonumber(ARGV[2])
local ttl = tonumber(ARGV[3])

local current = tonumber(redis.call('GET', key) or 0)
if current >= limit then
  return -1
end
local newVal = redis.call('INCRBY', key, amount)
if newVal == amount then
  redis.call('EXPIRE', key, ttl)
end
return newVal
`;
/**
 * Atomically check and increment quota.
 * Returns:
 *   - { allowed: true, newCount: number } on success
 *   - { allowed: false } if limit would be exceeded
 *   - null if Redis is unavailable (caller should fall back to DB check)
 */
const atomicCheckAndIncrement = async (userId, resource, limit, amount = 1) => {
    const redis = (0, redis_1.getRedisClient)();
    if (!redis)
        return null;
    const key = quotaKey(userId, resource);
    try {
        const result = await redis.eval(CHECK_AND_INCREMENT_LUA, {
            keys: [key],
            arguments: [limit.toString(), amount.toString(), QUOTA_WINDOW_SECONDS.toString()],
        });
        if (result === -1) {
            return { allowed: false };
        }
        return { allowed: true, newCount: result };
    }
    catch (err) {
        console.warn("[Quota] Lua eval error:", err.message);
        return null;
    }
};
exports.atomicCheckAndIncrement = atomicCheckAndIncrement;
/**
 * Sync a user's quota usage from MongoDB into Redis
 * (called after plan upgrade or monthly reset to warm the cache).
 */
const syncQuotaToRedis = async (userId, usageQuotas) => {
    const redis = (0, redis_1.getRedisClient)();
    if (!redis || !usageQuotas)
        return;
    const resources = [
        "aiNotes",
        "pyqVolume",
        "aiChat",
        "reconciliationJobs",
        "fuzzyMatchingChecks",
    ];
    for (const resource of resources) {
        const entry = usageQuotas[resource];
        if (!entry)
            continue;
        const key = quotaKey(userId, resource);
        try {
            await redis.set(key, String(entry.used), { EX: QUOTA_WINDOW_SECONDS });
        }
        catch {
            // ignore
        }
    }
};
exports.syncQuotaToRedis = syncQuotaToRedis;
/**
 * Reset a user's quota usage in Redis (e.g. after plan change or monthly reset).
 */
const resetQuotaRedis = async (userId, resource) => {
    const redis = (0, redis_1.getRedisClient)();
    if (!redis)
        return;
    const now = new Date();
    const slot = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    if (resource) {
        const key = `${QUOTA_KEY_PREFIX}:${userId}:${resource}:${slot}`;
        await redis.del(key).catch(() => { });
    }
    else {
        // Reset all resources
        const resources = [
            "aiNotes",
            "pyqVolume",
            "aiChat",
            "reconciliationJobs",
            "fuzzyMatchingChecks",
        ];
        for (const r of resources) {
            const key = `${QUOTA_KEY_PREFIX}:${userId}:${r}:${slot}`;
            await redis.del(key).catch(() => { });
        }
    }
};
exports.resetQuotaRedis = resetQuotaRedis;
