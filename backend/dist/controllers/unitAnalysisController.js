"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getUnitAnalysis = void 0;
const seedData_1 = require("../data/seedData");
const getUnitAnalysis = async (req, res) => {
    try {
        const subjectParam = req.params.subject;
        const subject = Array.isArray(subjectParam) ? subjectParam[0] : (subjectParam ?? "");
        const normalized = subject.toLowerCase().trim().replace(/ /g, "-");
        const analysis = seedData_1.unitAnalysisData[normalized] ?? [];
        res.json(analysis);
    }
    catch (error) {
        console.error("Unit Analysis Error:", error);
        res.status(500).json({ message: error.message });
    }
};
exports.getUnitAnalysis = getUnitAnalysis;
