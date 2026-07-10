// ============================================================
// pages/ProfilePage.jsx
// ============================================================
import React, { useState, useRef } from "react";
import { useNavigate }    from "react-router-dom";
import { useAuth }        from "../context/AuthContext";
import api                from "../services/api";
import { toast }          from "../components/common/Toast";
import Avatar             from "../components/common/Avatar";
import styles             from "./ProfilePage.module.css";
import {
  FiArrowLeft, FiCamera, FiUser, FiLock,
  FiEye, FiEyeOff, FiSave, FiTrash2, FiXCircle,
} from "react-icons/fi";

const ProfilePage = () => {
  const navigate              = useNavigate();
  const { user, updateUser, logout } = useAuth();

  // Profile section
  const [name,           setName]           = useState(user?.name || "");
  const [picPreview,     setPicPreview]     = useState(null);   // local blob URL
  const [picFile,        setPicFile]        = useState(null);
  const [savingProfile,  setSavingProfile]  = useState(false);
  const [removingPic,    setRemovingPic]    = useState(false);

  // Password section
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword,      setNewPassword]      = useState("");
  const [confirmNew,       setConfirmNew]        = useState("");
  const [showCurrent,      setShowCurrent]      = useState(false);
  const [showNew,          setShowNew]          = useState(false);
  const [savingPassword,   setSavingPassword]   = useState(false);

  // Delete account
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting,          setDeleting]          = useState(false);

  const fileRef = useRef(null);

  // ── Photo handlers ─────────────────────────────────────────
  const handlePicChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setPicFile(file);
    setPicPreview(URL.createObjectURL(file));
  };

  // Undo a pending (not yet saved) photo selection
  const handleUndoPic = () => {
    setPicFile(null);
    setPicPreview(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  // Remove the saved profile picture from Cloudinary + DB
  const handleRemovePic = async () => {
    if (!user?.profilePic) return;
    setRemovingPic(true);
    try {
      const { data } = await api.delete("/auth/profile/picture");
      updateUser(data);
      setPicPreview(null);
      setPicFile(null);
      toast.success("Profile picture removed");
    } catch {
      toast.error("Failed to remove picture");
    } finally {
      setRemovingPic(false);
    }
  };

  // ── Save profile (name + optional new photo) ───────────────
  const handleSaveProfile = async () => {
    if (!name.trim()) { toast.error("Name cannot be empty"); return; }
    setSavingProfile(true);
    try {
      const formData = new FormData();
      formData.append("name", name);
      if (picFile) formData.append("profilePic", picFile);

      const { data } = await api.put("/auth/profile", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      updateUser(data);
      setPicFile(null);
      setPicPreview(null);
      toast.success("Profile updated successfully!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update profile");
    } finally {
      setSavingProfile(false);
    }
  };

  // ── Change password ────────────────────────────────────────
  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword || !confirmNew) {
      toast.error("Please fill in all password fields"); return;
    }
    if (newPassword.length < 6) {
      toast.error("New password must be at least 6 characters"); return;
    }
    if (newPassword !== confirmNew) {
      toast.error("New passwords do not match"); return;
    }
    setSavingPassword(true);
    try {
      await api.put("/auth/change-password", { currentPassword, newPassword });
      toast.success("Password changed successfully!");
      setCurrentPassword(""); setNewPassword(""); setConfirmNew("");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to change password");
    } finally {
      setSavingPassword(false);
    }
  };

  // ── Delete account ─────────────────────────────────────────
  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      await api.delete("/auth/delete-account");
      logout();
      toast.success("Account deleted");
      navigate("/login");
    } catch {
      toast.error("Failed to delete account");
      setDeleting(false);
    }
  };

  // What to show as the avatar preview
  const displayUser = {
    ...user,
    name,
    profilePic: picPreview || user?.profilePic,
  };

  // Has the user already saved a photo (not a pending local one)?
  const hasSavedPic = !!user?.profilePic && !picFile;

  return (
    <div className={styles.page}>
      <div className={styles.container}>

        {/* Back button */}
        <div className={styles.header}>
          <button className={styles.backBtn} onClick={() => navigate("/")}>
            <FiArrowLeft /> Back to Chat
          </button>
        </div>

        <h1 className={styles.pageTitle}>Profile Settings</h1>

        {/* ── Personal Info card ────────────────────────────── */}
        <div className={styles.card}>
          <h2 className={styles.cardTitle}><FiUser /> Personal Info</h2>

          {/* Avatar + photo controls */}
          <div className={styles.avatarSection}>
            <div className={styles.avatarWrap}>
              <Avatar user={displayUser} size={90} />
              {/* Camera button — opens file picker */}
              <button
                className={styles.cameraBtn}
                onClick={() => fileRef.current?.click()}
                title="Change photo"
              >
                <FiCamera />
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                hidden
                onChange={handlePicChange}
              />
            </div>

            <div className={styles.avatarInfo}>
              <span className={styles.avatarName}>{user?.name}</span>
              <span className={styles.avatarEmail}>{user?.email}</span>

              {/* Show undo button when user picked a NEW file but hasn't saved yet */}
              {picFile && (
                <button className={styles.undoBtn} onClick={handleUndoPic}>
                  <FiXCircle /> Undo selection
                </button>
              )}

              {/* Show remove button when user HAS a saved photo and no pending new one */}
              {hasSavedPic && (
                <button
                  className={styles.removePhotoBtn}
                  onClick={handleRemovePic}
                  disabled={removingPic}
                >
                  <FiTrash2 />
                  {removingPic ? "Removing..." : "Remove Photo"}
                </button>
              )}

              {!picFile && !user?.profilePic && (
                <span className={styles.avatarHint}>Click the camera to add a photo</span>
              )}
            </div>
          </div>

          {/* Name field */}
          <div className={styles.field}>
            <label>Display Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className={styles.input}
            />
          </div>

          <button
            className={styles.saveBtn}
            onClick={handleSaveProfile}
            disabled={savingProfile}
          >
            <FiSave />
            {savingProfile ? "Saving..." : "Save Changes"}
          </button>
        </div>

        {/* ── Change Password card ───────────────────────────── */}
        <div className={styles.card}>
          <h2 className={styles.cardTitle}><FiLock /> Change Password</h2>

          <div className={styles.field}>
            <label>Current Password</label>
            <div className={styles.inputWrap}>
              <input
                type={showCurrent ? "text" : "password"}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
                className={styles.inputInner}
              />
              <button onClick={() => setShowCurrent((p) => !p)} className={styles.eyeBtn}>
                {showCurrent ? <FiEyeOff /> : <FiEye />}
              </button>
            </div>
          </div>

          <div className={styles.field}>
            <label>New Password</label>
            <div className={styles.inputWrap}>
              <input
                type={showNew ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min. 6 characters"
                className={styles.inputInner}
              />
              <button onClick={() => setShowNew((p) => !p)} className={styles.eyeBtn}>
                {showNew ? <FiEyeOff /> : <FiEye />}
              </button>
            </div>
          </div>

          <div className={styles.field}>
            <label>Confirm New Password</label>
            <div className={styles.inputWrap}>
              <input
                type="password"
                value={confirmNew}
                onChange={(e) => setConfirmNew(e.target.value)}
                placeholder="Repeat new password"
                className={styles.inputInner}
              />
            </div>
          </div>

          <button
            className={styles.saveBtn}
            onClick={handleChangePassword}
            disabled={savingPassword}
          >
            <FiLock />
            {savingPassword ? "Updating..." : "Update Password"}
          </button>
        </div>

        {/* ── Danger Zone ───────────────────────────────────── */}
        <div className={`${styles.card} ${styles.dangerCard}`}>
          <h2 className={styles.cardTitle} style={{ color: "var(--danger)" }}>
            <FiTrash2 /> Danger Zone
          </h2>
          <p className={styles.dangerText}>
            Permanently delete your account and all your messages. This cannot be undone.
          </p>

          {!showDeleteConfirm ? (
            <button className={styles.deleteBtn} onClick={() => setShowDeleteConfirm(true)}>
              <FiTrash2 /> Delete My Account
            </button>
          ) : (
            <div className={styles.confirmBox}>
              <p>Are you absolutely sure? All your data will be permanently deleted.</p>
              <div className={styles.confirmBtns}>
                <button
                  className={styles.confirmDelete}
                  onClick={handleDeleteAccount}
                  disabled={deleting}
                >
                  {deleting ? "Deleting..." : "Yes, Delete Everything"}
                </button>
                <button
                  className={styles.cancelDelete}
                  onClick={() => setShowDeleteConfirm(false)}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default ProfilePage;
