// @ts-nocheck
// ============================================
// GNECT Admin Support — Support DM management
// "Dark Bluish Telegram-Style with Ninja Glassmorphism"
// ============================================

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { LifeBuoy, Send, X, ChevronLeft, Trash2, XCircle, Clock, CheckCheck, MessageCircle } from "lucide-react";
import { authFetch } from "~/lib/store";
import { toast } from "sonner";

const statusStyles: Record<string, { bg: string; fg: string }> = {
  open: { bg: "rgba(79, 195, 247, 0.12)", fg: "#4fc3f7" },
  replied: { bg: "var(--tg-accent-soft)", fg: "var(--tg-accent)" },
  closed: { bg: "rgba(107, 127, 149, 0.12)", fg: "var(--tg-text-secondary)" },
};

const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.04 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { type: "spring", damping: 22, stiffness: 300 } },
};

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

  // Detail view — Chat-style conversation
  if (selectedConv) {
    const convStatusStyle = statusStyles[selectedConv.status] || statusStyles.open;
    return (
      <div className="h-full flex flex-col">
        {/* Chat header */}
        <div
          className="glass shrink-0 flex items-center gap-3 px-4 py-3"
          style={{ borderBottom: "1px solid var(--tg-border)" }}
        >
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => setSelectedConv(null)}
            className="p-2 rounded-xl"
            style={{ background: "var(--tg-accent-soft)", color: "var(--tg-accent)" }}
          >
            <ChevronLeft className="w-4 h-4" />
          </motion.button>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold truncate" style={{ color: "var(--tg-text)" }}>{selectedConv.subject}</p>
            <div className="flex items-center gap-2">
              <span className="text-[11px]" style={{ color: "var(--tg-text-tertiary)" }}>{selectedConv.user?.nickname}</span>
              <span className="chip" style={{ background: convStatusStyle.bg, color: convStatusStyle.fg, border: "none" }}>
                {selectedConv.status}
              </span>
            </div>
          </div>
          <div className="flex gap-1.5">
            <motion.button
              whileTap={{ scale: 0.93 }}
              onClick={() => handleClose(selectedConv.id)}
              className="chip"
              style={{ background: "var(--tg-warning-soft)", color: "var(--tg-warning)", border: "none" }}
            >
              <XCircle className="w-3 h-3" /> Close
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => handleDelete(selectedConv.id)}
              className="p-1.5 rounded-lg"
              style={{ color: "var(--tg-text-tertiary)" }}
            >
              <Trash2 className="w-4 h-4" />
            </motion.button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3" style={{ WebkitOverflowScrolling: "touch" }}>
          {(selectedConv.messages || []).map((msg: any) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex ${msg.isFromAdmin ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[80%] px-4 py-2.5 ${
                  msg.isFromAdmin ? "bubble-sent" : "bubble-received"
                }`}
                style={{ border: msg.isFromAdmin ? "none" : "1px solid var(--tg-border)" }}
              >
                <p className="text-sm leading-relaxed" style={{ color: "var(--tg-text)" }}>{msg.content}</p>
                <p className="text-[10px] mt-1" style={{ color: "var(--tg-text-tertiary)" }}>
                  {msg.isFromAdmin ? "Admin" : selectedConv.user?.nickname} · {new Date(msg.createdAt).toLocaleString()}
                </p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Reply input */}
        <div
          className="shrink-0 p-3 flex gap-2 items-center"
          style={{ borderTop: "1px solid var(--tg-border)", background: "var(--tg-bg-secondary)" }}
        >
          <input
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder="Reply..."
            className="input-base flex-1"
            style={{ borderRadius: "var(--radius-full)" }}
            onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleReply()}
          />
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={handleReply}
            disabled={!replyText.trim() || sending}
            className="btn-primary"
            style={{ width: "2.75rem", padding: 0, borderRadius: "var(--radius-full)", opacity: !replyText.trim() || sending ? 0.4 : 1 }}
          >
            <Send className="w-4 h-4" />
          </motion.button>
        </div>
      </div>
    );
  }

  // List view
  return (
    <div className="p-4 space-y-4">
      {/* Status filter */}
      <div className="flex gap-1.5 overflow-x-auto" style={{ scrollbarWidth: "none" }}>
        {[
          { key: "", label: "All", icon: MessageCircle },
          { key: "open", label: "Open", icon: Clock },
          { key: "replied", label: "Replied", icon: CheckCheck },
          { key: "closed", label: "Closed", icon: XCircle },
        ].map((s) => (
          <motion.button
            key={s.key || "all"}
            whileTap={{ scale: 0.95 }}
            onClick={() => setStatusFilter(s.key)}
            className={`chip ${statusFilter === s.key ? "chip-active" : "chip-default"}`}
          >
            <s.icon className="w-3 h-3" />
            {s.label}
          </motion.button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-10">
          <div className="animate-spin h-5 w-5 border-2 border-t-transparent rounded-full" style={{ borderColor: "var(--tg-accent)", borderTopColor: "transparent" }} />
        </div>
      ) : conversations.length === 0 ? (
        <div className="text-center py-16">
          <LifeBuoy className="w-10 h-10 mx-auto mb-3" style={{ color: "var(--tg-text-tertiary)" }} />
          <p className="text-sm font-medium" style={{ color: "var(--tg-text-secondary)" }}>No support tickets</p>
        </div>
      ) : (
        <AnimatePresence>
          <motion.div variants={containerVariants} initial="hidden" animate="show" className="space-y-3">
            {conversations.map((conv) => {
              const convStatusStyle = statusStyles[conv.status] || statusStyles.open;
              return (
                <motion.div
                  key={conv.id}
                  variants={itemVariants}
                  onClick={() => fetchConversation(conv.id)}
                  className="surface-card-interactive p-4 cursor-pointer space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold truncate" style={{ color: "var(--tg-text)" }}>{conv.subject}</span>
                    <span className="chip shrink-0" style={{ background: convStatusStyle.bg, color: convStatusStyle.fg, border: "none" }}>
                      {conv.status}
                    </span>
                  </div>
                  <p className="text-[11px]" style={{ color: "var(--tg-text-secondary)" }}>{conv.user?.nickname} · {conv.user?.region}</p>
                  {conv.last_message && (
                    <p className="text-xs truncate" style={{ color: "var(--tg-text-tertiary)" }}>{conv.last_message.content}</p>
                  )}
                </motion.div>
              );
            })}
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}
