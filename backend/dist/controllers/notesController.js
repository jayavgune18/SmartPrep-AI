"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getNotes = void 0;
const seedData_1 = require("../data/seedData");
const getNotes = async (req, res) => {
    try {
        const subjectParam = req.params.subject;
        const subject = Array.isArray(subjectParam) ? subjectParam[0] : (subjectParam ?? "");
        const normalized = subject.toLowerCase().trim().replace(/ /g, "-");
        const notes = seedData_1.notesData[normalized] ?? [];
        res.json(notes);
    }
    catch (error) {
        console.error("Notes Error:", error);
        res.status(500).json({ message: error.message });
    }
};
exports.getNotes = getNotes;
