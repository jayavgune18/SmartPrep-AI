"use strict";
// ============================================================
// src/controllers/aiNotesController.ts
// AI 8-Mark Notes Generator with RAG Grounding, SSE Streaming,
// Guardrails, Redis Cache & LLMOps Telemetry.
// ============================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.streamAINotes = exports.generateAINotes = void 0;
const usageLimitMiddleware_1 = require("../middleware/usageLimitMiddleware");
const geminiService_1 = require("../services/geminiService");
const cacheService_1 = require("../services/cacheService");
const ragService_1 = require("../services/ragService");
const llmTelemetryService_1 = require("../services/llmTelemetryService");
const env_1 = require("../config/env");
const sppuDiagrams_1 = require("../data/sppuDiagrams");
const sppuKnowledge_1 = require("../data/sppuKnowledge");
const generateStructuredFallbackNotes = (topic, sources = []) => {
    const pyqRefSection = sources.length > 0
        ? `\n\n### 9. Matched SPPU Past Paper References\n` +
            sources
                .map((s) => `- **${s.subject.toUpperCase()} (${s.examYear} ${s.examType}):** ${s.snippet.slice(0, 160)}...`)
                .join("\n")
        : "";
    const knowledge = (0, sppuKnowledge_1.findTopicKnowledge)(topic);
    if (knowledge) {
        const tableHeader = `| ${knowledge.comparisonHeaders.join(" | ")} |`;
        const tableSep = `| ${knowledge.comparisonHeaders.map(() => "---").join(" | ")} |`;
        const tableRows = knowledge.comparisonRows.map((r) => `| ${r.join(" | ")} |`).join("\n");
        return `# SPPU Topper Notes: ${topic}
**Subject:** ${knowledge.subject} | **Target Score:** 8 Marks (In-Sem / End-Sem Ready)

### 1. Standard Definition (1–2 Marks)
${knowledge.definition}

### 2. Core Architecture & Working Principle (3 Marks)
${knowledge.workingPoints.map((p) => `- ${p}`).join("\n")}

### 3. ${knowledge.codeOrFormulaTitle}
\`\`\`${knowledge.codeLang}
${knowledge.codeOrFormula}
\`\`\`

### 4. Comparative Analysis Table
${tableHeader}
${tableSep}
${tableRows}

### 5. Advantages & Limitations
**Key Advantages:**
${knowledge.advantages.map((a) => `- ${a}`).join("\n")}

**Limitations / Constraints:**
${knowledge.disadvantages.map((d) => `- ${d}`).join("\n")}

### 6. Real-World Engineering Application
${knowledge.realWorldExample}

### 7. Examiner Marking Blueprint (How to Score 8/8)
1. **Definition (1.5 Marks):** Open with exact standard IEEE/textbook terminology.
2. **Labeled Block Diagram (2.5 Marks):** Reproduce the diagram above neatly with arrows and state/port names.
3. **Working & Code/Formula (2.5 Marks):** Include the 4 numbered steps + exact formula/code block.
4. **Comparison Table & Example (1.5 Marks):** Add the comparative table for top examiner marks.

> **Exam Tip:** Draw the labeled diagram first on the right half of the answer sheet before explaining each block below it.

### 8. Frequently Asked Viva Questions (With Model Answers)
${knowledge.vivaQuestions.map((vq, idx) => `- **Q${idx + 1}: ${vq.q}**\n  **Ans:** ${vq.a}`).join("\n")}${pyqRefSection}`;
    }
    return `# SPPU Topper Notes: ${topic}
**Target Score:** 8 Marks | **Format:** SPPU University Answer Blueprint

### 1. Standard Definition (1–2 Marks)
**${topic}** is a core engineering concept assessed across SPPU examinations. It establishes structured architectural principles, mathematical/algorithmic rules, and operational workflows for reliable system design.

### 2. Core Architecture & Working Principle (3 Marks)
- **Stage 1 — Initialization & Inputs:** Defines boundary conditions, parameters, and preconditions required before execution.
- **Stage 2 — Core Mechanism:** Processes state transitions, core equations, or protocol interactions step-by-step (refer to the labeled vector diagram above).
- **Stage 3 — Control & Verification:** Enforces constraints, error handling, or optimization criteria.
- **Stage 4 — Output & Performance:** Produces deterministic system output with predictable efficiency.

### 3. Key Scoring Weightage Breakdown
| Answer Component | What Evaluators Check | Marks |
| --- | --- | --- |
| Definition & Scope | Precise technical terminology | 1.5 Marks |
| Labeled Block Diagram | Neat boxes, labels & directional arrows | 2.5 Marks |
| Working / Steps / Equations | Stepwise logic + syntax/formula | 2.5 Marks |
| Merits, Demerits & Use Case | Real-world application & trade-offs | 1.5 Marks |

### 4. Key Advantages & Limitations
**Advantages:**
- Modular separation of concerns and predictable engineering behavior.
- Aligns directly with SPPU university course outcomes and industry standards.

**Limitations:**
- Requires careful parameter tuning and boundary-condition validation under peak load.

### 5. Real-World Engineering Application
In production engineering deployments, **${topic}** is utilized to guarantee fault tolerance, throughput optimization, and maintainability across distributed or physical systems.

> **Exam Tip:** Always draw the labeled block diagram neatly with pen/pencil — diagrams carry 2.5 to 3 marks out of 8 in SPPU theory evaluations.

### 6. Frequently Asked SPPU Viva Questions (With Model Answers)
- **Q1: Why is ${topic} critical in practical systems?**
  **Ans:** It provides standardized structure, efficiency, and verifiable correctness under real operating constraints.
- **Q2: What happens when boundary constraints are violated?**
  **Ans:** System accuracy, stability, or throughput degrades, requiring explicit validation and fallback handling.${pyqRefSection}`;
};
const MAX_MEMORY_NOTES = 100;
const memoryNotesCache = new Map();
const getCachedNotesFast = async (cacheKey) => {
    const mem = memoryNotesCache.get(cacheKey);
    if (mem && mem.expiresAt > Date.now()) {
        return mem.payload;
    }
    if (mem)
        memoryNotesCache.delete(cacheKey);
    const redisHit = await (0, cacheService_1.cacheGet)(cacheKey);
    if (redisHit) {
        memoryNotesCache.set(cacheKey, {
            payload: redisHit,
            expiresAt: Date.now() + env_1.env.cache.ttlAiNotes * 1000,
        });
    }
    return redisHit;
};
const setCachedNotesFast = (cacheKey, payload) => {
    if (memoryNotesCache.size >= MAX_MEMORY_NOTES) {
        const oldestKey = memoryNotesCache.keys().next().value;
        if (oldestKey)
            memoryNotesCache.delete(oldestKey);
    }
    memoryNotesCache.set(cacheKey, {
        payload,
        expiresAt: Date.now() + env_1.env.cache.ttlAiNotes * 1000,
    });
    void (0, cacheService_1.cacheSet)(cacheKey, payload, { ttl: env_1.env.cache.ttlAiNotes }).catch(() => { });
};
// @desc Generate comprehensive AI Notes for a topic
// @route GET /api/ai-notes/:topic
// @access Private
const generateAINotes = async (req, res) => {
    const start = Date.now();
    const topicParam = req.params.topic;
    const rawTopic = Array.isArray(topicParam) ? topicParam[0] : (topicParam ?? "");
    const guardrail = (0, llmTelemetryService_1.validateAIPrompt)(rawTopic);
    if (!guardrail.allowed) {
        res.status(400).json({ message: guardrail.reason || "Topic is required" });
        return;
    }
    const topic = guardrail.sanitized;
    // 1. Fast memory + Redis cache lookup
    const cacheKey = (0, cacheService_1.buildCacheKey)("ai_notes_v3", topic);
    const cached = await getCachedNotesFast(cacheKey);
    if (cached) {
        const latencyMs = Date.now() - start;
        void (0, usageLimitMiddleware_1.recordUsage)(req, "aiNotes", 1).catch(() => { });
        (0, llmTelemetryService_1.recordLLMTelemetry)({
            endpoint: "ai-notes",
            model: env_1.env.gemini.model,
            cached: true,
            semanticHit: false,
            ragSourcesCount: cached.sources?.length ?? 0,
            promptTokens: 0,
            completionTokens: 0,
            totalTokens: 0,
            latencyMs,
            fallbackUsed: false,
            timestamp: new Date().toISOString(),
        });
        res.json({
            ...cached,
            diagram: cached.diagram ?? (0, sppuDiagrams_1.getDiagramForTopic)(topic),
            cached: true,
            telemetry: { latencyMs, totalTokens: 0 },
        });
        return;
    }
    // 2. RAG retrieval over indexed SPPU papers
    const sources = await (0, ragService_1.retrieveRelevantChunks)(topic, undefined, 3);
    const ragContext = (0, ragService_1.buildRagSystemContext)(sources);
    const contents = (0, geminiService_1.generateAINotesPrompt)(topic, ragContext);
    try {
        const aiResult = await (0, geminiService_1.callGeminiWithMeta)(contents);
        if (aiResult.text) {
            const { cleanMarkdown, diagram } = (0, sppuDiagrams_1.extractDiagramFromNotes)(aiResult.text, topic);
            const result = {
                topic,
                notes: cleanMarkdown,
                source: "gemini-ai",
                sources,
                diagram,
            };
            setCachedNotesFast(cacheKey, result);
            void (0, usageLimitMiddleware_1.recordUsage)(req, "aiNotes", 1).catch(() => { });
            const latencyMs = Date.now() - start;
            const promptTokens = aiResult.usage?.promptTokenCount ?? 0;
            const completionTokens = aiResult.usage?.candidatesTokenCount ?? 0;
            const totalTokens = aiResult.usage?.totalTokenCount ?? promptTokens + completionTokens;
            (0, llmTelemetryService_1.recordLLMTelemetry)({
                endpoint: "ai-notes",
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
                ...result,
                cached: false,
                telemetry: { latencyMs, promptTokens, completionTokens, totalTokens },
            });
            return;
        }
    }
    catch (error) {
        console.warn("Gemini API error:", error.message);
    }
    // 3. Fallback
    const fallback = generateStructuredFallbackNotes(topic, sources);
    const fallbackDiagram = (0, sppuDiagrams_1.getDiagramForTopic)(topic);
    const latencyMs = Date.now() - start;
    await (0, usageLimitMiddleware_1.recordUsage)(req, "aiNotes", 1);
    (0, llmTelemetryService_1.recordLLMTelemetry)({
        endpoint: "ai-notes",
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
        topic,
        notes: fallback,
        source: "curated-sppu-engine",
        sources,
        diagram: fallbackDiagram,
        cached: false,
        telemetry: { latencyMs, totalTokens: 0 },
    });
};
exports.generateAINotes = generateAINotes;
const sendSseEvent = (res, event, data) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
};
// @desc Stream 8-mark AI Notes token-by-token via SSE
// @route GET /api/ai-notes/stream/:topic
// @access Private
const streamAINotes = async (req, res) => {
    const start = Date.now();
    const topicParam = req.params.topic;
    const rawTopic = Array.isArray(topicParam) ? topicParam[0] : (topicParam ?? "");
    const guardrail = (0, llmTelemetryService_1.validateAIPrompt)(rawTopic);
    if (!guardrail.allowed) {
        res.status(400).json({ message: guardrail.reason || "Topic is required" });
        return;
    }
    const topic = guardrail.sanitized;
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();
    try {
        const cacheKey = (0, cacheService_1.buildCacheKey)("ai_notes_v3", topic);
        const cached = await getCachedNotesFast(cacheKey);
        if (cached) {
            const cachedDiagram = cached.diagram ?? (0, sppuDiagrams_1.getDiagramForTopic)(topic);
            sendSseEvent(res, "meta", {
                topic,
                cached: true,
                source: cached.source,
                sources: cached.sources ?? [],
                diagram: cachedDiagram,
            });
            sendSseEvent(res, "token", { delta: cached.notes });
            const latencyMs = Date.now() - start;
            (0, llmTelemetryService_1.recordLLMTelemetry)({
                endpoint: "ai-notes-stream",
                model: env_1.env.gemini.model,
                cached: true,
                semanticHit: false,
                ragSourcesCount: cached.sources?.length ?? 0,
                promptTokens: 0,
                completionTokens: 0,
                totalTokens: 0,
                latencyMs,
                fallbackUsed: false,
                timestamp: new Date().toISOString(),
            });
            sendSseEvent(res, "done", {
                topic,
                notes: cached.notes,
                source: cached.source,
                sources: cached.sources ?? [],
                diagram: cachedDiagram,
                cached: true,
                telemetry: { latencyMs, totalTokens: 0 },
            });
            res.end();
            void (0, usageLimitMiddleware_1.recordUsage)(req, "aiNotes", 1).catch(() => { });
            return;
        }
        const sources = await (0, ragService_1.retrieveRelevantChunks)(topic, undefined, 3);
        const ragContext = (0, ragService_1.buildRagSystemContext)(sources);
        const baselineDiagram = (0, sppuDiagrams_1.getDiagramForTopic)(topic);
        sendSseEvent(res, "meta", {
            topic,
            cached: false,
            sources,
            diagram: baselineDiagram,
        });
        const contents = (0, geminiService_1.generateAINotesPrompt)(topic, ragContext);
        const streamRes = await (0, geminiService_1.streamGemini)(contents, undefined, (delta) => {
            sendSseEvent(res, "token", { delta });
        });
        let finalNotes = streamRes.text;
        let finalDiagram = baselineDiagram;
        let fallbackUsed = false;
        if (!finalNotes) {
            fallbackUsed = true;
            finalNotes = generateStructuredFallbackNotes(topic, sources);
            // Emit section-by-section immediately without artificial timer sleeps
            const sections = finalNotes.split(/(?=^###\s)/m);
            for (const sec of sections) {
                sendSseEvent(res, "token", { delta: sec });
            }
            // Also store fallback in fast memory cache only when non-Gemini? No — skip long cache, keep fresh
        }
        else {
            const extracted = (0, sppuDiagrams_1.extractDiagramFromNotes)(finalNotes, topic);
            finalNotes = extracted.cleanMarkdown;
            finalDiagram = extracted.diagram;
            setCachedNotesFast(cacheKey, {
                topic,
                notes: finalNotes,
                source: "gemini-ai",
                sources,
                diagram: finalDiagram,
            });
        }
        const latencyMs = Date.now() - start;
        const promptTokens = streamRes.usage?.promptTokenCount ?? 0;
        const completionTokens = streamRes.usage?.candidatesTokenCount ?? 0;
        const totalTokens = streamRes.usage?.totalTokenCount ?? promptTokens + completionTokens;
        (0, llmTelemetryService_1.recordLLMTelemetry)({
            endpoint: "ai-notes-stream",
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
            topic,
            notes: finalNotes,
            source: fallbackUsed ? "curated-sppu-engine" : "gemini-ai",
            sources,
            diagram: finalDiagram,
            cached: false,
            telemetry: { latencyMs, promptTokens, completionTokens, totalTokens },
        });
        res.end();
        void (0, usageLimitMiddleware_1.recordUsage)(req, "aiNotes", 1).catch(() => { });
    }
    catch (error) {
        sendSseEvent(res, "error", { message: error.message });
        res.end();
    }
};
exports.streamAINotes = streamAINotes;
