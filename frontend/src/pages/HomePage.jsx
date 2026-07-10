// ============================================================
// pages/HomePage.jsx
// Global socket listeners — single source of truth.
// ============================================================
import React, { useState, useEffect, useRef } from "react";
import { useChat }   from "../context/ChatContext";
import { useSocket } from "../context/SocketContext";
import { useAuth }   from "../context/AuthContext";
import Sidebar       from "../components/chat/Sidebar";
import ChatWindow    from "../components/chat/ChatWindow";
import EmptyChat     from "../components/chat/EmptyChat";
import styles        from "./HomePage.module.css";
import { toast }     from "../components/common/Toast";

const HomePage = () => {
  const { user }  = useAuth();
  const socket    = useSocket();
  const {
    activeConversation,
    addMessage,
    incrementUnread,
    markConversationSeen,
    setUserOnline,
    setUserOffline,
    seedOnlineList,
    applyDeleteForEveryone,
  } = useChat();

  const [mobileView, setMobileView] = useState("list");

  const activeConvIdRef = useRef(null);
  useEffect(() => {
    activeConvIdRef.current = activeConversation?._id ?? null;
  }, [activeConversation]);

  useEffect(() => {
    if (!socket || !user) return;

    // ── Receive message ───────────────────────────────────────
    // FIX: Do NOT call markAsSeen here.
    // Only increment unread. Seen is ONLY marked when the user
    // explicitly opens the conversation (in ChatWindow useEffect).
    const onReceiveMessage = (message) => {
      addMessage(message);
      const isCurrentConv = activeConvIdRef.current === message.conversationId;
      if (!isCurrentConv) {
        incrementUnread(message.conversationId);
        toast.info(`New message from ${message.sender?.name || "Someone"}`);
      }
      // If it IS the current conversation, ChatWindow handles markAsSeen
    };

    const onUserOnline        = ({ userId }) => setUserOnline(userId);
    const onUserOffline       = ({ userId }) => setUserOffline(userId);
    const onOnlineUsersList   = (ids)        => seedOnlineList(ids);
    const onMessageSeen       = ({ conversationId }) => markConversationSeen(conversationId);

    // ── Delete for everyone — update receiver's UI ─────────────
    const onMessagesDeletedForEveryone = ({ messageIds, conversationId, updatedLastMessage }) => {
      applyDeleteForEveryone(messageIds, conversationId, updatedLastMessage, false /* isOwn=false */);
    };

    socket.on("receiveMessage",             onReceiveMessage);
    socket.on("userOnline",                 onUserOnline);
    socket.on("userOffline",                onUserOffline);
    socket.on("onlineUsersList",            onOnlineUsersList);
    socket.on("messageSeen",                onMessageSeen);
    socket.on("messagesDeletedForEveryone", onMessagesDeletedForEveryone);

    return () => {
      socket.off("receiveMessage",             onReceiveMessage);
      socket.off("userOnline",                 onUserOnline);
      socket.off("userOffline",                onUserOffline);
      socket.off("onlineUsersList",            onOnlineUsersList);
      socket.off("messageSeen",                onMessageSeen);
      socket.off("messagesDeletedForEveryone", onMessagesDeletedForEveryone);
    };
  }, [socket, user]);

  return (
    <div className={styles.layout}>
      <div className={`${styles.sidebar} ${mobileView === "chat" ? styles.hideMobile : ""}`}>
        <Sidebar onOpenChat={() => setMobileView("chat")} />
      </div>
      <div className={`${styles.chatArea} ${mobileView === "list" ? styles.hideMobile : ""}`}>
        {activeConversation
          ? <ChatWindow onBack={() => setMobileView("list")} />
          : <EmptyChat />}
      </div>
    </div>
  );
};

export default HomePage;
