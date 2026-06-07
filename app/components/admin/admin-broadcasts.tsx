// @ts-nocheck
// ============================================
// GNECT Admin Broadcasts — Broadcast management
// "Dark Bluish Telegram-Style with Ninja Glassmorphism"
// ============================================

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Megaphone, Plus, Trash2, X, Send, MapPin, Eye, Zap, Info } from "lucide-react";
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

export function AdminBroadcasts() {
  const [broadcasts, setBroadcasts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const fetchBroadcasts = async () => {
    setLoading(true);
    try {
      const res = await authFetch("/api/admin/broadcast");
      const data = await res.json();
      if (data.ok) setBroadcasts(data.data);
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { fetchBroadcasts(); }, []);

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this broadcast?")) return;
    try {
      const res = await authFetch(`/api/admin/broadcast/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.ok) { toast.success("Broadcast deleted"); fetchBroadcasts(); }
    } catch {}
  };

  const handleCreate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const body = {
      title: (form.title as any).value,
      message: (form.message as any).value,
      level: (form.level as any).value,
      target_region: (form.target_region as any).value || undefined,
      target_country: (form.target_country as any).value || undefined,
      action_label: (form.action_label as any).value || undefined,
      action_url: (form.action_url as any).value || undefined,
    };

    try {
      const res = await authFetch("/api/admin/broadcast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data.ok) { toast.success("Broadcast sent"); setShowCreate(false); fetchBroadcasts(); }
      else toast.error(data.error);
    } catch { toast.error("Failed to send broadcast"); }
  };

  return (
    <div className="p-4 space-y-4">
      {/* Create Button */}
      <motion.button
        onClick={() => setShowCreate(true)}
        whileTap={{ scale: 0.97 }}
        className="btn-primary w-full"
      >
        <Plus className="w-4 h-4" /> New Broadcast
      </motion.button>

      {loading ? (
        <div className="flex justify-center py-10">
          <div className="animate-spin h-5 w-5 border-2 border-t-transparent rounded-full" style={{ borderColor: "var(--tg-accent)", borderTopColor: "transparent" }} />
        </div>
      ) : broadcasts.length === 0 ? (
        <div className="text-center py-16">
          <Megaphone className="w-10 h-10 mx-auto mb-3" style={{ color: "var(--tg-text-tertiary)" }} />
          <p className="text-sm font-medium" style={{ color: "var(--tg-text-secondary)" }}>No broadcasts</p>
          <p className="text-xs mt-1" style={{ color: "var(--tg-text-tertiary)" }}>Create one to reach all users</p>
        </div>
      ) : (
        <AnimatePresence>
          <motion.div variants={containerVariants} initial="hidden" animate="show" className="space-y-3">
            {broadcasts.map((b) => (
              <motion.div
                key={b.id}
                variants={itemVariants}
                className="surface-card p-4 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className="chip"
                      style={{
                        background: b.level === "urgent" ? "var(--tg-danger-soft)" : "rgba(79, 195, 247, 0.12)",
                        color: b.level === "urgent" ? "var(--tg-danger)" : "#4fc3f7",
                        border: "none",
                      }}
                    >
                      {b.level === "urgent" ? <Zap className="w-3 h-3" /> : <Info className="w-3 h-3" />}
                      {b.level}
                    </span>
                    <span className="text-sm font-bold" style={{ color: "var(--tg-text)" }}>{b.title}</span>
                  </div>
                  <motion.button
                    whileTap={{ scale: 0.9 }}
                    onClick={() => handleDelete(b.id)}
                    className="p-1.5 rounded-lg transition-colors"
                    style={{ color: "var(--tg-text-tertiary)" }}
                    onMouseEnter={(e) => e.currentTarget.style.color = "var(--tg-danger)"}
                    onMouseLeave={(e) => e.currentTarget.style.color = "var(--tg-text-tertiary)"}
                  >
                    <Trash2 className="w-4 h-4" />
                  </motion.button>
                </div>
                <p className="text-xs leading-relaxed" style={{ color: "var(--tg-text-secondary)" }}>{b.message}</p>
                <div className="flex items-center gap-3 text-[11px]" style={{ color: "var(--tg-text-tertiary)" }}>
                  {b.target_region && (
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> {b.target_region}
                    </span>
                  )}
                  <span className="flex items-center gap-1">
                    <Eye className="w-3 h-3" /> {b.ack_count}/{b.total_users} acked
                  </span>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </AnimatePresence>
      )}

      {/* Create broadcast modal */}
      <AnimatePresence>
        {showCreate && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ background: "rgba(0, 0, 0, 0.7)" }}
            onClick={() => setShowCreate(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="glass w-full max-w-sm space-y-4"
              style={{ borderRadius: "var(--radius-2xl)", padding: "1.5rem", border: "1px solid var(--tg-border)" }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: "var(--tg-accent-soft)" }}>
                    <Megaphone className="w-4 h-4" style={{ color: "var(--tg-accent)" }} />
                  </div>
                  <h3 className="text-sm font-bold" style={{ color: "var(--tg-text)" }}>New Broadcast</h3>
                </div>
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setShowCreate(false)}
                  className="p-1.5 rounded-lg"
                  style={{ color: "var(--tg-text-tertiary)" }}
                >
                  <X className="w-4 h-4" />
                </motion.button>
              </div>

              <form onSubmit={handleCreate} className="space-y-3">
                <input name="title" placeholder="Title" required className="input-base" />
                <textarea
                  name="message"
                  placeholder="Message"
                  rows={3}
                  required
                  className="input-base"
                  style={{ height: "auto", padding: "0.75rem 1rem", resize: "none" }}
                />
                <select
                  name="level"
                  className="input-base"
                  style={{ appearance: "auto" }}
                >
                  <option value="info">Info</option>
                  <option value="urgent">Urgent</option>
                </select>
                <input name="target_region" placeholder="Target region (optional)" className="input-base" />
                <input name="target_country" placeholder="Target country (optional)" className="input-base" />
                <input name="action_label" placeholder="Action button label (optional)" className="input-base" />
                <input name="action_url" placeholder="Action button URL (optional)" className="input-base" />
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.97 }}
                  className="btn-primary w-full"
                >
                  <Send className="w-4 h-4" />
                  Send Broadcast
                </motion.button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
