"use strict";
// ============================================================
// src/utils/pdfExtractor.ts  — Pure Node.js PDF & SPPU Parser
// ============================================================
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.extractTextFromPdfBuffer = extractTextFromPdfBuffer;
exports.parseSPPUText = parseSPPUText;
const zlib_1 = __importDefault(require("zlib"));
/**
 * Extracts raw text from a PDF Buffer without external npm binaries.
 * Parses PDF stream objects and decodes both FlateDecode streams and ASCII/Hex text blocks.
 */
function extractTextFromPdfBuffer(buffer) {
    const fullTextLines = [];
    const textStr = buffer.toString("latin1");
    // Regex to match PDF stream ... endstream blocks
    const streamRegex = /stream[\r\n]+([\s\S]*?)[\r\n]+endstream/g;
    let match;
    while ((match = streamRegex.exec(textStr)) !== null) {
        const rawStream = Buffer.from(match[1], "latin1");
        let decompressed;
        try {
            decompressed = zlib_1.default.inflateSync(rawStream).toString("latin1");
        }
        catch {
            try {
                decompressed = zlib_1.default.inflateRawSync(rawStream).toString("latin1");
            }
            catch {
                decompressed = rawStream.toString("latin1");
            }
        }
        // Match text between BT (Begin Text) and ET (End Text)
        const btRegex = /BT([\s\S]*?)ET/g;
        let btMatch;
        while ((btMatch = btRegex.exec(decompressed)) !== null) {
            const block = btMatch[1];
            let lineText = "";
            // 1. Text arrays: [ <hex> num (str) ] TJ
            const tjRegex = /\[([\s\S]*?)\]\s*TJ/g;
            let tjMatch;
            let foundTj = false;
            while ((tjMatch = tjRegex.exec(block)) !== null) {
                foundTj = true;
                const arrContent = tjMatch[1];
                const partRegex = /<([0-9a-fA-F]+)>|\((.*?)\)/g;
                let p;
                while ((p = partRegex.exec(arrContent)) !== null) {
                    if (p[1]) {
                        lineText += Buffer.from(p[1], "hex").toString("latin1");
                    }
                    else if (p[2]) {
                        lineText += p[2].replace(/\\([()\\])/g, "$1");
                    }
                }
            }
            // 2. Standalone string: (str) Tj or <hex> Tj
            if (!foundTj) {
                const sRegex = /(?:<([0-9a-fA-F]+)>|\((.*?)\))\s*Tj/g;
                let sp;
                while ((sp = sRegex.exec(block)) !== null) {
                    if (sp[1]) {
                        lineText += Buffer.from(sp[1], "hex").toString("latin1");
                    }
                    else if (sp[2]) {
                        lineText += sp[2].replace(/\\([()\\])/g, "$1");
                    }
                }
            }
            const trimmed = lineText.trim();
            if (trimmed) {
                fullTextLines.push(trimmed);
            }
        }
    }
    // Fallback: If streams were encrypted or non-standard, scan plain ascii strings
    if (fullTextLines.length === 0) {
        const plainMatches = textStr.match(/\(([^\(\)\\]{4,})\)\s*Tj/g);
        if (plainMatches) {
            plainMatches.forEach((m) => {
                const extracted = m.replace(/^\(/, "").replace(/\)\s*Tj$/, "").trim();
                if (extracted)
                    fullTextLines.push(extracted);
            });
        }
    }
    return fullTextLines.join("\n");
}
/**
 * Parses raw SPPU question paper text into structured groups and questions.
 */
function parseSPPUText(rawText) {
    const lines = rawText.split("\n").map((l) => l.trim()).filter(Boolean);
    const lower = rawText.toLowerCase();
    // 1. Detect Branch
    let branch = "Computer Engineering";
    if (lower.includes("mechanical")) {
        branch = "Mechanical Engineering";
    }
    else if (lower.includes("civil")) {
        branch = "Civil Engineering";
    }
    else if (lower.includes("electronics") || lower.includes("telecommunication") || lower.includes("e&tc") || lower.includes("entc")) {
        branch = "Electronics & Telecommunication";
    }
    else if (lower.includes("electrical")) {
        branch = "Electrical Engineering";
    }
    else if (lower.includes("information technology") || /\b(it)\b/.test(lower)) {
        branch = "Information Technology";
    }
    else if (lower.includes("data science") || lower.includes("ai & ds") || lower.includes("aids")) {
        branch = "AI & Data Science";
    }
    else if (lower.includes("first year") || lower.includes("f.e.") || lower.includes("fe common")) {
        branch = "First Year (All Branches)";
    }
    // 2. Detect Subject across all branches
    let subject = "web technology";
    if (lower.includes("web technology") || lower.includes("web tech")) {
        subject = "web technology";
    }
    else if (lower.includes("database") || lower.includes("dbms")) {
        subject = "dbms";
    }
    else if (lower.includes("dsbda") || lower.includes("big data")) {
        subject = "dsbda";
    }
    else if (lower.includes("artificial intelligence") || /\b(ai)\b/.test(lower)) {
        subject = "artificial intelligence";
    }
    else if (lower.includes("computer network") || lower.includes("networks")) {
        subject = "computer networks";
    }
    else if (lower.includes("thermodynamics")) {
        subject = "thermodynamics";
        branch = "Mechanical Engineering";
    }
    else if (lower.includes("fluid mechanics")) {
        subject = "fluid mechanics";
    }
    else if (lower.includes("heat transfer") || lower.includes("hmt")) {
        subject = "heat transfer";
        branch = "Mechanical Engineering";
    }
    else if (lower.includes("strength of materials") || /\b(som)\b/.test(lower)) {
        subject = "strength of materials";
        branch = "Mechanical Engineering";
    }
    else if (lower.includes("digital communication")) {
        subject = "digital communication";
        branch = "Electronics & Telecommunication";
    }
    else if (lower.includes("signals and systems") || lower.includes("signal")) {
        subject = "signals and systems";
        branch = "Electronics & Telecommunication";
    }
    else if (lower.includes("microcontroller") || lower.includes("8051")) {
        subject = "microcontroller and applications";
        branch = "Electronics & Telecommunication";
    }
    else if (lower.includes("surveying") || lower.includes("survey")) {
        subject = "surveying";
        branch = "Civil Engineering";
    }
    else if (lower.includes("structural analysis")) {
        subject = "structural analysis";
        branch = "Civil Engineering";
    }
    else if (lower.includes("concrete technology")) {
        subject = "concrete technology";
        branch = "Civil Engineering";
    }
    else if (lower.includes("geotechnical") || lower.includes("soil mechanics")) {
        subject = "geotechnical engineering";
        branch = "Civil Engineering";
    }
    else if (lower.includes("power systems") || lower.includes("power system")) {
        subject = "power systems";
        branch = "Electrical Engineering";
    }
    else if (lower.includes("electrical machines") || lower.includes("machines")) {
        subject = "electrical machines";
        branch = "Electrical Engineering";
    }
    else if (lower.includes("operating systems") || lower.includes("operating system")) {
        subject = "operating systems";
        branch = "Information Technology";
    }
    else if (lower.includes("engineering mathematics") || lower.includes("maths 1") || lower.includes("m-1") || lower.includes("m1")) {
        subject = "engineering mathematics 1";
        branch = "First Year (All Branches)";
    }
    else if (lower.includes("engineering physics") || lower.includes("physics")) {
        subject = "engineering physics";
        branch = "First Year (All Branches)";
    }
    else if (lower.includes("basic electrical") || /\b(bee)\b/.test(lower)) {
        subject = "basic electrical engineering";
        branch = "First Year (All Branches)";
    }
    else if (lower.includes("programming and problem solving") || /\b(pps)\b/.test(lower)) {
        subject = "programming and problem solving";
        branch = "First Year (All Branches)";
    }
    // 2. Detect Exam Year
    const yearMatch = rawText.match(/\b(202[0-9])\b/);
    const examYear = yearMatch ? yearMatch[1] : "2025";
    // 3. Detect Exam Type
    let examType = "End Sem";
    if (lower.includes("in sem") || lower.includes("in-sem") || lower.includes("insem") || lower.includes("30 marks")) {
        examType = "In Sem";
    }
    else if (lower.includes("prelim")) {
        examType = "Prelim";
    }
    // 4. Parse Questions and OR branches
    const groups = [];
    let currentGroup = null;
    let currentTarget = "A";
    const qRegex = /^(Q[0-9]+|Question\s*[0-9]+)[\.\)]?\s*(?:\(?([a-d])\)?[\.\)]?)?\s*(.*)$/i;
    const subPartRegex = /^\(?([a-d])\)[\.\)]?\s*(.*)$/i;
    const marksRegex = /\[\s*([0-9]+)\s*(?:marks?)?\s*\]|\(\s*([0-9]+)\s*(?:marks?)?\s*\)/i;
    let lastQuestion = null;
    let totalMarks = 0;
    for (const line of lines) {
        const cleanLine = line.trim();
        if (cleanLine.toUpperCase() === "OR" ||
            cleanLine.toUpperCase() === "--- OR ---" ||
            cleanLine.toUpperCase() === "[OR]") {
            currentTarget = "B";
            if (currentGroup)
                currentGroup.orGroup = true;
            continue;
        }
        const qMatch = cleanLine.match(qRegex);
        const subMatch = !qMatch ? cleanLine.match(subPartRegex) : null;
        if (qMatch) {
            const qNumRaw = qMatch[1].toUpperCase();
            const subLetter = qMatch[2] ? qMatch[2].toLowerCase() : "a";
            let qText = qMatch[3] || "";
            let marks = 8;
            const m = qText.match(marksRegex);
            if (m) {
                marks = parseInt(m[1] || m[2], 10);
                qText = qText.replace(marksRegex, "").trim();
            }
            const numOnly = parseInt(qNumRaw.replace(/[^0-9]/g, ""), 10);
            // Start new group on odd question (Q1, Q3, Q5, Q7)
            if (numOnly % 2 !== 0 && (!currentGroup || currentGroup.id !== `g${numOnly}`)) {
                currentTarget = "A";
                currentGroup = {
                    id: `g${numOnly}`,
                    title: `Unit ${Math.ceil(numOnly / 2)} Examination Section (Q${numOnly} or Q${numOnly + 1})`,
                    orGroup: false,
                    questionsA: [],
                    questionsB: [],
                };
                groups.push(currentGroup);
            }
            else if (numOnly % 2 === 0) {
                currentTarget = "B";
                if (currentGroup)
                    currentGroup.orGroup = true;
            }
            const item = {
                qNum: `${qNumRaw}.(${subLetter})`,
                text: qText,
                marks,
                unit: `Unit ${currentGroup ? Math.ceil(parseInt(currentGroup.id.replace("g", ""), 10) / 2) : 1}`,
            };
            if (currentGroup) {
                if (currentTarget === "B")
                    currentGroup.questionsB.push(item);
                else
                    currentGroup.questionsA.push(item);
            }
            totalMarks += marks;
            lastQuestion = item;
        }
        else if (subMatch && lastQuestion && currentGroup) {
            const subLetter = subMatch[1].toLowerCase();
            let qText = subMatch[2] || "";
            let marks = 6;
            const m = qText.match(marksRegex);
            if (m) {
                marks = parseInt(m[1] || m[2], 10);
                qText = qText.replace(marksRegex, "").trim();
            }
            const qNumBase = lastQuestion.qNum.split(".")[0];
            const item = {
                qNum: `${qNumBase}.(${subLetter})`,
                text: qText,
                marks,
                unit: lastQuestion.unit,
            };
            if (currentTarget === "B")
                currentGroup.questionsB.push(item);
            else
                currentGroup.questionsA.push(item);
            totalMarks += marks;
            lastQuestion = item;
        }
        else if (lastQuestion &&
            !cleanLine.startsWith("SAVITRIBAI") &&
            !cleanLine.startsWith("Time") &&
            !cleanLine.startsWith("Seat No") &&
            !cleanLine.startsWith("Instructions")) {
            lastQuestion.text += ` ${cleanLine}`;
        }
    }
    return {
        subject,
        branch,
        examYear,
        examType,
        rawText,
        groups,
        totalMarks,
    };
}
