"use strict";
// ============================================================
// src/controllers/mockTestController.ts
// Includes AI Structured Output Mock Test Generator (Gemini JSON + Zod)
// ============================================================
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateAIMockTest = exports.getMockTests = exports.generatedMockTestZodSchema = void 0;
const zod_1 = require("zod");
const MockTest_1 = __importDefault(require("../models/MockTest"));
const seedData_1 = require("../data/seedData");
const memoryStore_1 = require("../data/memoryStore");
const db_1 = require("../config/db");
const geminiService_1 = require("../services/geminiService");
const ragService_1 = require("../services/ragService");
const llmTelemetryService_1 = require("../services/llmTelemetryService");
const env_1 = require("../config/env");
exports.generatedMockTestZodSchema = zod_1.z.object({
    title: zod_1.z.string().min(3),
    questions: zod_1.z
        .array(zod_1.z.object({
        question: zod_1.z.string().min(5),
        options: zod_1.z.array(zod_1.z.string().min(1)).length(4),
        correctAnswer: zod_1.z.number().int().min(0).max(3),
        explanation: zod_1.z.string().min(3),
    }))
        .min(1),
});
const GEMINI_MOCK_TEST_SCHEMA = {
    type: "OBJECT",
    properties: {
        title: { type: "STRING" },
        questions: {
            type: "ARRAY",
            items: {
                type: "OBJECT",
                properties: {
                    question: { type: "STRING" },
                    options: {
                        type: "ARRAY",
                        items: { type: "STRING" },
                    },
                    correctAnswer: { type: "INTEGER" },
                    explanation: { type: "STRING" },
                },
                required: ["question", "options", "correctAnswer", "explanation"],
            },
        },
    },
    required: ["title", "questions"],
};
const buildFallbackGeneratedQuestions = (subject, topic) => {
    const focus = topic?.trim() || subject;
    return [
        {
            question: `In SPPU ${subject}, what is the primary purpose of ${focus} in system architecture?`,
            options: [
                "Standardizing core operations, reliability, and performance",
                "Eliminating all hardware memory requirements",
                "Bypassing university curriculum protocols",
                "Replacing database storage with raw text files",
            ],
            correctAnswer: 0,
            explanation: `${focus} provides structured engineering foundations and standardized workflows in ${subject}.`,
        },
        {
            question: `Which of the following is a key advantage emphasized for ${focus} in 8-mark SPPU answers?`,
            options: [
                "Increased manual maintenance overhead",
                "Modular design, scalability, and predictable behavior",
                "Zero fault tolerance under concurrency",
                "Inability to integrate with modern engineering tools",
            ],
            correctAnswer: 1,
            explanation: "SPPU model answers emphasize modularity, scalability, and clear architectural trade-offs.",
        },
        {
            question: `When answering a 6-to-8 mark SPPU question on ${focus}, which component carries significant evaluation weight?`,
            options: [
                "Repeating the question statement multiple times",
                "Neat labeled block diagram / derivation with comparative points",
                "Omitting real-world applications",
                "Writing only one-word definitions",
            ],
            correctAnswer: 1,
            explanation: "SPPU marking schemes award 2–3 marks specifically for neat labeled diagrams and structured comparisons.",
        },
        {
            question: `Which exam section in SPPU typically evaluates in-depth concepts related to ${focus}?`,
            options: [
                "End-Semester (70 Marks) and In-Semester (30 Marks) descriptive questions",
                "Only practical attendance registers",
                "Library card verification",
                "Unrelated humanities electives",
            ],
            correctAnswer: 0,
            explanation: "Core syllabus topics are tested across In-Sem (Units 1–2) and End-Sem (Units 3–6) examinations.",
        },
        {
            question: `What is the recommended strategy before finalizing a design/problem involving ${focus}?`,
            options: [
                "Ignore boundary conditions and constraints",
                "Verify assumptions, edge cases, and resource/time complexity",
                "Skip unit validation checks",
                "Use random values without justification",
            ],
            correctAnswer: 1,
            explanation: "Stating assumptions and validating boundary conditions ensures high accuracy in engineering exams.",
        },
    ];
};
const getMockTests = async (req, res) => {
    try {
        const { subject } = req.query;
        const dbStatus = (0, db_1.getDBStatus)();
        let tests;
        if (!dbStatus.fallbackMode) {
            if (subject) {
                tests = await MockTest_1.default.find({ subject: { $regex: new RegExp(`^${subject}$`, "i") } });
            }
            else {
                tests = await MockTest_1.default.find();
            }
        }
        else {
            tests = memoryStore_1.memoryStore.mockTests;
            if (subject) {
                tests = tests.filter((t) => t.subject.toLowerCase() === subject.toLowerCase().trim());
            }
        }
        if (!tests || tests.length === 0) {
            tests = seedData_1.mockTestsData;
        }
        res.json(tests);
    }
    catch (error) {
        console.error("Mock Test Error:", error);
        res.status(500).json({ message: error.message });
    }
};
exports.getMockTests = getMockTests;
// @desc Generate a custom AI MCQ Mock Test using Gemini Structured Output + Zod validation
// @route POST /api/mock-tests/generate
// @access Private
const generateAIMockTest = async (req, res) => {
    const start = Date.now();
    try {
        const { subject = "Web Technology", topic = "", count = 5 } = req.body;
        const queryText = topic.trim() ? `${subject}: ${topic.trim()}` : subject;
        const guardrail = (0, llmTelemetryService_1.validateAIPrompt)(queryText, 400);
        if (!guardrail.allowed) {
            res.status(400).json({ message: guardrail.reason || "Valid subject or topic is required" });
            return;
        }
        const questionCount = Math.min(10, Math.max(3, Number(count) || 5));
        const sources = await (0, ragService_1.retrieveRelevantChunks)(queryText, subject, 3);
        const ragContext = (0, ragService_1.buildRagSystemContext)(sources);
        const prompt = `Create a ${questionCount}-question multiple-choice diagnostic quiz for SPPU Engineering students.\n` +
            `Subject: ${subject}\n` +
            (topic.trim() ? `Focus Topic: ${topic.trim()}\n` : "") +
            (ragContext ? `\nRelevant SPPU Past Question Paper Context:\n${ragContext}\n` : "") +
            `\nRequirements:\n` +
            `- Exactly ${questionCount} challenging, concept-focused MCQs.\n` +
            `- Each question must have exactly 4 distinct options.\n` +
            `- correctAnswer must be the 0-based index (0, 1, 2, or 3).\n` +
            `- Include a concise 1-2 sentence exam-oriented explanation for each answer.`;
        const structured = await (0, geminiService_1.callGeminiStructured)([{ role: "user", parts: [{ text: prompt }] }], GEMINI_MOCK_TEST_SCHEMA, exports.generatedMockTestZodSchema, "You are an SPPU Engineering exam question setter. Return strictly valid JSON matching the schema.");
        const isAI = Boolean(structured.data);
        const generated = structured.data ?? {
            title: `SPPU AI Practice Quiz: ${topic.trim() || subject}`,
            questions: buildFallbackGeneratedQuestions(subject, topic).slice(0, questionCount),
        };
        const newTest = {
            id: `ai-test-${Date.now()}`,
            subject: subject.toLowerCase().trim(),
            title: generated.title,
            durationMinutes: questionCount * 2,
            questions: generated.questions,
            aiGenerated: true,
            source: isAI ? "gemini-structured-json" : "curated-sppu-fallback",
            sources,
        };
        // Persist in memoryStore or MongoDB for session continuity
        const dbStatus = (0, db_1.getDBStatus)();
        if (!dbStatus.fallbackMode) {
            const saved = await MockTest_1.default.create({
                subject: newTest.subject,
                title: newTest.title,
                durationMinutes: newTest.durationMinutes,
                questions: newTest.questions,
            });
            newTest.id = saved._id.toString();
        }
        else {
            memoryStore_1.memoryStore.mockTests.unshift(newTest);
        }
        const latencyMs = Date.now() - start;
        const promptTokens = structured.usage?.promptTokenCount ?? 0;
        const completionTokens = structured.usage?.candidatesTokenCount ?? 0;
        const totalTokens = structured.usage?.totalTokenCount ?? promptTokens + completionTokens;
        (0, llmTelemetryService_1.recordLLMTelemetry)({
            endpoint: "mock-test-gen",
            model: isAI ? env_1.env.gemini.model : "curated-sppu-fallback",
            cached: false,
            semanticHit: false,
            ragSourcesCount: sources.length,
            promptTokens,
            completionTokens,
            totalTokens,
            latencyMs,
            fallbackUsed: !isAI,
            timestamp: new Date().toISOString(),
        });
        res.status(201).json({
            ...newTest,
            telemetry: { latencyMs, promptTokens, completionTokens, totalTokens },
        });
    }
    catch (error) {
        console.error("Generate AI Mock Test Error:", error);
        res.status(500).json({ message: error.message });
    }
};
exports.generateAIMockTest = generateAIMockTest;
