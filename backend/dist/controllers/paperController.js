"use strict";
// ============================================================
// src/controllers/paperController.ts  — PYQ Paper controller (TypeScript + Redis)
// ============================================================
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.calculateTopicFrequency = exports.deletePaper = exports.getTopicAnalysis = exports.getPapersBySubject = exports.getAllPapers = exports.uploadPdfPaper = exports.uploadPaper = void 0;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const QuestionPaper_1 = __importDefault(require("../models/QuestionPaper"));
const memoryStore_1 = require("../data/memoryStore");
const db_1 = require("../config/db");
const cacheService_1 = require("../services/cacheService");
const env_1 = require("../config/env");
const zod_1 = require("zod");
const pdfExtractor_1 = require("../utils/pdfExtractor");
const ragService_1 = require("../services/ragService");
// Load precomputed analysis if available
let precomputedAnalysis = [];
try {
    const analysisPath = path_1.default.resolve(__dirname, "../../../analysis.json");
    if (fs_1.default.existsSync(analysisPath)) {
        const raw = fs_1.default.readFileSync(analysisPath, "utf-8");
        precomputedAnalysis = JSON.parse(raw);
    }
}
catch (e) {
    console.warn("Could not load analysis.json:", e.message);
}
const TOPICS_BY_SUBJECT = {
    // Computer Engineering
    "web technology": [
        "SERVLET", "JSP", "PHP", "XML", "DTD", "AJAX", "STRUTS", "SOAP", "WSDL",
        "WEB SERVICES", "MVC", "NODEJS", "ASP.NET", "WAP", "WML", "RUBY", "RAILS", "EJB", "MYSQL",
        "SESSION TRACKING", "COOKIES", "URL REWRITING", "INTERCEPTORS",
    ],
    dbms: [
        "NORMALIZATION", "ER DIAGRAM", "ACID", "TRANSACTION", "DEADLOCK", "CONCURRENCY CONTROL",
        "RELATIONAL ALGEBRA", "SQL", "INDEXING", "FUNCTIONAL DEPENDENCY", "BCNF", "2-PHASE LOCKING",
        "NOSQL", "MONGODB", "SHADOW PAGING",
    ],
    dsbda: [
        "MAPREDUCE", "HADOOP", "BIG DATA", "DATA PREPROCESSING", "PANDAS", "NUMPY",
        "DATA VISUALIZATION", "MATPLOTLIB", "REGRESSION", "OUTLIER", "DATA CLEANING", "SPARK",
    ],
    "artificial intelligence": [
        "A* ALGORITHM", "MINIMAX", "ALPHA BETA PRUNING", "HEURISTIC", "KNOWLEDGE REPRESENTATION",
        "WUMPUS WORLD", "EXPERT SYSTEMS", "PREDICATE LOGIC", "SEARCH STRATEGY", "FIRST ORDER LOGIC",
    ],
    "computer networks": [
        "OSI MODEL", "TCP/IP", "ROUTING", "DISTANCE VECTOR", "LINK STATE", "CONGESTION CONTROL",
        "LEAKY BUCKET", "TOKEN BUCKET", "DNS", "DHCP", "ARP", "IPV4", "IPV6", "CRYPTOGRAPHY", "RSA",
    ],
    "theory of computation": [
        "DFA", "NFA", "REGULAR EXPRESSION", "CFG", "CHOMSKY NORMAL FORM", "PDA", "TURING MACHINE",
        "HALTING PROBLEM", "DECIDABILITY", "PUMPING LEMMA",
    ],
    // Information Technology
    "operating systems": [
        "PROCESS", "CPU SCHEDULING", "ROUND ROBIN", "DEADLOCK", "BANKERS ALGORITHM", "SEMAPHORE",
        "MUTEX", "PAGING", "SEGMENTATION", "VIRTUAL MEMORY", "PAGE REPLACEMENT", "DISK SCHEDULING",
    ],
    "design and analysis of algorithms": [
        "ASYMPTOTIC NOTATION", "DIVIDE AND CONQUER", "GREEDY", "DYNAMIC PROGRAMMING", "KNAPSACK",
        "HUFFMAN CODING", "BELLMAN FORD", "DIJKSTRA", "NP COMPLETE", "BACKTRACKING",
    ],
    // Electronics & Telecommunication (E&TC)
    "digital communication": [
        "SAMPLING THEOREM", "PCM", "DPCM", "DELTA MODULATION", "COMPANDING", "BPSK", "QPSK",
        "QAM", "MATCHED FILTER", "INTERSYMBOL INTERFERENCE", "EYE DIAGRAM", "ENTROPY", "HUFFMAN",
        "CYCLIC CODES", "CONVOLUTIONAL CODES",
    ],
    "signals and systems": [
        "LTI SYSTEM", "CONVOLUTION", "FOURIER SERIES", "FOURIER TRANSFORM", "LAPLACE TRANSFORM",
        "Z TRANSFORM", "ROC", "IMPULSE RESPONSE", "SAMPLING",
    ],
    "microcontroller and applications": [
        "8051", "TIMERS", "COUNTERS", "INTERRUPTS", "UART", "SERIAL COMMUNICATION", "ADDRESSING MODES",
        "ADC 0808", "DAC 0808", "STEPPER MOTOR", "LCD INTERFACING", "ARM", "EMBEDDED C",
    ],
    // Mechanical Engineering
    thermodynamics: [
        "ZEROTH LAW", "FIRST LAW", "SECOND LAW", "ENTROPY", "SFEE", "CARNOT", "RANKINE CYCLE",
        "AVAILABILITY", "IRREVERSIBILITY", "PSYCHROMETRY", "MOLLIER CHART", "REHEAT", "STEAM NOZZLE",
    ],
    "fluid mechanics": [
        "BERNOULLI", "CONTINUITY EQUATION", "EULER EQUATION", "VENTURIMETER", "DARCY WEISBACH",
        "PIPE LOSSES", "BOUNDARY LAYER", "LAMINAR", "TURBULENT", "BUOYANCY", "METACENTER",
    ],
    "heat transfer": [
        "CONDUCTION", "FOURIER LAW", "FINS", "TRANSIENT CONDUCTION", "CONVECTION", "NUSSELT",
        "PRANDTL", "REYNOLDS", "RADIATION", "STEFAN BOLTZMANN", "HEAT EXCHANGER", "LMTD", "NTU",
    ],
    "strength of materials": [
        "STRESS", "STRAIN", "HOOKES LAW", "SFD", "BMD", "BENDING STRESS", "SHEAR STRESS",
        "TORSION", "MOHR CIRCLE", "PRINCIPAL STRESS", "EULER", "COLUMNS",
    ],
    // Civil Engineering
    surveying: [
        "PRISMATIC COMPASS", "LEVELLING", "CONTOURING", "THEODOLITE", "TRAVERSING", "TACHEOMETRY",
        "CURVES", "TOTAL STATION", "GPS", "REMOTE SENSING", "PLANE TABLE",
    ],
    "structural analysis": [
        "DEFLECTION", "MOMENT DISTRIBUTION", "SLOPE DEFLECTION", "CASTIGLIANO", "STRAIN ENERGY",
        "INDETERMINATE BEAM", "INFLUENCE LINE", "MULLER BRESLAU", "CLAPEYRON",
    ],
    "concrete technology": [
        "CEMENT", "WORKABILITY", "SLUMP TEST", "COMPRESSIVE STRENGTH", "MIX DESIGN", "IS 10262",
        "AGGREGATES", "ADMIXTURES", "NDT", "REBOUND HAMMER",
    ],
    "geotechnical engineering": [
        "PERMEABILITY", "SEEPAGE", "COMPACTION", "CONSOLIDATION", "SHEAR STRENGTH", "MOHR COULOMB",
        "BEARING CAPACITY", "EARTH PRESSURE", "RETAINING WALL",
    ],
    // Electrical Engineering
    "power systems": [
        "TRANSMISSION LINE", "SAG", "CORONA", "CABLES", "INDUCTANCE", "CAPACITANCE", "ABCD PARAMETERS",
        "TARIFF", "INSULATOR", "SUBSTATION", "GROUNDING",
    ],
    "electrical machines": [
        "TRANSFORMER", "SINGLE PHASE", "THREE PHASE", "DC GENERATOR", "DC MOTOR", "INDUCTION MOTOR",
        "TORQUE SLIP", "EFFICIENCY", "SPEED CONTROL", "EQUIVALENT CIRCUIT",
    ],
    // First Year Engineering (FE Common)
    "engineering mathematics 1": [
        "EULER THEOREM", "PARTIAL DIFFERENTIATION", "JACOBIAN", "MAXIMA MINIMA", "FOURIER SERIES",
        "MATRICES", "EIGENVALUES", "EIGENVECTORS", "CAYLEY HAMILTON", "RANK", "LINEAR EQUATIONS",
    ],
    "engineering physics": [
        "INTERFERENCE", "DIFFRACTION", "NEWTON RINGS", "LASER", "FIBER OPTICS", "QUANTUM",
        "SCHRODINGER", "HALL EFFECT", "SUPERCONDUCTIVITY", "SEMICONDUCTOR", "POLARIZATION",
    ],
    "basic electrical engineering": [
        "STAR DELTA", "RLC SERIES", "TRANSFORMER", "DC MOTOR", "FARADAY", "POWER FACTOR",
        "MAGNETIC CIRCUITS", "THREE PHASE POWER", "EARTHING",
    ],
    "programming and problem solving": [
        "PYTHON", "FUNCTIONS", "LISTS", "DICTIONARY", "TUPLE", "FILE HANDLING", "RECURSION",
        "OOP", "ALGORITHM", "FLOWCHART", "LIST COMPREHENSION",
    ],
};
const DEFAULT_TOPICS = [
    "SERVLET", "JSP", "PHP", "XML", "DTD", "AJAX", "STRUTS", "SOAP", "WSDL",
    "WEB SERVICES", "MVC", "NODEJS", "ASP.NET", "WAP", "WML", "RUBY", "RAILS", "EJB", "MYSQL",
    "NORMALIZATION", "ER DIAGRAM", "A* ALGORITHM", "OSI MODEL",
];
const calculateTopicFrequency = (papers, subject = "") => {
    const frequencyMap = {};
    const normalizedSubject = subject.toLowerCase().trim().replace(/-/g, " ");
    const topicsToSearch = TOPICS_BY_SUBJECT[normalizedSubject] ??
        (normalizedSubject.includes("web") ? TOPICS_BY_SUBJECT["web technology"] : DEFAULT_TOPICS);
    papers.forEach((paper) => {
        const content = (paper.content ?? "").toUpperCase();
        topicsToSearch.forEach((topic) => {
            let count = 0;
            let index = content.indexOf(topic);
            while (index !== -1) {
                count++;
                index = content.indexOf(topic, index + topic.length);
            }
            if (count > 0)
                frequencyMap[topic] = (frequencyMap[topic] ?? 0) + count;
        });
    });
    if (Object.keys(frequencyMap).length === 0 && precomputedAnalysis.length > 0) {
        precomputedAnalysis.forEach(({ topic, count }) => {
            frequencyMap[topic] = count;
        });
    }
    return Object.entries(frequencyMap)
        .map(([topic, count]) => ({ topic, count }))
        .sort((a, b) => b.count - a.count);
};
exports.calculateTopicFrequency = calculateTopicFrequency;
const uploadPaperSchema = zod_1.z.object({
    subject: zod_1.z.string().optional(),
    examYear: zod_1.z.string().optional(),
    examType: zod_1.z.string().optional(),
    content: zod_1.z.string().optional(),
    pdfBase64: zod_1.z.string().optional(),
    fileName: zod_1.z.string().optional(),
});
// @desc Upload new question paper (supports both raw text and PDF base64)
// @route POST /api/papers/upload
// @access Public / Authenticated
const uploadPaper = async (req, res) => {
    try {
        const parsed = uploadPaperSchema.safeParse(req.body);
        if (!parsed.success) {
            res.status(400).json({ message: "Invalid question paper data" });
            return;
        }
        let { subject, examYear, examType, content, pdfBase64 } = parsed.data;
        // If PDF base64 is provided, extract text and auto-detect metadata
        let parsedPdfDetails = null;
        if (pdfBase64) {
            try {
                const cleanBase64 = pdfBase64.replace(/^data:application\/pdf;base64,/, "");
                const pdfBuffer = Buffer.from(cleanBase64, "base64");
                const extractedText = (0, pdfExtractor_1.extractTextFromPdfBuffer)(pdfBuffer);
                if (extractedText.trim()) {
                    parsedPdfDetails = (0, pdfExtractor_1.parseSPPUText)(extractedText);
                    content = extractedText;
                    if (!subject)
                        subject = parsedPdfDetails.subject;
                    if (!examYear)
                        examYear = parsedPdfDetails.examYear;
                    if (!examType)
                        examType = parsedPdfDetails.examType;
                }
            }
            catch (pdfErr) {
                console.warn("Could not parse PDF buffer in uploadPaper:", pdfErr.message);
            }
        }
        if (!content || !content.trim()) {
            res.status(400).json({ message: "Question paper content or valid PDF is required" });
            return;
        }
        const finalSubject = subject || "web technology";
        const finalYear = examYear ?? "2025";
        const finalType = examType ?? "End Sem";
        const dbStatus = (0, db_1.getDBStatus)();
        if (!dbStatus.fallbackMode) {
            const savedPaper = await QuestionPaper_1.default.create({
                subject: finalSubject,
                examYear: finalYear,
                examType: finalType,
                content,
            });
            // Invalidate papers cache & index chunks for RAG
            await (0, cacheService_1.cacheDelByPattern)("smartprep:papers:*");
            const ragChunksIndexed = await (0, ragService_1.indexPaperForRAG)({
                paperId: savedPaper._id.toString(),
                subject: finalSubject,
                examYear: finalYear,
                examType: finalType,
                content,
            }).catch(() => 0);
            res.status(201).json({
                ...savedPaper.toObject(),
                parsed: parsedPdfDetails,
                ragChunksIndexed,
            });
        }
        else {
            const savedPaper = {
                id: `qp-${Date.now()}`,
                subject: finalSubject,
                examYear: finalYear,
                examType: finalType,
                content,
                createdAt: new Date(),
                parsed: parsedPdfDetails,
            };
            memoryStore_1.memoryStore.papers.unshift(savedPaper);
            const ragChunksIndexed = await (0, ragService_1.indexPaperForRAG)({
                paperId: savedPaper.id,
                subject: finalSubject,
                examYear: finalYear,
                examType: finalType,
                content,
            }).catch(() => 0);
            res.status(201).json({ ...savedPaper, ragChunksIndexed });
        }
    }
    catch (error) {
        console.error("Upload Paper Error:", error);
        res.status(500).json({ message: error.message });
    }
};
exports.uploadPaper = uploadPaper;
// @desc Upload & Parse SPPU Question Paper PDF specifically
// @route POST /api/papers/upload-pdf
// @access Public / Authenticated
const uploadPdfPaper = async (req, res) => {
    try {
        const { pdfBase64, fileName, subject: reqSubject, examYear: reqYear, examType: reqType } = req.body;
        if (!pdfBase64) {
            res.status(400).json({ message: "pdfBase64 payload is required" });
            return;
        }
        const cleanBase64 = pdfBase64.replace(/^data:application\/pdf;base64,/, "");
        const pdfBuffer = Buffer.from(cleanBase64, "base64");
        const extractedText = (0, pdfExtractor_1.extractTextFromPdfBuffer)(pdfBuffer);
        if (!extractedText.trim()) {
            res.status(400).json({
                message: "Could not extract text from PDF. The document might be a scanned image without OCR text.",
            });
            return;
        }
        const parsedPaper = (0, pdfExtractor_1.parseSPPUText)(extractedText);
        const subject = reqSubject || parsedPaper.subject;
        const examYear = reqYear || parsedPaper.examYear;
        const examType = reqType || parsedPaper.examType;
        const dbStatus = (0, db_1.getDBStatus)();
        let savedPaper;
        if (!dbStatus.fallbackMode) {
            savedPaper = await QuestionPaper_1.default.create({
                subject,
                examYear,
                examType,
                content: extractedText,
            });
            await (0, cacheService_1.cacheDelByPattern)("smartprep:papers:*");
        }
        else {
            savedPaper = {
                id: `qp-${Date.now()}`,
                subject,
                examYear,
                examType,
                content: extractedText,
                createdAt: new Date(),
            };
            memoryStore_1.memoryStore.papers.unshift(savedPaper);
        }
        const ragChunksIndexed = await (0, ragService_1.indexPaperForRAG)({
            paperId: savedPaper.id || savedPaper._id?.toString() || `qp-${Date.now()}`,
            subject,
            examYear,
            examType,
            content: extractedText,
        }).catch(() => 0);
        res.status(201).json({
            message: "SPPU Question Paper PDF parsed and indexed successfully!",
            paper: savedPaper,
            parsed: parsedPaper,
            ragChunksIndexed,
        });
    }
    catch (error) {
        console.error("Upload PDF Paper Error:", error);
        res.status(500).json({ message: error.message });
    }
};
exports.uploadPdfPaper = uploadPdfPaper;
// @desc Get all question papers
// @route GET /api/papers
// @access Public
const getAllPapers = async (req, res) => {
    try {
        const dbStatus = (0, db_1.getDBStatus)();
        const cacheKey = (0, cacheService_1.buildCacheKey)("papers", "all");
        const papers = await (0, cacheService_1.cacheGetOrSet)(cacheKey, async () => {
            if (!dbStatus.fallbackMode) {
                return QuestionPaper_1.default.find().sort({ createdAt: -1 }).lean();
            }
            return memoryStore_1.memoryStore.papers;
        }, { ttl: env_1.env.cache.ttlPapers });
        res.json(papers);
    }
    catch (error) {
        console.error("Get Papers Error:", error);
        res.status(500).json({ message: error.message });
    }
};
exports.getAllPapers = getAllPapers;
// @desc Get papers by subject
// @route GET /api/papers/:subject
// @access Public
const getPapersBySubject = async (req, res) => {
    try {
        const subjectParam = req.params.subject;
        const subject = Array.isArray(subjectParam) ? subjectParam[0] : (subjectParam ?? "");
        const normalizedSubject = subject.toLowerCase().trim().replace(/-/g, " ");
        const dbStatus = (0, db_1.getDBStatus)();
        const cacheKey = (0, cacheService_1.buildCacheKey)("papers", "subject", normalizedSubject);
        const papers = await (0, cacheService_1.cacheGetOrSet)(cacheKey, async () => {
            if (!dbStatus.fallbackMode) {
                return QuestionPaper_1.default.find({
                    subject: { $regex: new RegExp(`^${normalizedSubject}$`, "i") },
                })
                    .sort({ createdAt: -1 })
                    .lean();
            }
            return memoryStore_1.memoryStore.papers.filter((p) => p.subject.toLowerCase() === normalizedSubject);
        }, { ttl: env_1.env.cache.ttlPapers });
        res.json(papers);
    }
    catch (error) {
        console.error("Get Papers by Subject Error:", error);
        res.status(500).json({ message: error.message });
    }
};
exports.getPapersBySubject = getPapersBySubject;
// @desc Get topic frequency analysis
// @route GET /api/papers/analysis/:subject
// @access Public
const getTopicAnalysis = async (req, res) => {
    try {
        const subjectParam = req.params.subject;
        const subject = Array.isArray(subjectParam) ? subjectParam[0] : (subjectParam ?? "");
        const normalizedSubject = subject.toLowerCase().trim().replace(/-/g, " ");
        const dbStatus = (0, db_1.getDBStatus)();
        const cacheKey = (0, cacheService_1.buildCacheKey)("papers", "analysis", normalizedSubject);
        const result = await (0, cacheService_1.cacheGetOrSet)(cacheKey, async () => {
            let papers;
            if (!dbStatus.fallbackMode) {
                papers = await QuestionPaper_1.default.find({
                    subject: { $regex: new RegExp(`^${normalizedSubject}$`, "i") },
                }).lean();
            }
            else {
                papers = memoryStore_1.memoryStore.papers.filter((p) => p.subject.toLowerCase() === normalizedSubject);
            }
            return calculateTopicFrequency(papers, normalizedSubject);
        }, { ttl: env_1.env.cache.ttlPapers });
        res.json(result);
    }
    catch (error) {
        console.error("Topic Analysis Error:", error);
        res.status(500).json({ message: error.message });
    }
};
exports.getTopicAnalysis = getTopicAnalysis;
// @desc Delete a question paper
// @route DELETE /api/papers/:id
// @access Private
const deletePaper = async (req, res) => {
    try {
        const { id } = req.params;
        const dbStatus = (0, db_1.getDBStatus)();
        if (!dbStatus.fallbackMode) {
            const paper = await QuestionPaper_1.default.findByIdAndDelete(id);
            if (!paper) {
                res.status(404).json({ message: "Paper not found" });
                return;
            }
        }
        else {
            const idx = memoryStore_1.memoryStore.papers.findIndex((p) => p.id === id);
            if (idx === -1) {
                res.status(404).json({ message: "Paper not found" });
                return;
            }
            memoryStore_1.memoryStore.papers.splice(idx, 1);
        }
        // Invalidate papers cache
        await (0, cacheService_1.cacheDelByPattern)("smartprep:papers:*");
        res.json({ message: "Paper deleted successfully" });
    }
    catch (error) {
        console.error("Delete Paper Error:", error);
        res.status(500).json({ message: error.message });
    }
};
exports.deletePaper = deletePaper;
