// @ts-nocheck
// ============================================
// GNECT Admin Users — User management table
// Telegram dark theme
// ============================================

import { useState, useEffect } from "react";
import { Shield, ShieldOff, Crown, Search, Ban, MessageSquare } from "lucide-react";
import { authFetch } from "~/lib/store";
import { toast } from "sonner";

interface AdminUser {
  id: string; nickname: string; age: number; country: string; region: string;
  role: string; availability: string; isBanned: boolean; isBannedPosting: boolean;
  isPremium: boolean; isEarlyAdopter: boolean; isOnline: boolean; lastSeen: string; createdAt: string;
}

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
    <div className="p-3 space-y-3">
      {/* Search */}
      <div className="flex gap-2">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search nickname..."
          className="flex-1 bg-[#1e2f3a] text-[#e9edef] text-sm rounded-lg px-3 py-2 outline-none placeholder:text-[#8696a0]/50"
          onKeyDown={(e) => e.key === "Enter" && fetchUsers(1, search)}
        />
        <button
          onClick={() => fetchUsers(1, search)}
          className="px-3 py-2 rounded-lg bg-[#00a884] text-[#0a1014] text-sm font-semibold active:scale-95 transition-transform"
        >
          <Search className="w-4 h-4" />
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-10">
          <div className="animate-spin h-5 w-5 border-2 border-[#00a884] border-t-transparent rounded-full" />
        </div>
      ) : (
        <div className="space-y-2">
          {users.map((u) => (
            <div key={u.id} className="bg-[#1e2f3a] rounded-lg p-3 space-y-2">
              <div className="flex items-center gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-semibold text-[#e9edef]">{u.nickname}</span>
                    {u.isOnline && <span className="w-2 h-2 rounded-full bg-[#00a884]" />}
                    {u.isBanned && <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[#ff6b6b]/20 text-[#ff6b6b] font-semibold">BANNED</span>}
                    {u.isBannedPosting && <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[#ff9800]/20 text-[#ff9800] font-semibold">NO POST</span>}
                  </div>
                  <div className="text-[10px] text-[#8696a0] mt-0.5">
                    {u.age}y · {u.role} · {u.country}/{u.region} · {u.availability}
                  </div>
                </div>
                <div className="flex items-center gap-0.5">
                  {u.isPremium && <Crown className="w-3.5 h-3.5 text-[#ffd54f]" />}
                  {u.isEarlyAdopter && <span className="text-[8px] px-1 py-0.5 rounded bg-[#ba68c8]/20 text-[#ba68c8]">EA</span>}
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() => handleBan(u.id, u.isBanned ? "unban" : "ban", "full")}
                  className={`px-2 py-1 rounded text-[10px] font-semibold ${
                    u.isBanned
                      ? "bg-[#00a884]/20 text-[#00a884]"
                      : "bg-[#ff6b6b]/20 text-[#ff6b6b]"
                  }`}
                >
                  {u.isBanned ? "Unban" : "Ban"}
                </button>
                <button
                  onClick={() => handleBan(u.id, u.isBannedPosting ? "unban" : "ban", "posting")}
                  className={`px-2 py-1 rounded text-[10px] font-semibold ${
                    u.isBannedPosting
                      ? "bg-[#00a884]/20 text-[#00a884]"
                      : "bg-[#ff9800]/20 text-[#ff9800]"
                  }`}
                >
                  {u.isBannedPosting ? "Allow Post" : "No Post"}
                </button>
                <button
                  onClick={() => handlePremium(u.id, "toggle_premium")}
                  className="px-2 py-1 rounded text-[10px] font-semibold bg-[#ffd54f]/20 text-[#ffd54f]"
                >
                  {u.isPremium ? "Remove Premium" : "Add Premium"}
                </button>
                <button
                  onClick={() => handlePremium(u.id, "toggle_early_adopter")}
                  className="px-2 py-1 rounded text-[10px] font-semibold bg-[#ba68c8]/20 text-[#ba68c8]"
                >
                  {u.isEarlyAdopter ? "Remove EA" : "Add EA"}
                </button>
              </div>
            </div>
          ))}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                onClick={() => fetchUsers(page - 1, search)}
                disabled={page <= 1}
                className="px-3 py-1 rounded text-xs bg-[#1e2f3a] text-[#8696a0] disabled:opacity-30"
              >
                Prev
              </button>
              <span className="text-xs text-[#8696a0]">{page}/{totalPages}</span>
              <button
                onClick={() => fetchUsers(page + 1, search)}
                disabled={page >= totalPages}
                className="px-3 py-1 rounded text-xs bg-[#1e2f3a] text-[#8696a0] disabled:opacity-30"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
