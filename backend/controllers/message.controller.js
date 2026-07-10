// ============================================================
// controllers/message.controller.js
// ============================================================
const Message      = require("../models/Message.model");
const Conversation = require("../models/Conversation.model");
const { encrypt, decrypt } = require("../utils/encryption");
const { cloudinary }       = require("../config/cloudinary");

// ── Helper: extract Cloudinary public_id from a URL ──────────
// Works for image/video/audio/raw resources.
const extractPublicId = (url, resourceType = "image") => {
  if (!url) return null;
  try {
    // URL pattern: .../nexus-chat/<folder>/<public_id>.<ext>
    const parts  = url.split("/");
    const file   = parts.pop();              // e.g. "abc123.pdf"
    const folder = parts.slice(-2).join("/"); // e.g. "nexus-chat/files"
    const name   = file.split(".")[0];       // strip extension
    return `${folder}/${name}`;
  } catch {
    return null;
  }
};

// ── Helper: decrypt & filter a message object for a given user ─
const prepareForUser = (msgObj, userId) => {
  const obj = { ...msgObj };

  // If deleted for everyone — tombstone, keep no content
  if (obj.deletedForEveryone) {
    const isSender = String(obj.sender?._id || obj.sender) === String(userId);
    obj.text        = isSender ? "You deleted this message." : "This message was deleted.";
    obj.fileUrl     = "";
    obj.fileName    = "";
    obj.fileSize    = 0;
    return obj;
  }

  // If this user deleted it "for me" — exclude from list
  if (obj.deletedFor?.some((id) => String(id) === String(userId))) {
    return null; // caller should filter nulls out
  }

  // Normal message — decrypt
  obj.text = decrypt(obj.text);
  return obj;
};

// ── Send Message ──────────────────────────────────────────────
const sendMessage = async (req, res) => {
  try {
    const { conversationId, receiverId, text, messageType } = req.body;
    const senderId = req.user._id;

    let fileUrl            = "";
    let fileName           = "";
    let fileSize           = 0;
    let cloudinaryPublicId = "";

    if (req.file) {
      fileUrl  = req.file.path;          // Cloudinary secure URL
      fileName = req.file.originalname;
      fileSize = req.file.size || 0;
      // Store public_id so we can destroy later if needed
      cloudinaryPublicId = req.file.filename || req.file.public_id || "";
    }

    const encryptedText = text ? encrypt(text) : "";

    const message = await Message.create({
      conversationId,
      sender:      senderId,
      receiver:    receiverId,
      text:        encryptedText,
      messageType: messageType || "text",
      fileUrl,
      fileName,
      fileSize,
      cloudinaryPublicId,
      delivered:   true,
    });

    await Conversation.findByIdAndUpdate(conversationId, {
      lastMessage: message._id,
      updatedAt:   new Date(),
    });

    const populated = await Message.findById(message._id)
      .populate("sender", "name profilePic");

    const response = populated.toObject();
    response.text  = decrypt(response.text);

    res.status(201).json(response);
  } catch (error) {
    console.error("Send message error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// ── Get Messages ──────────────────────────────────────────────
const getMessages = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { page = 1, limit = 50 } = req.query;
    const userId = req.user._id;

    const messages = await Message.find({ conversationId })
      .populate("sender", "name profilePic")
      .sort({ createdAt: 1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const result = messages
      .map((msg) => prepareForUser(msg.toObject(), userId))
      .filter(Boolean); // remove "deleted for me" messages

    res.json(result);
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

// ── Mark Messages as Seen ─────────────────────────────────────
// Called ONLY when the recipient actively opens a conversation.
const markAsSeen = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user._id;

    await Message.updateMany(
      { conversationId, receiver: userId, seen: false, deletedForEveryone: false },
      { seen: true }
    );

    res.json({ message: "Messages marked as seen" });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

// ── Delete Messages ───────────────────────────────────────────
const deleteMessages = async (req, res) => {
  try {
    const { messageIds, deleteType } = req.body; // deleteType: "for_me" | "for_everyone"
    const userId = req.user._id;

    if (!messageIds?.length) {
      return res.status(400).json({ message: "No messages specified" });
    }

    const messages = await Message.find({ _id: { $in: messageIds } });

    if (deleteType === "for_me") {
      // Mark each message as deleted for this user only
      await Message.updateMany(
        { _id: { $in: messageIds } },
        { $addToSet: { deletedFor: userId } }
      );
      return res.json({ deleteType: "for_me", messageIds });
    }

    if (deleteType === "for_everyone") {
      // Only allow deleting own messages
      const ownIds = messages
        .filter((m) => String(m.sender) === String(userId))
        .map((m) => m._id);

      if (!ownIds.length) {
        return res.status(403).json({ message: "Can only delete your own messages for everyone" });
      }

      // Delete media from Cloudinary for messages that have it
      for (const msg of messages) {
        if (msg.fileUrl && msg.cloudinaryPublicId) {
          let resType = "image";
          if (msg.messageType === "video")  resType = "video";
          if (msg.messageType === "audio")  resType = "video";
          if (msg.messageType === "file")   resType = "raw";
          await cloudinary.uploader
            .destroy(msg.cloudinaryPublicId, { resource_type: resType })
            .catch(() => {}); // don't fail if already gone
        }
      }

      // Tombstone the messages
      await Message.updateMany(
        { _id: { $in: ownIds } },
        {
          deletedForEveryone: true,
          text:    "",
          fileUrl: "",
          fileName: "",
          fileSize: 0,
          cloudinaryPublicId: "",
        }
      );

      // Update conversation lastMessage if one of the deleted was latest
      const conv = await Conversation.findOne({ _id: messages[0]?.conversationId })
        .populate({ path: "lastMessage" });

      let updatedLastMessage = null;
      if (conv && ownIds.some((id) => String(id) === String(conv.lastMessage?._id))) {
        // Find the new latest non-deleted message
        const newLast = await Message.findOne({
          conversationId: conv._id,
          deletedForEveryone: false,
        }).sort({ createdAt: -1 });

        await Conversation.findByIdAndUpdate(conv._id, {
          lastMessage: newLast?._id || null,
        });
        updatedLastMessage = newLast ? newLast.toObject() : null;
        if (updatedLastMessage) {
          updatedLastMessage.text = decrypt(updatedLastMessage.text);
        }
      }

      return res.json({
        deleteType:          "for_everyone",
        messageIds:          ownIds,
        conversationId:      messages[0]?.conversationId,
        updatedLastMessage,
      });
    }

    return res.status(400).json({ message: "Invalid deleteType" });
  } catch (error) {
    console.error("Delete messages error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

module.exports = { sendMessage, getMessages, markAsSeen, deleteMessages };
