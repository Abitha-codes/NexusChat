// ============================================================
// routes/message.routes.js
// ============================================================
const express  = require("express");
const router   = express.Router();
const { protect }     = require("../middleware/auth.middleware");
const { uploadMedia } = require("../config/cloudinary");
const {
  sendMessage, getMessages, markAsSeen, deleteMessages,
} = require("../controllers/message.controller");

router.post(  "/",                      protect, uploadMedia.single("file"), sendMessage);
router.get(   "/:conversationId",       protect, getMessages);
router.put(   "/:conversationId/seen",  protect, markAsSeen);
router.post(  "/delete",                protect, deleteMessages);

module.exports = router;
