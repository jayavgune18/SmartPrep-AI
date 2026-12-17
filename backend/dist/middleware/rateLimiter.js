"use strict";
// ============================================================
// src/middleware/rateLimiter.ts  — Redis-backed rate limiting
// Falls back to allowing requests when Redis is unavailable.
// ============================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.mockTestRateLimiter = exports.generalRateLimiter = exports.aiRateLimiter = exports.authRateLimiter = exports.createRateLimiter = void 0;
const redis_1 = require("../config/redis");
const DEFAULT_KEY_PREFIX = "smartprep:ratelimit";
/**
 * Check and update rate limit for a given identifier.
 */
const checkRateLimit = async (identifier, options) => {
    const redis = (0, redis_1.getRedisClient)();
    const prefix = options.keyPrefix ?? DEFAULT_KEY_PREFIX;
    const key = `${prefix}:${identifier}`;
    if (!redis) {
        // Redis unavailable — allow request (fail open)
        return {
            allowed: true,
            remaining: options.maxRequests - 1,
            resetAt: Date.now() + options.windowSeconds * 1000,
            total: options.maxRequests,
        };
    }
    try {
        const count = await redis.incr(key);
        // Set expiry only on first request in window
        if (count === 1) {
            await redis.expire(key, options.windowSeconds);
        }
        const ttl = await redis.ttl(key);
        const resetAt = Date.now() + ttl * 1000;
        return {
            allowed: count <= options.maxRequests,
            remaining: Math.max(0, options.maxRequests - count),
            resetAt,
            total: options.maxRequests,
        };
    }
    catch (err) {
        console.warn("[RateLimit] Redis error:", err.message);
        // Fail open on Redis error
        return {
            allowed: true,
            remaining: options.maxRequests,
            resetAt: Date.now() + options.windowSeconds * 1000,
            total: options.maxRequests,
        };
    }
};
/**
 * Express middleware factory for rate limiting.
 * @param options - Rate limit configuration
 * @param identifierFn - Function to extract identifier from request (default: IP)
 */
const createRateLimiter = (options, identifierFn) => {
    return async (req, res, next) => {
        const identifier = identifierFn
            ? identifierFn(req)
            : req.ip ?? req.socket?.remoteAddress ?? "unknown";
        const result = await checkRateLimit(identifier, options);
        // Set rate limit headers
        res.setHeader("X-RateLimit-Limit", result.total);
        res.setHeader("X-RateLimit-Remaining", result.remaining);
        res.setHeader("X-RateLimit-Reset", Math.floor(result.resetAt / 1000));
        if (!result.allowed) {
            const retryAfter = Math.ceil((result.resetAt - Date.now()) / 1000);
            res.setHeader("Retry-After", retryAfter);
            res.status(429).json({
                success: false,
                error: "Too Many Requests",
                message: `Rate limit exceeded. Please retry after ${retryAfter} seconds.`,
                retryAfter,
            });
            return;
        }
        next();
    };
};
exports.createRateLimiter = createRateLimiter;
// ----------------------------------------------------------------
// Pre-configured limiters for different route groups
// ----------------------------------------------------------------
/** Strict limiter for auth routes: 10 req / 15 min per IP */
exports.authRateLimiter = (0, exports.createRateLimiter)({
    windowSeconds: 900, // 15 minutes
    maxRequests: 10,
    keyPrefix: "smartprep:ratelimit:auth",
}, (req) => req.ip ?? "unknown");
/** AI endpoints: 60 req / min per user or IP */
exports.aiRateLimiter = (0, exports.createRateLimiter)({
    windowSeconds: 60,
    maxRequests: 60,
    keyPrefix: "smartprep:ratelimit:ai",
}, (req) => {
    // Use user ID if authenticated, otherwise IP
    const user = req.user;
    const userId = user?.id ?? String(user?._id ?? "");
    return userId || req.ip || "unknown";
});
/** General API rate limiter: 200 req / min per IP */
exports.generalRateLimiter = (0, exports.createRateLimiter)({
    windowSeconds: 60,
    maxRequests: 200,
    keyPrefix: "smartprep:ratelimit:general",
}, (req) => req.ip ?? "unknown");
/** Mock test limiter: 30 req / min per user */
exports.mockTestRateLimiter = (0, exports.createRateLimiter)({
    windowSeconds: 60,
    maxRequests: 30,
    keyPrefix: "smartprep:ratelimit:mocktest",
}, (req) => {
    const user = req.user;
    const userId = user?.id ?? String(user?._id ?? "");
    return userId || req.ip || "unknown";
});
