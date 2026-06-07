// @ts-nocheck
// ============================================
// GNECT Admin Errors — Error tracking
// ============================================

import { useState, useEffect } from "react";
import { Bug, CheckCircle } from "lucide-react";
import { authFetch } from "~/lib/store";
import { toast } from "sonner";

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
    <div className="p-3 space-y-3">
      <div className="flex gap-2">
        <button
          onClick={() => setResolvedFilter("false")}
          className={`flex-1 py-2 rounded-lg text-sm font-semibold ${resolvedFilter === "false" ? "bg-[#ff6b6b]/20 text-[#ff6b6b]" : "bg-[#1e2f3a] text-[#8696a0]"}`}
        >Unresolved</button>
        <button
          onClick={() => setResolvedFilter("true")}
          className={`flex-1 py-2 rounded-lg text-sm font-semibold ${resolvedFilter === "true" ? "bg-[#00a884]/20 text-[#00a884]" : "bg-[#1e2f3a] text-[#8696a0]"}`}
        >Resolved</button>
      </div>

      {loading ? (
        <div className="flex justify-center py-10"><div className="animate-spin h-5 w-5 border-2 border-[#00a884] border-t-transparent rounded-full" /></div>
      ) : errors.length === 0 ? (
        <p className="text-center py-10 text-sm text-[#8696a0]">No errors</p>
      ) : (
        <div className="space-y-2">
          {errors.map((e) => (
            <div key={e.id} className={`bg-[#1e2f3a] rounded-lg p-3 space-y-1 ${e.is_resolved ? "opacity-50" : ""}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                      e.type === "frontend_crash" ? "bg-[#ff6b6b]/20 text-[#ff6b6b]" :
                      e.type === "api_error" ? "bg-[#ff9800]/20 text-[#ff9800]" :
                      "bg-[#4fc3f7]/20 text-[#4fc3f7]"
                    }`}>{e.type}</span>
                    <span className="text-[10px] text-[#8696a0]">×{e.count}</span>
                  </div>
                  <p className="text-xs text-[#e9edef] mt-1 line-clamp-2">{e.message}</p>
                  {e.screen && <p className="text-[10px] text-[#8696a0] mt-0.5">Screen: {e.screen}</p>}
                </div>
                {!e.is_resolved && (
                  <button onClick={() => handleResolve(e.id)} className="shrink-0 p-1.5 rounded-full bg-[#00a884]/20 text-[#00a884]">
                    <CheckCircle className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
