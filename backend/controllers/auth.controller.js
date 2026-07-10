// ============================================================
// controllers/auth.controller.js
// ============================================================
const jwt          = require("jsonwebtoken");
const User         = require("../models/User.model");
const Conversation = require("../models/Conversation.model");
const Message      = require("../models/Message.model");
const { cloudinary } = require("../config/cloudinary");

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "30d" });

// ── Register ──────────────────────────────────────────────────
const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser)
      return res.status(400).json({ message: "Email already registered" });

    let profilePic = "";
    if (req.file) profilePic = req.file.path;

    const user  = await User.create({ name, email, password, profilePic });
    const token = generateToken(user._id);

    res.status(201).json({
      _id: user._id, name: user.name, email: user.email,
      profilePic: user.profilePic, isOnline: user.isOnline,
      lastSeen: user.lastSeen, token,
    });
  } catch (error) {
    console.error("Register error:", error);
    res.status(500).json({ message: error.message || "Server error" });
  }
};

// ── Login ─────────────────────────────────────────────────────
const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select("+password");
    if (!user) return res.status(401).json({ message: "Invalid email or password" });

    const isMatch = await user.comparePassword(password);
    if (!isMatch) return res.status(401).json({ message: "Invalid email or password" });

    const token = generateToken(user._id);
    res.json({
      _id: user._id, name: user.name, email: user.email,
      profilePic: user.profilePic, isOnline: user.isOnline,
      lastSeen: user.lastSeen, token,
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// ── Get Current User ──────────────────────────────────────────
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

// ── Update Profile ────────────────────────────────────────────
const updateProfile = async (req, res) => {
  try {
    const { name } = req.body;
    const updateData = {};

    if (name) updateData.name = name;

    if (req.file) {
      // Delete old pic from Cloudinary
      const existing = await User.findById(req.user._id);
      if (existing.profilePic) {
        const publicId = existing.profilePic.split("/").pop().split(".")[0];
        await cloudinary.uploader
          .destroy(`nexus-chat/profiles/${publicId}`)
          .catch(() => {});
      }
      updateData.profilePic = req.file.path;
    }

    const updatedUser = await User.findByIdAndUpdate(req.user._id, updateData, {
      new: true, runValidators: true,
    });

    res.json(updatedUser);
  } catch (error) {
    console.error("Update profile error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// ── Remove Profile Picture ────────────────────────────────────
const removeProfilePic = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    // Delete from Cloudinary if a URL is stored
    if (user.profilePic) {
      // Extract public_id: the part after the last "/" minus the extension
      const urlParts  = user.profilePic.split("/");
      const fileName  = urlParts.pop().split(".")[0]; // e.g. "abc123"
      // Cloudinary public_id includes the folder prefix
      const publicId  = `nexus-chat/profiles/${fileName}`;
      await cloudinary.uploader.destroy(publicId).catch(() => {});
    }

    // Clear profilePic in DB
    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { profilePic: "" },
      { new: true }
    );

    res.json(updatedUser);
  } catch (error) {
    console.error("Remove profile pic error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// ── Change Password ───────────────────────────────────────────
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select("+password");
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch)
      return res.status(400).json({ message: "Current password is incorrect" });

    user.password = newPassword;
    await user.save();
    res.json({ message: "Password updated successfully" });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

// ── Delete Account ────────────────────────────────────────────
const deleteAccount = async (req, res) => {
  try {
    const userId = req.user._id;

    const conversations  = await Conversation.find({ members: userId });
    const conversationIds = conversations.map((c) => c._id);

    await Message.deleteMany({ conversationId: { $in: conversationIds } });
    await Conversation.deleteMany({ members: userId });

    const user = await User.findById(userId);
    if (user.profilePic) {
      const publicId = `nexus-chat/profiles/${user.profilePic.split("/").pop().split(".")[0]}`;
      await cloudinary.uploader.destroy(publicId).catch(() => {});
    }

    await User.findByIdAndDelete(userId);
    res.json({ message: "Account deleted successfully" });
  } catch (error) {
    console.error("Delete account error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

module.exports = {
  register, login, getMe, updateProfile, removeProfilePic,
  changePassword, deleteAccount,
};
