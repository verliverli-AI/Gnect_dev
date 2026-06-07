// @ts-nocheck
// ============================================
// GNECT Admin Action Log — Audit trail viewer
// "Dark Bluish Telegram-Style with Ninja Glassmorphism"
// ============================================

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ScrollText, Shield, Clock, Ban, CheckCircle, Trash2, Pin, MessageSquare, Sparkles, AlertTriangle } from "lucide-react";
import { authFetch } from "~/lib/store";

const actionConfig: Record<string, { fg: string; bg: string; icon: any }> = {
  ban_user: { fg: "var(--tg-danger)", bg: "var(--tg-danger-soft)", icon: Ban },
  unban_user: { fg: "var(--tg-accent)", bg: "var(--tg-accent-soft)", icon: CheckCircle },
  ban_posting: { fg: "var(--tg-warning)", bg: "var(--tg-warning-soft)", icon: AlertTriangle },
  unban_posting: { fg: "var(--tg-accent)", bg: "var(--tg-accent-soft)", icon: CheckCircle },
  delete_post: { fg: "var(--tg-danger)", bg: "var(--tg-danger-soft)", icon: Trash2 },
  pin_post: { fg: "#ffd54f", bg: "rgba(255, 213, 79, 0.12)", icon: Pin },
  unpin_post: { fg: "var(--tg-text-secondary)", bg: "var(--tg-bg-secondary)", icon: Pin },
  resolve_error: { fg: "var(--tg-accent)", bg: "var(--tg-accent-soft)", icon: CheckCircle },
  support_reply: { fg: "#4fc3f7", bg: "rgba(79, 195, 247, 0.12)", icon: MessageSquare },
  support_close_conversation: { fg: "var(--tg-text-secondary)", bg: "var(--tg-bg-secondary)", icon: Shield },
  update_feedback: { fg: "#ba68c8", bg: "rgba(186, 104, 200, 0.12)", icon: Sparkles },
};

const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.03 } },
};

const itemVariants = {
  hidden: { opacity: 0, x: -6 },
  show: { opacity: 1, x: 0, transition: { type: "spring", damping: 22, stiffness: 300 } },
};

export function AdminActionLog() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchLogs = async (p = 1) => {
    setLoading(true);
    try {
      const res = await authFetch(`/api/admin/action-log?page=${p}&limit=20`);
      const data = await res.json();
      if (data.ok) {
        setLogs(data.data.logs);
        setTotalPages(data.data.pagination.totalPages);
        setPage(p);
      }
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { fetchLogs(); }, []);

  return (
    <div className="p-4 space-y-4">
      {loading ? (
        <div className="flex justify-center py-10">
          <div className="animate-spin h-5 w-5 border-2 border-t-transparent rounded-full" style={{ borderColor: "var(--tg-accent)", borderTopColor: "transparent" }} />
        </div>
      ) : logs.length === 0 ? (
        <div className="text-center py-16">
          <ScrollText className="w-10 h-10 mx-auto mb-3" style={{ color: "var(--tg-text-tertiary)" }} />
          <p className="text-sm font-medium" style={{ color: "var(--tg-text-secondary)" }}>No actions logged</p>
        </div>
      ) : (
        <AnimatePresence>
          <motion.div variants={containerVariants} initial="hidden" animate="show" className="space-y-2">
            {logs.map((l) => {
              const config = actionConfig[l.action] || { fg: "var(--tg-text)", bg: "var(--tg-bg-secondary)", icon: ScrollText };
              const ActionIcon = config.icon;
              return (
                <motion.div
                  key={l.id}
                  variants={itemVariants}
                  className="surface-card px-4 py-3 flex items-center gap-3"
                >
                  {/* Action icon */}
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                    style={{ background: config.bg }}
                  >
                    <ActionIcon className="w-4 h-4" style={{ color: config.fg }} />
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold" style={{ color: config.fg }}>
                        {l.action}
                      </span>
                    </div>
                    <p className="text-[11px] mt-0.5" style={{ color: "var(--tg-text-tertiary)" }}>
                      by {l.adminNickname} · {l.target_type}: {l.target_id}
                    </p>
                  </div>

                  {/* Timestamp */}
                  <div className="shrink-0 flex items-center gap-1" style={{ color: "var(--tg-text-tertiary)" }}>
                    <Clock className="w-3 h-3" />
                    <span className="text-[10px] font-medium">
                      {new Date(l.created_at).toLocaleString()}
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        </AnimatePresence>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-2 pb-4">
          <motion.button
            whileTap={{ scale: 0.93 }}
            onClick={() => fetchLogs(page - 1)}
            disabled={page <= 1}
            className="btn-ghost"
            style={{ opacity: page <= 1 ? 0.3 : 1 }}
          >
            Prev
          </motion.button>
          <span className="text-xs font-semibold" style={{ color: "var(--tg-text-secondary)" }}>
            {page} / {totalPages}
          </span>
          <motion.button
            whileTap={{ scale: 0.93 }}
            onClick={() => fetchLogs(page + 1)}
            disabled={page >= totalPages}
            className="btn-ghost"
            style={{ opacity: page >= totalPages ? 0.3 : 1 }}
          >
            Next
          </motion.button>
        </div>
      )}
    </div>
  );
}
