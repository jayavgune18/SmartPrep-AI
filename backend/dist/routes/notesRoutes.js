"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const notesController_1 = require("../controllers/notesController");
const router = (0, express_1.Router)();
router.get("/:subject", notesController_1.getNotes);
exports.default = router;
