// @ts-nocheck
// ============================================
// GNECT Support Screen — User support DM system
// Telegram dark theme
// ============================================

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { LifeBuoy, Plus, Send, ChevronLeft, X } from "lucide-react";
import { authFetch, useAuthStore } from "~/lib/store";
import { toast } from "sonner";

interface Conversation {
  id: string;
  subject: string;
  status: string;
  created_at: string;
  updated_at: string;
  last_message: { content: string; is_from_admin: boolean; created_at: string } | null;
}

const SUBJECTS = ["Account Issue", "Bug Report", "Safety Concern", "Feature Request", "Other"];

export function SupportScreen() {
  const { user } = useAuthStore();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [selectedConv, setSelectedConv] = useState<string | null>(null);

  const fetchConversations = async () => {
    try {
      const res = await authFetch("/api/support/list");
      const data = await res.json();
      if (data.ok) setConversations(data.data);
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { fetchConversations(); }, []);

  return (
    <div className="h-full flex flex-col" style={{ background: "var(--tg-bg)" }}>
      <AnimatePresence mode="wait">
        {selectedConv ? (
          <SupportConversationView
            convId={selectedConv}
            onBack={() => { setSelectedConv(null); fetchConversations(); }}
          />
        ) : (
          <motion.div
            key="list"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="h-full flex flex-col"
          >
            {/* Header */}
            <div className="shrink-0 flex items-center justify-between px-3 pt-2 pb-2 border-b border-[#1e2f3a]">
              <h2 className="text-lg font-bold text-[#e9edef] flex items-center gap-1.5">
                <LifeBuoy className="w-5 h-5 text-[#00a884]" />
                Support
              </h2>
              <button
                onClick={() => setShowCreate(true)}
                className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#00a884] text-[#0a1014] text-xs font-semibold active:scale-95 transition-transform"
              >
                <Plus className="w-3.5 h-3.5" /> New Ticket
              </button>
            </div>

            {/* Conversations list */}
            <div className="flex-1 min-h-0 overflow-y-auto">
              {loading ? (
                <div className="flex items-center justify-center py-20">
                  <div className="animate-spin h-6 w-6 border-2 border-[#00a884] border-t-transparent rounded-full" />
                </div>
              ) : conversations.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-[#8696a0]">
                  <LifeBuoy className="w-10 h-10 mb-3 opacity-30" />
                  <p className="text-sm">No support tickets</p>
                  <p className="text-xs mt-1 opacity-60">Need help? Create a ticket!</p>
                </div>
              ) : (
                <div className="divide-y divide-[#1e2f3a]">
                  {conversations.map((conv) => (
                    <button
                      key={conv.id}
                      onClick={() => setSelectedConv(conv.id)}
                      className="w-full text-left px-3 py-3 hover:bg-[#1e2f3a]/20 active:bg-[#1e2f3a]/40 transition-colors"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-semibold text-[#e9edef]">{conv.subject}</span>
                        <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                          conv.status === "open" ? "bg-[#4fc3f7]/20 text-[#4fc3f7]" :
                          conv.status === "replied" ? "bg-[#00a884]/20 text-[#00a884]" :
                          "bg-[#8696a0]/20 text-[#8696a0]"
                        }`}>{conv.status}</span>
                      </div>
                      {conv.last_message && (
                        <p className="text-xs text-[#8696a0] line-clamp-1">{conv.last_message.content}</p>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Create ticket sheet */}
      <AnimatePresence>
        {showCreate && (
          <CreateTicketSheet
            onClose={() => setShowCreate(false)}
            onCreated={() => { setShowCreate(false); fetchConversations(); }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// ====== Support Conversation Detail ======
function SupportConversationView({ convId, onBack }: { convId: string; onBack: () => void }) {
  const [messages, setMessages] = useState<any[]>([]);
  const [conversation, setConversation] = useState<any>(null);
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchMessages(); }, [convId]);

  const fetchMessages = async () => {
    try {
      const res = await authFetch(`/api/support/${convId}/messages`);
      const data = await res.json();
      if (data.ok) {
        setConversation(data.data.conversation);
        setMessages(data.data.messages);
      }
    } catch {} finally { setLoading(false); }
  };

  const handleReply = async () => {
    if (!replyText.trim() || replyText.trim().length < 20 || sending) return;
    setSending(true);
    try {
      const res = await authFetch(`/api/support/${convId}/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: replyText }),
      });
      const data = await res.json();
      if (data.ok) {
        setReplyText("");
        toast.success("Reply sent");
        fetchMessages();
      } else { toast.error(data.error); }
    } catch { toast.error("Failed to send"); }
    finally { setSending(false); }
  };

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin h-6 w-6 border-2 border-[#00a884] border-t-transparent rounded-full" /></div>;

  return (
    <div className="h-full flex flex-col">
      <div className="shrink-0 flex items-center gap-2 px-3 py-2 border-b border-[#1e2f3a]">
        <button onClick={onBack} className="p-1 rounded hover:bg-[#1e2f3a]"><ChevronLeft className="w-4 h-4 text-[#00a884]" /></button>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-[#e9edef] truncate">{conversation?.subject}</p>
          <p className="text-[10px] text-[#8696a0]">{conversation?.status}</p>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.isFromAdmin ? "justify-start" : "justify-end"}`}>
            <div className={`max-w-[80%] rounded-lg px-3 py-2 ${
              msg.isFromAdmin ? "bg-[#00a884]/10 text-[#e9edef] border border-[#00a884]/20" : "bg-[#1e2f3a] text-[#e9edef]"
            }`}>
              <p className="text-[10px] text-[#00a884] mb-0.5">{msg.isFromAdmin ? "🛡️ Support Team" : "You"}</p>
              <p className="text-xs leading-relaxed">{msg.content}</p>
              <p className="text-[10px] text-[#8696a0] mt-0.5">{new Date(msg.createdAt).toLocaleString()}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="shrink-0 border-t border-[#1e2f3a] p-2 flex gap-2">
        <input
          value={replyText}
          onChange={(e) => setReplyText(e.target.value)}
          placeholder="Reply (min 20 chars)..."
          className="flex-1 bg-[#1e2f3a] text-[#e9edef] text-sm rounded-full px-3 py-2 outline-none placeholder:text-[#8696a0]/50"
          onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleReply()}
        />
        <button onClick={handleReply} disabled={!replyText.trim() || replyText.trim().length < 20 || sending} className="p-2 rounded-full bg-[#00a884] text-[#0a1014] disabled:opacity-30">
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

// ====== Create Ticket Sheet ======
function CreateTicketSheet({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [subject, setSubject] = useState("");
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!subject || content.trim().length < 20 || submitting) return;
    setSubmitting(true);
    try {
      const res = await authFetch("/api/support/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, content: content.trim() }),
      });
      const data = await res.json();
      if (data.ok) { toast.success("Ticket created"); onCreated(); }
      else toast.error(data.error);
    } catch { toast.error("Failed to create ticket"); }
    finally { setSubmitting(false); }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        className="w-full max-w-lg bg-[#0d161b] rounded-t-2xl border-t border-[#1e2f3a]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#1e2f3a]">
          <h3 className="text-base font-bold text-[#e9edef]">New Support Ticket</h3>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-[#1e2f3a]"><X className="w-4 h-4 text-[#8696a0]" /></button>
        </div>
        <div className="px-4 py-3 space-y-3">
          <select value={subject} onChange={(e) => setSubject(e.target.value)} className="w-full bg-[#1e2f3a] text-[#e9edef] text-sm rounded-lg px-3 py-2.5 outline-none">
            <option value="">Select subject...</option>
            {SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Describe your issue (min 20 characters)..."
            rows={4}
            className="w-full bg-[#1e2f3a] text-[#e9edef] text-sm rounded-lg px-3 py-2.5 outline-none placeholder:text-[#8696a0]/50 resize-none"
          />
        </div>
        <div className="px-4 py-3 border-t border-[#1e2f3a]">
          <button onClick={handleSubmit} disabled={!subject || content.trim().length < 20 || submitting} className="w-full py-2.5 rounded-lg bg-[#00a884] text-[#0a1014] text-sm font-semibold disabled:opacity-30">
            {submitting ? "Creating..." : "Submit Ticket"}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
