"use strict";
// ============================================================
// src/middleware/usageLimitMiddleware.ts  — Quota enforcement
// Uses Redis atomic operations with MongoDB fallback.
// ============================================================
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RESOURCE_LABELS = exports.recordUsage = exports.checkUsageLimit = void 0;
const memoryStore_1 = require("../data/memoryStore");
const User_1 = __importDefault(require("../models/User"));
const quotaService_1 = require("../services/quotaService");
const RESOURCE_LABELS = {
    aiNotes: "AI Notes Generation",
    pyqVolume: "PYQ Paper Analysis Volume",
    aiChat: "AI Tutor Questions",
    reconciliationJobs: "Reconciliation Jobs",
    fuzzyMatchingChecks: "AI Fuzzy Matching Checks",
};
exports.RESOURCE_LABELS = RESOURCE_LABELS;
const DEFAULT_QUOTAS = {
    aiNotes: { used: 0, limit: 10 },
    pyqVolume: { used: 0, limit: 100 },
    aiChat: { used: 0, limit: 50 },
    reconciliationJobs: { used: 0, limit: 10 },
    fuzzyMatchingChecks: { used: 0, limit: 100 },
};
/**
 * Middleware factory to enforce monthly usage limits.
 */
const checkUsageLimit = (resource) => {
    return async (req, res, next) => {
        try {
            let user = null;
            if (req.user?._id) {
                user = await User_1.default.findById(req.user._id);
            }
            if (!user) {
                user = memoryStore_1.memoryStore.users[0] ?? null;
            }
            if (!user) {
                next();
                return;
            }
            if (!user.usageQuotas) {
                user.usageQuotas = { ...DEFAULT_QUOTAS, lastResetDate: new Date() };
            }
            const quota = user.usageQuotas?.[resource];
            // Unlimited plans (limit >= 999999) — skip check
            if (!quota || quota.limit === undefined || quota.limit >= 999999) {
                req.activeUser = user;
                req.quotaResource = resource;
                next();
                return;
            }
            const userId = user?._id?.toString() ?? user?.id ?? "unknown";
            const label = RESOURCE_LABELS[resource] ?? resource;
            const planName = user.subscription?.planName ?? "Free Starter";
            // Try Redis atomic check-and-increment
            const redisResult = await (0, quotaService_1.atomicCheckAndIncrement)(userId, resource, quota.limit);
            if (redisResult !== null) {
                // Redis handled it
                if (!redisResult.allowed) {
                    res.status(429).json({
                        success: false,
                        code: "QUOTA_EXCEEDED",
                        error: "Monthly Quota Limit Exceeded",
                        message: `Your monthly ${label} quota of ${quota.limit} has been reached on the ${planName}. Please upgrade your subscription to continue.`,
                        quota: {
                            resource,
                            label,
                            plan: planName,
                            used: quota.limit,
                            limit: quota.limit,
                            resetsInDays: Math.max(1, Math.ceil(((user.subscription?.currentPeriodEnd
                                ? new Date(user.subscription.currentPeriodEnd).getTime()
                                : Date.now() + 86400000 * 18) - Date.now()) /
                                (1000 * 60 * 60 * 24))),
                        },
                        upgradeUrl: "/billing",
                    });
                    return;
                }
                // Redis atomically incremented — update DB in background
                req.activeUser = user;
                req.quotaResource = resource;
                next();
                return;
            }
            // Redis unavailable — fall back to DB-only enforcement
            if (quota.used >= quota.limit) {
                res.status(429).json({
                    success: false,
                    code: "QUOTA_EXCEEDED",
                    error: "Monthly Quota Limit Exceeded",
                    message: `Your monthly ${label} quota of ${quota.limit} has been reached on the ${planName}. Please upgrade your subscription to continue.`,
                    quota: {
                        resource,
                        label,
                        plan: planName,
                        used: quota.used,
                        limit: quota.limit,
                        resetsInDays: Math.max(1, Math.ceil(((user.subscription?.currentPeriodEnd
                            ? new Date(user.subscription.currentPeriodEnd).getTime()
                            : Date.now() + 86400000 * 18) - Date.now()) /
                            (1000 * 60 * 60 * 24))),
                    },
                    upgradeUrl: "/billing",
                });
                return;
            }
            req.activeUser = user;
            req.quotaResource = resource;
            next();
        }
        catch (error) {
            console.error("Usage Limit Middleware Error:", error);
            // Don't block requests if quota check has unexpected error
            next();
        }
    };
};
exports.checkUsageLimit = checkUsageLimit;
/**
 * Record usage after a successful operation.
 * Updates both Redis (if available) and MongoDB.
 */
const recordUsage = async (req, resource, amount = 1) => {
    try {
        const user = req.activeUser ?? memoryStore_1.memoryStore.users[0];
        if (!user)
            return;
        const userId = user?._id?.toString() ?? user?.id ?? "unknown";
        // Update Redis counter (non-blocking, best-effort)
        (0, quotaService_1.incrementQuotaRedis)(userId, resource, amount).catch(() => { });
        // Update MongoDB / memory store
        if (user.usageQuotas?.[resource]) {
            user.usageQuotas[resource].used = Math.min(user.usageQuotas[resource].limit, user.usageQuotas[resource].used + amount);
            if (typeof user.save === "function") {
                await user.save();
            }
        }
    }
    catch (err) {
        console.warn("Failed to increment quota usage:", err.message);
    }
};
exports.recordUsage = recordUsage;
