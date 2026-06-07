// @ts-nocheck
// ============================================
// GNECT Admin Feedback — Feedback review
// ============================================

import { useState, useEffect } from "react";
import { Lightbulb, Pin, Eye } from "lucide-react";
import { authFetch } from "~/lib/store";
import { toast } from "sonner";

const STATUS_OPTIONS = ["new", "reviewed", "planned", "implemented"];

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
    <div className="p-3 space-y-3">
      {/* Status filter */}
      <div className="flex gap-1 overflow-x-auto no-scrollbar">
        <button
          onClick={() => setStatusFilter("")}
          className={`px-2.5 py-1 rounded-full text-[10px] font-semibold whitespace-nowrap ${
            !statusFilter ? "bg-[#00a884]/20 text-[#00a884]" : "bg-[#1e2f3a] text-[#8696a0]"
          }`}
        >All</button>
        {STATUS_OPTIONS.map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`px-2.5 py-1 rounded-full text-[10px] font-semibold whitespace-nowrap ${
              statusFilter === s ? "bg-[#00a884]/20 text-[#00a884]" : "bg-[#1e2f3a] text-[#8696a0]"
            }`}
          >{s}</button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-10"><div className="animate-spin h-5 w-5 border-2 border-[#00a884] border-t-transparent rounded-full" /></div>
      ) : feedbacks.length === 0 ? (
        <p className="text-center py-10 text-sm text-[#8696a0]">No feedback</p>
      ) : (
        <div className="space-y-2">
          {feedbacks.map((f) => (
            <div key={f.id} className="bg-[#1e2f3a] rounded-lg p-3 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#8696a0]">{f.userNickname} · {f.region}</span>
                <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                  f.status === "new" ? "bg-[#4fc3f7]/20 text-[#4fc3f7]" :
                  f.status === "reviewed" ? "bg-[#ffd54f]/20 text-[#ffd54f]" :
                  f.status === "planned" ? "bg-[#81c784]/20 text-[#81c784]" :
                  "bg-[#00a884]/20 text-[#00a884]"
                }`}>{f.status}</span>
              </div>
              <p className="text-sm text-[#e9edef]">{f.content}</p>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] text-[#8696a0]">{f.type === "feature_request" ? "💡 Feature Request" : "💬 Feedback"}</span>
                <select
                  value={f.status}
                  onChange={(e) => handleUpdateStatus(f.id, e.target.value)}
                  className="ml-auto text-[10px] bg-[#0d161b] text-[#8696a0] rounded px-1.5 py-0.5 outline-none"
                >
                  {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
