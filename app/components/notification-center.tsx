// @ts-nocheck
// ============================================
// GNECT Notification Center — Bell dropdown
// ============================================

import { useState, useEffect, useCallback, useRef } from "react";
import { motion } from "framer-motion";
import { Bell, X } from "lucide-react";
import { useAuthStore, authFetch } from "~/lib/store";

interface Notification {
  id: string;
  type: string;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
}

export function NotificationCenter({ onClose }: { onClose: () => void }) {
  const { user } = useAuthStore();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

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

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}
      className="fixed inset-0 z-50 flex flex-col bg-[var(--tg-bg)]"
    >
      <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--tg-border)] shrink-0">
        <button onClick={onClose} className="h-10 w-10 rounded-full flex items-center justify-center hover:bg-[var(--tg-surface)]">
          <X className="h-5 w-5 text-[var(--tg-text)]" />
        </button>
        <h2 className="text-lg font-semibold text-[var(--tg-text)] flex-1">Notifications</h2>
        {notifications.some((n) => !n.isRead) && (
          <button onClick={markAllRead} className="text-xs text-primary font-medium hover:underline">Mark all read</button>
        )}
      </div>
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="h-6 w-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Bell className="w-10 h-10 text-[var(--tg-text-secondary)] opacity-30" />
            <p className="text-sm text-[var(--tg-text-secondary)]">No notifications yet</p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--tg-border)]">
            {notifications.map((notif) => (
              <div key={notif.id} className={`px-4 py-3 ${!notif.isRead ? "bg-primary/5" : ""}`}>
                <p className="text-sm font-medium text-[var(--tg-text)]">{notif.title}</p>
                <p className="text-xs text-[var(--tg-text-secondary)] mt-0.5">{notif.body}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}
