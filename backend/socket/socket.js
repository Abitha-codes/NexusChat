// ============================================================
// socket/socket.js
// ============================================================
const User = require("../models/User.model");

const onlineUsers = new Map(); // userId → socketId

const initSocket = (io) => {
  io.on("connection", (socket) => {

    socket.on("join", async (userId) => {
      if (!userId) return;
      const old = onlineUsers.get(userId);
      if (old && old !== socket.id) {
        const oldSock = io.sockets.sockets.get(old);
        if (oldSock) oldSock.disconnect(true);
      }
      onlineUsers.set(userId, socket.id);
      socket.userId = userId;
      await User.findByIdAndUpdate(userId, { isOnline: true });
      io.emit("userOnline", { userId });
      socket.emit("onlineUsersList", Array.from(onlineUsers.keys()));
    });

    socket.on("sendMessage", (messageData) => {
      const receiverId = messageData.receiverId || messageData.receiver;
      const sid        = onlineUsers.get(String(receiverId));
      if (sid) {
        io.to(sid).emit("receiveMessage", messageData);
        const senderSid = onlineUsers.get(String(messageData.sender?._id || messageData.sender));
        if (senderSid) {
          io.to(senderSid).emit("messageDelivered", {
            messageId:      messageData._id,
            conversationId: messageData.conversationId,
          });
        }
      }
    });

    // ── Delete for everyone — push tombstone to receiver ─────
    socket.on("deleteForEveryone", ({ receiverId, messageIds, conversationId, updatedLastMessage }) => {
      const sid = onlineUsers.get(String(receiverId));
      if (sid) {
        io.to(sid).emit("messagesDeletedForEveryone", {
          messageIds,
          conversationId,
          updatedLastMessage,
        });
      }
    });

    socket.on("typing", ({ receiverId, senderId, senderName }) => {
      const sid = onlineUsers.get(String(receiverId));
      if (sid) io.to(sid).emit("typing", { senderId, senderName });
    });

    socket.on("stopTyping", ({ receiverId, senderId }) => {
      const sid = onlineUsers.get(String(receiverId));
      if (sid) io.to(sid).emit("stopTyping", { senderId });
    });

    socket.on("voiceRecording", ({ receiverId, senderId, senderName }) => {
      const sid = onlineUsers.get(String(receiverId));
      if (sid) io.to(sid).emit("voiceRecording", { senderId, senderName });
    });

    socket.on("stopVoiceRecording", ({ receiverId, senderId }) => {
      const sid = onlineUsers.get(String(receiverId));
      if (sid) io.to(sid).emit("stopVoiceRecording", { senderId });
    });

    // ── messageSeen: receiver opened the chat ────────────────
    // ONLY emitted by the client when the user actually opens a conversation.
    socket.on("messageSeen", ({ senderId, conversationId }) => {
      const sid = onlineUsers.get(String(senderId));
      if (sid) io.to(sid).emit("messageSeen", { conversationId });
    });

    socket.on("disconnect", async () => {
      const userId = socket.userId;
      if (!userId) return;
      if (onlineUsers.get(userId) === socket.id) {
        onlineUsers.delete(userId);
        const lastSeen = new Date();
        await User.findByIdAndUpdate(userId, { isOnline: false, lastSeen });
        io.emit("userOffline", { userId, lastSeen });
      }
    });
  });
};

module.exports = initSocket;
