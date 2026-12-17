"use strict";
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
exports.handleWebhook = exports.getInvoices = exports.changePlan = exports.verifyPayment = exports.createRazorpayOrder = exports.getPlans = exports.getSubscriptionStatus = void 0;
const crypto_1 = __importDefault(require("crypto"));
const memoryStore_1 = require("../data/memoryStore");
const subscriptionPlans_1 = require("../config/subscriptionPlans");
const User_1 = __importDefault(require("../models/User"));
const env_1 = require("../config/env");
const quotaService_1 = require("../services/quotaService");
const getEffectiveUser = async (req) => {
    if (req.user?._id) {
        const dbUser = await User_1.default.findById(req.user._id);
        if (dbUser)
            return dbUser;
    }
    return memoryStore_1.memoryStore.users[0];
};
const getSubscriptionStatus = async (req, res) => {
    try {
        const user = await getEffectiveUser(req);
        const planId = (user.subscription?.planId ?? "free");
        const currentPlanConfig = subscriptionPlans_1.SUBSCRIPTION_PLANS[planId] ?? subscriptionPlans_1.SUBSCRIPTION_PLANS.free;
        const quotas = user.usageQuotas ?? {
            aiNotes: { used: 3, limit: 10 },
            pyqVolume: { used: 42, limit: 100 },
            aiChat: { used: 15, limit: 50 },
            reconciliationJobs: { used: 2, limit: 10 },
            fuzzyMatchingChecks: { used: 45, limit: 200 },
        };
        const periodEnd = user.subscription?.currentPeriodEnd ?? new Date(Date.now() + 86400000 * 18);
        const daysUntilReset = Math.max(1, Math.ceil((new Date(periodEnd).getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
        const pct = (used, limit) => Math.min(100, Math.round((used / (limit || 1)) * 100));
        const liveQuotas = {
            aiNotes: { ...quotas.aiNotes, percentage: pct(quotas.aiNotes.used, quotas.aiNotes.limit), label: "AI Notes & 8-Mark Answers" },
            pyqVolume: { ...quotas.pyqVolume, percentage: pct(quotas.pyqVolume.used, quotas.pyqVolume.limit), label: "PYQ Paper Queries & Volume" },
            aiChat: { ...quotas.aiChat, percentage: pct(quotas.aiChat.used, quotas.aiChat.limit), label: "AI Tutor Consultations" },
            reconciliationJobs: { ...quotas.reconciliationJobs, percentage: pct(quotas.reconciliationJobs.used, quotas.reconciliationJobs.limit), label: "Syllabus Reconciliation Jobs" },
            fuzzyMatchingChecks: { ...quotas.fuzzyMatchingChecks, percentage: pct(quotas.fuzzyMatchingChecks.used, quotas.fuzzyMatchingChecks.limit), label: "AI Fuzzy Matching Checks" },
            cloudStorage: {
                usedBytes: user.storageUsedBytes ?? 48500000,
                limitBytes: user.storageLimitBytes ?? 524288000,
                percentage: pct(user.storageUsedBytes ?? 48500000, user.storageLimitBytes ?? 524288000),
                label: "Cloud Storage Quota",
            },
        };
        res.json({
            success: true,
            subscription: {
                planId,
                planName: currentPlanConfig.name,
                badge: currentPlanConfig.badge,
                status: user.subscription?.status ?? "active",
                billingCycle: user.subscription?.billingCycle ?? "monthly",
                currentPeriodStart: user.subscription?.currentPeriodStart,
                currentPeriodEnd: periodEnd,
                daysUntilReset,
                priceMonthly: currentPlanConfig.priceMonthly,
            },
            quotas: liveQuotas,
            invoices: user.invoices ?? [],
        });
    }
    catch (error) {
        console.error("Get Subscription Status Error:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};
exports.getSubscriptionStatus = getSubscriptionStatus;
const getPlans = (_req, res) => {
    res.json({ success: true, plans: Object.values(subscriptionPlans_1.SUBSCRIPTION_PLANS) });
};
exports.getPlans = getPlans;
const createRazorpayOrder = async (req, res) => {
    try {
        const { planId, billingCycle = "monthly" } = req.body;
        const plan = subscriptionPlans_1.SUBSCRIPTION_PLANS[planId];
        if (!plan) {
            res.status(400).json({ success: false, message: "Invalid plan selected" });
            return;
        }
        if (plan.id === "free") {
            res.status(400).json({ success: false, message: "Free plan does not require checkout." });
            return;
        }
        const price = billingCycle === "annual" ? plan.priceAnnualMonthly * 12 : plan.priceMonthly;
        const amountPaise = price * 100;
        const receipt = `rcpt_${Date.now()}`;
        // Use Razorpay SDK if keys configured
        if (env_1.env.razorpay.keyId && env_1.env.razorpay.keySecret) {
            try {
                // Dynamic import to avoid crash if razorpay package unavailable
                const Razorpay = (await Promise.resolve().then(() => __importStar(require("razorpay")))).default;
                const razorpay = new Razorpay({ key_id: env_1.env.razorpay.keyId, key_secret: env_1.env.razorpay.keySecret });
                const order = await razorpay.orders.create({ amount: amountPaise, currency: "INR", receipt });
                res.json({ success: true, order, planId, price, billingCycle, key: env_1.env.razorpay.keyId });
                return;
            }
            catch (rzpErr) {
                console.warn("[Razorpay] SDK error:", rzpErr.message);
            }
        }
        // Fallback: return mock order for demo
        const mockOrder = {
            id: `order_${Date.now()}`,
            entity: "order",
            amount: amountPaise,
            currency: "INR",
            receipt,
            status: "created",
        };
        res.json({ success: true, order: mockOrder, planId, price, billingCycle, key: env_1.env.razorpay.keyId ?? "rzp_test_demo" });
    }
    catch (error) {
        console.error("Create Order Error:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};
exports.createRazorpayOrder = createRazorpayOrder;
const verifyPayment = async (req, res) => {
    try {
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature, planId, billingCycle = "monthly", paymentMethod, utrNumber, } = req.body;
        const plan = subscriptionPlans_1.SUBSCRIPTION_PLANS[planId];
        if (!plan) {
            res.status(400).json({ success: false, message: "Invalid plan" });
            return;
        }
        // Verify Razorpay signature if secret is available
        if (env_1.env.razorpay.keySecret && razorpay_order_id && razorpay_payment_id && razorpay_signature) {
            const expectedSignature = crypto_1.default
                .createHmac("sha256", env_1.env.razorpay.keySecret)
                .update(`${razorpay_order_id}|${razorpay_payment_id}`)
                .digest("hex");
            if (expectedSignature !== razorpay_signature) {
                res.status(400).json({ success: false, message: "Payment signature verification failed." });
                return;
            }
        }
        const price = billingCycle === "annual" ? plan.priceAnnualMonthly * 12 : plan.priceMonthly;
        const taxRate = 0.18;
        const taxAmount = parseFloat((price * taxRate).toFixed(2));
        const baseAmount = parseFloat((price - taxAmount).toFixed(2));
        const invoiceId = `INV-SPPU-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`;
        const user = await getEffectiveUser(req);
        const userId = user?._id?.toString() ?? user?.id ?? "unknown";
        // Update subscription
        user.subscription = {
            planId: plan.id,
            planName: plan.name,
            status: "active",
            billingCycle,
            currentPeriodStart: new Date(),
            currentPeriodEnd: new Date(Date.now() + 86400000 * (billingCycle === "annual" ? 365 : 30)),
            razorpaySubscriptionId: `sub_${razorpay_order_id ?? Date.now()}`,
            razorpayCustomerId: userId,
        };
        if (!user.usageQuotas) {
            user.usageQuotas = {
                aiNotes: { used: 0, limit: plan.quotas.aiNotes },
                pyqVolume: { used: 0, limit: plan.quotas.pyqVolume },
                aiChat: { used: 0, limit: plan.quotas.aiChat },
                reconciliationJobs: { used: 0, limit: 50 },
                fuzzyMatchingChecks: { used: 0, limit: 2000 },
                lastResetDate: new Date(),
            };
        }
        else {
            user.usageQuotas.aiNotes = { used: user.usageQuotas.aiNotes?.used ?? 0, limit: plan.quotas.aiNotes };
            user.usageQuotas.pyqVolume = { used: user.usageQuotas.pyqVolume?.used ?? 0, limit: plan.quotas.pyqVolume };
            user.usageQuotas.aiChat = { used: user.usageQuotas.aiChat?.used ?? 0, limit: plan.quotas.aiChat };
        }
        user.storageLimitBytes = plan.quotas.storageLimitBytes;
        // Reset Redis quota counters on plan upgrade
        await (0, quotaService_1.resetQuotaRedis)(userId);
        const formattedPaymentMethod = paymentMethod === "scanner" || paymentMethod === "upi_qr"
            ? `UPI Scanner QR (UTR: ${utrNumber ?? "Instant-Verified"})`
            : paymentMethod ?? "Razorpay Checkout (UPI/Card)";
        const newInvoice = {
            id: invoiceId,
            date: new Date().toISOString().split("T")[0],
            amount: price,
            tax: taxAmount,
            baseAmount,
            currency: "INR",
            planId: plan.id,
            planName: `${plan.name} (${billingCycle === "annual" ? "Annual" : "Monthly"})`,
            status: "Paid",
            paymentMethod: formattedPaymentMethod,
            razorpayPaymentId: razorpay_payment_id ?? `pay_demo_${Date.now()}`,
            pdfFilename: `invoice_${invoiceId}.pdf`,
        };
        if (!user.invoices)
            user.invoices = [];
        user.invoices.unshift(newInvoice);
        if (typeof user.save === "function") {
            await user.save();
        }
        res.json({
            success: true,
            message: `Successfully upgraded to ${plan.name}! Your expanded quotas are now active.`,
            subscription: user.subscription,
            invoice: newInvoice,
        });
    }
    catch (error) {
        console.error("Verify Payment Error:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};
exports.verifyPayment = verifyPayment;
const changePlan = async (req, res) => {
    try {
        const { planId } = req.body;
        const plan = subscriptionPlans_1.SUBSCRIPTION_PLANS[planId];
        if (!plan) {
            res.status(400).json({ success: false, message: "Invalid plan" });
            return;
        }
        const user = await getEffectiveUser(req);
        const userId = user?._id?.toString() ?? user?.id ?? "unknown";
        user.subscription = {
            planId: plan.id,
            planName: plan.name,
            status: "active",
            billingCycle: "monthly",
            currentPeriodStart: new Date(),
            currentPeriodEnd: new Date(Date.now() + 86400000 * 30),
            razorpaySubscriptionId: plan.id === "free" ? undefined : `sub_${Date.now()}`,
        };
        if (!user.usageQuotas) {
            user.usageQuotas = {
                aiNotes: { used: 0, limit: plan.quotas.aiNotes },
                pyqVolume: { used: 0, limit: plan.quotas.pyqVolume },
                aiChat: { used: 0, limit: plan.quotas.aiChat },
                reconciliationJobs: { used: 0, limit: 50 },
                fuzzyMatchingChecks: { used: 0, limit: 2000 },
                lastResetDate: new Date(),
            };
        }
        else {
            user.usageQuotas.aiNotes = { used: user.usageQuotas.aiNotes?.used ?? 0, limit: plan.quotas.aiNotes };
            user.usageQuotas.pyqVolume = { used: user.usageQuotas.pyqVolume?.used ?? 0, limit: plan.quotas.pyqVolume };
            user.usageQuotas.aiChat = { used: user.usageQuotas.aiChat?.used ?? 0, limit: plan.quotas.aiChat };
        }
        user.storageLimitBytes = plan.quotas.storageLimitBytes;
        await (0, quotaService_1.resetQuotaRedis)(userId);
        if (typeof user.save === "function") {
            await user.save();
        }
        res.json({ success: true, message: `Plan changed to ${plan.name}.`, subscription: user.subscription });
    }
    catch (error) {
        console.error("Change Plan Error:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};
exports.changePlan = changePlan;
const getInvoices = async (req, res) => {
    try {
        const user = await getEffectiveUser(req);
        res.json({ success: true, invoices: user.invoices ?? [] });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
exports.getInvoices = getInvoices;
const handleWebhook = async (req, res) => {
    try {
        const event = req.body?.event;
        console.log(`[Razorpay Webhook] Received event: ${event}`);
        res.json({ status: "ok" });
    }
    catch (err) {
        res.status(500).json({ error: err.message });
    }
};
exports.handleWebhook = handleWebhook;
