"use strict";
// ============================================================
// src/controllers/aiChatController.ts
// AI Chat Tutor with Exam-Marks Structure, Curated SPPU Knowledge,
// RAG Retrieval, Semantic Caching, SSE Token Streaming, & Telemetry.
// ============================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAITelemetry = exports.streamAIChat = exports.handleAIChat = void 0;
const usageLimitMiddleware_1 = require("../middleware/usageLimitMiddleware");
const geminiService_1 = require("../services/geminiService");
const cacheService_1 = require("../services/cacheService");
const ragService_1 = require("../services/ragService");
const semanticCacheService_1 = require("../services/semanticCacheService");
const llmTelemetryService_1 = require("../services/llmTelemetryService");
const sppuKnowledge_1 = require("../data/sppuKnowledge");
const sppuDiagrams_1 = require("../data/sppuDiagrams");
const env_1 = require("../config/env");
const getRelevantTutorDiagram = (message, answerMode) => {
    if (answerMode === "concise")
        return undefined;
    const known = (0, sppuKnowledge_1.findTopicKnowledge)(message);
    return known ? (0, sppuDiagrams_1.getDiagramForTopic)(message) : undefined;
};
// Helper: Check exact Redis cache + Semantic similarity cache for first-turn queries
const checkChatCaches = async (sanitizedMessage, subject, answerMode, isFirstMessage) => {
    if (!isFirstMessage)
        return null;
    const cacheNamespaceKey = `${subject}::${answerMode}`;
    const exactKey = (0, cacheService_1.buildCacheKey)("ai_chat_v3", cacheNamespaceKey, (0, cacheService_1.hashKey)(sanitizedMessage));
    const exactHit = await (0, cacheService_1.cacheGet)(exactKey);
    if (exactHit?.reply) {
        return {
            reply: exactHit.reply,
            sources: exactHit.sources ?? [],
            diagram: exactHit.diagram,
            cached: true,
            semanticHit: false,
            similarityScore: 1,
        };
    }
    const semanticHit = await (0, semanticCacheService_1.findSemanticMatch)("ai_chat_v3", cacheNamespaceKey, sanitizedMessage, 0.9);
    if (semanticHit) {
        return {
            reply: semanticHit.reply,
            sources: [],
            diagram: getRelevantTutorDiagram(sanitizedMessage, answerMode),
            cached: true,
            semanticHit: true,
            similarityScore: semanticHit.similarityScore,
        };
    }
    return null;
};
// @desc Handle AI chat message (Standard JSON + RAG + Semantic Cache + Telemetry)
// @route POST /api/ai-chat
// @access Private
const handleAIChat = async (req, res) => {
    const start = Date.now();
    try {
        const { message, subject = "General SPPU Engineering", history = [], answerMode = "8-mark", } = req.body;
        const guardrail = (0, llmTelemetryService_1.validateAIPrompt)(message);
        if (!guardrail.allowed) {
            res.status(400).json({ message: guardrail.reason || "Message is required" });
            return;
        }
        const sanitized = guardrail.sanitized;
        const isFirstMessage = !history || history.length === 0;
        const mode = answerMode === "concise" || answerMode === "comparison" ? answerMode : "8-mark";
        // 1. Check Exact & Semantic Caches
        const cacheResult = await checkChatCaches(sanitized, subject, mode, isFirstMessage);
        if (cacheResult) {
            const latencyMs = Date.now() - start;
            await (0, usageLimitMiddleware_1.recordUsage)(req, "aiChat", 1);
            (0, llmTelemetryService_1.recordLLMTelemetry)({
                endpoint: "ai-chat",
                model: env_1.env.gemini.model,
                cached: true,
                semanticHit: cacheResult.semanticHit,
                ragSourcesCount: cacheResult.sources.length,
                promptTokens: 0,
                completionTokens: 0,
                totalTokens: 0,
                latencyMs,
                fallbackUsed: false,
                timestamp: new Date().toISOString(),
            });
            res.json({
                reply: cacheResult.reply,
                cached: true,
                semanticHit: cacheResult.semanticHit,
                similarityScore: cacheResult.similarityScore,
                sources: cacheResult.sources,
                diagram: cacheResult.diagram,
                telemetry: { latencyMs, totalTokens: 0 },
            });
            return;
        }
        // 2. Retrieve Top-K RAG PYQ / Syllabus Chunks
        const sources = await (0, ragService_1.retrieveRelevantChunks)(sanitized, subject, 4);
        const ragContext = (0, ragService_1.buildRagSystemContext)(sources);
        const diagram = getRelevantTutorDiagram(sanitized, mode);
        const { contents, systemInstruction } = (0, geminiService_1.buildChatContents)(sanitized, subject, history, ragContext, mode);
        // 3. Call Gemini with Token & Latency Tracking
        const aiResult = await (0, geminiService_1.callGeminiWithMeta)(contents, systemInstruction);
        if (aiResult.text) {
            if (isFirstMessage) {
                const cacheNamespaceKey = `${subject}::${mode}`;
                const exactKey = (0, cacheService_1.buildCacheKey)("ai_chat_v3", cacheNamespaceKey, (0, cacheService_1.hashKey)(sanitized));
                await (0, cacheService_1.cacheSet)(exactKey, { reply: aiResult.text, sources, diagram }, { ttl: env_1.env.cache.ttlAiChat });
                await (0, semanticCacheService_1.storeSemanticEntry)("ai_chat_v3", cacheNamespaceKey, sanitized, aiResult.text, env_1.env.cache.ttlAiChat);
            }
            const latencyMs = Date.now() - start;
            const promptTokens = aiResult.usage?.promptTokenCount ?? 0;
            const completionTokens = aiResult.usage?.candidatesTokenCount ?? 0;
            const totalTokens = aiResult.usage?.totalTokenCount ?? promptTokens + completionTokens;
            await (0, usageLimitMiddleware_1.recordUsage)(req, "aiChat", 1);
            (0, llmTelemetryService_1.recordLLMTelemetry)({
                endpoint: "ai-chat",
                model: env_1.env.gemini.model,
                cached: false,
                semanticHit: false,
                ragSourcesCount: sources.length,
                promptTokens,
                completionTokens,
                totalTokens,
                latencyMs,
                fallbackUsed: false,
                timestamp: new Date().toISOString(),
            });
            res.json({
                reply: aiResult.text,
                cached: false,
                semanticHit: false,
                sources,
                diagram,
                telemetry: { latencyMs, promptTokens, completionTokens, totalTokens },
            });
            return;
        }
        // 4. Structured Topic-Accurate Fallback Response
        const fallbackReply = (0, sppuKnowledge_1.buildStructuredTutorFallback)(sanitized, subject, mode, sources.length);
        const latencyMs = Date.now() - start;
        await (0, usageLimitMiddleware_1.recordUsage)(req, "aiChat", 1);
        (0, llmTelemetryService_1.recordLLMTelemetry)({
            endpoint: "ai-chat",
            model: "curated-sppu-fallback",
            cached: false,
            semanticHit: false,
            ragSourcesCount: sources.length,
            promptTokens: 0,
            completionTokens: 0,
            totalTokens: 0,
            latencyMs,
            fallbackUsed: true,
            timestamp: new Date().toISOString(),
        });
        res.json({
            reply: fallbackReply,
            cached: false,
            semanticHit: false,
            fallback: true,
            sources,
            diagram,
            telemetry: { latencyMs, totalTokens: 0 },
        });
    }
    catch (error) {
        console.error("AI Chat Error:", error);
        res.status(500).json({ message: error.message });
    }
};
exports.handleAIChat = handleAIChat;
// Helper: emit SSE event frame
const sendSseEvent = (res, event, data) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
};
// @desc Stream AI chat tokens in real-time via Server-Sent Events (SSE)
// @route POST /api/ai-chat/stream
// @access Private
const streamAIChat = async (req, res) => {
    const start = Date.now();
    const { message, subject = "General SPPU Engineering", history = [], answerMode = "8-mark", } = req.body;
    const guardrail = (0, llmTelemetryService_1.validateAIPrompt)(message);
    if (!guardrail.allowed) {
        res.status(400).json({ message: guardrail.reason || "Message is required" });
        return;
    }
    const sanitized = guardrail.sanitized;
    const isFirstMessage = !history || history.length === 0;
    const mode = answerMode === "concise" || answerMode === "comparison" ? answerMode : "8-mark";
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();
    try {
        // 1. Check Exact & Semantic Caches
        const cacheResult = await checkChatCaches(sanitized, subject, mode, isFirstMessage);
        if (cacheResult) {
            sendSseEvent(res, "meta", {
                cached: true,
                semanticHit: cacheResult.semanticHit,
                similarityScore: cacheResult.similarityScore,
                sources: cacheResult.sources,
                diagram: cacheResult.diagram,
            });
            sendSseEvent(res, "token", { delta: cacheResult.reply });
            const latencyMs = Date.now() - start;
            await (0, usageLimitMiddleware_1.recordUsage)(req, "aiChat", 1);
            (0, llmTelemetryService_1.recordLLMTelemetry)({
                endpoint: "ai-chat-stream",
                model: env_1.env.gemini.model,
                cached: true,
                semanticHit: cacheResult.semanticHit,
                ragSourcesCount: cacheResult.sources.length,
                promptTokens: 0,
                completionTokens: 0,
                totalTokens: 0,
                latencyMs,
                fallbackUsed: false,
                timestamp: new Date().toISOString(),
            });
            sendSseEvent(res, "done", {
                reply: cacheResult.reply,
                cached: true,
                semanticHit: cacheResult.semanticHit,
                similarityScore: cacheResult.similarityScore,
                sources: cacheResult.sources,
                diagram: cacheResult.diagram,
                telemetry: { latencyMs, totalTokens: 0 },
            });
            res.end();
            return;
        }
        // 2. Retrieve Top-K RAG Context & Relevant Diagram
        const sources = await (0, ragService_1.retrieveRelevantChunks)(sanitized, subject, 4);
        const ragContext = (0, ragService_1.buildRagSystemContext)(sources);
        const diagram = getRelevantTutorDiagram(sanitized, mode);
        sendSseEvent(res, "meta", {
            cached: false,
            semanticHit: false,
            sources,
            diagram,
        });
        const { contents, systemInstruction } = (0, geminiService_1.buildChatContents)(sanitized, subject, history, ragContext, mode);
        // 3. Stream live from Gemini
        const streamRes = await (0, geminiService_1.streamGemini)(contents, systemInstruction, (delta) => {
            sendSseEvent(res, "token", { delta });
        });
        let finalReply = streamRes.text;
        let fallbackUsed = false;
        // 4. Structured Topic-Accurate Fallback Streaming if Gemini unavailable
        if (!finalReply) {
            fallbackUsed = true;
            finalReply = (0, sppuKnowledge_1.buildStructuredTutorFallback)(sanitized, subject, mode, sources.length);
            const sections = finalReply.split(/(?=^####\s)/m);
            for (const sec of sections) {
                sendSseEvent(res, "token", { delta: sec });
            }
        }
        else if (isFirstMessage) {
            const cacheNamespaceKey = `${subject}::${mode}`;
            const exactKey = (0, cacheService_1.buildCacheKey)("ai_chat_v3", cacheNamespaceKey, (0, cacheService_1.hashKey)(sanitized));
            void (0, cacheService_1.cacheSet)(exactKey, { reply: finalReply, sources, diagram }, { ttl: env_1.env.cache.ttlAiChat }).catch(() => { });
            void (0, semanticCacheService_1.storeSemanticEntry)("ai_chat_v3", cacheNamespaceKey, sanitized, finalReply, env_1.env.cache.ttlAiChat).catch(() => { });
        }
        const latencyMs = Date.now() - start;
        const promptTokens = streamRes.usage?.promptTokenCount ?? 0;
        const completionTokens = streamRes.usage?.candidatesTokenCount ?? 0;
        const totalTokens = streamRes.usage?.totalTokenCount ?? promptTokens + completionTokens;
        (0, llmTelemetryService_1.recordLLMTelemetry)({
            endpoint: "ai-chat-stream",
            model: fallbackUsed ? "curated-sppu-fallback" : env_1.env.gemini.model,
            cached: false,
            semanticHit: false,
            ragSourcesCount: sources.length,
            promptTokens,
            completionTokens,
            totalTokens,
            latencyMs,
            fallbackUsed,
            timestamp: new Date().toISOString(),
        });
        sendSseEvent(res, "done", {
            reply: finalReply,
            cached: false,
            semanticHit: false,
            fallback: fallbackUsed,
            sources,
            diagram,
            telemetry: { latencyMs, promptTokens, completionTokens, totalTokens },
        });
        res.end();
        void (0, usageLimitMiddleware_1.recordUsage)(req, "aiChat", 1).catch(() => { });
    }
    catch (error) {
        sendSseEvent(res, "error", { message: error.message });
        res.end();
    }
};
exports.streamAIChat = streamAIChat;
// @desc Get LLMOps Observability Telemetry Stats
// @route GET /api/ai-chat/telemetry
// @access Public / Authenticated
const getAITelemetry = (_req, res) => {
    res.json((0, llmTelemetryService_1.getLLMTelemetryStats)());
};
exports.getAITelemetry = getAITelemetry;
