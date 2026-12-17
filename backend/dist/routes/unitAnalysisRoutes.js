"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const unitAnalysisController_1 = require("../controllers/unitAnalysisController");
const router = (0, express_1.Router)();
router.get("/:subject", unitAnalysisController_1.getUnitAnalysis);
exports.default = router;
