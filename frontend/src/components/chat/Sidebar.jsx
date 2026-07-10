// ============================================================
// components/chat/Sidebar.jsx
// Reads onlineMap from ChatContext — no local socket listeners.
// ============================================================
import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth }     from "../../context/AuthContext";
import { useChat }     from "../../context/ChatContext";
import { useTheme }    from "../../context/ThemeContext";
import { useSocket }   from "../../context/SocketContext";
import Avatar          from "../common/Avatar";
import api             from "../../services/api";
import { toast }       from "../common/Toast";
import styles          from "./Sidebar.module.css";
import {
  FiSearch, FiSun, FiMoon, FiLogOut, FiUser,
  FiX, FiUsers, FiMessageSquare,
} from "react-icons/fi";

const Sidebar = ({ onOpenChat }) => {
  const navigate = useNavigate();
  const { user, logout }   = useAuth();
  const { theme, toggleTheme } = useTheme();
  const socket = useSocket();
  const {
    conversations, activeConversation, setActiveConversation,
    openChat, fetchMessages, clearUnread, loadingConversations,
    onlineMap,
  } = useChat();

  const [view,          setView]          = useState("chats");
  const [search,        setSearch]        = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searching,     setSearching]     = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [allUsers,      setAllUsers]      = useState([]);
  const [loadingUsers,  setLoadingUsers]  = useState(false);
  const [userCount,     setUserCount]     = useState(0);
  const debounceRef = useRef(null);

  // Fetch user count badge on mount
  useEffect(() => {
    api.get("/users/all")
      .then(({ data }) => setUserCount(data.length))
      .catch(() => {});
  }, []);

  // Load all users when People tab is opened
  useEffect(() => {
    if (view === "people" && allUsers.length === 0) fetchAllUsers();
  }, [view]);

  const fetchAllUsers = async () => {
    setLoadingUsers(true);
    try {
      const { data } = await api.get("/users/all");
      setAllUsers(data);
      setUserCount(data.length);
    } catch {
      toast.error("Failed to load users");
    } finally {
      setLoadingUsers(false);
    }
  };

  // Debounced search — returns all users when query is empty
  useEffect(() => {
    clearTimeout(debounceRef.current);
    if (!searchFocused && !search.trim()) { setSearchResults([]); return; }
    debounceRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        const { data } = await api.get(`/users/search?query=${search.trim()}`);
        setSearchResults(data);
      } catch { toast.error("Search failed"); }
      finally  { setSearching(false); }
    }, 300);
  }, [search, searchFocused]);

  const handleSearchFocus = async () => {
    setSearchFocused(true);
    if (searchResults.length === 0) {
      setSearching(true);
      try { const { data } = await api.get("/users/search?query="); setSearchResults(data); }
      catch {}
      finally { setSearching(false); }
    }
  };

  const handleSearchBlur  = () => setTimeout(() => setSearchFocused(false), 200);
  const handleClearSearch = () => { setSearch(""); setSearchResults([]); setSearchFocused(false); };

  const handleSelectUser = async (selectedUser) => {
    handleClearSearch();
    setView("chats");
    await openChat(selectedUser);
    onOpenChat?.();
  };

  const handleSelectConversation = async (conv) => {
    setActiveConversation(conv);
    clearUnread(conv._id);
    await fetchMessages(conv._id);
    onOpenChat?.();
  };

  const handleLogout = () => {
    if (socket) socket.disconnect();
    logout();
    navigate("/login");
    toast.success("Logged out successfully");
  };

  // ── Helpers ───────────────────────────────────────────────
  const getOtherMember  = (conv) => conv.members?.find((m) => m._id !== user?._id);
  const isOnline        = (userId) => onlineMap[userId] ?? false;

  const formatTime = (dateStr) => {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    const diff = Date.now() - date;
    if (diff < 86400000)  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    if (diff < 604800000) return date.toLocaleDateString([], { weekday: "short" });
    return date.toLocaleDateString([], { month: "short", day: "numeric" });
  };

  const getLastMessagePreview = (conv) => {
    const msg = conv.lastMessage;
    if (!msg) return "Start a conversation";
    if (msg.messageType === "image") return "📷 Image";
    if (msg.messageType === "video") return "🎬 Video";
    if (msg.messageType === "audio") return "🎤 Voice message";
    if (msg.messageType === "file")  return `📎 ${msg.fileName || "File"}`;
    return msg.text || "";
  };

  const filteredPeople = search.trim()
    ? allUsers.filter(
        (u) =>
          u.name.toLowerCase().includes(search.toLowerCase()) ||
          u.email.toLowerCase().includes(search.toLowerCase())
      )
    : allUsers;

  const showSearchDropdown = searchFocused && (searchResults.length > 0 || searching);

  return (
    <div className={styles.sidebar}>
      {/* Header */}
      <div className={styles.header}>
        <div className={styles.logo}>
          <span className={styles.logoIcon}>✦</span>
          <span className={styles.logoText}>Nexus</span>
        </div>
        <div className={styles.headerActions}>
          <button onClick={toggleTheme} className={styles.iconBtn} title="Toggle theme">
            {theme === "dark" ? <FiSun /> : <FiMoon />}
          </button>
          <button onClick={() => navigate("/profile")} className={styles.iconBtn} title="Profile">
            <FiUser />
          </button>
        </div>
      </div>

      {/* Search */}
      <div className={styles.searchWrap}>
        <div className={`${styles.searchBox} ${searchFocused ? styles.searchActive : ""}`}>
          <FiSearch className={styles.searchIcon} />
          <input
            type="text"
            placeholder="Search people by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onFocus={handleSearchFocus}
            onBlur={handleSearchBlur}
          />
          {search && (
            <button onClick={handleClearSearch} className={styles.clearBtn}><FiX /></button>
          )}
        </div>

        {showSearchDropdown && (
          <div className={styles.searchDropdown}>
            {searching ? (
              <div className={styles.searchingText}>
                <span className={styles.spinnerDot} /> Searching...
              </div>
            ) : searchResults.length === 0 ? (
              <div className={styles.noResults}>No users found</div>
            ) : (
              <>
                <div className={styles.dropdownLabel}>
                  {search ? `Results for "${search}"` : `All people (${searchResults.length})`}
                </div>
                {searchResults.map((u) => (
                  <button
                    key={u._id}
                    className={styles.searchItem}
                    onMouseDown={() => handleSelectUser(u)}
                  >
                    <Avatar user={{ ...u, isOnline: isOnline(u._id) }} size={38} showOnline />
                    <div className={styles.itemMeta}>
                      <span className={styles.itemName}>{u.name}</span>
                      <span className={styles.itemSub}>
                        {isOnline(u._id) ? "🟢 Online" : u.email}
                      </span>
                    </div>
                    <span className={styles.startChat}>Chat →</span>
                  </button>
                ))}
              </>
            )}
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className={styles.tabs}>
        <button
          className={`${styles.tab} ${view === "chats" ? styles.tabActive : ""}`}
          onClick={() => setView("chats")}
        >
          <FiMessageSquare />
          <span>Chats</span>
          {conversations.length > 0 && (
            <span className={styles.tabBadge}>{conversations.length}</span>
          )}
        </button>
        <button
          className={`${styles.tab} ${view === "people" ? styles.tabActive : ""}`}
          onClick={() => setView("people")}
        >
          <FiUsers />
          <span>People</span>
          {userCount > 0 && <span className={styles.tabBadge}>{userCount}</span>}
        </button>
      </div>

      {/* ── CHATS VIEW ──────────────────────────────────────── */}
      {view === "chats" && (
        <div className={styles.listWrap}>
          {loadingConversations ? (
            Array(4).fill(0).map((_, i) => (
              <div key={i} className={styles.skeleton}>
                <div className={styles.skeletonAv} />
                <div className={styles.skeletonLines}>
                  <div className={styles.skeletonLine} style={{ width: "60%" }} />
                  <div className={styles.skeletonLine} style={{ width: "80%" }} />
                </div>
              </div>
            ))
          ) : conversations.length === 0 ? (
            <div className={styles.emptyState}>
              <FiMessageSquare className={styles.emptyIcon} />
              <p className={styles.emptyTitle}>No chats yet</p>
              <p className={styles.emptySub}>Go to <strong>People</strong> to find someone to chat with.</p>
              <button className={styles.goToPeopleBtn} onClick={() => setView("people")}>
                <FiUsers /> Browse People
              </button>
            </div>
          ) : (
            conversations.map((conv) => {
              const other    = getOtherMember(conv);
              if (!other) return null;
              const isActive = activeConversation?._id === conv._id;
              const online   = isOnline(other._id);
              return (
                <button
                  key={conv._id}
                  className={`${styles.convItem} ${isActive ? styles.convActive : ""}`}
                  onClick={() => handleSelectConversation(conv)}
                >
                  <Avatar user={{ ...other, isOnline: online }} size={44} showOnline />
                  <div className={styles.convMeta}>
                    <div className={styles.convTop}>
                      <span className={styles.convName}>{other.name}</span>
                      <span className={styles.convTime}>
                        {formatTime(conv.lastMessage?.createdAt || conv.updatedAt)}
                      </span>
                    </div>
                    <div className={styles.convBottom}>
                      <span className={styles.convPreview}>{getLastMessagePreview(conv)}</span>
                      {conv.unreadCount > 0 && (
                        <span className={styles.badge}>{conv.unreadCount}</span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      )}

      {/* ── PEOPLE VIEW ─────────────────────────────────────── */}
      {view === "people" && (
        <div className={styles.listWrap}>
          <div className={styles.peopleHeader}>
            <span className={styles.peopleCount}>
              {filteredPeople.length} {filteredPeople.length === 1 ? "person" : "people"} in Nexus
            </span>
            <button className={styles.refreshBtn} onClick={fetchAllUsers}>↻ Refresh</button>
          </div>

          {loadingUsers ? (
            Array(5).fill(0).map((_, i) => (
              <div key={i} className={styles.skeleton}>
                <div className={styles.skeletonAv} />
                <div className={styles.skeletonLines}>
                  <div className={styles.skeletonLine} style={{ width: "55%" }} />
                  <div className={styles.skeletonLine} style={{ width: "75%" }} />
                </div>
              </div>
            ))
          ) : filteredPeople.length === 0 ? (
            <div className={styles.emptyState}>
              <FiUsers className={styles.emptyIcon} />
              <p className={styles.emptyTitle}>{search ? "No results found" : "No other users yet"}</p>
              <p className={styles.emptySub}>
                {search ? `No one matched "${search}".` : "Share the app to invite friends!"}
              </p>
            </div>
          ) : (
            filteredPeople.map((u) => {
              const online     = isOnline(u._id);
              const existsConv = conversations.find((c) => getOtherMember(c)?._id === u._id);
              return (
                <button key={u._id} className={styles.personItem} onClick={() => handleSelectUser(u)}>
                  <Avatar user={{ ...u, isOnline: online }} size={44} showOnline />
                  <div className={styles.convMeta}>
                    <div className={styles.convTop}>
                      <span className={styles.convName}>{u.name}</span>
                      <span className={`${styles.onlineLabel} ${online ? styles.onlineLabelGreen : ""}`}>
                        {online ? "Online" : "Offline"}
                      </span>
                    </div>
                    <div className={styles.convBottom}>
                      <span className={styles.convPreview}>{u.email}</span>
                      {existsConv && <span className={styles.existingTag}>✓ Chat</span>}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      )}

      {/* Footer */}
      <div className={styles.footer}>
        <button className={styles.userCard} onClick={() => navigate("/profile")}>
          <Avatar user={user} size={36} />
          <div className={styles.userInfo}>
            <span className={styles.userName}>{user?.name}</span>
            <span className={styles.userStatus}>● Active</span>
          </div>
        </button>
        <button onClick={handleLogout} className={styles.logoutBtn} title="Logout">
          <FiLogOut />
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
