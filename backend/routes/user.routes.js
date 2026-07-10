// ============================================================
// routes/user.routes.js
// ============================================================
const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/auth.middleware");
const { getAllUsers, searchUsers, getUserById } = require("../controllers/user.controller");

// Get all users in the app (for People panel)
router.get("/all", protect, getAllUsers);

// Search users by name/email (returns all if no query)
router.get("/search", protect, searchUsers);

// Get single user by ID
router.get("/:id", protect, getUserById);

module.exports = router;
