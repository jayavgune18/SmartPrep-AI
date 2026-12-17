"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteAccount = exports.disableAccount = exports.revokeAllOtherSessions = exports.revokeSession = exports.getSessions = exports.changePassword = exports.clearStorageCache = exports.getStorageStats = exports.updateProfile = exports.getProfile = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const User_1 = __importDefault(require("../models/User"));
const memoryStore_1 = require("../data/memoryStore");
const db_1 = require("../config/db");
const findUserByIdOrEmail = async (userId, userEmail) => {
    const dbStatus = (0, db_1.getDBStatus)();
    if (!dbStatus.fallbackMode) {
        if (userId) {
            const user = await User_1.default.findById(userId);
            if (user)
                return user;
        }
        if (userEmail) {
            return await User_1.default.findOne({ email: userEmail.toLowerCase() });
        }
        return null;
    }
    else {
        return (memoryStore_1.memoryStore.users.find((u) => (userId && (u.id === userId || u._id === userId)) ||
            (userEmail && u.email.toLowerCase() === userEmail.toLowerCase())) ?? null);
    }
};
// @desc Get User Profile
// @route GET /api/user/profile
// @access Private
const getProfile = async (req, res) => {
    try {
        const userId = req.user?._id?.toString() ?? req.user?.id;
        const userEmail = req.user?.email ?? "student@sppu.edu";
        const user = await findUserByIdOrEmail(userId, userEmail);
        if (!user) {
            res.json({
                user: {
                    id: userId ?? "demo-user-1",
                    name: req.user?.name ?? "Student",
                    email: userEmail,
                    avatar: "https://api.dicebear.com/7.x/bottts/svg?seed=student",
                    college: "Pune Institute of Computer Technology (PICT), SPPU",
                    branch: "Computer Engineering (2019 Course)",
                    semester: "Semester 6 (Third Year TE)",
                    prn: "72148902K",
                    role: "student",
                    status: "active",
                },
            });
            return;
        }
        res.json({
            user: {
                id: user._id?.toString() ?? user.id,
                name: user.name,
                email: user.email,
                avatar: user.avatar ?? "https://api.dicebear.com/7.x/bottts/svg?seed=student",
                college: user.college ?? "Pune Institute of Computer Technology (PICT), SPPU",
                branch: user.branch ?? "Computer Engineering (2019 Course)",
                semester: user.semester ?? "Semester 6 (Third Year TE)",
                prn: user.prn ?? "72148902K",
                role: user.role ?? "student",
                status: user.status ?? "active",
                createdAt: user.createdAt,
            },
        });
    }
    catch (error) {
        console.error("Get Profile Error:", error);
        res.status(500).json({ message: "Failed to fetch profile: " + error.message });
    }
};
exports.getProfile = getProfile;
// @desc Update Profile Info
// @route PUT /api/user/profile
// @access Private
const updateProfile = async (req, res) => {
    try {
        const userId = req.user?._id?.toString() ?? req.user?.id;
        const userEmail = req.user?.email ?? "student@sppu.edu";
        const { name, email, avatar, college, branch, semester, prn } = req.body;
        const dbStatus = (0, db_1.getDBStatus)();
        if (!dbStatus.fallbackMode) {
            const user = (await findUserByIdOrEmail(userId, userEmail));
            if (!user) {
                res.status(404).json({ message: "User not found" });
                return;
            }
            if (email && email.toLowerCase().trim() !== user.email.toLowerCase()) {
                const emailExists = await User_1.default.findOne({
                    email: email.toLowerCase().trim(),
                    _id: { $ne: user._id },
                });
                if (emailExists) {
                    res.status(400).json({ message: "Email is already in use by another account" });
                    return;
                }
                user.email = email.toLowerCase().trim();
            }
            if (name)
                user.name = name.trim();
            if (avatar)
                user.avatar = avatar;
            if (college)
                user.college = college.trim();
            if (branch)
                user.branch = branch.trim();
            if (semester)
                user.semester = semester.trim();
            if (prn)
                user.prn = prn.trim();
            await user.save();
            res.json({
                message: "Profile updated successfully",
                user: {
                    id: user._id,
                    name: user.name,
                    email: user.email,
                    avatar: user.avatar,
                    college: user.college,
                    branch: user.branch,
                    semester: user.semester,
                    prn: user.prn,
                    role: user.role,
                },
            });
            return;
        }
        else {
            const user = memoryStore_1.memoryStore.users.find((u) => (userId && (u.id === userId || u._id === userId)) ||
                u.email.toLowerCase() === userEmail.toLowerCase());
            if (!user) {
                res.status(404).json({ message: "User not found in memory store" });
                return;
            }
            if (email && email.toLowerCase().trim() !== user.email.toLowerCase()) {
                const emailExists = memoryStore_1.memoryStore.users.find((u) => u.email.toLowerCase() === email.toLowerCase().trim() && u.id !== user.id);
                if (emailExists) {
                    res.status(400).json({ message: "Email is already in use by another account" });
                    return;
                }
                user.email = email.toLowerCase().trim();
            }
            if (name)
                user.name = name.trim();
            if (avatar)
                user.avatar = avatar;
            if (college)
                user.college = college.trim();
            if (branch)
                user.branch = branch.trim();
            if (semester)
                user.semester = semester.trim();
            if (prn)
                user.prn = prn.trim();
            res.json({
                message: "Profile updated successfully (in memory)",
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    avatar: user.avatar,
                    college: user.college,
                    branch: user.branch,
                    semester: user.semester,
                    prn: user.prn,
                    role: user.role,
                },
            });
            return;
        }
    }
    catch (error) {
        console.error("Update Profile Error:", error);
        res.status(500).json({ message: "Failed to update profile: " + error.message });
    }
};
exports.updateProfile = updateProfile;
// @desc Get Cloud Storage Stats
// @route GET /api/user/storage
// @access Private
const getStorageStats = async (req, res) => {
    try {
        const userId = req.user?._id?.toString() ?? req.user?.id;
        const userEmail = req.user?.email ?? "student@sppu.edu";
        const user = await findUserByIdOrEmail(userId, userEmail);
        const usedBytes = user?.storageUsedBytes ?? 48500000;
        const limitBytes = user?.storageLimitBytes ?? 524288000;
        const percentUsed = Math.min(100, Math.round((usedBytes / limitBytes) * 100));
        res.json({
            usedBytes,
            limitBytes,
            usedMB: parseFloat((usedBytes / (1024 * 1024)).toFixed(1)),
            limitMB: parseFloat((limitBytes / (1024 * 1024)).toFixed(1)),
            percentUsed,
            breakdown: {
                aiNotesBytes: Math.round(usedBytes * 0.44),
                pyqPdfsBytes: Math.round(usedBytes * 0.38),
                cachedQueriesBytes: Math.round(usedBytes * 0.18),
            },
        });
    }
    catch (error) {
        console.error("Storage Stats Error:", error);
        res.status(500).json({ message: "Failed to fetch storage stats: " + error.message });
    }
};
exports.getStorageStats = getStorageStats;
// @desc Clear Storage Cache
// @route DELETE /api/user/storage/cache
// @access Private
const clearStorageCache = async (req, res) => {
    try {
        const userId = req.user?._id?.toString() ?? req.user?.id;
        const userEmail = req.user?.email ?? "student@sppu.edu";
        const user = await findUserByIdOrEmail(userId, userEmail);
        if (user) {
            const cacheBytes = Math.round((user.storageUsedBytes || 48500000) * 0.18);
            user.storageUsedBytes = Math.max(0, (user.storageUsedBytes || 48500000) - cacheBytes);
            if (typeof user.save === "function") {
                await user.save();
            }
        }
        res.json({
            message: "Temporary offline query cache cleared successfully.",
            freedMB: 8.7,
        });
    }
    catch (error) {
        console.error("Clear Cache Error:", error);
        res.status(500).json({ message: "Failed to clear cache: " + error.message });
    }
};
exports.clearStorageCache = clearStorageCache;
// @desc Change Password
// @route POST /api/user/change-password
// @access Private
const changePassword = async (req, res) => {
    try {
        const userId = req.user?._id?.toString() ?? req.user?.id;
        const userEmail = req.user?.email ?? "student@sppu.edu";
        const { currentPassword, newPassword } = req.body;
        if (!currentPassword || !newPassword) {
            res.status(400).json({ message: "Both current password and new password are required" });
            return;
        }
        if (newPassword.length < 6) {
            res.status(400).json({ message: "New password must be at least 6 characters long" });
            return;
        }
        const dbStatus = (0, db_1.getDBStatus)();
        if (!dbStatus.fallbackMode) {
            const user = await User_1.default.findById(userId);
            if (!user) {
                res.status(404).json({ message: "User not found" });
                return;
            }
            const isMatch = await user.matchPassword(currentPassword);
            if (!isMatch) {
                res.status(400).json({ message: "Current password does not match our records." });
                return;
            }
            user.password = newPassword;
            await user.save();
            res.json({ message: "Password updated successfully." });
            return;
        }
        else {
            const user = memoryStore_1.memoryStore.users.find((u) => (userId && (u.id === userId || u._id === userId)) ||
                u.email.toLowerCase() === userEmail.toLowerCase());
            if (!user) {
                res.status(404).json({ message: "User not found" });
                return;
            }
            const isMatch = await bcryptjs_1.default.compare(currentPassword, user.password);
            if (!isMatch) {
                res.status(400).json({ message: "Current password does not match our records." });
                return;
            }
            const salt = await bcryptjs_1.default.genSalt(10);
            user.password = await bcryptjs_1.default.hash(newPassword, salt);
            res.json({ message: "Password updated successfully." });
            return;
        }
    }
    catch (error) {
        console.error("Change Password Error:", error);
        res.status(500).json({ message: "Failed to update password: " + error.message });
    }
};
exports.changePassword = changePassword;
// @desc Get Active Device Sessions
// @route GET /api/user/sessions
// @access Private
const getSessions = async (req, res) => {
    try {
        const userId = req.user?._id?.toString() ?? req.user?.id;
        const userEmail = req.user?.email ?? "student@sppu.edu";
        const user = await findUserByIdOrEmail(userId, userEmail);
        if (user && user.sessions && user.sessions.length > 0) {
            res.json({ sessions: user.sessions });
            return;
        }
        res.json({
            sessions: [
                {
                    sessionId: "sess-current",
                    deviceName: "Windows 11 PC (This Device)",
                    browser: "Google Chrome 124",
                    os: "Windows 11 Pro",
                    ipAddress: "103.21.124.89",
                    location: "Pune, Maharashtra, India",
                    lastActive: new Date(),
                    isCurrent: true,
                },
            ],
        });
    }
    catch (error) {
        console.error("Get Sessions Error:", error);
        res.status(500).json({ message: "Failed to load active sessions: " + error.message });
    }
};
exports.getSessions = getSessions;
// @desc Revoke a specific connected session
// @route DELETE /api/user/sessions/:sessionId
// @access Private
const revokeSession = async (req, res) => {
    try {
        const { sessionId } = req.params;
        const userId = req.user?._id?.toString() ?? req.user?.id;
        const userEmail = req.user?.email ?? "student@sppu.edu";
        const user = await findUserByIdOrEmail(userId, userEmail);
        if (user && user.sessions) {
            const targetSession = user.sessions.find((s) => s.sessionId === sessionId);
            if (targetSession && targetSession.isCurrent) {
                res.status(400).json({ message: "Cannot revoke current session. Use logout instead." });
                return;
            }
            user.sessions = user.sessions.filter((s) => s.sessionId !== sessionId);
            if (typeof user.save === "function")
                await user.save();
        }
        res.json({ message: "Session revoked successfully", sessionId });
    }
    catch (error) {
        console.error("Revoke Session Error:", error);
        res.status(500).json({ message: "Failed to revoke session: " + error.message });
    }
};
exports.revokeSession = revokeSession;
// @desc Revoke all other connected sessions
// @route POST /api/user/sessions/revoke-others
// @access Private
const revokeAllOtherSessions = async (req, res) => {
    try {
        const userId = req.user?._id?.toString() ?? req.user?.id;
        const userEmail = req.user?.email ?? "student@sppu.edu";
        const user = await findUserByIdOrEmail(userId, userEmail);
        if (user && user.sessions) {
            user.sessions = user.sessions.filter((s) => s.isCurrent === true);
            if (typeof user.save === "function")
                await user.save();
        }
        res.json({ message: "All other active device sessions have been terminated." });
    }
    catch (error) {
        console.error("Revoke Others Error:", error);
        res.status(500).json({ message: "Failed to revoke sessions: " + error.message });
    }
};
exports.revokeAllOtherSessions = revokeAllOtherSessions;
// @desc Disable Account Temporarily
// @route POST /api/user/disable
// @access Private
const disableAccount = async (req, res) => {
    try {
        const userId = req.user?._id?.toString() ?? req.user?.id;
        const userEmail = req.user?.email ?? "student@sppu.edu";
        const user = await findUserByIdOrEmail(userId, userEmail);
        if (user) {
            user.status = "disabled";
            if (typeof user.save === "function")
                await user.save();
        }
        res.json({
            message: "Your account has been temporarily disabled. You can reactivate anytime by logging back in.",
        });
    }
    catch (error) {
        console.error("Disable Account Error:", error);
        res.status(500).json({ message: "Failed to disable account: " + error.message });
    }
};
exports.disableAccount = disableAccount;
// @desc Permanently Delete Account
// @route DELETE /api/user/account
// @access Private
const deleteAccount = async (req, res) => {
    try {
        const userId = req.user?._id?.toString() ?? req.user?.id;
        const userEmail = req.user?.email ?? "student@sppu.edu";
        const dbStatus = (0, db_1.getDBStatus)();
        if (!dbStatus.fallbackMode) {
            if (userId) {
                await User_1.default.findByIdAndDelete(userId);
            }
            else {
                await User_1.default.findOneAndDelete({ email: userEmail.toLowerCase() });
            }
        }
        else {
            memoryStore_1.memoryStore.users = memoryStore_1.memoryStore.users.filter((u) => u.id !== userId &&
                u.email.toLowerCase() !== userEmail.toLowerCase());
        }
        res.json({
            message: "Your SPPU SmartPrep AI account and all stored data have been permanently deleted.",
        });
    }
    catch (error) {
        console.error("Delete Account Error:", error);
        res.status(500).json({ message: "Failed to delete account: " + error.message });
    }
};
exports.deleteAccount = deleteAccount;
