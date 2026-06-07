// @ts-nocheck
// ============================================
// GNECT Broadcast Overlay — Admin broadcast popup
// "Dark Bluish Telegram-Style with Ninja Glassmorphism"
// ============================================

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Megaphone, X, ExternalLink, AlertTriangle, Shield } from "lucide-react";
import { authFetch, useAuthStore } from "~/lib/store";

interface Broadcast {
  id: string;
  title: string;
  message: string;
  level: string;
  action_label: string | null;
  action_url: string | null;
  created_at: string;
  is_acknowledged: boolean;
}

export function BroadcastOverlay() {
  const { user } = useAuthStore();
  const [urgentBroadcasts, setUrgentBroadcasts] = useState<Broadcast[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (!user) return;
    const fetchBroadcasts = async () => {
      try {
        const res = await authFetch("/api/broadcasts/active");
        const data = await res.json();
        if (data.ok) {
          const unackedUrgent = data.urgent?.filter((b: Broadcast) => !b.is_acknowledged) || [];
          setUrgentBroadcasts(unackedUrgent);
        }
      } catch {}
    };
    fetchBroadcasts();
    const interval = setInterval(fetchBroadcasts, 60000);
    return () => clearInterval(interval);
  }, [user]);

  const handleAcknowledge = async () => {
    const broadcast = urgentBroadcasts[currentIndex];
    if (!broadcast) return;
    try {
      await authFetch(`/api/broadcasts/${broadcast.id}/acknowledge`, { method: "POST" });
    } catch {}
    if (currentIndex < urgentBroadcasts.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      setUrgentBroadcasts([]);
      setCurrentIndex(0);
    }
  };

  const currentBroadcast = urgentBroadcasts[currentIndex];
  const isUrgent = currentBroadcast?.level === "urgent";

  return (
    <AnimatePresence>
      {currentBroadcast && (
        <motion.div
          initial={{ opacity: 0, y: -40 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -40 }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          className="fixed inset-x-0 top-0 z-[100] p-3 safe-top"
        >
          <motion.div
            className="glass max-w-lg mx-auto rounded-2xl p-4 overflow-hidden relative"
            style={{
              borderColor: isUrgent ? "rgba(255,71,87,0.3)" : "rgba(0,212,170,0.2)",
              borderWidth: "1px",
              borderStyle: "solid",
            }}
          >
            {/* Glow accent line at top */}
            <div
              className="absolute top-0 left-0 right-0 h-[2px]"
              style={{
                background: isUrgent
                  ? "linear-gradient(90deg, transparent, var(--tg-danger), transparent)"
                  : "linear-gradient(90deg, transparent, var(--tg-accent), transparent)",
              }}
            />

            <div className="flex items-start gap-3">
              {/* Icon */}
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", delay: 0.1 }}
                className="shrink-0 w-10 h-10 rounded-xl flex items-center justify-center"
                style={{
                  background: isUrgent ? "var(--tg-danger-soft)" : "var(--tg-accent-soft)",
                  color: isUrgent ? "var(--tg-danger)" : "var(--tg-accent)",
                }}
              >
                {isUrgent ? (
                  <AlertTriangle className="w-5 h-5" />
                ) : (
                  <Megaphone className="w-5 h-5" />
                )}
              </motion.div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  {isUrgent && (
                    <span
                      className="text-[9px] font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wider"
                      style={{ background: "var(--tg-danger-soft)", color: "var(--tg-danger)" }}
                    >
                      Urgent
                    </span>
                  )}
                  <h3 className="text-sm font-bold" style={{ color: "var(--tg-text)" }}>
                    {currentBroadcast.title}
                  </h3>
                </div>
                <p className="text-xs leading-relaxed" style={{ color: "var(--tg-text-secondary)" }}>
                  {currentBroadcast.message}
                </p>
                <div className="flex items-center gap-2 mt-3">
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={handleAcknowledge}
                    className="btn-primary text-xs h-9"
                  >
                    OK, Got it
                  </motion.button>
                  {currentBroadcast.action_label && currentBroadcast.action_url && (
                    <motion.a
                      whileTap={{ scale: 0.95 }}
                      href={currentBroadcast.action_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-ghost text-xs h-9"
                      style={{ color: "var(--tg-accent)" }}
                    >
                      {currentBroadcast.action_label}
                      <ExternalLink className="w-3 h-3" />
                    </motion.a>
                  )}
                </div>
              </div>

              {/* Close */}
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={handleAcknowledge}
                className="shrink-0 h-7 w-7 rounded-full flex items-center justify-center"
                style={{ background: "var(--tg-surface)" }}
              >
                <X className="w-3.5 h-3.5" style={{ color: "var(--tg-text-secondary)" }} />
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
