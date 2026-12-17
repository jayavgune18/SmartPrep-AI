"use strict";
// ============================================================
// src/services/semanticCacheService.ts — Vector Semantic Cache
// Matches semantically similar queries via cosine similarity (>= 0.90)
// using Gemini embeddings (or sparse vector fallback in offline mode).
// ============================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.clearMemorySemanticCache = exports.storeSemanticEntry = exports.findSemanticMatch = void 0;
const redis_1 = require("../config/redis");
const geminiService_1 = require("./geminiService");
const ragService_1 = require("./ragService");
const MAX_BUCKET_ENTRIES = 30;
const memorySemanticBuckets = new Map();
const getBucketKey = (namespace, subject) => {
    const normSub = subject.toLowerCase().trim().replace(/\s+/g, "_");
    return `smartprep:semcache:${namespace}:${normSub}`;
};
const loadBucket = async (key) => {
    const redis = (0, redis_1.getRedisClient)();
    if (redis) {
        try {
            const raw = await redis.get(key);
            if (raw) {
                return JSON.parse(raw);
            }
        }
        catch {
            // Fall back to memory bucket
        }
    }
    return memorySemanticBuckets.get(key) ?? [];
};
const saveBucket = async (key, records, ttlSeconds) => {
    const trimmed = records.slice(-MAX_BUCKET_ENTRIES);
    memorySemanticBuckets.set(key, trimmed);
    const redis = (0, redis_1.getRedisClient)();
    if (redis) {
        try {
            await redis.set(key, JSON.stringify(trimmed), { EX: ttlSeconds });
        }
        catch {
            // Ignore Redis write error; memory cache remains active
        }
    }
};
/**
 * Search cached entries in the same subject namespace using cosine similarity.
 * Returns the best match if score >= threshold (default 0.90).
 */
const findSemanticMatch = async (namespace, subject, query, threshold = 0.9) => {
    const key = getBucketKey(namespace, subject);
    const bucket = await loadBucket(key);
    if (bucket.length === 0)
        return null;
    const geminiVec = await (0, geminiService_1.embedText)(query, "SEMANTIC_SIMILARITY");
    const sparseVec = (0, ragService_1.computeSparseVector)(query);
    let best = null;
    for (const item of bucket) {
        let score = 0;
        if (geminiVec && !item.isSparseFallback && geminiVec.length === item.embedding.length) {
            score = (0, ragService_1.cosineSimilarity)(geminiVec, item.embedding);
        }
        else if (item.isSparseFallback) {
            score = (0, ragService_1.cosineSimilarity)(sparseVec, item.embedding);
        }
        if (score >= threshold && (!best || score > best.similarityScore)) {
            best = {
                reply: item.reply,
                similarityScore: Number(score.toFixed(3)),
                matchedQuery: item.query,
            };
        }
    }
    return best;
};
exports.findSemanticMatch = findSemanticMatch;
/**
 * Store a query embedding and AI reply into the semantic cache bucket.
 */
const storeSemanticEntry = async (namespace, subject, query, reply, ttlSeconds = 86400) => {
    const key = getBucketKey(namespace, subject);
    const bucket = await loadBucket(key);
    const geminiVec = await (0, geminiService_1.embedText)(query, "SEMANTIC_SIMILARITY");
    const isSparseFallback = !geminiVec;
    const embedding = geminiVec ?? (0, ragService_1.computeSparseVector)(query);
    const filtered = bucket.filter((entry) => entry.query.toLowerCase() !== query.toLowerCase().trim());
    filtered.push({
        query: query.trim(),
        reply,
        embedding,
        isSparseFallback,
        createdAt: Date.now(),
    });
    await saveBucket(key, filtered, ttlSeconds);
};
exports.storeSemanticEntry = storeSemanticEntry;
const clearMemorySemanticCache = () => {
    memorySemanticBuckets.clear();
};
exports.clearMemorySemanticCache = clearMemorySemanticCache;
