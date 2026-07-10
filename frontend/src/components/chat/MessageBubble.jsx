// ============================================================
// components/chat/MessageBubble.jsx
// Supports: selection (long-press mobile / click in selection mode)
// ============================================================
import React, { useState, useRef, useCallback } from "react";
import styles        from "./MessageBubble.module.css";
import VoiceMessage  from "./VoiceMessage";
import { FiCheck, FiDownload, FiFile } from "react-icons/fi";
import { BsCheckAll } from "react-icons/bs";

const highlightText = (text, query) => {
  if (!query || !text) return text;
  const rx = new RegExp(`(${query})`, "gi");
  return text.split(rx).map((p, i) =>
    rx.test(p) ? <mark key={i} className={styles.highlight}>{p}</mark> : p
  );
};

const fmtTime = (d) =>
  d ? new Date(d).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";

const fmtSize = (b) => {
  if (!b)        return "";
  if (b < 1024)  return `${b} B`;
  if (b < 1e6)   return `${(b/1024).toFixed(1)} KB`;
  return `${(b/1e6).toFixed(1)} MB`;
};

// Map MIME-like extensions to a readable label
const fileTypeLabel = (name = "") => {
  const ext = name.split(".").pop().toLowerCase();
  const map = { pdf:"PDF", doc:"Word", docx:"Word", xls:"Excel", xlsx:"Excel",
                ppt:"PowerPoint", pptx:"PowerPoint", txt:"Text", zip:"ZIP",
                rar:"RAR", mp4:"Video", webm:"Video", mp3:"Audio" };
  return map[ext] || ext.toUpperCase();
};

const MessageBubble = ({
  message, isOwn, searchQuery,
  isSelected, selectionMode, onSelect,
}) => {
  const [imgOpen, setImgOpen] = useState(false);
  const longPressTimer = useRef(null);

  const { _id, messageType, text, fileUrl, fileName, fileSize,
          seen, delivered, createdAt, deletedForEveryone } = message;

  // ── Long-press for mobile selection ────────────────────────
  const handleTouchStart = () => {
    longPressTimer.current = setTimeout(() => onSelect?.(_id), 500);
  };
  const handleTouchEnd = () => clearTimeout(longPressTimer.current);

  // ── Click in selection mode ────────────────────────────────
  const handleClick = (e) => {
    if (selectionMode) {
      e.preventDefault();
      onSelect?.(_id);
    }
  };

  const ReadReceipt = () => {
    if (!isOwn) return null;
    if (seen)      return <BsCheckAll className={styles.seen} />;
    if (delivered) return <BsCheckAll className={styles.delivered} />;
    return <FiCheck className={styles.sent} />;
  };

  // Deleted tombstone
  if (deletedForEveryone) {
    return (
      <div className={`${styles.wrap} ${isOwn ? styles.own : styles.other}`}>
        <div className={`${styles.bubble} ${styles.tombstone} ${isOwn ? styles.bubbleOwn : styles.bubbleOther}`}>
          <span className={styles.tombstoneText}>{text}</span>
          <div className={styles.footer}>
            <span className={styles.time}>{fmtTime(createdAt)}</span>
            <ReadReceipt />
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div
        className={`${styles.wrap} ${isOwn ? styles.own : styles.other} ${isSelected ? styles.selected : ""}`}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        onClick={handleClick}
      >
        {/* Selection checkbox */}
        {selectionMode && (
          <div className={`${styles.checkbox} ${isOwn ? styles.checkboxOwn : styles.checkboxOther}`}>
            <div className={`${styles.checkInner} ${isSelected ? styles.checkInnerOn : ""}`}>
              {isSelected && <span className={styles.checkMark}>✓</span>}
            </div>
          </div>
        )}

        <div
          className={`${styles.bubble} ${isOwn ? styles.bubbleOwn : styles.bubbleOther}`}
          onContextMenu={(e) => { e.preventDefault(); onSelect?.(_id); }}
        >
          {/* Text */}
          {messageType === "text" && (
            <p className={styles.text}>{highlightText(text, searchQuery)}</p>
          )}

          {/* Image */}
          {messageType === "image" && (
            <div className={styles.imgWrap} onClick={!selectionMode ? () => setImgOpen(true) : undefined}>
              <img src={fileUrl} alt="img" className={styles.img} loading="lazy" />
              {text && <p className={styles.caption}>{highlightText(text, searchQuery)}</p>}
            </div>
          )}

          {/* Video */}
          {messageType === "video" && (
            <div className={styles.videoWrap}>
              <video src={fileUrl} controls={!selectionMode} className={styles.video} preload="metadata" />
              {text && <p className={styles.caption}>{text}</p>}
            </div>
          )}

          {/* Audio */}
          {messageType === "audio" && (
            <VoiceMessage fileUrl={fileUrl} isOwn={isOwn} />
          )}

          {/* File / Document */}
          {messageType === "file" && (
            <a
              href={fileUrl}
              download={fileName}
              target="_blank"
              rel="noreferrer"
              className={styles.fileCard}
              onClick={(e) => selectionMode && e.preventDefault()}
            >
              <div className={styles.fileIconWrap}>
                <FiFile className={styles.fileIcon} />
                <span className={styles.fileTypeTag}>{fileTypeLabel(fileName)}</span>
              </div>
              <div className={styles.fileMeta}>
                <span className={styles.fileName}>{fileName || "File"}</span>
                <span className={styles.fileSize}>{fmtSize(fileSize)}</span>
              </div>
              <FiDownload className={styles.downloadIcon} />
            </a>
          )}

          {/* Footer */}
          <div className={styles.footer}>
            <span className={styles.time}>{fmtTime(createdAt)}</span>
            <ReadReceipt />
          </div>
        </div>
      </div>

      {imgOpen && (
        <div className={styles.lightbox} onClick={() => setImgOpen(false)}>
          <img src={fileUrl} alt="full" className={styles.lightboxImg} />
        </div>
      )}
    </>
  );
};

export default MessageBubble;
