// @ts-nocheck
// ============================================
// GNECT Admin Users — User management table
// "Dark Bluish Telegram-Style with Ninja Glassmorphism"
// ============================================

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Shield, ShieldOff, Crown, Search, Ban, MessageSquare, UserCheck, UserX, Star, Sparkles } from "lucide-react";
import { authFetch } from "~/lib/store";
import { toast } from "sonner";

interface AdminUser {
  id: string; nickname: string; age: number; country: string; region: string;
  role: string; availability: string; isBanned: boolean; isBannedPosting: boolean;
  isPremium: boolean; isEarlyAdopter: boolean; isOnline: boolean; lastSeen: string; createdAt: string;
}

const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.03 } },
};

const itemVariants = {
  hidden: { opacity: 0, x: -8 },
  show: { opacity: 1, x: 0, transition: { type: "spring", damping: 22, stiffness: 300 } },
};

export function AdminUsers() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchUsers = async (p = 1, s = "") => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(p), limit: "20" });
      if (s) params.set("search", s);
      const res = await authFetch(`/api/admin/users?${params}`);
      const data = await res.json();
      if (data.ok) {
        setUsers(data.data.users);
        setTotalPages(data.data.pagination.totalPages);
        setPage(p);
      }
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { fetchUsers(); }, []);

  const handleBan = async (userId: string, action: "ban" | "unban", type: "full" | "posting") => {
    try {
      const res = await authFetch(`/api/admin/users/${userId}/ban`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, type, reason: type === "full" ? "Banned by admin" : "Posting ban" }),
      });
      const data = await res.json();
      if (data.ok) {
        toast.success(`User ${action === "ban" ? "banned" : "unbanned"} (${type})`);
        fetchUsers(page, search);
      } else {
        toast.error(data.error);
      }
    } catch { toast.error("Action failed"); }
  };

  const handlePremium = async (userId: string, action: "toggle_premium" | "toggle_early_adopter") => {
    try {
      const res = await authFetch(`/api/admin/users/${userId}/premium`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (data.ok) {
        toast.success(`${action.replace("_", " ")} toggled`);
        fetchUsers(page, search);
      } else {
        toast.error(data.error);
      }
    } catch { toast.error("Action failed"); }
  };

  return (
    <div className="p-4 space-y-4">
      {/* Search Bar */}
      <div className="flex gap-2">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: "var(--tg-text-tertiary)" }} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search nickname..."
            className="input-base"
            style={{ paddingLeft: "2.5rem" }}
            onKeyDown={(e) => e.key === "Enter" && fetchUsers(1, search)}
          />
        </div>
        <motion.button
          onClick={() => fetchUsers(1, search)}
          whileTap={{ scale: 0.95 }}
          className="btn-primary"
        >
          <Search className="w-4 h-4" />
        </motion.button>
      </div>

      {loading ? (
        <div className="flex justify-center py-10">
          <div className="animate-spin h-5 w-5 border-2 border-t-transparent rounded-full" style={{ borderColor: "var(--tg-accent)", borderTopColor: "transparent" }} />
        </div>
      ) : (
        <AnimatePresence>
          <motion.div variants={containerVariants} initial="hidden" animate="show" className="space-y-3">
            {users.map((u) => (
              <motion.div
                key={u.id}
                variants={itemVariants}
                className="surface-card-interactive p-4 space-y-3"
              >
                {/* User Info Row */}
                <div className="flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-sm font-bold" style={{ color: "var(--tg-text)" }}>{u.nickname}</span>
                      {u.isOnline && <div className="online-dot" />}
                      {u.isBanned && (
                        <span className="chip" style={{ background: "var(--tg-danger-soft)", color: "var(--tg-danger)", border: "none" }}>
                          BANNED
                        </span>
                      )}
                      {u.isBannedPosting && (
                        <span className="chip" style={{ background: "var(--tg-warning-soft)", color: "var(--tg-warning)", border: "none" }}>
                          NO POST
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] font-medium" style={{ color: "var(--tg-text-secondary)" }}>
                      {u.age}y · {u.role} · {u.country}/{u.region} · {u.availability}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {u.isPremium && (
                      <div className="w-6 h-6 rounded-md flex items-center justify-center" style={{ background: "rgba(255, 213, 79, 0.15)" }}>
                        <Crown className="w-3.5 h-3.5" style={{ color: "#ffd54f" }} />
                      </div>
                    )}
                    {u.isEarlyAdopter && (
                      <div className="w-6 h-6 rounded-md flex items-center justify-center" style={{ background: "rgba(186, 104, 200, 0.15)" }}>
                        <Sparkles className="w-3.5 h-3.5" style={{ color: "#ba68c8" }} />
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap gap-2">
                  <motion.button
                    whileTap={{ scale: 0.93 }}
                    onClick={() => handleBan(u.id, u.isBanned ? "unban" : "ban", "full")}
                    className="chip"
                    style={{
                      background: u.isBanned ? "var(--tg-accent-soft)" : "var(--tg-danger-soft)",
                      color: u.isBanned ? "var(--tg-accent)" : "var(--tg-danger)",
                      border: "none",
                    }}
                  >
                    {u.isBanned ? <UserCheck className="w-3 h-3" /> : <Ban className="w-3 h-3" />}
                    {u.isBanned ? "Unban" : "Ban"}
                  </motion.button>
                  <motion.button
                    whileTap={{ scale: 0.93 }}
                    onClick={() => handleBan(u.id, u.isBannedPosting ? "unban" : "ban", "posting")}
                    className="chip"
                    style={{
                      background: u.isBannedPosting ? "var(--tg-accent-soft)" : "var(--tg-warning-soft)",
                      color: u.isBannedPosting ? "var(--tg-accent)" : "var(--tg-warning)",
                      border: "none",
                    }}
                  >
                    {u.isBannedPosting ? "Allow Post" : "No Post"}
                  </motion.button>
                  <motion.button
                    whileTap={{ scale: 0.93 }}
                    onClick={() => handlePremium(u.id, "toggle_premium")}
                    className="chip"
                    style={{ background: "rgba(255, 213, 79, 0.12)", color: "#ffd54f", border: "none" }}
                  >
                    <Crown className="w-3 h-3" />
                    {u.isPremium ? "Remove Premium" : "Add Premium"}
                  </motion.button>
                  <motion.button
                    whileTap={{ scale: 0.93 }}
                    onClick={() => handlePremium(u.id, "toggle_early_adopter")}
                    className="chip"
                    style={{ background: "rgba(186, 104, 200, 0.12)", color: "#ba68c8", border: "none" }}
                  >
                    <Sparkles className="w-3 h-3" />
                    {u.isEarlyAdopter ? "Remove EA" : "Add EA"}
                  </motion.button>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </AnimatePresence>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-2 pb-4">
          <motion.button
            whileTap={{ scale: 0.93 }}
            onClick={() => fetchUsers(page - 1, search)}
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
            onClick={() => fetchUsers(page + 1, search)}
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
