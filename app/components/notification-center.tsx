// @ts-nocheck
// ============================================
// GNECT Notification Center — Bell dropdown
// "Dark Bluish Telegram-Style with Ninja Glassmorphism"
// ============================================

import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bell, X, CheckCheck, MessageCircle, Heart, AlertTriangle, Info, Shield } from "lucide-react";
import { useAuthStore, authFetch } from "~/lib/store";

interface Notification {
  id: string;
  type: string;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
}

const NOTIFICATION_ICONS: Record<string, React.ReactNode> = {
  message: <MessageCircle className="w-4 h-4" />,
  like: <Heart className="w-4 h-4" />,
  alert: <AlertTriangle className="w-4 h-4" />,
  info: <Info className="w-4 h-4" />,
  safety: <Shield className="w-4 h-4" />,
};

function getNotifIcon(type: string) {
  return NOTIFICATION_ICONS[type] || <Bell className="w-4 h-4" />;
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "now";
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}

export function NotificationCenter({ onClose }: { onClose: () => void }) {
  const { user } = useAuthStore();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    authFetch("/api/notifications/list")
      .then((r) => r.json())
      .then((d) => { if (d.ok) setNotifications(d.data || []); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  const markAllRead = useCallback(async () => {
    try {
      await authFetch("/api/notifications/mark-all-read", { method: "POST" });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch { /* silent */ }
  }, []);

  const markSingleRead = useCallback(async (id: string) => {
    try {
      await authFetch(`/api/notifications/${id}/mark-read`, { method: "POST" });
      setNotifications((prev) => prev.map((n) => n.id === id ? { ...n, isRead: true } : n));
    } catch { /* silent */ }
  }, []);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <motion.div
      initial={{ opacity: 0, y: "100%" }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: "100%" }}
      transition={{ type: "spring", damping: 28, stiffness: 300 }}
      className="fixed inset-0 z-50 flex flex-col"
      style={{ background: "var(--tg-bg)" }}
    >
      {/* Glass header */}
      <div
        className="glass shrink-0 flex items-center gap-3 px-4 py-3"
        style={{ borderBottom: "1px solid var(--tg-border)" }}
      >
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={onClose}
          className="h-10 w-10 rounded-full flex items-center justify-center"
          style={{ background: "var(--tg-surface)" }}
        >
          <X className="h-5 w-5" style={{ color: "var(--tg-text)" }} />
        </motion.button>
        <div className="flex-1 min-w-0">
          <h2 className="text-lg font-semibold" style={{ color: "var(--tg-text)" }}>Notifications</h2>
          {unreadCount > 0 && (
            <p className="text-xs" style={{ color: "var(--tg-text-secondary)" }}>
              {unreadCount} unread
            </p>
          )}
        </div>
        {unreadCount > 0 && (
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={markAllRead}
            className="btn-ghost text-xs gap-1.5"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            Mark all read
          </motion.button>
        )}
      </div>

      {/* Notification list */}
      <div ref={listRef} className="flex-1 overflow-y-auto overscroll-contain">
        <AnimatePresence mode="wait">
          {loading ? (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center justify-center py-24"
            >
              <div className="flex flex-col items-center gap-3">
                <div
                  className="h-8 w-8 border-2 rounded-full animate-spin"
                  style={{ borderColor: "var(--tg-accent)", borderTopColor: "transparent" }}
                />
                <p className="text-xs" style={{ color: "var(--tg-text-tertiary)" }}>Loading...</p>
              </div>
            </motion.div>
          ) : notifications.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center justify-center py-24 gap-4"
            >
              <div
                className="w-16 h-16 rounded-2xl flex items-center justify-center"
                style={{ background: "var(--tg-surface)" }}
              >
                <Bell className="w-8 h-8" style={{ color: "var(--tg-text-tertiary)" }} />
              </div>
              <div className="text-center">
                <p className="text-sm font-medium" style={{ color: "var(--tg-text-secondary)" }}>
                  No notifications yet
                </p>
                <p className="text-xs mt-1" style={{ color: "var(--tg-text-tertiary)" }}>
                  We'll let you know when something arrives
                </p>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="list"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="p-3 space-y-2"
            >
              {notifications.map((notif, idx) => (
                <motion.div
                  key={notif.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.03 }}
                  onClick={() => !notif.isRead && markSingleRead(notif.id)}
                  className="surface-card-interactive p-3.5 flex gap-3 cursor-pointer"
                >
                  {/* Icon */}
                  <div
                    className="shrink-0 w-9 h-9 rounded-xl flex items-center justify-center"
                    style={{
                      background: notif.isRead ? "var(--tg-bg-secondary)" : "var(--tg-accent-soft)",
                      color: notif.isRead ? "var(--tg-text-tertiary)" : "var(--tg-accent)",
                    }}
                  >
                    {getNotifIcon(notif.type)}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p
                        className="text-sm font-semibold leading-tight"
                        style={{ color: notif.isRead ? "var(--tg-text-secondary)" : "var(--tg-text)" }}
                      >
                        {notif.title}
                      </p>
                      {!notif.isRead && (
                        <div
                          className="shrink-0 w-2 h-2 rounded-full mt-1.5"
                          style={{ background: "var(--tg-accent)" }}
                        />
                      )}
                    </div>
                    <p
                      className="text-xs mt-0.5 leading-relaxed line-clamp-2"
                      style={{ color: "var(--tg-text-secondary)" }}
                    >
                      {notif.body}
                    </p>
                    <p
                      className="text-[10px] mt-1.5 font-medium"
                      style={{ color: "var(--tg-text-tertiary)" }}
                    >
                      {timeAgo(notif.createdAt)}
                    </p>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Safe area */}
      <div className="safe-bottom" style={{ background: "var(--tg-bg)" }} />
    </motion.div>
  );
}
