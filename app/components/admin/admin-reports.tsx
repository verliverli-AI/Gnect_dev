// @ts-nocheck
// ============================================
// GNECT Admin Reports — Report management
// ============================================

import { useState, useEffect } from "react";
import { AlertTriangle, CheckCircle, Ban, ShieldAlert, Trash2 } from "lucide-react";
import { authFetch } from "~/lib/store";
import { toast } from "sonner";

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
    { key: "dismiss", label: "Dismiss", icon: CheckCircle, color: "text-[#8696a0] bg-[#1e2f3a]" },
    { key: "warn", label: "Warn", icon: ShieldAlert, color: "text-[#ffd54f] bg-[#ffd54f]/20" },
    { key: "ban_user", label: "Ban", icon: Ban, color: "text-[#ff6b6b] bg-[#ff6b6b]/20" },
    { key: "ban_posting", label: "No Post", icon: ShieldAlert, color: "text-[#ff9800] bg-[#ff9800]/20" },
    ...(type === "post" ? [{ key: "delete_post", label: "Delete Post", icon: Trash2, color: "text-[#ff6b6b] bg-[#ff6b6b]/20" }] : []),
  ];

  return (
    <div className="p-3 space-y-3">
      {/* Type toggle */}
      <div className="flex gap-2">
        <button
          onClick={() => setType("user")}
          className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-colors ${
            type === "user" ? "bg-[#00a884]/20 text-[#00a884]" : "bg-[#1e2f3a] text-[#8696a0]"
          }`}
        >
          User Reports
        </button>
        <button
          onClick={() => setType("post")}
          className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-colors ${
            type === "post" ? "bg-[#00a884]/20 text-[#00a884]" : "bg-[#1e2f3a] text-[#8696a0]"
          }`}
        >
          Post Reports
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-10">
          <div className="animate-spin h-5 w-5 border-2 border-[#00a884] border-t-transparent rounded-full" />
        </div>
      ) : reports.length === 0 ? (
        <p className="text-center py-10 text-sm text-[#8696a0]">No reports</p>
      ) : (
        <div className="space-y-2">
          {reports.map((r) => (
            <div key={r.id} className="bg-[#1e2f3a] rounded-lg p-3 space-y-2">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  {type === "user" ? (
                    <>
                      <p className="text-sm text-[#e9edef]">
                        <span className="text-[#ff6b6b]">{r.reportedNickname}</span> reported by {r.reporterNickname}
                      </p>
                      <p className="text-xs text-[#8696a0] mt-0.5">Reason: {r.reason}</p>
                      {r.description && <p className="text-xs text-[#8696a0] mt-0.5">{r.description}</p>}
                    </>
                  ) : (
                    <>
                      <p className="text-sm text-[#e9edef]">
                        Post by <span className="text-[#ff6b6b]">{r.postAuthorNickname}</span> reported by {r.reporterNickname}
                      </p>
                      <p className="text-xs text-[#8696a0] mt-0.5 line-clamp-2">{r.postContent}</p>
                      <p className="text-xs text-[#8696a0] mt-0.5">Reason: {r.reason}</p>
                    </>
                  )}
                </div>
                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[#ff9800]/20 text-[#ff9800] font-semibold shrink-0 ml-2">
                  {r.status}
                </span>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap gap-1.5">
                {actions.map((a) => (
                  <button
                    key={a.key}
                    onClick={() => handleAction(r.id, a.key)}
                    className={`px-2 py-1 rounded text-[10px] font-semibold flex items-center gap-1 ${a.color}`}
                  >
                    <a.icon className="w-3 h-3" />
                    {a.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
