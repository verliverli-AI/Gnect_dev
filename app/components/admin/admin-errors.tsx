// @ts-nocheck
// ============================================
// GNECT Admin Errors — Error tracking
// "Dark Bluish Telegram-Style with Ninja Glassmorphism"
// ============================================

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bug, CheckCircle, AlertOctagon, AlertTriangle, Info } from "lucide-react";
import { authFetch } from "~/lib/store";
import { toast } from "sonner";

const errorTypeStyles: Record<string, { bg: string; fg: string }> = {
  frontend_crash: { bg: "var(--tg-danger-soft)", fg: "var(--tg-danger)" },
  api_error: { bg: "var(--tg-warning-soft)", fg: "var(--tg-warning)" },
  runtime_error: { bg: "rgba(79, 195, 247, 0.12)", fg: "#4fc3f7" },
};

const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.04 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { type: "spring", damping: 22, stiffness: 300 } },
};

export function AdminErrors() {
  const [errors, setErrors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [resolvedFilter, setResolvedFilter] = useState<string>("false");

  const fetchErrors = async (resolved = "false") => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: "20" });
      if (resolved) params.set("is_resolved", resolved);
      const res = await authFetch(`/api/admin/errors?${params}`);
      const data = await res.json();
      if (data.ok) setErrors(data.data.errors);
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { fetchErrors(resolvedFilter); }, [resolvedFilter]);

  const handleResolve = async (errorId: string) => {
    try {
      const res = await authFetch(`/api/admin/errors/${errorId}/resolve`, { method: "POST" });
      const data = await res.json();
      if (data.ok) { toast.success("Error resolved"); fetchErrors(resolvedFilter); }
    } catch {}
  };

  return (
    <div className="p-4 space-y-4">
      {/* Filter toggle */}
      <div className="flex gap-2">
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={() => setResolvedFilter("false")}
          className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
            resolvedFilter === "false" ? "chip-active" : "chip-default"
          }`}
          style={resolvedFilter === "false" ? {} : { background: "var(--tg-surface)", borderRadius: "var(--radius-xl)" }}
        >
          <AlertOctagon className="w-4 h-4" />
          Unresolved
        </motion.button>
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={() => setResolvedFilter("true")}
          className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
            resolvedFilter === "true" ? "chip-active" : "chip-default"
          }`}
          style={resolvedFilter === "true" ? {} : { background: "var(--tg-surface)", borderRadius: "var(--radius-xl)" }}
        >
          <CheckCircle className="w-4 h-4" />
          Resolved
        </motion.button>
      </div>

      {loading ? (
        <div className="flex justify-center py-10">
          <div className="animate-spin h-5 w-5 border-2 border-t-transparent rounded-full" style={{ borderColor: "var(--tg-accent)", borderTopColor: "transparent" }} />
        </div>
      ) : errors.length === 0 ? (
        <div className="text-center py-16">
          <CheckCircle className="w-10 h-10 mx-auto mb-3" style={{ color: "var(--tg-accent)" }} />
          <p className="text-sm font-medium" style={{ color: "var(--tg-text-secondary)" }}>No errors</p>
          <p className="text-xs mt-1" style={{ color: "var(--tg-text-tertiary)" }}>System is running smoothly</p>
        </div>
      ) : (
        <AnimatePresence>
          <motion.div variants={containerVariants} initial="hidden" animate="show" className="space-y-3">
            {errors.map((e) => {
              const style = errorTypeStyles[e.type] || errorTypeStyles.runtime_error;
              return (
                <motion.div
                  key={e.id}
                  variants={itemVariants}
                  className="surface-card p-4 space-y-2"
                  style={{ opacity: e.is_resolved ? 0.5 : 1 }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className="chip" style={{ background: style.bg, color: style.fg, border: "none" }}>
                          <Bug className="w-3 h-3" />
                          {e.type}
                        </span>
                        <span className="text-[11px] font-bold" style={{ color: "var(--tg-text-tertiary)" }}>
                          ×{e.count}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed" style={{ color: "var(--tg-text)" }}>{e.message}</p>
                      {e.screen && (
                        <p className="text-[11px] mt-1" style={{ color: "var(--tg-text-tertiary)" }}>
                          Screen: {e.screen}
                        </p>
                      )}
                    </div>
                    {!e.is_resolved && (
                      <motion.button
                        whileTap={{ scale: 0.9 }}
                        onClick={() => handleResolve(e.id)}
                        className="shrink-0 p-2 rounded-xl transition-colors"
                        style={{ background: "var(--tg-accent-soft)", color: "var(--tg-accent)" }}
                      >
                        <CheckCircle className="w-5 h-5" />
                      </motion.button>
                    )}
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
