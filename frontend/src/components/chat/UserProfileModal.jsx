// ============================================================
// components/chat/UserProfileModal.jsx
// View + inline-edit the other user's profile from the chat menu
// ============================================================
import React, { useState, useRef } from "react";
import { useAuth }   from "../../context/AuthContext";
import api           from "../../services/api";
import { toast }     from "../common/Toast";
import Avatar        from "../common/Avatar";
import styles        from "./UserProfileModal.module.css";
import {
  FiX, FiCamera, FiSave, FiXCircle,
  FiTrash2, FiEdit2, FiMail, FiUser,
} from "react-icons/fi";

const UserProfileModal = ({ user: targetUser, isSelf, onClose, onSelfUpdated }) => {
  // "view" | "edit"
  const [mode, setMode]         = useState("view");
  const { user: me, updateUser } = useAuth();

  // edit fields
  const [name,          setName]          = useState(targetUser?.name  || "");
  const [picFile,       setPicFile]       = useState(null);
  const [picPreview,    setPicPreview]    = useState(null);
  const [saving,        setSaving]        = useState(false);
  const [removingPic,   setRemovingPic]   = useState(false);
  const fileRef = useRef(null);

  const hasSavedPic = !!targetUser?.profilePic && !picFile;

  const handlePicChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setPicFile(file);
    setPicPreview(URL.createObjectURL(file));
  };

  const handleUndoPic = () => {
    setPicFile(null);
    setPicPreview(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleRemovePic = async () => {
    setRemovingPic(true);
    try {
      const { data } = await api.delete("/auth/profile/picture");
      updateUser(data);
      onSelfUpdated?.(data);
      setPicPreview(null);
      setPicFile(null);
      toast.success("Profile picture removed");
    } catch {
      toast.error("Failed to remove picture");
    } finally {
      setRemovingPic(false);
    }
  };

  const handleSave = async () => {
    if (!name.trim()) { toast.error("Name cannot be empty"); return; }
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("name", name);
      if (picFile) fd.append("profilePic", picFile);
      const { data } = await api.put("/auth/profile", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      updateUser(data);
      onSelfUpdated?.(data);
      setPicFile(null);
      setPicPreview(null);
      setMode("view");
      toast.success("Profile updated!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setName(targetUser?.name || "");
    setPicFile(null);
    setPicPreview(null);
    setMode("view");
  };

  const displayUser = {
    ...targetUser,
    name,
    profilePic: picPreview || targetUser?.profilePic,
  };

  return (
    <div className={styles.overlay} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={styles.modal}>
        {/* Close */}
        <button className={styles.closeBtn} onClick={onClose}><FiX /></button>

        {/* Avatar */}
        <div className={styles.avatarArea}>
          <div className={styles.avatarWrap}>
            <Avatar user={displayUser} size={96} />
            {isSelf && mode === "edit" && (
              <button className={styles.cameraBtn} onClick={() => fileRef.current?.click()}>
                <FiCamera />
              </button>
            )}
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={handlePicChange} />
          </div>

          {/* Photo action buttons — only when editing own profile */}
          {isSelf && mode === "edit" && (
            <div className={styles.photoActions}>
              {picFile && (
                <button className={styles.undoBtn} onClick={handleUndoPic}>
                  <FiXCircle /> Undo
                </button>
              )}
              {hasSavedPic && !picFile && (
                <button
                  className={styles.removeBtn}
                  onClick={handleRemovePic}
                  disabled={removingPic}
                >
                  <FiTrash2 /> {removingPic ? "Removing…" : "Remove Photo"}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Fields */}
        <div className={styles.fields}>
          {mode === "view" ? (
            <>
              <div className={styles.infoRow}>
                <FiUser className={styles.infoIcon} />
                <div>
                  <div className={styles.infoLabel}>Name</div>
                  <div className={styles.infoValue}>{targetUser?.name}</div>
                </div>
              </div>
              <div className={styles.infoRow}>
                <FiMail className={styles.infoIcon} />
                <div>
                  <div className={styles.infoLabel}>Email</div>
                  <div className={styles.infoValue}>{targetUser?.email}</div>
                </div>
              </div>
              <div className={styles.infoRow}>
                <span className={styles.onlineDot(targetUser?.isOnline)} />
                <div>
                  <div className={styles.infoLabel}>Status</div>
                  <div className={`${styles.infoValue} ${targetUser?.isOnline ? styles.online : ""}`}>
                    {targetUser?.isOnline ? "Online" : "Offline"}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className={styles.editField}>
              <label>Display Name</label>
              <input
                className={styles.input}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
              />
            </div>
          )}
        </div>

        {/* Action buttons */}
        <div className={styles.actions}>
          {isSelf && mode === "view" && (
            <button className={styles.editBtn} onClick={() => setMode("edit")}>
              <FiEdit2 /> Edit Profile
            </button>
          )}
          {isSelf && mode === "edit" && (
            <>
              <button className={styles.saveBtn} onClick={handleSave} disabled={saving}>
                <FiSave /> {saving ? "Saving…" : "Save"}
              </button>
              <button className={styles.cancelBtn} onClick={handleCancel}>
                Cancel
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default UserProfileModal;
