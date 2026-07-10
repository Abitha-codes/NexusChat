// ============================================================
// models/Conversation.model.js — Conversation Schema
// ============================================================
const mongoose = require("mongoose");

const conversationSchema = new mongoose.Schema(
  {
    // Array of exactly 2 user IDs for one-to-one chat
    members: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
    ],
    // Reference to the last message for preview in sidebar
    lastMessage: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Message",
      default: null,
    },
  },
  { timestamps: true }
);

// Index for fast member lookups
conversationSchema.index({ members: 1 });

module.exports = mongoose.model("Conversation", conversationSchema);
