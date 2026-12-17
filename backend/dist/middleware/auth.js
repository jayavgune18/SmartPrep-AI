"use strict";
// ============================================================
// src/middleware/auth.ts  — JWT protect middleware (TypeScript)
// ============================================================
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.protect = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const User_1 = __importDefault(require("../models/User"));
const memoryStore_1 = require("../data/memoryStore");
const db_1 = require("../config/db");
const env_1 = require("../config/env");
const protect = async (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        res.status(401).json({ message: "Not authorized, no token provided" });
        return;
    }
    const token = authHeader.split(" ")[1];
    try {
        const decoded = jsonwebtoken_1.default.verify(token, env_1.env.jwtSecret);
        const dbStatus = (0, db_1.getDBStatus)();
        let user = null;
        if (!dbStatus.fallbackMode) {
            const dbUser = await User_1.default.findById(decoded.id).select("-password");
            if (dbUser) {
                user = {
                    _id: dbUser._id,
                    id: dbUser._id.toString(),
                    email: dbUser.email,
                    name: dbUser.name,
                    role: dbUser.role,
                };
            }
        }
        else {
            const memUser = memoryStore_1.memoryStore.users.find((u) => u.email === decoded.email || u.id === decoded.id);
            if (memUser) {
                user = {
                    id: memUser.id,
                    email: memUser.email,
                    name: memUser.name,
                    role: memUser.role,
                };
            }
        }
        // Fallback user from token if not found in DB or memory
        if (!user) {
            user = {
                id: decoded.id,
                email: decoded.email,
                name: decoded.name ?? "Student",
            };
        }
        req.user = user;
        next();
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Invalid token";
        console.error("JWT Verification Error:", msg);
        res.status(401).json({ message: "Not authorized, token failed" });
    }
};
exports.protect = protect;
