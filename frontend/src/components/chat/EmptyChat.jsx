// ============================================================
// components/chat/EmptyChat.jsx
// ============================================================
import React from "react";
import styles from "./EmptyChat.module.css";

const EmptyChat = () => {
  return (
    <div className={styles.wrap}>
      <div className={styles.content}>
        <div className={styles.icon}>✦</div>
        <h2 className={styles.title}>Welcome to Nexus</h2>
        <p className={styles.sub}>
          Search for a user on the left to start a conversation,
          or select an existing chat.
        </p>
        <div className={styles.features}>
          <div className={styles.feature}>
            <span>💬</span>
            <span>Real-time messaging</span>
          </div>
          <div className={styles.feature}>
            <span>📷</span>
            <span>Share images & videos</span>
          </div>
          <div className={styles.feature}>
            <span>🎤</span>
            <span>Voice messages</span>
          </div>
          <div className={styles.feature}>
            <span>📎</span>
            <span>File sharing</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmptyChat;
