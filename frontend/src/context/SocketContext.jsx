// ============================================================
// context/SocketContext.jsx — Socket.IO singleton
// ============================================================
import React, { createContext, useContext, useEffect, useState } from "react";
import { io } from "socket.io-client";
import { useAuth } from "./AuthContext";

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  // Use STATE (not ref) so consumers re-render when the socket is ready
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    if (!user) return;

    const newSocket = io(
      import.meta.env.VITE_SOCKET_URL || "http://localhost:5000",
      { transports: ["websocket"], withCredentials: true }
    );

    // Tell the server who we are as soon as we connect
    newSocket.on("connect", () => {
      newSocket.emit("join", user._id);
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
      setSocket(null);
    };
  }, [user]);

  return (
    <SocketContext.Provider value={socket}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
