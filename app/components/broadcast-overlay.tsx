// @ts-nocheck
// ============================================
// GNECT Broadcast Overlay — Admin broadcast popup
// Telegram dark theme
// ============================================

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Megaphone, X, ExternalLink, AlertTriangle } from "lucide-react";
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
    // Move to next or close
    if (currentIndex < urgentBroadcasts.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      setUrgentBroadcasts([]);
      setCurrentIndex(0);
    }
  };

  const currentBroadcast = urgentBroadcasts[currentIndex];

  return (
    <AnimatePresence>
      {currentBroadcast && (
        <motion.div
          initial={{ opacity: 0, y: -50 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -50 }}
          className="fixed inset-x-0 top-0 z-[100] p-3"
        >
          <div className={`max-w-lg mx-auto rounded-xl p-4 border ${
            currentBroadcast.level === "urgent"
              ? "bg-[#ff6b6b]/10 border-[#ff6b6b]/30"
              : "bg-[#4fc3f7]/10 border-[#4fc3f7]/30"
          }`}>
            <div className="flex items-start gap-2">
              {currentBroadcast.level === "urgent" ? (
                <AlertTriangle className="w-5 h-5 text-[#ff6b6b] shrink-0" />
              ) : (
                <Megaphone className="w-5 h-5 text-[#4fc3f7] shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-bold text-[#e9edef]">{currentBroadcast.title}</h3>
                <p className="text-xs text-[#8696a0] mt-1">{currentBroadcast.message}</p>
                <div className="flex items-center gap-2 mt-3">
                  <button
                    onClick={handleAcknowledge}
                    className="px-3 py-1.5 rounded-lg bg-[#00a884] text-[#0a1014] text-xs font-semibold active:scale-95 transition-transform"
                  >
                    OK, Got it
                  </button>
                  {currentBroadcast.action_label && currentBroadcast.action_url && (
                    <a
                      href={currentBroadcast.action_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-[#1e2f3a] text-[#00a884] text-xs font-semibold flex items-center gap-1"
                    >
                      {currentBroadcast.action_label} <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
              <button onClick={handleAcknowledge} className="text-[#8696a0] hover:text-[#e9edef]">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
