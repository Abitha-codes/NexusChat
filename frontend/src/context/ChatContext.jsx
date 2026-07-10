// ============================================================
// context/ChatContext.jsx
// ============================================================
import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import api from "../services/api";
import { useAuth } from "./AuthContext";

const ChatContext = createContext(null);

export const ChatProvider = ({ children }) => {
  const { user } = useAuth();

  const [conversations,        setConversations]        = useState([]);
  const [activeConversation,   setActiveConversation]   = useState(null);
  const [messages,             setMessages]             = useState([]);
  const [loadingConversations, setLoadingConversations] = useState(false);
  const [loadingMessages,      setLoadingMessages]      = useState(false);
  const [onlineMap,            setOnlineMap]            = useState({});

  const activeConvRef = useRef(null);
  useEffect(() => { activeConvRef.current = activeConversation; }, [activeConversation]);

  useEffect(() => { if (user) fetchConversations(); }, [user]);

  const fetchConversations = async () => {
    setLoadingConversations(true);
    try {
      const { data } = await api.get("/conversations");
      setConversations(data);
    } catch (err) {
      console.error("fetchConversations:", err);
    } finally {
      setLoadingConversations(false);
    }
  };

  const openChat = async (otherUser) => {
    try {
      const { data } = await api.post("/conversations", { receiverId: otherUser._id });
      setActiveConversation(data);
      setConversations((prev) => {
        const exists = prev.find((c) => c._id === data._id);
        return exists ? prev : [data, ...prev];
      });
      await fetchMessages(data._id);
    } catch (err) {
      console.error("openChat:", err);
    }
  };

  const fetchMessages = async (conversationId) => {
    setLoadingMessages(true);
    try {
      const { data } = await api.get(`/messages/${conversationId}`);
      setMessages(data);
      // Do NOT call markAsSeen here — ChatWindow does it after render
    } catch (err) {
      console.error("fetchMessages:", err);
    } finally {
      setLoadingMessages(false);
    }
  };

  // Add incoming or outgoing message; only append to messages list
  // if it belongs to the currently open conversation.
  const addMessage = useCallback((message) => {
    if (activeConvRef.current?._id === message.conversationId) {
      setMessages((prev) => {
        if (prev.find((m) => m._id === message._id)) return prev;
        return [...prev, message];
      });
    }
    setConversations((prev) => {
      const exists = prev.find((c) => c._id === message.conversationId);
      let updated = exists
        ? prev.map((c) =>
            c._id === message.conversationId
              ? { ...c, lastMessage: message, updatedAt: message.createdAt }
              : c
          )
        : prev;
      return [...updated].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    });
  }, []);

  // ── Delete for me: remove from local message list ─────────
  const applyDeleteForMe = useCallback((messageIds) => {
    setMessages((prev) => prev.filter((m) => !messageIds.includes(m._id)));
  }, []);

  // ── Delete for everyone: tombstone messages ───────────────
  // isSender = true when the person who deleted is the current user
  const applyDeleteForEveryone = useCallback(
    (messageIds, conversationId, updatedLastMessage, isSender) => {
      setMessages((prev) =>
        prev.map((m) => {
          if (!messageIds.map(String).includes(String(m._id))) return m;
          return {
            ...m,
            deletedForEveryone: true,
            text:     isSender ? "You deleted this message." : "This message was deleted.",
            fileUrl:  "",
            fileName: "",
            fileSize: 0,
          };
        })
      );
      // Update sidebar last message
      setConversations((prev) =>
        prev.map((c) => {
          if (String(c._id) !== String(conversationId)) return c;
          return {
            ...c,
            lastMessage: updatedLastMessage || c.lastMessage,
          };
        })
      );
    },
    []
  );

  const clearUnread = useCallback((conversationId) => {
    setConversations((prev) =>
      prev.map((c) => (c._id === conversationId ? { ...c, unreadCount: 0 } : c))
    );
  }, []);

  const incrementUnread = useCallback((conversationId) => {
    setConversations((prev) =>
      prev.map((c) =>
        c._id === conversationId
          ? { ...c, unreadCount: (c.unreadCount || 0) + 1 }
          : c
      )
    );
  }, []);

  // Mark all outgoing messages in a conversation as seen (blue tick)
  const markConversationSeen = useCallback((conversationId) => {
    setMessages((prev) =>
      prev.map((m) =>
        String(m.conversationId) === String(conversationId) ? { ...m, seen: true } : m
      )
    );
  }, []);

  const setUserOnline  = useCallback((userId) =>
    setOnlineMap((p) => ({ ...p, [userId]: true })), []);
  const setUserOffline = useCallback((userId) =>
    setOnlineMap((p) => ({ ...p, [userId]: false })), []);
  const seedOnlineList = useCallback((ids) => {
    setOnlineMap((p) => {
      const n = { ...p };
      ids.forEach((id) => { n[id] = true; });
      return n;
    });
  }, []);

  return (
    <ChatContext.Provider value={{
      conversations, setConversations,
      activeConversation, setActiveConversation,
      messages, setMessages,
      loadingConversations, loadingMessages,
      onlineMap,
      openChat, fetchConversations, fetchMessages,
      addMessage, clearUnread, incrementUnread,
      markConversationSeen,
      applyDeleteForMe, applyDeleteForEveryone,
      setUserOnline, setUserOffline, seedOnlineList,
    }}>
      {children}
    </ChatContext.Provider>
  );
};

export const useChat = () => useContext(ChatContext);
