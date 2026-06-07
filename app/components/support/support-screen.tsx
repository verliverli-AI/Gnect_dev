// @ts-nocheck
// ============================================
// GNECT Support Screen — User support DM system
// "Dark Bluish Telegram-Style with Ninja Glassmorphism"
// ============================================

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { LifeBuoy, Plus, Send, ChevronLeft, X, Clock, CheckCircle2, AlertCircle } from "lucide-react";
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

const STATUS_CONFIG: Record<string, { color: string; bg: string; icon: React.ReactNode }> = {
  open: { color: "var(--tg-accent)", bg: "var(--tg-accent-soft)", icon: <AlertCircle className="w-3 h-3" /> },
  replied: { color: "var(--tg-online)", bg: "rgba(0,214,143,0.12)", icon: <CheckCircle2 className="w-3 h-3" /> },
  closed: { color: "var(--tg-text-tertiary)", bg: "var(--tg-bg-secondary)", icon: <Clock className="w-3 h-3" /> },
};

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}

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
            <div
              className="glass shrink-0 flex items-center justify-between px-4 py-3"
              style={{ borderBottom: "1px solid var(--tg-border)" }}
            >
              <h2 className="text-lg font-bold flex items-center gap-2" style={{ color: "var(--tg-text)" }}>
                <LifeBuoy className="w-5 h-5" style={{ color: "var(--tg-accent)" }} />
                Support
              </h2>
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={() => setShowCreate(true)}
                className="btn-primary text-xs h-9"
              >
                <Plus className="w-3.5 h-3.5" />
                New Ticket
              </motion.button>
            </div>

            {/* Conversations list */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3">
              {loading ? (
                <div className="flex items-center justify-center py-24">
                  <div
                    className="h-8 w-8 border-2 rounded-full animate-spin"
                    style={{ borderColor: "var(--tg-accent)", borderTopColor: "transparent" }}
                  />
                </div>
              ) : conversations.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-24 gap-4">
                  <div
                    className="w-16 h-16 rounded-2xl flex items-center justify-center"
                    style={{ background: "var(--tg-surface)" }}
                  >
                    <LifeBuoy className="w-8 h-8" style={{ color: "var(--tg-text-tertiary)" }} />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-medium" style={{ color: "var(--tg-text-secondary)" }}>No support tickets</p>
                    <p className="text-xs mt-1" style={{ color: "var(--tg-text-tertiary)" }}>Need help? Create a ticket!</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  {conversations.map((conv, idx) => {
                    const statusCfg = STATUS_CONFIG[conv.status] || STATUS_CONFIG.closed;
                    return (
                      <motion.button
                        key={conv.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.04 }}
                        onClick={() => setSelectedConv(conv.id)}
                        className="surface-card-interactive w-full text-left p-3.5"
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-sm font-semibold" style={{ color: "var(--tg-text)" }}>
                            {conv.subject}
                          </span>
                          <span
                            className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full"
                            style={{ background: statusCfg.bg, color: statusCfg.color }}
                          >
                            {statusCfg.icon}
                            {conv.status}
                          </span>
                        </div>
                        {conv.last_message && (
                          <p
                            className="text-xs line-clamp-1 leading-relaxed"
                            style={{ color: "var(--tg-text-secondary)" }}
                          >
                            {conv.last_message.content}
                          </p>
                        )}
                        <p
                          className="text-[10px] mt-1.5 font-medium"
                          style={{ color: "var(--tg-text-tertiary)" }}
                        >
                          {timeAgo(conv.updated_at)}
                        </p>
                      </motion.button>
                    );
                  })}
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
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => { fetchMessages(); }, [convId]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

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

  if (loading) return (
    <div className="flex justify-center py-24">
      <div className="h-8 w-8 border-2 rounded-full animate-spin" style={{ borderColor: "var(--tg-accent)", borderTopColor: "transparent" }} />
    </div>
  );

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div
        className="glass shrink-0 flex items-center gap-2 px-3 py-3"
        style={{ borderBottom: "1px solid var(--tg-border)" }}
      >
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={onBack}
          className="h-9 w-9 rounded-full flex items-center justify-center"
          style={{ background: "var(--tg-surface)" }}
        >
          <ChevronLeft className="w-4 h-4" style={{ color: "var(--tg-accent)" }} />
        </motion.button>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold truncate" style={{ color: "var(--tg-text)" }}>
            {conversation?.subject}
          </p>
          <p className="text-[10px] font-medium" style={{ color: "var(--tg-text-tertiary)" }}>
            {conversation?.status}
          </p>
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 space-y-2.5">
        {messages.map((msg, idx) => (
          <motion.div
            key={msg.id}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.02 }}
            className={`flex ${msg.isFromAdmin ? "justify-start" : "justify-end"}`}
          >
            <div
              className={`max-w-[80%] px-3.5 py-2.5 ${
                msg.isFromAdmin ? "bubble-received" : "bubble-sent"
              }`}
            >
              <p
                className="text-[10px] font-bold mb-1 flex items-center gap-1"
                style={{ color: "var(--tg-accent)" }}
              >
                {msg.isFromAdmin ? "🛡️ Support Team" : "You"}
              </p>
              <p
                className="text-xs leading-relaxed whitespace-pre-wrap break-words"
                style={{ color: "var(--tg-text)" }}
              >
                {msg.content}
              </p>
              <p
                className="text-[10px] mt-1.5 text-right"
                style={{ color: "var(--tg-text-tertiary)" }}
              >
                {new Date(msg.createdAt).toLocaleString()}
              </p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Reply input */}
      <div
        className="shrink-0 p-3 flex gap-2 safe-bottom"
        style={{ borderTop: "1px solid var(--tg-border)", background: "var(--tg-bg-secondary)" }}
      >
        <input
          value={replyText}
          onChange={(e) => setReplyText(e.target.value)}
          placeholder="Reply (min 20 chars)..."
          className="input-base flex-1"
          style={{ borderRadius: "var(--radius-full)" }}
          onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleReply()}
        />
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={handleReply}
          disabled={!replyText.trim() || replyText.trim().length < 20 || sending}
          className="h-11 w-11 rounded-full flex items-center justify-center shrink-0"
          style={{
            background: "var(--tg-accent)",
            color: "var(--tg-bg)",
            opacity: (!replyText.trim() || replyText.trim().length < 20 || sending) ? 0.4 : 1,
          }}
        >
          <Send className="w-4 h-4" />
        </motion.button>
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
      className="fixed inset-0 z-50 flex items-end justify-center"
      style={{ background: "rgba(0,0,0,0.6)" }}
      onClick={onClose}
    >
      <motion.div
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        className="w-full max-w-lg glass rounded-t-2xl safe-bottom"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Handle */}
        <div className="flex justify-center pt-2 pb-0">
          <div className="w-8 h-1 rounded-full" style={{ background: "var(--tg-border-light)" }} />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: "1px solid var(--tg-border)" }}>
          <h3 className="text-base font-bold" style={{ color: "var(--tg-text)" }}>New Support Ticket</h3>
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={onClose}
            className="h-8 w-8 rounded-full flex items-center justify-center"
            style={{ background: "var(--tg-surface)" }}
          >
            <X className="w-4 h-4" style={{ color: "var(--tg-text-secondary)" }} />
          </motion.button>
        </div>

        {/* Form */}
        <div className="px-4 py-4 space-y-3">
          <select
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="input-base"
            style={{ appearance: "none" }}
          >
            <option value="">Select subject...</option>
            {SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Describe your issue (min 20 characters)..."
            rows={4}
            className="input-base resize-none"
            style={{ height: "auto", paddingTop: "0.75rem", paddingBottom: "0.75rem" }}
          />
        </div>

        {/* Submit */}
        <div className="px-4 py-3" style={{ borderTop: "1px solid var(--tg-border)" }}>
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={handleSubmit}
            disabled={!subject || content.trim().length < 20 || submitting}
            className="btn-primary w-full"
          >
            {submitting ? (
              <div className="h-4 w-4 border-2 rounded-full animate-spin" style={{ borderColor: "var(--tg-bg)", borderTopColor: "transparent" }} />
            ) : "Submit Ticket"}
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
}
