// controllers/controlAdmin.js
import User from "../models/User.js";
import Billing from "../models/Billing.js";
import Profile from "../models/Profile.js";

// ALL USERS (search + filter + pagination)
export const fetchAllUsers = async (req, res) => {
  try {
    const { search = "", status = "", plan = "", page = 1, limit = 20 } = req.query;

    const query = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { phone: { $regex: search, $options: "i" } },
        { userUniqueId: { $regex: search, $options: "i" } },
      ];
    }

    if (status === "blocked") query.isBlocked = true;
    if (status === "active") query.isBlocked = false;

    if (plan === "premium") query.subscription = "premium";
    if (plan === "free") query.subscription = "free";

    const pageNum = Math.max(1, Number(page));
    const limitNum = Math.max(1, Number(limit));

    const [users, total] = await Promise.all([
      User.find(query)
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      User.countDocuments(query),
    ]);

    res.json({
      users,
      total,
      page: pageNum,
      pages: Math.max(1, Math.ceil(total / limitNum)),
    });
  } catch (err) {
    console.error("FETCH USERS ERROR:", err);
    res.status(500).json({ message: "Failed to load users" });
  }
};

// BLOCK
export const disableUser = async (req, res) => {
  try {
    const { reason = "" } = req.body;
    await User.findByIdAndUpdate(req.params.id, {
      isBlocked: true,
      blockReason: reason,
    });
    res.json({ message: "User blocked" });
  } catch (err) {
    console.error("BLOCK USER ERROR:", err);
    res.status(500).json({ message: "Failed to block user" });
  }
};

// UNBLOCK
export const enableUser = async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.params.id, {
      isBlocked: false,
      blockReason: "",
    });
    res.json({ message: "User unblocked" });
  } catch (err) {
    console.error("UNBLOCK USER ERROR:", err);
    res.status(500).json({ message: "Failed to unblock user" });
  }
};

// FORCE LOGOUT — bump tokenVersion so existing JWTs stop working
export const forceLogoutUser = async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.params.id, { $inc: { tokenVersion: 1 } });
    res.json({ message: "User signed out of all sessions" });
  } catch (err) {
    console.error("FORCE LOGOUT ERROR:", err);
    res.status(500).json({ message: "Failed to sign user out" });
  }
};

// DELETE ACCOUNT
export const removeUser = async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    await Profile.deleteOne({ userId: req.params.id });
    res.json({ message: "User deleted" });
  } catch (err) {
    console.error("DELETE USER ERROR:", err);
    res.status(500).json({ message: "Failed to delete user" });
  }
};

// USER DETAILS
export const fetchUserFull = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    const billing = await Billing.find({ account: user._id });

    res.json({
      ...user._doc,
      billing,
    });
  } catch (err) {
    console.error("FETCH USER ERROR:", err);
    res.status(500).json({ message: "Failed to load user" });
  }
};

// DASHBOARD
export const fetchDashboard = async (req, res) => {
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const [totalUsers, activePremium, todaySignups, revenueAgg, signupTrend] =
      await Promise.all([
        User.countDocuments(),
        User.countDocuments({ isPremium: true }),
        User.countDocuments({ createdAt: { $gte: startOfToday } }),
        Billing.aggregate([
          { $match: { status: "success" } },
          { $group: { _id: null, total: { $sum: "$amount" } } },
        ]),
        User.aggregate([
          { $match: { createdAt: { $gte: sevenDaysAgo } } },
          {
            $group: {
              _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
              count: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
        ]),
      ]);

    const premiumConversionRate =
      totalUsers > 0 ? Number(((activePremium / totalUsers) * 100).toFixed(1)) : 0;

    res.json({
      users: totalUsers,
      activePremium,
      todaySignups,
      revenue: revenueAgg[0]?.total || 0,
      premiumConversionRate,
      signupTrend,
    });
  } catch (err) {
    console.error("DASHBOARD ERROR:", err);
    res.status(500).json({ message: "Failed to load dashboard" });
  }
};
