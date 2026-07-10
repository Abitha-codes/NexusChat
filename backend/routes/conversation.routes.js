// ============================================================
// routes/conversation.routes.js
// ============================================================
const express = require("express");
const router  = express.Router();
const { protect } = require("../middleware/auth.middleware");
const {
  getOrCreateConversation,
  getUserConversations,
  clearChat,
} = require("../controllers/conversation.controller");

router.post("/",                        protect, getOrCreateConversation);
router.get("/",                         protect, getUserConversations);
router.delete("/:conversationId/clear", protect, clearChat);

module.exports = router;
