// ============================================================
// routes/auth.routes.js
// ============================================================
const express = require("express");
const router  = express.Router();
const { protect }       = require("../middleware/auth.middleware");
const { uploadProfile } = require("../config/cloudinary");
const {
  register, login, getMe, updateProfile, removeProfilePic,
  changePassword, deleteAccount,
} = require("../controllers/auth.controller");

router.post("/register",    uploadProfile.single("profilePic"), register);
router.post("/login",       login);
router.get ("/me",          protect, getMe);
router.put ("/profile",     protect, uploadProfile.single("profilePic"), updateProfile);
router.delete("/profile/picture", protect, removeProfilePic);   // ← new
router.put ("/change-password",   protect, changePassword);
router.delete("/delete-account",  protect, deleteAccount);

module.exports = router;
