"use strict";
// ============================================================
// src/models/User.ts  — Mongoose User model with TypeScript
// ============================================================
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importStar(require("mongoose"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const sessionSchema = new mongoose_1.Schema({
    sessionId: { type: String, required: true },
    deviceName: { type: String, default: "Windows PC" },
    browser: { type: String, default: "Chrome" },
    os: { type: String, default: "Windows 11" },
    ipAddress: { type: String, default: "192.168.1.1" },
    location: { type: String, default: "Pune, Maharashtra, IN" },
    lastActive: { type: Date, default: Date.now },
    isCurrent: { type: Boolean, default: false },
}, { _id: false });
const userSchema = new mongoose_1.Schema({
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    avatar: {
        type: String,
        default: "https://api.dicebear.com/7.x/bottts/svg?seed=student",
    },
    college: {
        type: String,
        default: "Pune Institute of Computer Technology (PICT), SPPU",
    },
    branch: { type: String, default: "Computer Engineering (2019 Course)" },
    semester: { type: String, default: "Semester 6 (Third Year TE)" },
    prn: { type: String, default: "72148902K" },
    role: {
        type: String,
        enum: ["student", "faculty", "admin"],
        default: "student",
    },
    storageUsedBytes: { type: Number, default: 48500000 },
    storageLimitBytes: { type: Number, default: 524288000 },
    sessions: [sessionSchema],
    status: {
        type: String,
        enum: ["active", "disabled", "deleted"],
        default: "active",
    },
    // Subscription embedded document
    subscription: {
        planId: { type: String, default: "free" },
        planName: { type: String, default: "Free Starter" },
        status: { type: String, default: "active" },
        billingCycle: { type: String, default: "monthly" },
        currentPeriodStart: { type: Date },
        currentPeriodEnd: { type: Date },
        razorpaySubscriptionId: { type: String },
        razorpayCustomerId: { type: String },
    },
    // Usage quotas embedded document
    usageQuotas: {
        aiNotes: {
            used: { type: Number, default: 0 },
            limit: { type: Number, default: 10 },
        },
        pyqVolume: {
            used: { type: Number, default: 0 },
            limit: { type: Number, default: 100 },
        },
        aiChat: {
            used: { type: Number, default: 0 },
            limit: { type: Number, default: 50 },
        },
        reconciliationJobs: {
            used: { type: Number, default: 0 },
            limit: { type: Number, default: 10 },
        },
        fuzzyMatchingChecks: {
            used: { type: Number, default: 0 },
            limit: { type: Number, default: 100 },
        },
        lastResetDate: { type: Date, default: Date.now },
    },
    // Invoice history
    invoices: [
        {
            id: { type: String },
            date: { type: String },
            amount: { type: Number },
            tax: { type: Number },
            baseAmount: { type: Number },
            currency: { type: String },
            planId: { type: String },
            planName: { type: String },
            status: { type: String },
            paymentMethod: { type: String },
            razorpayPaymentId: { type: String },
            pdfFilename: { type: String },
        },
    ],
}, { timestamps: true });
// Hash password before saving
userSchema.pre("save", async function (next) {
    if (!this.isModified("password"))
        return next();
    const salt = await bcryptjs_1.default.genSalt(10);
    this.password = await bcryptjs_1.default.hash(this.password, salt);
    next();
});
// Instance method to verify password
userSchema.methods.matchPassword = async function (enteredPassword) {
    return bcryptjs_1.default.compare(enteredPassword, this.password);
};
const User = mongoose_1.default.models.User || mongoose_1.default.model("User", userSchema);
exports.default = User;
