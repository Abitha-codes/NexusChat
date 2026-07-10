// ============================================================
// components/common/Avatar.jsx — User Avatar with online dot
// ============================================================
import React from "react";
import styles from "./Avatar.module.css";

// Generate initials from name
const getInitials = (name = "") => {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
};

// Consistent color from name
const colors = [
  { bg: "#EEEDFE", text: "#534AB7" },
  { bg: "#E1F5EE", text: "#0F6E56" },
  { bg: "#FAEEDA", text: "#854F0B" },
  { bg: "#FBEAF0", text: "#993556" },
  { bg: "#E6F1FB", text: "#185FA5" },
];

const getColor = (name = "") => {
  if (!name || name.length === 0) {
    return colors[0];
  }

  const index = name.charCodeAt(0) % colors.length;
  return colors[index];
};

const Avatar = ({ user, size = 42, showOnline = false }) => {
  const displayName = user?.name || user?.username || "";
  const color = getColor(displayName);
  const initials = getInitials(displayName);

  return (
    <div className={styles.wrapper} style={{ width: size, height: size }}>
      {user?.profilePic ? (
        <img
          src={user.profilePic}
          alt={displayName}
          className={styles.img}
          style={{ width: size, height: size }}
        />
      ) : (
        <div
          className={styles.initials}
          style={{
            width: size,
            height: size,
            background: color.bg,
            color: color.text,
            fontSize: size * 0.35,
          }}
        >
          {initials}
        </div>
      )}
      {showOnline && user?.isOnline && (
        <span className={styles.onlineDot} />
      )}
    </div>
  );
};

export default Avatar;
