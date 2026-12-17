"use strict";
// ============================================================
// src/config/db.ts  — MongoDB connection (converted from JS)
// ============================================================
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDBStatus = exports.connectDB = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
let isConnected = false;
let fallbackMode = false;
const connectDB = async () => {
    if (process.env.NODE_ENV === "test" && !process.env.MONGO_URI_TEST) {
        fallbackMode = true;
        return;
    }
    const uri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/smartprep";
    if (uri.includes("YOUR_PASSWORD_HERE")) {
        console.warn("\n⚠️  [MongoDB] 'YOUR_PASSWORD_HERE' placeholder detected in MONGO_URI.");
        console.warn("⚠️  Switching to resilient In-Memory Store so APIs work out of the box.\n");
        fallbackMode = true;
        return;
    }
    try {
        const conn = await mongoose_1.default.connect(uri, {
            serverSelectionTimeoutMS: 5000,
        });
        isConnected = true;
        fallbackMode = false;
        console.log(`✅ [MongoDB Connected]: ${conn.connection.host}`);
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Unknown error";
        console.error(`❌ [MongoDB Connection Error]: ${msg}`);
        console.warn("⚠️  Running in resilient In-Memory store mode.\n");
        fallbackMode = true;
    }
};
exports.connectDB = connectDB;
const getDBStatus = () => ({
    isConnected,
    fallbackMode,
});
exports.getDBStatus = getDBStatus;
