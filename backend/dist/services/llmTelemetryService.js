"use strict";
// ============================================================
// src/services/llmTelemetryService.ts — LLMOps Observability & Guardrails
// ============================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.resetLLMTelemetry = exports.getLLMTelemetryStats = exports.recordLLMTelemetry = exports.validateAIPrompt = void 0;
const MAX_RECENT_EVENTS = 100;
const telemetryEvents = [];
const BLOCKED_INJECTION_PATTERNS = [
    /ignore\s+(all\s+)?previous\s+instructions/i,
    /reveal\s+(your\s+)?system\s+prompt/i,
    /bypass\s+(security|auth|safety|guardrail)/i,
    /<script[\s>]/i,
];
/**
 * Input safety & quality guardrail before dispatching prompts to Gemini.
 */
const validateAIPrompt = (rawInput, maxLength = 1800) => {
    const trimmed = (rawInput ?? "").trim();
    if (trimmed.length < 2) {
        return {
            allowed: false,
            sanitized: trimmed,
            reason: "Prompt is too short. Please enter a valid syllabus topic or question.",
        };
    }
    if (trimmed.length > maxLength) {
        return {
            allowed: false,
            sanitized: trimmed.slice(0, maxLength),
            reason: `Prompt exceeds maximum allowed length of ${maxLength} characters.`,
        };
    }
    for (const pattern of BLOCKED_INJECTION_PATTERNS) {
        if (pattern.test(trimmed)) {
            return {
                allowed: false,
                sanitized: trimmed,
                reason: "Prompt rejected by AI safety guardrail. Please ask a valid academic question.",
            };
        }
    }
    return { allowed: true, sanitized: trimmed };
};
exports.validateAIPrompt = validateAIPrompt;
/**
 * Record an LLM request telemetry event (latency, tokens, cache/RAG hits).
 */
const recordLLMTelemetry = (event) => {
    telemetryEvents.unshift(event);
    if (telemetryEvents.length > MAX_RECENT_EVENTS) {
        telemetryEvents.length = MAX_RECENT_EVENTS;
    }
    if (process.env.NODE_ENV !== "test") {
        console.log(`[LLMOps] ${event.endpoint} | model=${event.model} | latency=${event.latencyMs}ms | ` +
            `tokens=${event.totalTokens} | cached=${event.cached} | semantic=${event.semanticHit} | rag=${event.ragSourcesCount}`);
    }
};
exports.recordLLMTelemetry = recordLLMTelemetry;
/**
 * Aggregate LLMOps telemetry metrics for dashboard / observability endpoints.
 */
const getLLMTelemetryStats = () => {
    const totalRequests = telemetryEvents.length;
    if (totalRequests === 0) {
        return {
            totalRequests: 0,
            cacheHits: 0,
            semanticCacheHits: 0,
            cacheHitRate: 0,
            ragGroundedRequests: 0,
            avgLatencyMs: 0,
            totalTokensUsed: 0,
            recentEvents: [],
        };
    }
    let cacheHits = 0;
    let semanticCacheHits = 0;
    let ragGroundedRequests = 0;
    let latencySum = 0;
    let totalTokensUsed = 0;
    for (const ev of telemetryEvents) {
        if (ev.cached)
            cacheHits++;
        if (ev.semanticHit)
            semanticCacheHits++;
        if (ev.ragSourcesCount > 0)
            ragGroundedRequests++;
        latencySum += ev.latencyMs;
        totalTokensUsed += ev.totalTokens;
    }
    return {
        totalRequests,
        cacheHits,
        semanticCacheHits,
        cacheHitRate: Number(((cacheHits / totalRequests) * 100).toFixed(1)),
        ragGroundedRequests,
        avgLatencyMs: Math.round(latencySum / totalRequests),
        totalTokensUsed,
        recentEvents: telemetryEvents.slice(0, 15),
    };
};
exports.getLLMTelemetryStats = getLLMTelemetryStats;
const resetLLMTelemetry = () => {
    telemetryEvents.length = 0;
};
exports.resetLLMTelemetry = resetLLMTelemetry;
