// @ts-nocheck
// ============================================
// GNECT Admin Support — Support DM management
// ============================================

import { useState, useEffect } from "react";
import { LifeBuoy, Send, X, ChevronLeft, Trash2 } from "lucide-react";
import { authFetch } from "~/lib/store";
import { toast } from "sonner";

export function AdminSupport() {
  const [conversations, setConversations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedConv, setSelectedConv] = useState<any>(null);
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);

  const fetchConversations = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set("status", statusFilter);
      const res = await authFetch(`/api/admin/support?${params}`);
      const data = await res.json();
      if (data.ok) setConversations(data.data);
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { fetchConversations(); }, [statusFilter]);

  const fetchConversation = async (convId: string) => {
    try {
      const res = await authFetch(`/api/admin/support/${convId}`);
      const data = await res.json();
      if (data.ok) setSelectedConv(data.data);
    } catch {}
  };

  const handleReply = async () => {
    if (!replyText.trim() || !selectedConv || sending) return;
    setSending(true);
    try {
      const res = await authFetch(`/api/admin/support/${selectedConv.id}/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: replyText }),
      });
      const data = await res.json();
      if (data.ok) {
        setReplyText("");
        toast.success("Reply sent");
        fetchConversation(selectedConv.id);
      } else { toast.error(data.error); }
    } catch { toast.error("Failed to reply"); }
    finally { setSending(false); }
  };

  const handleClose = async (convId: string) => {
    if (!confirm("Close this conversation?")) return;
    try {
      const res = await authFetch(`/api/admin/support/${convId}/close`, { method: "POST" });
      if ((await res.json()).ok) { toast.success("Closed"); fetchConversations(); setSelectedConv(null); }
    } catch {}
  };

  const handleDelete = async (convId: string) => {
    if (!confirm("Delete this conversation?")) return;
    try {
      const res = await authFetch(`/api/admin/support/${convId}/delete`, { method: "DELETE" });
      if ((await res.json()).ok) { toast.success("Deleted"); fetchConversations(); setSelectedConv(null); }
    } catch {}
  };

  // Detail view
  if (selectedConv) {
    return (
      <div className="h-full flex flex-col">
        <div className="shrink-0 flex items-center gap-2 px-3 py-2 border-b border-[#1e2f3a]">
          <button onClick={() => setSelectedConv(null)} className="p-1 rounded hover:bg-[#1e2f3a]">
            <ChevronLeft className="w-4 h-4 text-[#00a884]" />
          </button>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-[#e9edef] truncate">{selectedConv.subject}</p>
            <p className="text-[10px] text-[#8696a0]">{selectedConv.user?.nickname} · {selectedConv.status}</p>
          </div>
          <div className="flex gap-1">
            <button onClick={() => handleClose(selectedConv.id)} className="px-2 py-1 rounded text-[10px] bg-[#ff9800]/20 text-[#ff9800] font-semibold">Close</button>
            <button onClick={() => handleDelete(selectedConv.id)} className="p-1 text-[#8696a0] hover:text-[#ff6b6b]"><Trash2 className="w-3.5 h-3.5" /></button>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2">
          {(selectedConv.messages || []).map((msg: any) => (
            <div key={msg.id} className={`flex ${msg.isFromAdmin ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[80%] rounded-lg px-3 py-2 ${
                msg.isFromAdmin ? "bg-[#00a884]/20 text-[#e9edef]" : "bg-[#1e2f3a] text-[#e9edef]"
              }`}>
                <p className="text-xs leading-relaxed">{msg.content}</p>
                <p className="text-[10px] text-[#8696a0] mt-0.5">
                  {msg.isFromAdmin ? "Admin" : selectedConv.user?.nickname} · {new Date(msg.createdAt).toLocaleString()}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="shrink-0 border-t border-[#1e2f3a] p-2 flex gap-2">
          <input
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder="Reply..."
            className="flex-1 bg-[#1e2f3a] text-[#e9edef] text-sm rounded-full px-3 py-2 outline-none placeholder:text-[#8696a0]/50"
            onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleReply()}
          />
          <button onClick={handleReply} disabled={!replyText.trim() || sending} className="p-2 rounded-full bg-[#00a884] text-[#0a1014] disabled:opacity-30">
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-3 space-y-3">
      <div className="flex gap-2">
        {["", "open", "replied", "closed"].map((s) => (
          <button
            key={s || "all"}
            onClick={() => setStatusFilter(s)}
            className={`px-2.5 py-1 rounded-full text-[10px] font-semibold ${
              statusFilter === s ? "bg-[#00a884]/20 text-[#00a884]" : "bg-[#1e2f3a] text-[#8696a0]"
            }`}
          >{s || "All"}</button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-10"><div className="animate-spin h-5 w-5 border-2 border-[#00a884] border-t-transparent rounded-full" /></div>
      ) : conversations.length === 0 ? (
        <p className="text-center py-10 text-sm text-[#8696a0]">No support tickets</p>
      ) : (
        <div className="space-y-2">
          {conversations.map((conv) => (
            <div
              key={conv.id}
              onClick={() => fetchConversation(conv.id)}
              className="bg-[#1e2f3a] rounded-lg p-3 cursor-pointer hover:bg-[#1e2f3a]/80 active:bg-[#1e2f3a]/60 transition-colors"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-semibold text-[#e9edef]">{conv.subject}</span>
                <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                  conv.status === "open" ? "bg-[#4fc3f7]/20 text-[#4fc3f7]" :
                  conv.status === "replied" ? "bg-[#00a884]/20 text-[#00a884]" :
                  "bg-[#8696a0]/20 text-[#8696a0]"
                }`}>{conv.status}</span>
              </div>
              <p className="text-xs text-[#8696a0]">{conv.user?.nickname} · {conv.user?.region}</p>
              {conv.last_message && (
                <p className="text-xs text-[#8696a0]/60 mt-1 line-clamp-1">{conv.last_message.content}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
