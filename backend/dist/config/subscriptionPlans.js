"use strict";
// ============================================================
// src/config/subscriptionPlans.ts
// ============================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.SUBSCRIPTION_PLANS = void 0;
exports.SUBSCRIPTION_PLANS = {
    free: {
        id: "free",
        name: "Free Starter",
        badge: "Basic",
        priceMonthly: 0,
        priceAnnualMonthly: 0,
        description: "Essential SPPU study tools for individual students beginning their exam prep.",
        quotas: {
            aiNotes: 10,
            pyqVolume: 100,
            aiChat: 50,
            storageLimitBytes: 524288000,
        },
        features: [
            "2019 Course syllabus browsing for all 5 core subjects",
            "Up to 10 AI Notes generations per month",
            "Basic PYQ trend overview (2022-2024)",
            "Standard AI Exam Tutor (50 queries/mo)",
            "500 MB personal notes cloud storage",
            "Community support",
        ],
    },
    starter: {
        id: "starter",
        name: "Starter Plan",
        badge: "In-Sem Focus",
        priceMonthly: 999,
        priceAnnualMonthly: 799,
        description: "Designed for focused students aiming for 9+ SGPA with expanded AI answer generation.",
        quotas: {
            aiNotes: 100,
            pyqVolume: 5000,
            aiChat: 500,
            storageLimitBytes: 5368709120,
        },
        features: [
            "Everything in Free Starter",
            "100 AI Topper Notes with 8-mark structure & diagrams",
            "Full 2022-2025 PYQ predictive matrix with recurrence rates",
            "500 AI Exam Tutor queries per month with syllabus memory",
            "Timed In-Sem and End-Sem Mock Tests with scoring",
            "5 GB high-speed cloud storage",
            "Downloadable Tax Invoices & PDF receipts",
        ],
    },
    professional: {
        id: "professional",
        name: "Professional Plan",
        badge: "Most Popular",
        priceMonthly: 2999,
        priceAnnualMonthly: 2399,
        description: "Complete exam intelligence suite with high-volume AI generations and model answer keys.",
        quotas: {
            aiNotes: 500,
            pyqVolume: 25000,
            aiChat: 2500,
            storageLimitBytes: 26843545600,
        },
        features: [
            "Everything in Starter Plan",
            "500 AI Topper Notes with LaTeX formulas and ASCII diagrams",
            "25,000 PYQ search queries and deep analysis matrix",
            "2,500 AI Tutor consultations with step-by-step doubt clearing",
            "Unlimited Mock Exams with instant grading & answer explanations",
            "25 GB cloud storage with encrypted auto-backup",
            "Priority Gemini 2.5 Flash response speeds",
            "Priority email and WhatsApp support",
        ],
    },
    enterprise: {
        id: "enterprise",
        name: "Enterprise Sync",
        badge: "Campus / Study Group",
        priceMonthly: 7999,
        priceAnnualMonthly: 6399,
        description: "Unlimited institutional power for batch study groups, coaching institutes, and colleges.",
        quotas: {
            aiNotes: 999999,
            pyqVolume: 999999,
            aiChat: 999999,
            storageLimitBytes: 107374182400,
        },
        features: [
            "Everything in Professional Plan",
            "Unlimited AI Notes, 8-mark answers, and summaries",
            "Unlimited PYQ frequency analysis and paper ingestion",
            "Unlimited 24/7 AI Tutor queries for entire study group (up to 10 seats)",
            "100 GB dedicated campus cloud storage",
            "Batch question paper upload with automatic OCR parsing",
            "Custom SPPU marking scheme calibration & syllabus updates",
            "Dedicated account manager & SLA guarantee",
        ],
    },
};
