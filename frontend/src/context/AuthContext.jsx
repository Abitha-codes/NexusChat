// ============================================================
// context/AuthContext.jsx — Authentication State
// ============================================================
import React, { createContext, useContext, useState, useEffect } from "react";
import api from "../services/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // On mount, check if user is already logged in (persistent login)
  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem("nexus_token");
      if (token) {
        try {
          api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
          const { data } = await api.get("/auth/me");
          setUser(data);
        } catch {
          // Token invalid or expired — clear it
          localStorage.removeItem("nexus_token");
          delete api.defaults.headers.common["Authorization"];
        }
      }
      setLoading(false);
    };
    checkAuth();
  }, []);

  // Login: save token, set user
  const login = (userData, token) => {
    localStorage.setItem("nexus_token", token);
    api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
    setUser(userData);
  };

  // Logout: clear token, remove user
  const logout = () => {
    localStorage.removeItem("nexus_token");
    delete api.defaults.headers.common["Authorization"];
    setUser(null);
  };

  // Update user in state (e.g. after profile update)
  const updateUser = (updatedUser) => {
    setUser(updatedUser);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
};
