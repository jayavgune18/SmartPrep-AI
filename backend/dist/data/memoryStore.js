"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.memoryStore = void 0;
const seedData_1 = require("./seedData");
const demoUser = {
    id: "demo-user-1",
    name: "Demo Student",
    email: "student@sppu.edu",
    password: "$2b$10$5NvtQmGv1Hgvdmz2.ruSI.V57BTnlkB/x92n9Tlr1QY1TR9h8P2ce", // password123
    avatar: "https://api.dicebear.com/7.x/bottts/svg?seed=student",
    college: "Pune Institute of Computer Technology (PICT), SPPU",
    branch: "Computer Engineering (2019 Course)",
    semester: "Semester 6 (Third Year TE)",
    prn: "72148902K",
    role: "student",
    storageUsedBytes: 48500000, // ~46.2 MB
    storageLimitBytes: 524288000, // 500 MB
    status: "active",
    subscription: {
        planId: "starter",
        planName: "Starter Plan",
        status: "active",
        billingCycle: "monthly",
        currentPeriodStart: new Date(Date.now() - 86400000 * 12),
        currentPeriodEnd: new Date(Date.now() + 86400000 * 18),
        razorpaySubscriptionId: "sub_SPPU_starter_9921",
        razorpayCustomerId: "cust_SPPU_72148902K",
    },
    usageQuotas: {
        aiNotes: { used: 34, limit: 100 },
        pyqVolume: { used: 1240, limit: 5000 },
        aiChat: { used: 165, limit: 500 },
        reconciliationJobs: { used: 12, limit: 50 },
        fuzzyMatchingChecks: { used: 430, limit: 2000 },
        lastResetDate: new Date(Date.now() - 86400000 * 12),
    },
    invoices: [
        {
            id: "INV-SPPU-2026-001",
            date: new Date(Date.now() - 86400000 * 42).toISOString().split("T")[0],
            amount: 999,
            tax: 152.39,
            baseAmount: 846.61,
            currency: "INR",
            planId: "starter",
            planName: "Starter Plan (Monthly)",
            status: "Paid",
            paymentMethod: "UPI • Google Pay (Razorpay)",
            razorpayPaymentId: "pay_Q7r8x9SPPU001",
            pdfFilename: "invoice_INV-SPPU-2026-001.pdf",
        },
        {
            id: "INV-SPPU-2026-002",
            date: new Date(Date.now() - 86400000 * 12).toISOString().split("T")[0],
            amount: 999,
            tax: 152.39,
            baseAmount: 846.61,
            currency: "INR",
            planId: "starter",
            planName: "Starter Plan (Monthly)",
            status: "Paid",
            paymentMethod: "Credit Card (HDFC Bank • Razorpay)",
            razorpayPaymentId: "pay_R8s9y0SPPU002",
            pdfFilename: "invoice_INV-SPPU-2026-002.pdf",
        },
    ],
    sessions: [
        {
            sessionId: "sess-current",
            deviceName: "Windows 11 PC",
            browser: "Google Chrome 124",
            os: "Windows 11 Pro",
            ipAddress: "103.21.124.89",
            location: "Pune, Maharashtra, India",
            lastActive: new Date(),
            isCurrent: true,
        },
        {
            sessionId: "sess-mobile-1",
            deviceName: "Samsung Galaxy S23",
            browser: "Chrome Mobile 123",
            os: "Android 14",
            ipAddress: "49.36.178.42",
            location: "Pune (Campus Wi-Fi), IN",
            lastActive: new Date(Date.now() - 3600000 * 2), // 2 hours ago
            isCurrent: false,
        },
        {
            sessionId: "sess-mac-1",
            deviceName: "MacBook Air M2",
            browser: "Safari 17.4",
            os: "macOS Sonoma",
            ipAddress: "115.112.44.12",
            location: "PCCOE College Library, Pune",
            lastActive: new Date(Date.now() - 86400000 * 3), // 3 days ago
            isCurrent: false,
        },
    ],
    createdAt: new Date(),
    save: async () => { },
};
exports.memoryStore = {
    users: [demoUser],
    papers: [...seedData_1.initialQuestionPapers],
    mockTests: [...seedData_1.mockTestsData],
    paperChunks: [],
};
