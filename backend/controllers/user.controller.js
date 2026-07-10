// ============================================================
// controllers/user.controller.js — Search & Get Users
// ============================================================
const User = require("../models/User.model");

// ── Get ALL Users (except current user) ──────────────────────
// Used to browse everyone registered in the app
const getAllUsers = async (req, res) => {
  try {
    const users = await User.find({ _id: { $ne: req.user._id } })
      .select("-password")
      .sort({ isOnline: -1, name: 1 }); // Online users first, then alphabetical
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

// ── Search Users by name or email ────────────────────────────
const searchUsers = async (req, res) => {
  try {
    const { query } = req.query;

    // If no query, return ALL users (so search box focus shows everyone)
    if (!query || query.trim() === "") {
      const users = await User.find({ _id: { $ne: req.user._id } })
        .select("-password")
        .sort({ isOnline: -1, name: 1 })
        .limit(50);
      return res.json(users);
    }

    // Search by name or email, exclude current user
    const users = await User.find({
      _id: { $ne: req.user._id },
      $or: [
        { name: { $regex: query, $options: "i" } },
        { email: { $regex: query, $options: "i" } },
      ],
    }).select("-password").limit(20);

    res.json(users);
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

// ── Get User By ID ────────────────────────────────────────────
const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

module.exports = { getAllUsers, searchUsers, getUserById };
