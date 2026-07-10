// ============================================================
// components/chat/MessageInput.jsx
// ============================================================
import React, { useState, useRef, useEffect } from "react";
import EmojiPicker from "emoji-picker-react";
import { useSocket } from "../../context/SocketContext";
import { useAuth }   from "../../context/AuthContext";
import styles from "./MessageInput.module.css";
import {
  FiSmile, FiPaperclip, FiSend, FiMic, FiX,
  FiImage, FiFile, FiVideo, FiStopCircle,
} from "react-icons/fi";

const fmt = (s) =>
  `${Math.floor(s / 60).toString().padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;

const MessageInput = ({ onSend, conversationId, receiverId }) => {
  const { user }  = useAuth();
  const socket    = useSocket();

  const [text,          setText]          = useState("");
  const [showEmoji,     setShowEmoji]     = useState(false);
  const [showAttach,    setShowAttach]    = useState(false);
  const [filePreview,   setFilePreview]   = useState(null);
  const [recording,     setRecording]     = useState(false);
  const [audioBlob,     setAudioBlob]     = useState(null);
  const [audioUrl,      setAudioUrl]      = useState(null);
  const [recordingTime, setRecordingTime] = useState(0);

  const textareaRef      = useRef(null);
  const imageInputRef    = useRef(null);
  const videoInputRef    = useRef(null);
  const fileInputRef     = useRef(null);
  const mediaRecorderRef = useRef(null);
  const timerRef         = useRef(null);
  const typingTimerRef   = useRef(null);

  // Auto-resize textarea
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = `${Math.min(ta.scrollHeight, 130)}px`;
  }, [text]);

  // Emit typing events
  const handleTyping = (e) => {
    setText(e.target.value);
    if (socket && receiverId) {
      socket.emit("typing", { receiverId, senderId: user._id, senderName: user.name });
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = setTimeout(() => {
        socket.emit("stopTyping", { receiverId, senderId: user._id });
      }, 1500);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const handleSend = async () => {
    if (audioBlob) {
      const file = new File([audioBlob], "voice-message.webm", { type: "audio/webm" });
      // Stop voice recording indicator before sending
      if (socket && receiverId) {
        socket.emit("stopVoiceRecording", { receiverId, senderId: user._id });
      }
      await onSend({ type: "audio", file });
      setAudioBlob(null);
      setAudioUrl(null);
      return;
    }
    if (filePreview) {
      await onSend({ type: filePreview.type, file: filePreview.file, text: text.trim() });
      setFilePreview(null);
      setText("");
      return;
    }
    if (!text.trim()) return;
    await onSend({ type: "text", text: text.trim() });
    setText("");
    if (socket && receiverId) socket.emit("stopTyping", { receiverId, senderId: user._id });
  };

  const handleEmojiClick = (emojiData) => {
    setText((prev) => prev + emojiData.emoji);
    textareaRef.current?.focus();
  };

  const handleFileSelect = (e, type) => {
    const file = e.target.files[0];
    if (!file) return;
    setFilePreview({ file, url: URL.createObjectURL(file), type });
    setShowAttach(false);
    e.target.value = "";
  };

  // Voice recording — emit voiceRecording socket event on start
  const startRecording = async () => {
    try {
      const stream   = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks   = [];

      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: "audio/webm" });
        setAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
      };

      recorder.start();
      mediaRecorderRef.current = recorder;
      setRecording(true);
      setRecordingTime(0);
      timerRef.current = setInterval(() => setRecordingTime((t) => t + 1), 1000);

      // Tell the other person we're recording
      if (socket && receiverId) {
        socket.emit("voiceRecording", { receiverId, senderId: user._id, senderName: user.name });
      }
    } catch {
      alert("Microphone access denied");
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setRecording(false);
    clearInterval(timerRef.current);
    // Stop indicator on other side
    if (socket && receiverId) {
      socket.emit("stopVoiceRecording", { receiverId, senderId: user._id });
    }
  };

  const discardRecording = () => {
    setAudioBlob(null);
    setAudioUrl(null);
    setRecordingTime(0);
    if (socket && receiverId) {
      socket.emit("stopVoiceRecording", { receiverId, senderId: user._id });
    }
  };

  return (
    <div className={styles.container}>
      {/* File preview */}
      {filePreview && (
        <div className={styles.previewBar}>
          {filePreview.type === "image" && <img src={filePreview.url} alt="Preview" className={styles.previewImg} />}
          {filePreview.type === "video" && <video src={filePreview.url} className={styles.previewVideo} />}
          {filePreview.type === "file"  && <div className={styles.previewFile}><FiFile /><span>{filePreview.file.name}</span></div>}
          <button className={styles.removePreview} onClick={() => setFilePreview(null)}><FiX /></button>
        </div>
      )}

      {/* Audio preview (after recording stopped) */}
      {audioUrl && !recording && (
        <div className={styles.audioPreview}>
          <audio src={audioUrl} controls className={styles.audioPlayer} />
          <button className={styles.discardBtn} onClick={discardRecording}><FiX /> Discard</button>
        </div>
      )}

      {/* Live recording bar */}
      {recording && (
        <div className={styles.recordingBar}>
          <span className={styles.recDot} />
          <span className={styles.recTime}>{fmt(recordingTime)}</span>
          <span className={styles.recLabel}>Recording...</span>
        </div>
      )}

      {/* Emoji picker */}
      {showEmoji && (
        <div className={styles.emojiPicker}>
          <EmojiPicker
            onEmojiClick={handleEmojiClick}
            theme={document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light"}
            height={360}
            width={320}
          />
        </div>
      )}

      {/* Attach menu */}
      {showAttach && (
        <div className={styles.attachMenu}>
          <button onClick={() => imageInputRef.current?.click()}><FiImage /><span>Image</span></button>
          <button onClick={() => videoInputRef.current?.click()}><FiVideo /><span>Video</span></button>
          <button onClick={() => fileInputRef.current?.click()}>  <FiFile /><span>File</span></button>
        </div>
      )}

      <input ref={imageInputRef} type="file" accept="image/*"              hidden onChange={(e) => handleFileSelect(e, "image")} />
      <input ref={videoInputRef} type="file" accept="video/*"              hidden onChange={(e) => handleFileSelect(e, "video")} />
      <input ref={fileInputRef}  type="file" accept=".pdf,.docx,.txt,.zip" hidden onChange={(e) => handleFileSelect(e, "file")}  />

      {/* Main row */}
      <div className={styles.row}>
        <button
          className={`${styles.iconBtn} ${showEmoji ? styles.active : ""}`}
          onClick={() => { setShowEmoji((p) => !p); setShowAttach(false); }}
          title="Emoji"
        ><FiSmile /></button>

        <button
          className={`${styles.iconBtn} ${showAttach ? styles.active : ""}`}
          onClick={() => { setShowAttach((p) => !p); setShowEmoji(false); }}
          title="Attach"
        ><FiPaperclip /></button>

        <textarea
          ref={textareaRef}
          className={styles.textarea}
          placeholder={filePreview ? "Add a caption..." : "Message..."}
          value={text}
          onChange={handleTyping}
          onKeyDown={handleKeyDown}
          rows={1}
          disabled={recording}
        />

        {text.trim() || filePreview || audioBlob ? (
          <button className={styles.sendBtn} onClick={handleSend} title="Send"><FiSend /></button>
        ) : recording ? (
          <button className={`${styles.sendBtn} ${styles.stopBtn}`} onClick={stopRecording} title="Stop"><FiStopCircle /></button>
        ) : (
          <button className={`${styles.sendBtn} ${styles.micBtn}`} onClick={startRecording} title="Record"><FiMic /></button>
        )}
      </div>
    </div>
  );
};

export default MessageInput;
