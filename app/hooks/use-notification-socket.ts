// @ts-nocheck
// ============================================
// GNECT Notification Socket Hook
// Real-time notification updates via Socket.io
// ============================================

import { useEffect, useState, useCallback, useRef } from "react";
import { io, Socket } from "socket.io-client";
import { getStoredToken, useAuthStore } from "~/lib/store";

interface NotificationPayload {
  id: string;
  type: string;
  title: string;
  body: string;
  data: Record<string, unknown> | null;
  is_read: boolean;
  created_at: string;
}

export function useNotificationSocket() {
  const { user, isAuthenticated } = useAuthStore();
  const [unreadCount, setUnreadCount] = useState(0);
  const [latestNotification, setLatestNotification] = useState<NotificationPayload | null>(null);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!isAuthenticated || !user) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      return;
    }

    // Connect to Socket.io server
    const socketUrl = typeof window !== "undefined"
      ? (window as any).__GNECT_SOCKET_URL || ""
      : "";

    if (!socketUrl) return;

    const socket = io("/?XTransformPort=3003", {
      auth: { token: getStoredToken() },
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 3000,
    });

    socket.on("connect", () => {
      // Join user's notification room
      socket.emit("join-notifications", { userId: user.id });
    });

    socket.on("notification", (payload: NotificationPayload) => {
      setLatestNotification(payload);
      setUnreadCount((prev) => prev + 1);
    });

    socket.on("broadcast", (payload: NotificationPayload) => {
      setLatestNotification(payload);
      setUnreadCount((prev) => prev + 1);
    });

    socket.on("disconnect", () => {
      // Socket disconnected
    });

    socketRef.current = socket;

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [isAuthenticated, user]);

  const markAsRead = useCallback(async () => {
    try {
      const { authFetch } = await import("~/lib/store");
      await authFetch("/api/notifications/mark-read", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAll: true }),
      });
      setUnreadCount(0);
    } catch {}
  }, []);

  return { unreadCount, latestNotification, markAsRead };
}
