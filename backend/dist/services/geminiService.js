"use strict";
// ============================================================
// src/services/geminiService.ts  — Gemini AI API client
// Supports: Text generation + token telemetry, Vector embeddings,
// SSE token streaming, and Structured JSON output with Zod validation.
// ============================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildChatContents = exports.generateAINotesPrompt = exports.callGeminiStructured = exports.streamGemini = exports.embedText = exports.callGemini = exports.callGeminiWithMeta = exports.GeminiError = void 0;
const env_1 = require("../config/env");
const sppuKnowledge_1 = require("../data/sppuKnowledge");
class GeminiError extends Error {
    statusCode;
    details;
    constructor(message, statusCode, details) {
        super(message);
        this.statusCode = statusCode;
        this.details = details;
        this.name = "GeminiError";
    }
}
exports.GeminiError = GeminiError;
/**
 * Call Gemini generateContent API and return text + usage metadata + latency.
 */
const callGeminiWithMeta = async (contents, systemInstruction) => {
    const start = Date.now();
    const apiKey = env_1.env.gemini.apiKey;
    if (!apiKey || process.env.NODE_ENV === "test") {
        if (!apiKey)
            console.warn("[Gemini] No API key configured. Returning null.");
        return { text: null, latencyMs: Date.now() - start };
    }
    const url = `${env_1.env.gemini.apiBase}/${env_1.env.gemini.model}:generateContent`;
    const body = {
        contents,
        generationConfig: {
            temperature: 0.35,
            maxOutputTokens: 1600,
            ...(env_1.env.gemini.model.includes("2.5") ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
        },
    };
    if (systemInstruction) {
        body.systemInstruction = {
            parts: [{ text: systemInstruction }],
        };
    }
    try {
        const response = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "X-goog-api-key": apiKey,
            },
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(15000),
        });
        if (!response.ok) {
            const errorText = await response.text().catch(() => "Unknown error");
            console.warn(`[Gemini] API error ${response.status}: ${errorText}`);
            return { text: null, latencyMs: Date.now() - start };
        }
        const data = (await response.json());
        if (data.error) {
            console.warn(`[Gemini] API returned error: ${data.error.message}`);
            return { text: null, latencyMs: Date.now() - start };
        }
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? null;
        return {
            text,
            usage: data.usageMetadata,
            latencyMs: Date.now() - start,
        };
    }
    catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        console.warn(`[Gemini] Fetch error: ${message}`);
        return { text: null, latencyMs: Date.now() - start };
    }
};
exports.callGeminiWithMeta = callGeminiWithMeta;
/**
 * Backward-compatible callGemini helper returning text or null.
 */
const callGemini = async (contents, systemInstruction) => {
    const res = await (0, exports.callGeminiWithMeta)(contents, systemInstruction);
    return res.text;
};
exports.callGemini = callGemini;
/**
 * Generate vector embedding for text using Gemini embedding model (text-embedding-004).
 * Returns null if API key is missing or request fails.
 */
const embedText = async (text, taskType = "RETRIEVAL_QUERY") => {
    const apiKey = env_1.env.gemini.apiKey;
    if (!apiKey || !text.trim() || process.env.NODE_ENV === "test")
        return null;
    const model = env_1.env.gemini.embeddingModel || "text-embedding-004";
    const url = `${env_1.env.gemini.apiBase}/${model}:embedContent`;
    try {
        const response = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "X-goog-api-key": apiKey,
            },
            body: JSON.stringify({
                model: `models/${model}`,
                content: {
                    parts: [{ text: text.slice(0, 6000) }],
                },
                taskType,
            }),
            signal: AbortSignal.timeout(4000),
        });
        if (!response.ok) {
            return null;
        }
        const data = (await response.json());
        if (data.error || !Array.isArray(data.embedding?.values)) {
            return null;
        }
        return data.embedding.values;
    }
    catch {
        return null;
    }
};
exports.embedText = embedText;
/**
 * Stream Gemini response token-by-token via streamGenerateContent?alt=sse.
 */
const streamGemini = async (contents, systemInstruction, onDelta) => {
    const start = Date.now();
    const apiKey = env_1.env.gemini.apiKey;
    if (!apiKey || process.env.NODE_ENV === "test") {
        return { text: null, latencyMs: Date.now() - start };
    }
    const url = `${env_1.env.gemini.apiBase}/${env_1.env.gemini.model}:streamGenerateContent?alt=sse`;
    const body = {
        contents,
        generationConfig: {
            temperature: 0.35,
            maxOutputTokens: 1600,
            ...(env_1.env.gemini.model.includes("2.5") ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
        },
    };
    if (systemInstruction) {
        body.systemInstruction = {
            parts: [{ text: systemInstruction }],
        };
    }
    try {
        const response = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "X-goog-api-key": apiKey,
            },
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(20000),
        });
        if (!response.ok || !response.body) {
            return { text: null, latencyMs: Date.now() - start };
        }
        const reader = response.body.getReader();
        const decoder = new TextDecoder("utf-8");
        let buffer = "";
        let fullText = "";
        let lastUsage;
        while (true) {
            const { value, done } = await reader.read();
            if (done)
                break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split(/\r?\n/);
            buffer = lines.pop() ?? "";
            for (const line of lines) {
                const trimmed = line.trim();
                if (!trimmed.startsWith("data:"))
                    continue;
                const payload = trimmed.slice(5).trim();
                if (!payload || payload === "[DONE]")
                    continue;
                try {
                    const parsed = JSON.parse(payload);
                    const delta = parsed?.candidates?.[0]?.content?.parts?.[0]?.text;
                    if (delta) {
                        fullText += delta;
                        onDelta(delta);
                    }
                    if (parsed.usageMetadata) {
                        lastUsage = parsed.usageMetadata;
                    }
                }
                catch {
                    // Ignore partial SSE JSON frame until next line arrives
                }
            }
        }
        return {
            text: fullText || null,
            usage: lastUsage,
            latencyMs: Date.now() - start,
        };
    }
    catch (err) {
        console.warn("[Gemini] Stream error:", err.message);
        return { text: null, latencyMs: Date.now() - start };
    }
};
exports.streamGemini = streamGemini;
/**
 * Call Gemini with Structured JSON Output (responseMimeType + responseSchema)
 * and validate deterministically with Zod.
 */
const callGeminiStructured = async (contents, responseSchema, zodSchema, systemInstruction) => {
    const start = Date.now();
    const apiKey = env_1.env.gemini.apiKey;
    if (!apiKey || process.env.NODE_ENV === "test") {
        return { data: null, latencyMs: Date.now() - start };
    }
    const url = `${env_1.env.gemini.apiBase}/${env_1.env.gemini.model}:generateContent`;
    const body = {
        contents,
        generationConfig: {
            responseMimeType: "application/json",
            responseSchema,
            temperature: 0.3,
            ...(env_1.env.gemini.model.includes("2.5") ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
        },
    };
    if (systemInstruction) {
        body.systemInstruction = {
            parts: [{ text: systemInstruction }],
        };
    }
    try {
        const response = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "X-goog-api-key": apiKey,
            },
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(15000),
        });
        if (!response.ok) {
            return { data: null, latencyMs: Date.now() - start };
        }
        const raw = (await response.json());
        const text = raw?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!text) {
            return { data: null, usage: raw.usageMetadata, latencyMs: Date.now() - start };
        }
        const cleaned = text.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
        const parsedJson = JSON.parse(cleaned);
        const validated = zodSchema.safeParse(parsedJson);
        if (!validated.success) {
            console.warn("[Gemini] Structured output failed Zod validation:", validated.error.flatten());
            return { data: null, usage: raw.usageMetadata, latencyMs: Date.now() - start };
        }
        return {
            data: validated.data,
            usage: raw.usageMetadata,
            latencyMs: Date.now() - start,
        };
    }
    catch (err) {
        console.warn("[Gemini] Structured JSON error:", err.message);
        return { data: null, latencyMs: Date.now() - start };
    }
};
exports.callGeminiStructured = callGeminiStructured;
/**
 * Generate AI notes prompt for an SPPU engineering topic (optionally grounded with RAG context).
 */
const generateAINotesPrompt = (topic, ragContext) => {
    const contextSection = ragContext
        ? `\nRelevant SPPU Previous Year Question Paper Context:\n${ragContext}\n\nCite relevant past paper years/patterns from the context above.\n`
        : "";
    const knowledge = (0, sppuKnowledge_1.findTopicKnowledge)(topic);
    const referenceHint = knowledge
        ? `\nKey Curriculum Reference for accuracy (${knowledge.subject}):\n- Formula/Code focus: ${knowledge.codeOrFormulaTitle}\n- Key comparison columns: ${knowledge.comparisonHeaders.join(", ")}\n`
        : "";
    const prompt = `You are an expert SPPU (Savitribai Phule Pune University) Engineering Professor & Topper Notes Author.
Generate crystal-clear, highly structured, exam-ready 8-mark study notes.

Topic: ${topic}${contextSection}${referenceHint}

Follow this EXACT Markdown structure:
# SPPU Topper Notes: ${topic}
**Target Marks:** 8 Marks (End-Sem / In-Sem Ready) | **Recommended Diagrams:** 1 Labeled Architecture Diagram

### 1. Standard Definition (1–2 Marks)
Write a precise 2–3 line textbook definition using accurate technical terminology.

### 2. Core Architecture & Working Principle (3 Marks)
Explain step-by-step with bold numbered stages (no vague filler).
Also include ONE accurate structured diagram block in \`\`\`sppu-diagram JSON format:
\`\`\`sppu-diagram
{
  "title": "Exact technical diagram title for ${topic}",
  "layout": "flowchart",
  "caption": "One-line SPPU exam sheet caption",
  "nodes": [
    { "id": "n1", "label": "Short Block Name", "sublabel": "Key detail/API/equation", "tier": "input" },
    { "id": "n2", "label": "Next Block", "sublabel": "Mechanism/step", "tier": "process" },
    { "id": "n3", "label": "Control/Storage", "sublabel": "Key rule/state", "tier": "control" },
    { "id": "n4", "label": "Output Block", "sublabel": "Result", "tier": "output" }
  ],
  "edges": [
    { "from": "n1", "to": "n2", "label": "Action/Flow" },
    { "from": "n2", "to": "n3", "label": "Next" },
    { "from": "n3", "to": "n4", "label": "Output" }
  ]
}
\`\`\`
Valid "layout": "flowchart" | "layers" | "cycle" | "architecture". Valid "tier": "input" | "process" | "control" | "storage" | "output". Use 4–6 domain-accurate nodes specific to ${topic}.

### 3. Syntax / Formula / Mathematical Derivation
Provide a concrete, syntactically valid code block or exact engineering equations with units.

### 4. Comparative Analysis Table
Provide a clean Markdown table comparing key variants, modes, or alternatives for ${topic}.

### 5. Advantages & Limitations
- Bullet 3–4 technical advantages and 2–3 real engineering limitations.

### 6. Real-World Engineering Application
Describe 1–2 concrete production or industrial systems using ${topic}.

### 7. Examiner Marking Blueprint (How to Score 8/8)
Include a concise checklist + \`> **Exam Tip:** ...\` callout.

### 8. Frequently Asked Viva Questions (With Model Answers)
Include 3 crisp Viva Q&A pairs (\`**Q1:** ...\` + \`**Ans:** ...\`).`;
    return [{ role: "user", parts: [{ text: prompt }] }];
};
exports.generateAINotesPrompt = generateAINotesPrompt;
/**
 * Build AI chat contents array from history, answerMode, and optional RAG context.
 */
const buildChatContents = (message, subject, history, ragContext, answerMode = "8-mark") => {
    const modeInstructions = {
        concise: "Format as a crisp **2–4 Mark Quick Answer**: `### Definition`, 3–4 tight bullet points, 1 short formula/code snippet if applicable, and a 1-line `> **Exam Tip:**`.",
        "8-mark": "Format as a complete **SPPU 6–8 Mark Topper Answer** using clear Markdown headings (`### 1. Definition`, `### 2. Core Working / Architecture`, `### 3. Code / Formula / Derivation`, `### 4. Key Comparison Table`, `### 5. Applications & Examiner Tip`). Include a Markdown comparison table when relevant.",
        comparison: "Focus on a **Detailed Side-by-Side Comparison** with a clean Markdown table (`| Aspect | Option A | Option B |`), key technical distinctions, code/formula example, and when to use each in SPPU exams.",
    };
    const ragInstruction = ragContext
        ? `\n\nRetrieved SPPU Past Question Paper Excerpts (cite relevant exam years & question patterns accurately):\n${ragContext}`
        : "";
    const knowledge = (0, sppuKnowledge_1.findTopicKnowledge)(message);
    const knowledgeHint = knowledge
        ? `\n\nAuthoritative Syllabus Context (${knowledge.subject}):\n- Key Points: ${knowledge.workingPoints.slice(0, 2).join(" ")}\n- Formula/Code Focus: ${knowledge.codeOrFormulaTitle}`
        : "";
    const systemInstruction = `You are SPPU SmartPrep AI Tutor, an accurate, exam-focused engineering professor for Savitribai Phule Pune University (SPPU). ` +
        `Subject: ${subject}.\n` +
        `Response Format Rules:\n- ${modeInstructions[answerMode] || modeInstructions["8-mark"]}\n` +
        `- Never fabricate equations, API signatures, or SPPU exam years.\n` +
        `- Use proper Markdown headings (###), bullet lists, code fences, and Markdown tables.` +
        knowledgeHint +
        ragInstruction;
    const contents = [];
    // Include last 4 history messages
    history.slice(-4).forEach((h) => {
        contents.push({
            role: h.sender === "user" ? "user" : "model",
            parts: [{ text: h.text }],
        });
    });
    contents.push({
        role: "user",
        parts: [{ text: message }],
    });
    return { contents, systemInstruction };
};
exports.buildChatContents = buildChatContents;
