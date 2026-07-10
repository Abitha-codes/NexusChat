// ============================================================
// components/common/Toast.jsx — Global Toast Notifications
// ============================================================
import React, { createContext, useContext, useState, useCallback } from "react";
import styles from "./Toast.module.css";
import { FiCheckCircle, FiXCircle, FiInfo, FiX } from "react-icons/fi";

const ToastContext = createContext(null);

// Global reference so non-React code can trigger toasts
let toastFn = null;

export const toast = {
  success: (msg) => toastFn?.("success", msg),
  error: (msg) => toastFn?.("error", msg),
  info: (msg) => toastFn?.("info", msg),
};

const Toast = () => {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((type, message) => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  // Register the global toast function
  toastFn = addToast;

  const remove = (id) => setToasts((prev) => prev.filter((t) => t.id !== id));

  const icons = {
    success: <FiCheckCircle />,
    error: <FiXCircle />,
    info: <FiInfo />,
  };

  return (
    <div className={styles.container}>
      {toasts.map((t) => (
        <div key={t.id} className={`${styles.toast} ${styles[t.type]}`}>
          <span className={styles.icon}>{icons[t.type]}</span>
          <span className={styles.message}>{t.message}</span>
          <button className={styles.close} onClick={() => remove(t.id)}>
            <FiX />
          </button>
        </div>
      ))}
    </div>
  );
};

export default Toast;
