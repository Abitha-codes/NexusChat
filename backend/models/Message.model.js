// ============================================================
// models/Message.model.js
// ============================================================
const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    conversationId: { type: mongoose.Schema.Types.ObjectId, ref: "Conversation", required: true },
    sender:         { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    receiver:       { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    messageType:    { type: String, enum: ["text","image","video","audio","file"], default: "text" },
    text:           { type: String, default: "", trim: true },
    fileUrl:        { type: String, default: "" },
    fileName:       { type: String, default: "" },
    fileSize:       { type: Number, default: 0 },
    delivered:      { type: Boolean, default: false },
    // seen is now ONLY set true when receiver actively opens the conversation
    seen:           { type: Boolean, default: false },

    // ── Deletion fields ───────────────────────────────────────
    // "deleted_for_everyone": replace content with tombstone for both sides
    deletedForEveryone: { type: Boolean, default: false },
    // IDs of users who have deleted this message "for me only"
    deletedFor: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    // Cloudinary public_id so we can destroy media on delete-for-everyone
    cloudinaryPublicId: { type: String, default: "" },
  },
  { timestamps: true }
);

messageSchema.index({ conversationId: 1, createdAt: 1 });

module.exports = mongoose.model("Message", messageSchema);
