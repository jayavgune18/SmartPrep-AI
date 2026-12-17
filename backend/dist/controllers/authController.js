"use strict";
// ============================================================
// src/controllers/authController.ts  — Auth controller (TypeScript)
// ============================================================
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getProfile = exports.login = exports.register = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const User_1 = __importDefault(require("../models/User"));
const memoryStore_1 = require("../data/memoryStore");
const db_1 = require("../config/db");
const env_1 = require("../config/env");
const zod_1 = require("zod");
const generateToken = (id, email, name) => {
    return jsonwebtoken_1.default.sign({ id, email, name }, env_1.env.jwtSecret, {
        expiresIn: env_1.env.jwtExpiresIn,
    });
};
// Validation schemas
const registerSchema = zod_1.z.object({
    name: zod_1.z.string().min(1).max(100).optional(),
    email: zod_1.z.string().email("Invalid email address"),
    password: zod_1.z.string().min(6, "Password must be at least 6 characters"),
});
const loginSchema = zod_1.z.object({
    email: zod_1.z.string().email("Invalid email address"),
    password: zod_1.z.string().min(1, "Password is required"),
});
// @desc Register user
// @route POST /api/auth/register
// @access Public
const register = async (req, res) => {
    try {
        const parsed = registerSchema.safeParse(req.body);
        if (!parsed.success) {
            res.status(400).send(parsed.error.issues[0]?.message ?? "Validation error");
            return;
        }
        const { name, email, password } = parsed.data;
        const normalizedEmail = email.toLowerCase().trim();
        const dbStatus = (0, db_1.getDBStatus)();
        if (!dbStatus.fallbackMode) {
            const userExists = await User_1.default.findOne({ email: normalizedEmail });
            if (userExists) {
                res.status(400).send("Email already exists");
                return;
            }
            await User_1.default.create({ name: name ?? "Student", email: normalizedEmail, password });
            res.status(201).send("User Registered Successfully");
            return;
        }
        // Memory Store fallback
        const userExists = memoryStore_1.memoryStore.users.find((u) => u.email.toLowerCase() === normalizedEmail);
        if (userExists) {
            res.status(400).send("Email already exists");
            return;
        }
        const salt = await bcryptjs_1.default.genSalt(10);
        const hashedPassword = await bcryptjs_1.default.hash(password, salt);
        memoryStore_1.memoryStore.users.push({
            id: `user-${Date.now()}`,
            name: name ?? "Student",
            email: normalizedEmail,
            password: hashedPassword,
            avatar: "https://api.dicebear.com/7.x/bottts/svg?seed=student",
            college: "Pune Institute of Computer Technology (PICT), SPPU",
            branch: "Computer Engineering (2019 Course)",
            semester: "Semester 6 (Third Year TE)",
            prn: "72148902K",
            role: "student",
            storageUsedBytes: 48500000,
            storageLimitBytes: 524288000,
            status: "active",
            subscription: {
                planId: "free",
                planName: "Free Starter",
                status: "active",
                billingCycle: "monthly",
                currentPeriodStart: new Date(),
                currentPeriodEnd: new Date(Date.now() + 86400000 * 30),
            },
            usageQuotas: {
                aiNotes: { used: 0, limit: 10 },
                pyqVolume: { used: 0, limit: 100 },
                aiChat: { used: 0, limit: 50 },
                reconciliationJobs: { used: 0, limit: 10 },
                fuzzyMatchingChecks: { used: 0, limit: 100 },
                lastResetDate: new Date(),
            },
            invoices: [],
            sessions: [],
            createdAt: new Date(),
        });
        res.status(201).send("User Registered Successfully");
    }
    catch (error) {
        console.error("Register Error:", error);
        res.status(500).send("Server Error: " + (error instanceof Error ? error.message : "Unknown"));
    }
};
exports.register = register;
// @desc Login user
// @route POST /api/auth/login
// @access Public
const login = async (req, res) => {
    try {
        const parsed = loginSchema.safeParse(req.body);
        if (!parsed.success) {
            res.status(400).send(parsed.error.issues[0]?.message ?? "Validation error");
            return;
        }
        const { email, password } = parsed.data;
        const normalizedEmail = email.toLowerCase().trim();
        const dbStatus = (0, db_1.getDBStatus)();
        let userId = "";
        let userEmail = "";
        let userName = "";
        let isMatch = false;
        let isDisabled = false;
        if (!dbStatus.fallbackMode) {
            const user = await User_1.default.findOne({ email: normalizedEmail });
            if (!user) {
                res.status(404).send("User Not Found");
                return;
            }
            isMatch = await user.matchPassword(password);
            userId = user._id.toString();
            userEmail = user.email;
            userName = user.name;
            isDisabled = user.status === "disabled";
            if (isDisabled) {
                user.status = "active";
                await user.save();
            }
        }
        else {
            const user = memoryStore_1.memoryStore.users.find((u) => u.email.toLowerCase() === normalizedEmail);
            if (!user) {
                res.status(404).send("User Not Found");
                return;
            }
            isMatch = await bcryptjs_1.default.compare(password, user.password);
            userId = user.id;
            userEmail = user.email;
            userName = user.name;
            isDisabled = user.status === "disabled";
            if (isDisabled)
                user.status = "active";
        }
        if (!isMatch) {
            res.status(401).send("Invalid Password");
            return;
        }
        const token = generateToken(userId, userEmail, userName);
        res.setHeader("X-Auth-Token", token);
        res.status(200).send(token);
    }
    catch (error) {
        console.error("Login Error:", error);
        res.status(500).send("Server Error: " + (error instanceof Error ? error.message : "Unknown"));
    }
};
exports.login = login;
// @desc Get current user profile (basic)
// @route GET /api/auth/profile
// @access Private
const getProfile = async (req, res) => {
    try {
        const user = req.user ?? { name: "Guest User", email: "guest@sppu.edu" };
        res.json({
            message: "Profile API Working",
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
            },
        });
    }
    catch (error) {
        res.status(500).json({ message: error.message });
    }
};
exports.getProfile = getProfile;
