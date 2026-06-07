// @ts-nocheck
// ============================================
// GNECT Admin Broadcasts — Broadcast management
// ============================================

import { useState, useEffect } from "react";
import { Megaphone, Plus, Trash2, X } from "lucide-react";
import { authFetch } from "~/lib/store";
import { toast } from "sonner";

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
    <div className="p-3 space-y-3">
      <button
        onClick={() => setShowCreate(true)}
        className="w-full py-2.5 rounded-lg bg-[#00a884] text-[#0a1014] text-sm font-semibold flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
      >
        <Plus className="w-4 h-4" /> New Broadcast
      </button>

      {loading ? (
        <div className="flex justify-center py-10">
          <div className="animate-spin h-5 w-5 border-2 border-[#00a884] border-t-transparent rounded-full" />
        </div>
      ) : broadcasts.length === 0 ? (
        <p className="text-center py-10 text-sm text-[#8696a0]">No broadcasts</p>
      ) : (
        <div className="space-y-2">
          {broadcasts.map((b) => (
            <div key={b.id} className="bg-[#1e2f3a] rounded-lg p-3 space-y-1">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-1.5">
                  <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                    b.level === "urgent" ? "bg-[#ff6b6b]/20 text-[#ff6b6b]" : "bg-[#4fc3f7]/20 text-[#4fc3f7]"
                  }`}>{b.level}</span>
                  <span className="text-sm font-semibold text-[#e9edef]">{b.title}</span>
                </div>
                <button onClick={() => handleDelete(b.id)} className="text-[#8696a0] hover:text-[#ff6b6b] transition-colors">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-xs text-[#8696a0] line-clamp-2">{b.message}</p>
              <div className="flex items-center gap-2 text-[10px] text-[#8696a0]">
                {b.target_region && <span>📍 {b.target_region}</span>}
                <span>👁 {b.ack_count}/{b.total_users} acked</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create broadcast modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={() => setShowCreate(false)}>
          <div className="bg-[#1a2731] rounded-xl p-4 mx-4 w-full max-w-sm border border-[#1e2f3a] space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#e9edef]">New Broadcast</h3>
              <button onClick={() => setShowCreate(false)} className="text-[#8696a0]"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleCreate} className="space-y-2">
              <input name="title" placeholder="Title" required className="w-full bg-[#0d161b] text-[#e9edef] text-sm rounded-lg px-3 py-2 outline-none" />
              <textarea name="message" placeholder="Message" rows={3} required className="w-full bg-[#0d161b] text-[#e9edef] text-sm rounded-lg px-3 py-2 outline-none resize-none" />
              <select name="level" className="w-full bg-[#0d161b] text-[#e9edef] text-sm rounded-lg px-3 py-2 outline-none">
                <option value="info">Info</option>
                <option value="urgent">Urgent</option>
              </select>
              <input name="target_region" placeholder="Target region (optional)" className="w-full bg-[#0d161b] text-[#e9edef] text-sm rounded-lg px-3 py-2 outline-none" />
              <input name="target_country" placeholder="Target country (optional)" className="w-full bg-[#0d161b] text-[#e9edef] text-sm rounded-lg px-3 py-2 outline-none" />
              <input name="action_label" placeholder="Action button label (optional)" className="w-full bg-[#0d161b] text-[#e9edef] text-sm rounded-lg px-3 py-2 outline-none" />
              <input name="action_url" placeholder="Action button URL (optional)" className="w-full bg-[#0d161b] text-[#e9edef] text-sm rounded-lg px-3 py-2 outline-none" />
              <button type="submit" className="w-full py-2 rounded-lg bg-[#00a884] text-[#0a1014] text-sm font-semibold">Send Broadcast</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
