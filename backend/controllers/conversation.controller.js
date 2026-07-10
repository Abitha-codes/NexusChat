// ============================================================
// controllers/conversation.controller.js
// ============================================================
const Conversation       = require("../models/Conversation.model");
const Message            = require("../models/Message.model");
const { decrypt }        = require("../utils/encryption");

// Helper: decrypt the lastMessage text inside a plain conversation object
const decryptLastMessage = (convObj) => {
  if (convObj.lastMessage && convObj.lastMessage.text) {
    convObj.lastMessage = {
      ...convObj.lastMessage,
      text: decrypt(convObj.lastMessage.text),
    };
  }
  return convObj;
};

// ── Get or Create Conversation ────────────────────────────────
const getOrCreateConversation = async (req, res) => {
  try {
    const { receiverId } = req.body;
    const senderId       = req.user._id;

    let conversation = await Conversation.findOne({
      members: { $all: [senderId, receiverId] },
    })
      .populate("members", "-password")
      .populate({ path: "lastMessage", populate: { path: "sender", select: "name" } });

    if (!conversation) {
      conversation = await Conversation.create({ members: [senderId, receiverId] });
      conversation = await Conversation.findById(conversation._id)
        .populate("members", "-password")
        .populate("lastMessage");
    }

    const obj = decryptLastMessage(conversation.toObject());
    res.json(obj);
  } catch (error) {
    console.error("Conversation error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// ── Get All Conversations for User ────────────────────────────
const getUserConversations = async (req, res) => {
  try {
    const userId = req.user._id;

    const conversations = await Conversation.find({ members: userId })
      .populate("members", "-password")
      .populate({ path: "lastMessage", populate: { path: "sender", select: "name" } })
      .sort({ updatedAt: -1 });

    const result = await Promise.all(
      conversations.map(async (conv) => {
        const unreadCount = await Message.countDocuments({
          conversationId: conv._id,
          receiver:       userId,
          seen:           false,
        });
        const obj = conv.toObject();
        obj.unreadCount = unreadCount;
        return decryptLastMessage(obj);
      })
    );

    res.json(result);
  } catch (error) {
    console.error("Get conversations error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// ── Clear Chat (delete all messages in a conversation) ────────
const clearChat = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId             = req.user._id;

    // Verify the user is a member of this conversation
    const conv = await Conversation.findOne({
      _id:     conversationId,
      members: userId,
    });
    if (!conv) return res.status(403).json({ message: "Not authorised" });

    // Delete all messages
    await Message.deleteMany({ conversationId });

    // Clear lastMessage reference
    await Conversation.findByIdAndUpdate(conversationId, {
      lastMessage: null,
      updatedAt:   new Date(),
    });

    res.json({ message: "Chat cleared" });
  } catch (error) {
    console.error("Clear chat error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

module.exports = { getOrCreateConversation, getUserConversations, clearChat };
