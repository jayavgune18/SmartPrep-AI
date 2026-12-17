"use strict";
// ============================================================
// src/services/ragService.ts — RAG Chunking, Embeddings & Retrieval
// Supports Gemini text-embedding-004 + MongoDB/In-Memory Vector Search
// with deterministic sparse-vector fallback for offline/test environments.
// ============================================================
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildRagSystemContext = exports.retrieveRelevantChunks = exports.ensureSeedPapersIndexed = exports.indexPaperForRAG = exports.chunkPaperText = exports.computeSparseVector = exports.cosineSimilarity = void 0;
const PaperChunk_1 = __importDefault(require("../models/PaperChunk"));
const db_1 = require("../config/db");
const memoryStore_1 = require("../data/memoryStore");
const geminiService_1 = require("./geminiService");
/**
 * Compute cosine similarity between two numeric vectors.
 * Returns a value in [0, 1] for non-negative/normalized vectors (or [-1, 1]).
 */
const cosineSimilarity = (vecA, vecB) => {
    if (!vecA.length || vecA.length !== vecB.length)
        return 0;
    let dot = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < vecA.length; i++) {
        const a = vecA[i];
        const b = vecB[i];
        dot += a * b;
        normA += a * a;
        normB += b * b;
    }
    const denom = Math.sqrt(normA) * Math.sqrt(normB);
    if (denom === 0)
        return 0;
    return dot / denom;
};
exports.cosineSimilarity = cosineSimilarity;
/**
 * Deterministic normalized feature-hashed vector (64-dim) used as a lightweight
 * offline fallback when Gemini embeddings are unavailable.
 */
const computeSparseVector = (text, dims = 64) => {
    const vec = new Array(dims).fill(0);
    const tokens = text
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .split(/\s+/)
        .filter((t) => t.length > 2);
    if (tokens.length === 0)
        return vec;
    for (const token of tokens) {
        let hash = 2166136261;
        for (let i = 0; i < token.length; i++) {
            hash ^= token.charCodeAt(i);
            hash = Math.imul(hash, 16777619);
        }
        const idx = Math.abs(hash) % dims;
        vec[idx] += 1;
    }
    // L2 normalize
    let sumSq = 0;
    for (const v of vec)
        sumSq += v * v;
    const norm = Math.sqrt(sumSq);
    if (norm > 0) {
        for (let i = 0; i < dims; i++)
            vec[i] /= norm;
    }
    return vec;
};
exports.computeSparseVector = computeSparseVector;
/**
 * Split SPPU question paper or syllabus text into question-aware overlapping chunks.
 */
const chunkPaperText = (content, maxChunkSize = 520, overlap = 80) => {
    const cleaned = (content || "").replace(/\r\n/g, "\n").trim();
    if (!cleaned)
        return [];
    // Split around SPPU question boundaries (Q1., Q.1, Q2., etc.) or blank lines
    const segments = cleaned
        .split(/(?=(?:^|\n)\s*Q\.?\s*\d+[\.\(\s])|(?:\n\s*\n)/i)
        .map((s) => s.trim())
        .filter((s) => s.length > 20);
    if (segments.length === 0) {
        return [cleaned.slice(0, maxChunkSize)];
    }
    const chunks = [];
    let current = "";
    for (const seg of segments) {
        if (seg.length > maxChunkSize) {
            if (current) {
                chunks.push(current.trim());
                current = "";
            }
            // Slide over oversized segments with overlap
            let start = 0;
            while (start < seg.length) {
                const slice = seg.slice(start, start + maxChunkSize).trim();
                if (slice.length > 20)
                    chunks.push(slice);
                if (start + maxChunkSize >= seg.length)
                    break;
                start += Math.max(100, maxChunkSize - overlap);
            }
            continue;
        }
        if ((current + "\n" + seg).length > maxChunkSize) {
            if (current)
                chunks.push(current.trim());
            const tail = overlap > 0 && current.length > overlap ? current.slice(-overlap) : "";
            current = (tail ? tail + " " : "") + seg;
        }
        else {
            current = current ? `${current}\n${seg}` : seg;
        }
    }
    if (current.trim().length > 20) {
        chunks.push(current.trim());
    }
    return chunks;
};
exports.chunkPaperText = chunkPaperText;
/**
 * Index an uploaded or seeded question paper into vector chunks (MongoDB or memoryStore).
 */
const indexPaperForRAG = async (paper) => {
    const textChunks = (0, exports.chunkPaperText)(paper.content);
    if (textChunks.length === 0)
        return 0;
    const dbStatus = (0, db_1.getDBStatus)();
    const normalizedSubject = paper.subject.toLowerCase().trim();
    const prepared = await Promise.all(textChunks.map(async (text, i) => {
        const geminiVec = await (0, geminiService_1.embedText)(text, "RETRIEVAL_DOCUMENT");
        const isSparseFallback = !geminiVec;
        const embedding = geminiVec ?? (0, exports.computeSparseVector)(text);
        return {
            id: `${paper.paperId}-chunk-${i}`,
            paperId: paper.paperId,
            subject: normalizedSubject,
            examYear: paper.examYear,
            examType: paper.examType,
            chunkIndex: i,
            text,
            embedding,
            isSparseFallback,
        };
    }));
    if (dbStatus.isConnected && !dbStatus.fallbackMode) {
        await PaperChunk_1.default.deleteMany({ paperId: paper.paperId });
        await PaperChunk_1.default.insertMany(prepared.map((c) => ({
            paperId: c.paperId,
            subject: c.subject,
            examYear: c.examYear,
            examType: c.examType,
            chunkIndex: c.chunkIndex,
            text: c.text,
            embedding: c.embedding,
            isSparseFallback: c.isSparseFallback,
        })));
    }
    else {
        memoryStore_1.memoryStore.paperChunks = (memoryStore_1.memoryStore.paperChunks ?? []).filter((c) => c.paperId !== paper.paperId);
        memoryStore_1.memoryStore.paperChunks.push(...prepared);
    }
    return prepared.length;
};
exports.indexPaperForRAG = indexPaperForRAG;
let seedIndexed = false;
/**
 * Lazily ensure initial seed papers are chunked in memoryStore for fast RAG retrieval.
 * Uses deterministic sparse vectors during cold bootstrap to avoid blocking startup on network calls.
 */
const ensureSeedPapersIndexed = async () => {
    if (seedIndexed)
        return;
    const dbStatus = (0, db_1.getDBStatus)();
    if (dbStatus.isConnected && !dbStatus.fallbackMode) {
        const existingCount = await PaperChunk_1.default.countDocuments();
        if (existingCount > 0) {
            seedIndexed = true;
            return;
        }
        const seedDocs = [];
        for (const paper of memoryStore_1.memoryStore.papers) {
            const chunks = (0, exports.chunkPaperText)(paper.content);
            chunks.forEach((text, i) => {
                seedDocs.push({
                    paperId: paper.id,
                    subject: paper.subject.toLowerCase().trim(),
                    examYear: paper.examYear,
                    examType: paper.examType,
                    chunkIndex: i,
                    text,
                    embedding: (0, exports.computeSparseVector)(text),
                    isSparseFallback: true,
                });
            });
        }
        if (seedDocs.length > 0) {
            await PaperChunk_1.default.insertMany(seedDocs);
        }
        seedIndexed = true;
        return;
    }
    seedIndexed = true;
    const existing = memoryStore_1.memoryStore.paperChunks ?? [];
    const indexedPaperIds = new Set(existing.map((c) => c.paperId));
    for (const paper of memoryStore_1.memoryStore.papers) {
        if (indexedPaperIds.has(paper.id))
            continue;
        const chunks = (0, exports.chunkPaperText)(paper.content);
        chunks.forEach((text, i) => {
            existing.push({
                id: `${paper.id}-chunk-${i}`,
                paperId: paper.id,
                subject: paper.subject.toLowerCase().trim(),
                examYear: paper.examYear,
                examType: paper.examType,
                chunkIndex: i,
                text,
                embedding: (0, exports.computeSparseVector)(text),
                isSparseFallback: true,
            });
        });
    }
    memoryStore_1.memoryStore.paperChunks = existing;
};
exports.ensureSeedPapersIndexed = ensureSeedPapersIndexed;
/**
 * Compute lightweight lexical overlap bonus (0..0.25) to boost exact SPPU term matches.
 */
const keywordOverlapBoost = (query, chunkText) => {
    const qTerms = query
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .split(/\s+/)
        .filter((t) => t.length > 2);
    if (qTerms.length === 0)
        return 0;
    const lower = chunkText.toLowerCase();
    let hits = 0;
    for (const term of qTerms) {
        if (lower.includes(term))
            hits++;
    }
    return (hits / qTerms.length) * 0.25;
};
/**
 * Retrieve the top-K most relevant SPPU PYQ / syllabus chunks for a query.
 */
const retrieveRelevantChunks = async (query, subject, topK = 4) => {
    if (!query.trim())
        return [];
    await (0, exports.ensureSeedPapersIndexed)();
    const dbStatus = (0, db_1.getDBStatus)();
    const normalizedSubject = subject?.toLowerCase().trim().replace(/-/g, " ");
    let candidates = [];
    if (dbStatus.isConnected && !dbStatus.fallbackMode) {
        const filter = normalizedSubject && normalizedSubject !== "general sppu engineering"
            ? { subject: { $regex: new RegExp(normalizedSubject, "i") } }
            : {};
        let docs = await PaperChunk_1.default.find(filter).limit(300).lean();
        if (docs.length === 0) {
            docs = await PaperChunk_1.default.find().limit(300).lean();
        }
        candidates = docs.map((d) => ({
            id: d._id.toString(),
            subject: d.subject,
            examYear: d.examYear,
            examType: d.examType,
            text: d.text,
            embedding: d.embedding,
            isSparseFallback: d.isSparseFallback,
        }));
    }
    else {
        const all = memoryStore_1.memoryStore.paperChunks ?? [];
        if (normalizedSubject && normalizedSubject !== "general sppu engineering") {
            const filtered = all.filter((c) => c.subject.includes(normalizedSubject) ||
                normalizedSubject.includes(c.subject));
            candidates = filtered.length > 0 ? filtered : all;
        }
        else {
            candidates = all;
        }
    }
    if (candidates.length === 0)
        return [];
    const needsGeminiVec = candidates.some((c) => !c.isSparseFallback);
    const geminiQueryVec = needsGeminiVec
        ? await (0, geminiService_1.embedText)(query, "RETRIEVAL_QUERY")
        : null;
    const sparseQueryVec = (0, exports.computeSparseVector)(query);
    const scored = candidates.map((chunk) => {
        const useGemini = Boolean(geminiQueryVec && !chunk.isSparseFallback && geminiQueryVec.length === chunk.embedding.length);
        const sim = useGemini
            ? (0, exports.cosineSimilarity)(geminiQueryVec, chunk.embedding)
            : (0, exports.cosineSimilarity)(sparseQueryVec, chunk.isSparseFallback ? chunk.embedding : (0, exports.computeSparseVector)(chunk.text));
        const score = Math.min(1, Math.max(0, sim + keywordOverlapBoost(query, chunk.text)));
        return {
            id: chunk.id,
            subject: chunk.subject,
            examYear: chunk.examYear,
            examType: chunk.examType,
            snippet: chunk.text.slice(0, 280).trim(),
            score: Number(score.toFixed(3)),
        };
    });
    return scored
        .filter((s) => s.score > 0.12)
        .sort((a, b) => b.score - a.score)
        .slice(0, topK);
};
exports.retrieveRelevantChunks = retrieveRelevantChunks;
/**
 * Format retrieved RAG chunks into a clean citation-grounded context string for prompts.
 */
const buildRagSystemContext = (sources) => {
    if (!sources.length)
        return "";
    return sources
        .map((src, idx) => `[Source ${idx + 1} | ${src.subject.toUpperCase()} | ${src.examYear} ${src.examType} | Relevance ${(src.score * 100).toFixed(0)}%]\n${src.snippet}`)
        .join("\n\n");
};
exports.buildRagSystemContext = buildRagSystemContext;
