// ============================================================
// components/common/PrivateRoute.jsx — Route Guard
// ============================================================
import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import LoadingScreen from "./LoadingScreen";

const PrivateRoute = ({ children }) => {
  const { user, loading } = useAuth();

  // KEY FIX: While AuthContext is verifying the stored JWT via /auth/me,
  // show the loading screen instead of immediately redirecting to /login.
  // Without this, every F5 / browser open logs the user out because
  // user=null for the ~200ms before checkAuth() resolves.
  if (loading) return <LoadingScreen />;

  return user ? children : <Navigate to="/login" replace />;
};

export default PrivateRoute;
