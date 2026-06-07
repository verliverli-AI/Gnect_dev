// @ts-nocheck
// ============================================
// GNECT Admin Feedback — Feedback review
// "Dark Bluish Telegram-Style with Ninja Glassmorphism"
// ============================================

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Lightbulb, Pin, Eye, Sparkles, MessageCircle } from "lucide-react";
import { authFetch } from "~/lib/store";
import { toast } from "sonner";

const STATUS_OPTIONS = ["new", "reviewed", "planned", "implemented"];

const statusStyles: Record<string, { bg: string; fg: string }> = {
  new: { bg: "rgba(79, 195, 247, 0.12)", fg: "#4fc3f7" },
  reviewed: { bg: "var(--tg-warning-soft)", fg: "var(--tg-warning)" },
  planned: { bg: "rgba(129, 199, 132, 0.12)", fg: "#81c784" },
  implemented: { bg: "var(--tg-accent-soft)", fg: "var(--tg-accent)" },
};

const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.04 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { type: "spring", damping: 22, stiffness: 300 } },
};

export function AdminFeedback() {
  const [feedbacks, setFeedbacks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchFeedbacks = async (p = 1, status = "") => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(p), limit: "20" });
      if (status) params.set("status", status);
      const res = await authFetch(`/api/admin/feedback?${params}`);
      const data = await res.json();
      if (data.ok) {
        setFeedbacks(data.data.feedbacks);
        setTotalPages(data.data.pagination.totalPages);
        setPage(p);
      }
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { fetchFeedbacks(); }, [statusFilter]);

  const handleUpdateStatus = async (feedbackId: string, status: string) => {
    try {
      const res = await authFetch(`/api/admin/feedback/${feedbackId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (data.ok) { toast.success("Status updated"); fetchFeedbacks(page, statusFilter); }
      else toast.error(data.error);
    } catch {}
  };

  return (
    <div className="p-4 space-y-4">
      {/* Status filter chips */}
      <div className="flex gap-1.5 overflow-x-auto" style={{ scrollbarWidth: "none" }}>
        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={() => setStatusFilter("")}
          className={`chip ${!statusFilter ? "chip-active" : "chip-default"}`}
        >
          All
        </motion.button>
        {STATUS_OPTIONS.map((s) => (
          <motion.button
            key={s}
            whileTap={{ scale: 0.95 }}
            onClick={() => setStatusFilter(s)}
            className={`chip ${statusFilter === s ? "chip-active" : "chip-default"}`}
          >
            {s}
          </motion.button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-10">
          <div className="animate-spin h-5 w-5 border-2 border-t-transparent rounded-full" style={{ borderColor: "var(--tg-accent)", borderTopColor: "transparent" }} />
        </div>
      ) : feedbacks.length === 0 ? (
        <div className="text-center py-16">
          <Lightbulb className="w-10 h-10 mx-auto mb-3" style={{ color: "var(--tg-text-tertiary)" }} />
          <p className="text-sm font-medium" style={{ color: "var(--tg-text-secondary)" }}>No feedback</p>
        </div>
      ) : (
        <AnimatePresence>
          <motion.div variants={containerVariants} initial="hidden" animate="show" className="space-y-3">
            {feedbacks.map((f) => {
              const style = statusStyles[f.status] || statusStyles.new;
              return (
                <motion.div
                  key={f.id}
                  variants={itemVariants}
                  className="surface-card p-4 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium" style={{ color: "var(--tg-text-secondary)" }}>
                      {f.userNickname} · {f.region}
                    </span>
                    <span
                      className="chip"
                      style={{ background: style.bg, color: style.fg, border: "none" }}
                    >
                      {f.status}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed" style={{ color: "var(--tg-text)" }}>{f.content}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium flex items-center gap-1" style={{ color: "var(--tg-text-tertiary)" }}>
                      {f.type === "feature_request" ? (
                        <><Sparkles className="w-3 h-3" style={{ color: "#ffd54f" }} /> Feature Request</>
                      ) : (
                        <><MessageCircle className="w-3 h-3" style={{ color: "#4fc3f7" }} /> Feedback</>
                      )}
                    </span>
                    <select
                      value={f.status}
                      onChange={(e) => handleUpdateStatus(f.id, e.target.value)}
                      className="text-[11px] rounded-lg px-2 py-1 outline-none font-semibold"
                      style={{
                        background: "var(--tg-bg-secondary)",
                        color: "var(--tg-text-secondary)",
                        border: "1px solid var(--tg-border)",
                      }}
                    >
                      {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}
