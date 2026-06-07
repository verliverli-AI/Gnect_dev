// @ts-nocheck
// ============================================
// GNECT Admin Action Log — Audit trail viewer
// ============================================

import { useState, useEffect } from "react";
import { ScrollText } from "lucide-react";
import { authFetch } from "~/lib/store";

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

  const actionColors: Record<string, string> = {
    ban_user: "text-[#ff6b6b]",
    unban_user: "text-[#00a884]",
    ban_posting: "text-[#ff9800]",
    unban_posting: "text-[#00a884]",
    delete_post: "text-[#ff6b6b]",
    pin_post: "text-[#ffd54f]",
    unpin_post: "text-[#8696a0]",
    resolve_error: "text-[#00a884]",
    support_reply: "text-[#4fc3f7]",
    support_close_conversation: "text-[#8696a0]",
    update_feedback: "text-[#ba68c8]",
  };

  return (
    <div className="p-3 space-y-3">
      {loading ? (
        <div className="flex justify-center py-10"><div className="animate-spin h-5 w-5 border-2 border-[#00a884] border-t-transparent rounded-full" /></div>
      ) : logs.length === 0 ? (
        <p className="text-center py-10 text-sm text-[#8696a0]">No actions logged</p>
      ) : (
        <div className="space-y-1.5">
          {logs.map((l) => (
            <div key={l.id} className="bg-[#1e2f3a] rounded-lg px-3 py-2">
              <div className="flex items-center gap-2">
                <span className={`text-xs font-semibold ${actionColors[l.action] || "text-[#e9edef]"}`}>
                  {l.action}
                </span>
                <span className="text-[10px] text-[#8696a0] ml-auto">{new Date(l.created_at).toLocaleString()}</span>
              </div>
              <p className="text-[10px] text-[#8696a0] mt-0.5">
                by {l.adminNickname} · {l.target_type}: {l.target_id}
              </p>
            </div>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button onClick={() => fetchLogs(page - 1)} disabled={page <= 1} className="px-3 py-1 rounded text-xs bg-[#1e2f3a] text-[#8696a0] disabled:opacity-30">Prev</button>
          <span className="text-xs text-[#8696a0]">{page}/{totalPages}</span>
          <button onClick={() => fetchLogs(page + 1)} disabled={page >= totalPages} className="px-3 py-1 rounded text-xs bg-[#1e2f3a] text-[#8696a0] disabled:opacity-30">Next</button>
        </div>
      )}
    </div>
  );
}
