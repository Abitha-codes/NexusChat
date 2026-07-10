// ============================================================
// components/chat/VoiceMessage.jsx — Clean single-player UI
// ============================================================
import React, { useState, useRef, useEffect } from "react";
import styles from "./VoiceMessage.module.css";
import { FiPlay, FiPause, FiDownload } from "react-icons/fi";

const fmt = (s) => {
  const secs = Math.floor(s) || 0;
  return `${Math.floor(secs / 60).toString().padStart(2, "0")}:${(secs % 60).toString().padStart(2, "0")}`;
};

const VoiceMessage = ({ fileUrl, isOwn }) => {
  const audioRef              = useRef(null);
  const [playing,  setPlaying]  = useState(false);
  const [current,  setCurrent]  = useState(0);
  const [duration, setDuration] = useState(0);
  const [progress, setProgress] = useState(0); // 0-100

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onLoaded  = () => setDuration(audio.duration || 0);
    const onTimeUpd = () => {
      setCurrent(audio.currentTime);
      setProgress(audio.duration ? (audio.currentTime / audio.duration) * 100 : 0);
    };
    const onEnded   = () => { setPlaying(false); setCurrent(0); setProgress(0); };

    audio.addEventListener("loadedmetadata", onLoaded);
    audio.addEventListener("timeupdate",     onTimeUpd);
    audio.addEventListener("ended",          onEnded);
    return () => {
      audio.removeEventListener("loadedmetadata", onLoaded);
      audio.removeEventListener("timeupdate",     onTimeUpd);
      audio.removeEventListener("ended",          onEnded);
    };
  }, []);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) { audio.pause(); setPlaying(false); }
    else         { audio.play().catch(() => {}); setPlaying(true); }
  };

  const handleSeek = (e) => {
    const audio = audioRef.current;
    if (!audio || !audio.duration) return;
    const rect  = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    audio.currentTime = ratio * audio.duration;
  };

  return (
    <div className={`${styles.wrap} ${isOwn ? styles.own : styles.other}`}>
      <audio ref={audioRef} src={fileUrl} preload="metadata" />

      {/* Play / Pause button */}
      <button className={styles.playBtn} onClick={togglePlay} title={playing ? "Pause" : "Play"}>
        {playing ? <FiPause /> : <FiPlay />}
      </button>

      {/* Waveform + progress */}
      <div className={styles.middle}>
        {/* Waveform bars — animate while playing */}
        <div className={`${styles.waveform} ${playing ? styles.playing : ""}`}>
          {Array(20).fill(0).map((_, i) => (
            <div
              key={i}
              className={styles.bar}
              style={{
                height: `${20 + Math.sin(i * 0.9) * 12 + Math.cos(i * 1.5) * 8}px`,
                animationDelay: `${(i * 0.05).toFixed(2)}s`,
              }}
            />
          ))}
        </div>

        {/* Seekable progress track */}
        <div className={styles.track} onClick={handleSeek} title="Seek">
          <div className={styles.fill} style={{ width: `${progress}%` }} />
          <div className={styles.thumb} style={{ left: `${progress}%` }} />
        </div>

        {/* Timestamps */}
        <div className={styles.times}>
          <span>{fmt(current)}</span>
          <span>{fmt(duration)}</span>
        </div>
      </div>

      {/* Download */}
      <a
        href={fileUrl}
        download="voice-message.webm"
        className={styles.dlBtn}
        title="Download"
        onClick={(e) => e.stopPropagation()}
      >
        <FiDownload />
      </a>
    </div>
  );
};

export default VoiceMessage;
