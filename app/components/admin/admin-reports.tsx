// @ts-nocheck
// ============================================
// GNECT Admin Reports — Report management
// "Dark Bluish Telegram-Style with Ninja Glassmorphism"
// ============================================

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, CheckCircle, Ban, ShieldAlert, Trash2, UserX, FileWarning } from "lucide-react";
import { authFetch } from "~/lib/store";
import { toast } from "sonner";

const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.04 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { type: "spring", damping: 22, stiffness: 300 } },
};

export function AdminReports() {
  const [type, setType] = useState<"user" | "post">("user");
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchReports = async (t = type, p = 1) => {
    setLoading(true);
    try {
      const res = await authFetch(`/api/admin/reports?type=${t}&page=${p}`);
      const data = await res.json();
      if (data.ok) {
        setReports(data.data.reports);
        setTotalPages(data.data.pagination.totalPages);
        setPage(p);
      }
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { fetchReports(); }, [type]);

  const handleAction = async (reportId: string, action: string) => {
    try {
      const res = await authFetch(`/api/admin/reports/${reportId}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, reportType: type }),
      });
      const data = await res.json();
      if (data.ok) {
        toast.success(`Action: ${action}`);
        fetchReports(type, page);
      } else {
        toast.error(data.error);
      }
    } catch { toast.error("Action failed"); }
  };

  const actions = [
    { key: "dismiss", label: "Dismiss", icon: CheckCircle, bg: "var(--tg-bg-secondary)", fg: "var(--tg-text-secondary)" },
    { key: "warn", label: "Warn", icon: ShieldAlert, bg: "var(--tg-warning-soft)", fg: "var(--tg-warning)" },
    { key: "ban_user", label: "Ban", icon: Ban, bg: "var(--tg-danger-soft)", fg: "var(--tg-danger)" },
    { key: "ban_posting", label: "No Post", icon: ShieldAlert, bg: "var(--tg-warning-soft)", fg: "var(--tg-warning)" },
    ...(type === "post" ? [{ key: "delete_post", label: "Delete Post", icon: Trash2, bg: "var(--tg-danger-soft)", fg: "var(--tg-danger)" }] : []),
  ];

  return (
    <div className="p-4 space-y-4">
      {/* Type toggle */}
      <div className="flex gap-2">
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={() => setType("user")}
          className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
            type === "user" ? "chip-active" : "chip-default"
          }`}
          style={type === "user" ? {} : { background: "var(--tg-surface)", borderRadius: "var(--radius-xl)" }}
        >
          <UserX className="w-4 h-4" />
          User Reports
        </motion.button>
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={() => setType("post")}
          className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
            type === "post" ? "chip-active" : "chip-default"
          }`}
          style={type === "post" ? {} : { background: "var(--tg-surface)", borderRadius: "var(--radius-xl)" }}
        >
          <FileWarning className="w-4 h-4" />
          Post Reports
        </motion.button>
      </div>

      {loading ? (
        <div className="flex justify-center py-10">
          <div className="animate-spin h-5 w-5 border-2 border-t-transparent rounded-full" style={{ borderColor: "var(--tg-accent)", borderTopColor: "transparent" }} />
        </div>
      ) : reports.length === 0 ? (
        <div className="text-center py-16">
          <CheckCircle className="w-10 h-10 mx-auto mb-3" style={{ color: "var(--tg-accent)" }} />
          <p className="text-sm font-medium" style={{ color: "var(--tg-text-secondary)" }}>No reports</p>
          <p className="text-xs mt-1" style={{ color: "var(--tg-text-tertiary)" }}>Everything looks clean</p>
        </div>
      ) : (
        <AnimatePresence>
          <motion.div variants={containerVariants} initial="hidden" animate="show" className="space-y-3">
            {reports.map((r) => (
              <motion.div
                key={r.id}
                variants={itemVariants}
                className="surface-card p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    {type === "user" ? (
                      <>
                        <p className="text-sm" style={{ color: "var(--tg-text)" }}>
                          <span className="font-bold" style={{ color: "var(--tg-danger)" }}>{r.reportedNickname}</span>{" "}
                          <span style={{ color: "var(--tg-text-secondary)" }}>reported by</span>{" "}
                          <span className="font-semibold" style={{ color: "var(--tg-text)" }}>{r.reporterNickname}</span>
                        </p>
                        <p className="text-xs mt-1" style={{ color: "var(--tg-text-secondary)" }}>Reason: {r.reason}</p>
                        {r.description && <p className="text-xs mt-0.5" style={{ color: "var(--tg-text-tertiary)" }}>{r.description}</p>}
                      </>
                    ) : (
                      <>
                        <p className="text-sm" style={{ color: "var(--tg-text)" }}>
                          Post by <span className="font-bold" style={{ color: "var(--tg-danger)" }}>{r.postAuthorNickname}</span>{" "}
                          <span style={{ color: "var(--tg-text-secondary)" }}>reported by</span>{" "}
                          <span className="font-semibold" style={{ color: "var(--tg-text)" }}>{r.reporterNickname}</span>
                        </p>
                        <p className="text-xs mt-1 line-clamp-2" style={{ color: "var(--tg-text-secondary)" }}>{r.postContent}</p>
                        <p className="text-xs mt-0.5" style={{ color: "var(--tg-text-tertiary)" }}>Reason: {r.reason}</p>
                      </>
                    )}
                  </div>
                  <span className="chip shrink-0" style={{ background: "var(--tg-warning-soft)", color: "var(--tg-warning)", border: "none" }}>
                    {r.status}
                  </span>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap gap-2">
                  {actions.map((a) => (
                    <motion.button
                      key={a.key}
                      whileTap={{ scale: 0.93 }}
                      onClick={() => handleAction(r.id, a.key)}
                      className="chip"
                      style={{ background: a.bg, color: a.fg, border: "none" }}
                    >
                      <a.icon className="w-3 h-3" />
                      {a.label}
                    </motion.button>
                  ))}
                </div>
              </motion.div>
            ))}
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}
