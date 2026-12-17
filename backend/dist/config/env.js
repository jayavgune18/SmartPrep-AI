"use strict";
// ============================================================
// src/config/env.ts  — Type-safe environment variable configuration
// ============================================================
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
const path_1 = __importDefault(require("path"));
const zod_1 = require("zod");
dotenv_1.default.config({ path: path_1.default.resolve(__dirname, "../../.env") });
const envSchema = zod_1.z.object({
    NODE_ENV: zod_1.z.enum(["development", "production", "test"]).default("development"),
    PORT: zod_1.z.string().default("5001"),
    FRONTEND_URL: zod_1.z.string().default("http://localhost:5173"),
    CORS_ORIGIN: zod_1.z.string().default("*"),
    MONGO_URI: zod_1.z.string().default("mongodb://127.0.0.1:27017/smartprep"),
    JWT_SECRET: zod_1.z.string().min(20).default("smartprepsecretkeysmartprepsecretkeysmartprepsecretkey"),
    JWT_EXPIRES_IN: zod_1.z.string().default("7d"),
    // Redis
    REDIS_URL: zod_1.z.string().optional(),
    REDIS_HOST: zod_1.z.string().default("127.0.0.1"),
    REDIS_PORT: zod_1.z.string().default("6379"),
    REDIS_PASSWORD: zod_1.z.string().optional(),
    REDIS_ENABLED: zod_1.z.string().default("true"),
    // Gemini AI
    GEMINI_API_KEY: zod_1.z.string().min(1).default(""),
    GEMINI_MODEL: zod_1.z.string().default("gemini-2.5-flash"),
    GEMINI_EMBEDDING_MODEL: zod_1.z.string().default("text-embedding-004"),
    // Razorpay
    RAZORPAY_KEY_ID: zod_1.z.string().optional(),
    RAZORPAY_KEY_SECRET: zod_1.z.string().optional(),
    // Cache TTLs (seconds)
    CACHE_TTL_PAPERS: zod_1.z.string().default("3600"), // 1 hour
    CACHE_TTL_AI_NOTES: zod_1.z.string().default("86400"), // 24 hours
    CACHE_TTL_AI_CHAT: zod_1.z.string().default("86400"), // 24 hours
    CACHE_TTL_PLANS: zod_1.z.string().default("3600"), // 1 hour
    CACHE_TTL_PREDICTIONS: zod_1.z.string().default("3600"), // 1 hour
    // Rate limiting
    RATE_LIMIT_AUTH_MAX: zod_1.z.string().default("10"),
    RATE_LIMIT_AUTH_WINDOW: zod_1.z.string().default("900"), // 15 min
    RATE_LIMIT_AI_MAX: zod_1.z.string().default("60"),
    RATE_LIMIT_AI_WINDOW: zod_1.z.string().default("60"), // 1 min
    RATE_LIMIT_GENERAL_MAX: zod_1.z.string().default("200"),
    RATE_LIMIT_GENERAL_WINDOW: zod_1.z.string().default("60"), // 1 min
});
const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
    console.error("❌ Invalid environment variables:");
    console.error(parsed.error.flatten().fieldErrors);
    // Don't crash — use defaults for graceful startup
}
const data = parsed.success ? parsed.data : envSchema.parse({});
exports.env = {
    nodeEnv: data.NODE_ENV,
    port: parseInt(data.PORT, 10),
    frontendUrl: data.FRONTEND_URL,
    corsOrigin: data.CORS_ORIGIN,
    mongoUri: data.MONGO_URI,
    jwtSecret: data.JWT_SECRET,
    jwtExpiresIn: data.JWT_EXPIRES_IN,
    redis: {
        url: data.REDIS_URL,
        host: data.REDIS_HOST,
        port: parseInt(data.REDIS_PORT, 10),
        password: data.REDIS_PASSWORD,
        enabled: data.REDIS_ENABLED === "true",
    },
    gemini: {
        apiKey: data.GEMINI_API_KEY,
        model: data.GEMINI_MODEL,
        embeddingModel: data.GEMINI_EMBEDDING_MODEL,
        apiBase: "https://generativelanguage.googleapis.com/v1beta/models",
    },
    razorpay: {
        keyId: data.RAZORPAY_KEY_ID,
        keySecret: data.RAZORPAY_KEY_SECRET,
    },
    cache: {
        ttlPapers: parseInt(data.CACHE_TTL_PAPERS, 10),
        ttlAiNotes: parseInt(data.CACHE_TTL_AI_NOTES, 10),
        ttlAiChat: parseInt(data.CACHE_TTL_AI_CHAT, 10),
        ttlPlans: parseInt(data.CACHE_TTL_PLANS, 10),
        ttlPredictions: parseInt(data.CACHE_TTL_PREDICTIONS, 10),
    },
    rateLimit: {
        auth: {
            max: parseInt(data.RATE_LIMIT_AUTH_MAX, 10),
            windowSeconds: parseInt(data.RATE_LIMIT_AUTH_WINDOW, 10),
        },
        ai: {
            max: parseInt(data.RATE_LIMIT_AI_MAX, 10),
            windowSeconds: parseInt(data.RATE_LIMIT_AI_WINDOW, 10),
        },
        general: {
            max: parseInt(data.RATE_LIMIT_GENERAL_MAX, 10),
            windowSeconds: parseInt(data.RATE_LIMIT_GENERAL_WINDOW, 10),
        },
    },
};
