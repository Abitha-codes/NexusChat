// ============================================================
// components/chat/ChatSearch.jsx
// ============================================================
import React, { useRef, useEffect } from "react";
import styles from "./ChatSearch.module.css";
import { FiSearch, FiX } from "react-icons/fi";

const ChatSearch = ({ query, onChange, onClose }) => {
  const inputRef = useRef(null);

  // Auto-focus when it appears
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  return (
    <div className={styles.bar}>
      <FiSearch className={styles.icon} />
      <input
        ref={inputRef}
        type="text"
        placeholder="Search messages..."
        value={query}
        onChange={(e) => onChange(e.target.value)}
        className={styles.input}
      />
      {query && (
        <button className={styles.clear} onClick={() => onChange("")}>
          <FiX />
        </button>
      )}
      <button className={styles.close} onClick={onClose}>
        Close
      </button>
    </div>
  );
};

export default ChatSearch;
