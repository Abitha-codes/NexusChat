// ============================================================
// components/chat/ChatWindow.jsx
// ============================================================
import React, { useState, useEffect, useRef, useCallback } from "react";
import { useAuth }       from "../../context/AuthContext";
import { useChat }       from "../../context/ChatContext";
import { useSocket }     from "../../context/SocketContext";
import Avatar            from "../common/Avatar";
import MessageBubble     from "./MessageBubble";
import MessageInput      from "./MessageInput";
import ChatSearch        from "./ChatSearch";
import api               from "../../services/api";
import { toast }         from "../common/Toast";
import styles            from "./ChatWindow.module.css";
import {
  FiSearch, FiMoreVertical, FiArrowLeft,
  FiTrash2, FiX, FiTrash,
} from "react-icons/fi";

const ChatWindow = ({ onBack }) => {
  const { user } = useAuth();
  const socket   = useSocket();
  const {
    activeConversation, messages, setMessages,
    loadingMessages, addMessage, clearUnread,
    markConversationSeen, onlineMap, setConversations,
    applyDeleteForMe, applyDeleteForEveryone,
  } = useChat();

  const [otherUser,        setOtherUser]        = useState(null);
  const [lastSeen,         setLastSeen]         = useState(null);
  const [typingUser,       setTypingUser]       = useState(null);
  const [voiceRecording,   setVoiceRecording]   = useState(false);
  const [showSearch,       setShowSearch]       = useState(false);
  const [searchQuery,      setSearchQuery]      = useState("");
  const [showMenu,         setShowMenu]         = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [clearing,         setClearing]         = useState(false);

  // ── Selection state ────────────────────────────────────────
  const [selectedIds,    setSelectedIds]    = useState([]);      // message _ids
  const [showDeleteModal,setShowDeleteModal] = useState(false);
  const [deleting,       setDeleting]       = useState(false);

  const messagesEndRef = useRef(null);
  const typingTimerRef = useRef(null);
  const voiceTimerRef  = useRef(null);
  const menuRef        = useRef(null);
  const seenSentRef    = useRef(false); // prevent double markAsSeen per open

  // ── Derive other user ──────────────────────────────────────
  useEffect(() => {
    if (!activeConversation || !user) return;
    const other = activeConversation.members?.find((m) => m._id !== user._id);
    setOtherUser(other);
    setLastSeen(other?.lastSeen);
    setTypingUser(null);
    setVoiceRecording(false);
    setSelectedIds([]);
    seenSentRef.current = false;
  }, [activeConversation, user]);

  // ── Auto scroll ────────────────────────────────────────────
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typingUser, voiceRecording]);

  // ── CORRECT seen logic: mark as seen ONLY when chat is open ─
  // Runs after messages load (loadingMessages goes false).
  useEffect(() => {
    if (
      !activeConversation?._id ||
      !socket ||
      !otherUser ||
      loadingMessages ||
      seenSentRef.current
    ) return;

    seenSentRef.current = true;

    // Call API to mark unread messages as seen in DB
    api.put(`/messages/${activeConversation._id}/seen`).catch(() => {});

    // Notify sender their messages were seen
    socket.emit("messageSeen", {
      senderId:       otherUser._id,
      conversationId: activeConversation._id,
    });

    clearUnread(activeConversation._id);
  }, [activeConversation?._id, loadingMessages, socket, otherUser]);

  // Also mark as seen whenever a new message arrives while THIS chat is open
  // (handled by ChatWindow being mounted = conversation is active)
  useEffect(() => {
    if (!socket || !otherUser || !activeConversation) return;
    const onReceive = (msg) => {
      if (String(msg.conversationId) !== String(activeConversation._id)) return;
      // We're looking at this conversation — mark seen immediately
      api.put(`/messages/${activeConversation._id}/seen`).catch(() => {});
      socket.emit("messageSeen", {
        senderId:       otherUser._id,
        conversationId: activeConversation._id,
      });
    };
    socket.on("receiveMessage", onReceive);
    return () => socket.off("receiveMessage", onReceive);
  }, [socket, otherUser, activeConversation]);

  // ── Socket: typing, voice, offline ────────────────────────
  useEffect(() => {
    if (!socket || !otherUser) return;

    const onTyping = ({ senderId }) => {
      if (String(senderId) !== String(otherUser._id)) return;
      setTypingUser(otherUser.name);
      setVoiceRecording(false);
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = setTimeout(() => setTypingUser(null), 3000);
    };
    const onStopTyping = ({ senderId }) => {
      if (String(senderId) !== String(otherUser._id)) return;
      clearTimeout(typingTimerRef.current);
      setTypingUser(null);
    };
    const onVoiceRec = ({ senderId }) => {
      if (String(senderId) !== String(otherUser._id)) return;
      setVoiceRecording(true); setTypingUser(null);
      clearTimeout(voiceTimerRef.current);
      voiceTimerRef.current = setTimeout(() => setVoiceRecording(false), 30000);
    };
    const onStopVoiceRec = ({ senderId }) => {
      if (String(senderId) !== String(otherUser._id)) return;
      clearTimeout(voiceTimerRef.current);
      setVoiceRecording(false);
    };
    const onUserOffline = ({ userId, lastSeen: ls }) => {
      if (String(userId) === String(otherUser._id)) setLastSeen(ls);
    };

    socket.on("typing",             onTyping);
    socket.on("stopTyping",         onStopTyping);
    socket.on("voiceRecording",     onVoiceRec);
    socket.on("stopVoiceRecording", onStopVoiceRec);
    socket.on("userOffline",        onUserOffline);

    return () => {
      socket.off("typing",             onTyping);
      socket.off("stopTyping",         onStopTyping);
      socket.off("voiceRecording",     onVoiceRec);
      socket.off("stopVoiceRecording", onStopVoiceRec);
      socket.off("userOffline",        onUserOffline);
      clearTimeout(typingTimerRef.current);
      clearTimeout(voiceTimerRef.current);
    };
  }, [socket, otherUser]);

  // Close menu on outside click
  useEffect(() => {
    const h = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setShowMenu(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  // ── Send message ───────────────────────────────────────────
  const handleSendMessage = useCallback(async (messageData) => {
    if (!activeConversation || !otherUser) return;
    try {
      const fd = new FormData();
      fd.append("conversationId", activeConversation._id);
      fd.append("receiverId",     otherUser._id);
      fd.append("messageType",    messageData.type || "text");
      if (messageData.text) fd.append("text", messageData.text);
      if (messageData.file) fd.append("file", messageData.file);

      const { data } = await api.post("/messages", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      addMessage(data);
      if (socket) socket.emit("sendMessage", { ...data, receiverId: otherUser._id });
    } catch {
      toast.error("Failed to send message");
    }
  }, [activeConversation, otherUser, socket, addMessage]);

  // ── Message selection ──────────────────────────────────────
  const toggleSelect = useCallback((id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }, []);

  const cancelSelection = () => setSelectedIds([]);

  // ── Delete selected messages ───────────────────────────────
  const handleDelete = async (deleteType) => {
    if (!selectedIds.length) return;
    setDeleting(true);
    try {
      const { data } = await api.post("/messages/delete", {
        messageIds: selectedIds,
        deleteType,
      });

      if (deleteType === "for_me") {
        applyDeleteForMe(data.messageIds);
        toast.success("Messages deleted for you");
      } else {
        // Apply locally for sender
        applyDeleteForEveryone(
          data.messageIds,
          data.conversationId,
          data.updatedLastMessage,
          true  // isSender
        );
        // Notify receiver via socket
        if (socket && otherUser) {
          socket.emit("deleteForEveryone", {
            receiverId:         otherUser._id,
            messageIds:         data.messageIds,
            conversationId:     data.conversationId,
            updatedLastMessage: data.updatedLastMessage,
          });
        }
        toast.success("Messages deleted for everyone");
      }
      setSelectedIds([]);
      setShowDeleteModal(false);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete");
    } finally {
      setDeleting(false);
    }
  };

  // ── Clear chat ─────────────────────────────────────────────
  const handleClearChat = async () => {
    setClearing(true);
    try {
      await api.delete(`/conversations/${activeConversation._id}/clear`);
      setMessages([]);
      setConversations((prev) =>
        prev.map((c) =>
          c._id === activeConversation._id
            ? { ...c, lastMessage: null, unreadCount: 0 }
            : c
        )
      );
      setShowClearConfirm(false);
      toast.success("Chat cleared");
    } catch {
      toast.error("Failed to clear chat");
    } finally {
      setClearing(false);
    }
  };

  // ── Helpers ────────────────────────────────────────────────
  const formatLastSeen = (date) => {
    if (!date) return "";
    const d = new Date(date), diff = Date.now() - d;
    if (diff < 60000)    return "Last seen just now";
    if (diff < 3600000)  return `Last seen ${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `Last seen today at ${d.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}`;
    return `Last seen ${d.toLocaleDateString([],{weekday:"long"})} at ${d.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}`;
  };

  const groupByDate = (msgs) => {
    const g = {};
    msgs.forEach((m) => {
      const k = new Date(m.createdAt).toDateString();
      if (!g[k]) g[k] = [];
      g[k].push(m);
    });
    return g;
  };

  const fmtDateLabel = (ds) => {
    const d = new Date(ds), t = new Date(), y = new Date(t);
    y.setDate(y.getDate() - 1);
    if (d.toDateString() === t.toDateString()) return "Today";
    if (d.toDateString() === y.toDateString()) return "Yesterday";
    return d.toLocaleDateString([],{weekday:"long",month:"long",day:"numeric"});
  };

  if (!activeConversation || !otherUser) return null;

  const isOnline     = onlineMap[otherUser._id] ?? otherUser.isOnline ?? false;
  const filteredMsgs = searchQuery
    ? messages.filter((m) => m.text?.toLowerCase().includes(searchQuery.toLowerCase()))
    : messages;
  const msgGroups    = groupByDate(filteredMsgs);
  const selectionMode = selectedIds.length > 0;

  // Check if ALL selected messages are from the current user
  const allSelectedOwn = selectedIds.every((id) => {
    const m = messages.find((x) => x._id === id);
    return m && (String(m.sender?._id || m.sender) === String(user._id));
  });

  return (
    <div className={styles.window}>
      {/* ── Header ──────────────────────────────────────────── */}
      <div className={styles.header}>
        {selectionMode ? (
          /* Selection toolbar */
          <div className={styles.selectionBar}>
            <button className={styles.cancelSelBtn} onClick={cancelSelection}><FiX /></button>
            <span className={styles.selCount}>{selectedIds.length} selected</span>
            <button
              className={styles.deleteSelBtn}
              onClick={() => setShowDeleteModal(true)}
            >
              <FiTrash2 /> Delete
            </button>
          </div>
        ) : (
          <>
            <button className={styles.backBtn} onClick={onBack}><FiArrowLeft /></button>
            <div className={styles.userInfo}>
              <Avatar user={{ ...otherUser, isOnline }} size={40} showOnline />
              <div className={styles.userText}>
                <span className={styles.userName}>{otherUser.name}</span>
                {voiceRecording ? (
                  <span className={styles.voiceStatus}>
                    <span className={styles.micPulse}>🎙</span> Recording voice...
                  </span>
                ) : (
                  <span className={`${styles.userStatus} ${isOnline && !typingUser ? styles.statusOnline : ""}`}>
                    {typingUser ? `${typingUser} is typing...` : isOnline ? "Online" : formatLastSeen(lastSeen)}
                  </span>
                )}
              </div>
            </div>
            <div className={styles.headerActions}>
              <button
                className={`${styles.actionBtn} ${showSearch ? styles.active : ""}`}
                onClick={() => { setShowSearch((p) => !p); setSearchQuery(""); }}
              ><FiSearch /></button>
              <div className={styles.menuWrap} ref={menuRef}>
                <button className={styles.actionBtn} onClick={() => setShowMenu((p) => !p)}>
                  <FiMoreVertical />
                </button>
                {showMenu && (
                  <div className={styles.dropdown}>
                    <button className={styles.dropdownDanger} onClick={() => { setShowMenu(false); setShowClearConfirm(true); }}>
                      Clear Chat
                    </button>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {showSearch && (
        <ChatSearch query={searchQuery} onChange={setSearchQuery}
          onClose={() => { setShowSearch(false); setSearchQuery(""); }} />
      )}

      {/* ── Messages body ────────────────────────────────────── */}
      <div className={styles.body}>
        {loadingMessages ? (
          <div className={styles.loadingWrap}>
            {Array(6).fill(0).map((_, i) => (
              <div key={i} className={`${styles.skeletonMsg} ${i%2===0?styles.skeletonLeft:styles.skeletonRight}`}>
                <div className={styles.skeletonBubble} style={{width:`${130+i*20}px`}} />
              </div>
            ))}
          </div>
        ) : filteredMsgs.length === 0 ? (
          <div className={styles.emptyChat}><span>No messages yet. Say hello! 👋</span></div>
        ) : (
          Object.entries(msgGroups).map(([date, msgs]) => (
            <div key={date}>
              <div className={styles.dateLabel}>{fmtDateLabel(date)}</div>
              {msgs.map((msg) => (
                <MessageBubble
                  key={msg._id}
                  message={msg}
                  isOwn={String(msg.sender?._id||msg.sender) === String(user._id)}
                  searchQuery={searchQuery}
                  isSelected={selectedIds.includes(msg._id)}
                  selectionMode={selectionMode}
                  onSelect={toggleSelect}
                />
              ))}
            </div>
          ))
        )}

        {typingUser && (
          <div className={styles.typingWrap}>
            <div className={styles.typingBubble}>
              <span className={styles.dot}/><span className={styles.dot}/><span className={styles.dot}/>
            </div>
          </div>
        )}

        {voiceRecording && !typingUser && (
          <div className={styles.typingWrap}>
            <div className={styles.voiceBubble}>
              <span className={styles.micAnim}>🎙</span>
              <span className={styles.voiceBars}>
                {Array(5).fill(0).map((_,i)=>(
                  <span key={i} className={styles.vBar} style={{animationDelay:`${i*0.12}s`}}/>
                ))}
              </span>
              <span className={styles.voiceLabel}>Recording voice...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <MessageInput onSend={handleSendMessage} conversationId={activeConversation._id} receiverId={otherUser._id} />

      {/* ── Delete options modal ──────────────────────────────── */}
      {showDeleteModal && (
        <div className={styles.confirmOverlay}>
          <div className={styles.confirmBox}>
            <h3 className={styles.confirmTitle}>
              Delete {selectedIds.length} message{selectedIds.length>1?"s":""}?
            </h3>
            <div className={styles.deleteBtnGroup}>
              <button
                className={styles.deleteForMeBtn}
                onClick={() => handleDelete("for_me")}
                disabled={deleting}
              >
                <FiTrash /> Delete for Me
              </button>
              {allSelectedOwn && (
                <button
                  className={styles.deleteForAllBtn}
                  onClick={() => handleDelete("for_everyone")}
                  disabled={deleting}
                >
                  <FiTrash2 /> Delete for Everyone
                </button>
              )}
              <button
                className={styles.confirmCancel}
                onClick={() => setShowDeleteModal(false)}
                disabled={deleting}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Clear chat confirm ────────────────────────────────── */}
      {showClearConfirm && (
        <div className={styles.confirmOverlay}>
          <div className={styles.confirmBox}>
            <h3 className={styles.confirmTitle}>Clear Chat</h3>
            <p className={styles.confirmText}>This will permanently delete all messages. Cannot be undone.</p>
            <div className={styles.confirmBtns}>
              <button className={styles.confirmDelete} onClick={handleClearChat} disabled={clearing}>
                {clearing ? "Clearing…" : "Yes, Clear Chat"}
              </button>
              <button className={styles.confirmCancel} onClick={() => setShowClearConfirm(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChatWindow;
