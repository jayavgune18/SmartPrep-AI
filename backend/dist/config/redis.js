"use strict";
// ============================================================
// src/config/redis.ts  — Redis client with graceful fallback
// ============================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.disconnectRedis = exports.getRedisStatus = exports.getRedisClient = exports.connectRedis = void 0;
const redis_1 = require("redis");
const env_1 = require("./env");
let client = null;
let isRedisConnected = false;
let connectionAttempted = false;
/**
 * Initialize and connect the Redis client.
 * Failures are non-fatal — the app continues without caching.
 */
const connectRedis = async () => {
    if (!env_1.env.redis.enabled) {
        console.warn("⚠️  [Redis] Redis is disabled via REDIS_ENABLED=false. Running without cache.");
        return;
    }
    if (connectionAttempted)
        return;
    connectionAttempted = true;
    try {
        const redisConfig = env_1.env.redis.url
            ? { url: env_1.env.redis.url }
            : {
                socket: {
                    host: env_1.env.redis.host,
                    port: env_1.env.redis.port,
                    connectTimeout: 5000,
                    reconnectStrategy: (retries) => {
                        if (retries > 3) {
                            console.warn("⚠️  [Redis] Max reconnection attempts reached. Running without Redis.");
                            return false; // stop reconnecting
                        }
                        return Math.min(retries * 100, 3000);
                    },
                },
                password: env_1.env.redis.password,
            };
        client = (0, redis_1.createClient)(redisConfig);
        client.on("error", (err) => {
            if (isRedisConnected) {
                console.warn("⚠️  [Redis] Connection error:", err.message);
                isRedisConnected = false;
            }
        });
        client.on("connect", () => {
            isRedisConnected = true;
            console.log("✅ [Redis] Connected successfully.");
        });
        client.on("reconnecting", () => {
            console.log("🔄 [Redis] Reconnecting...");
        });
        await client.connect();
    }
    catch (error) {
        const errMsg = error instanceof Error ? error.message : "Unknown error";
        console.warn(`⚠️  [Redis] Failed to connect: ${errMsg}. Caching disabled.`);
        client = null;
        isRedisConnected = false;
    }
};
exports.connectRedis = connectRedis;
/**
 * Returns the connected Redis client, or null if unavailable.
 */
const getRedisClient = () => {
    if (!isRedisConnected || !client)
        return null;
    return client;
};
exports.getRedisClient = getRedisClient;
const getRedisStatus = () => ({
    connected: isRedisConnected,
    enabled: env_1.env.redis.enabled,
});
exports.getRedisStatus = getRedisStatus;
/**
 * Gracefully disconnect Redis on shutdown.
 */
const disconnectRedis = async () => {
    if (client) {
        try {
            await client.quit();
            isRedisConnected = false;
            console.log("✅ [Redis] Disconnected gracefully.");
        }
        catch {
            // ignore disconnect errors during shutdown
        }
    }
};
exports.disconnectRedis = disconnectRedis;
