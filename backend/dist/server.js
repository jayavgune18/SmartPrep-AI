"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.startServer = void 0;
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
// Load typed environment config
const env_1 = require("./config/env");
const db_1 = require("./config/db");
const redis_1 = require("./config/redis");
const QuestionPaper_1 = __importDefault(require("./models/QuestionPaper"));
const MockTest_1 = __importDefault(require("./models/MockTest"));
const seedData_1 = require("./data/seedData");
const rateLimiter_1 = require("./middleware/rateLimiter");
// Route modules
const authRoutes_1 = __importDefault(require("./routes/authRoutes"));
const paperRoutes_1 = __importDefault(require("./routes/paperRoutes"));
const predictionRoutes_1 = __importDefault(require("./routes/predictionRoutes"));
const unitAnalysisRoutes_1 = __importDefault(require("./routes/unitAnalysisRoutes"));
const notesRoutes_1 = __importDefault(require("./routes/notesRoutes"));
const aiNotesRoutes_1 = __importDefault(require("./routes/aiNotesRoutes"));
const aiChatRoutes_1 = __importDefault(require("./routes/aiChatRoutes"));
const mockTestRoutes_1 = __importDefault(require("./routes/mockTestRoutes"));
const userRoutes_1 = __importDefault(require("./routes/userRoutes"));
const billingRoutes_1 = __importDefault(require("./routes/billingRoutes"));
const app = (0, express_1.default)();
// Middlewares
const allowedOrigins = env_1.env.corsOrigin
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
const isLocalDevOrigin = (origin) => /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);
app.use((0, cors_1.default)({
    origin: (origin, callback) => {
        if (!origin ||
            allowedOrigins.includes("*") ||
            allowedOrigins.includes(origin) ||
            isLocalDevOrigin(origin)) {
            return callback(null, true);
        }
        return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
}));
app.use(express_1.default.json());
app.use(express_1.default.urlencoded({ extended: true }));
// Request logger
app.use((req, _res, next) => {
    console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.originalUrl}`);
    next();
});
// General rate limiter
app.use("/api", rateLimiter_1.generalRateLimiter);
// Seed function for MongoDB when connected
const seedDatabaseIfEmpty = async () => {
    const dbStatus = (0, db_1.getDBStatus)();
    if (dbStatus.isConnected) {
        try {
            const count = await QuestionPaper_1.default.countDocuments();
            if (count === 0) {
                console.log("🌱 Seeding Question Papers to MongoDB...");
                await QuestionPaper_1.default.insertMany(seedData_1.initialQuestionPapers.map((p) => ({
                    subject: p.subject,
                    examYear: p.examYear,
                    examType: p.examType,
                    content: p.content,
                })));
                console.log("✅ Question Papers seeded successfully.");
            }
            const testCount = await MockTest_1.default.countDocuments();
            if (testCount === 0) {
                await MockTest_1.default.insertMany(seedData_1.mockTestsData);
                console.log("✅ Mock Tests seeded successfully.");
            }
        }
        catch (err) {
            console.warn("Seeding error:", err.message);
        }
    }
};
// API Routes
app.use("/api/auth", authRoutes_1.default);
app.use("/api/papers", paperRoutes_1.default);
app.use("/api/predictions", predictionRoutes_1.default);
app.use("/api/unit-analysis", unitAnalysisRoutes_1.default);
app.use("/api/notes", notesRoutes_1.default);
app.use("/api/ai-notes", aiNotesRoutes_1.default);
app.use("/api/ai-chat", aiChatRoutes_1.default);
app.use("/api/mock-tests", mockTestRoutes_1.default);
app.use("/api/user", userRoutes_1.default);
app.use("/api/billing", billingRoutes_1.default);
// Root & Health Status Check
app.get("/api/health", (_req, res) => {
    const dbStatus = (0, db_1.getDBStatus)();
    const redisStatus = (0, redis_1.getRedisStatus)();
    res.json({
        status: "online",
        system: "SPPU SmartPrep AI - TypeScript & Redis Backend",
        version: "3.0.0",
        database: dbStatus.isConnected ? "MongoDB Connected" : "In-Memory Fallback Active",
        redis: redisStatus.connected ? "Redis Connected" : (redisStatus.enabled ? "Redis Disconnected (Fallbacks Active)" : "Redis Disabled"),
        timestamp: new Date().toISOString(),
    });
});
app.get("/", (_req, res) => {
    res.send("🚀 SPPU SmartPrep AI - Express TypeScript & Redis Backend is running smoothly.");
});
// 404 Handler
app.use((_req, res) => {
    res.status(404).json({ error: "Endpoint not found" });
});
// Centralized Error Handler
app.use((err, _req, res, _next) => {
    console.error("Unhandled Error:", err);
    res.status(500).json({ error: "Internal Server Error", message: err.message });
});
const PORT = parseInt(process.env.PORT ?? "5001", 10);
// Graceful shutdown handling
const gracefulShutdown = async (signal) => {
    console.log(`\n📴 [${signal}] Received. Shutting down gracefully...`);
    await (0, redis_1.disconnectRedis)();
    process.exit(0);
};
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));
// Connect DB, Redis, and Start Server
const startServer = async () => {
    await (0, db_1.connectDB)();
    await (0, redis_1.connectRedis)();
    await seedDatabaseIfEmpty();
    const server = app.listen(PORT, "0.0.0.0", () => {
        console.log(`\n======================================================`);
        console.log(`🚀 SPPU SmartPrep AI - TypeScript & Redis Server is LIVE!`);
        console.log(`🌐 URL: http://localhost:${PORT}`);
        console.log(`❤️  Health check: http://localhost:${PORT}/api/health`);
        console.log(`======================================================\n`);
    });
    server.on("error", (err) => {
        if (err.code === "EADDRINUSE") {
            console.error(`❌ Port ${PORT} is already in use. Stop the conflicting process or change PORT in backend/.env.`);
            process.exit(1);
        }
        throw err;
    });
    return server;
};
exports.startServer = startServer;
// Start when not in test mode
if (process.env.NODE_ENV !== "test") {
    (0, exports.startServer)();
}
exports.default = app;
