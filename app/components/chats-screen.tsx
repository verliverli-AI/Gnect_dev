// @ts-nocheck
// ============================================
// GNECT Chats Screen — Chat list + Chat view
// Premium "Dark Bluish Telegram-Style"
// ============================================

import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MessageCircle, ArrowLeft, Send, Lock, Check, CheckCheck, Loader2, ImagePlus, Search } from "lucide-react";
import { useAuthStore, authFetch, type User } from "~/lib/store";
import { GeometricAvatar } from "~/components/geometric-avatar";
import { getMediaUrl } from "~/lib/media";
import { QUICK_REPLIES } from "~/lib/constants";
import { toast } from "sonner";

// ---- Types ----
interface ChatListItem {
  id: string;
  otherUser: { id: string; nickname: string; photo: string | null; isOnline: boolean };
  lastMessage: { content: string | null; sentAt: string; senderId: string; mediaType: string | null; isViewOnce: boolean } | null;
  unreadCount: number;
  lastMessageAt: string;
}

interface ChatMessage {
  id: string;
  senderId: string;
  content: string | null;
  mediaUrl: string | null;
  mediaType: string | null;
  isViewOnce: boolean;
  viewed: boolean;
  isUnsent: boolean;
  delivered: boolean;
  sentAt: string;
}

// ---- Helpers ----
function relativeTime(dateStr: string): string {
  const diffMs = Date.now() - new Date(dateStr).getTime();
  if (diffMs < 60000) return "now";
  const mins = Math.floor(diffMs / 60000);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  return days === 1 ? "yest" : `${days}d`;
}

function formatTime(dateStr: string): string {
  return new Date(dateStr).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
}

// ---- Main Component ----
export function ChatsScreen({ onUnreadCountChange }: { openChatWithUserId?: string | null; onChatOpened?: () => void; onUnreadCountChange?: (count: number) => void }) {
  const { user: currentUser } = useAuthStore();
  const [view, setView] = useState<"list" | "chat">("list");
  const [chats, setChats] = useState<ChatListItem[]>([]);
  const [chatsLoading, setChatsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  // Active chat state
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [activeChatUser, setActiveChatUser] = useState<ChatListItem["otherUser"] | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [messageText, setMessageText] = useState("");
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Fetch chats
  useEffect(() => {
    if (!currentUser) return;
    setChatsLoading(true);
    authFetch("/api/chat/list")
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) {
          setChats(d.data || []);
          const total = (d.data || []).reduce((sum: number, c: ChatListItem) => sum + c.unreadCount, 0);
          onUnreadCountChange?.(total);
        }
      })
      .catch(() => {})
      .finally(() => setChatsLoading(false));
  }, [currentUser, onUnreadCountChange]);

  // Open chat
  const openChat = useCallback(async (chatItem: ChatListItem) => {
    setActiveChatId(chatItem.id);
    setActiveChatUser(chatItem.otherUser);
    setView("chat");
    setMessagesLoading(true);

    try {
      const res = await authFetch(`/api/chat/${chatItem.id}/messages?limit=50`);
      const data = await res.json();
      if (data.ok) {
        setMessages(data.data || []);
        requestAnimationFrame(() => messagesEndRef.current?.scrollIntoView());
      }
    } catch {
      toast.error("Failed to load messages");
    } finally {
      setMessagesLoading(false);
    }
  }, []);

  // Open chat with user (create if needed)
  const openChatWithUser = useCallback(async (userId: string) => {
    try {
      const chatRes = await authFetch("/api/chat/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      const chatData = await chatRes.json();
      if (!chatData.ok) { toast.error(chatData.error || "Failed"); return; }

      const profileRes = await authFetch(`/api/profile/${userId}`);
      const profileData = await profileRes.json();
      const otherUser = profileData.ok
        ? { id: userId, nickname: profileData.data.nickname, photo: profileData.data.photos?.[0]?.catbox_url ? getMediaUrl(profileData.data.photos[0].catbox_url) : null, isOnline: profileData.data.is_online }
        : { id: userId, nickname: "User", photo: null, isOnline: false };

      openChat({ id: chatData.data.id, otherUser, lastMessage: null, unreadCount: 0, lastMessageAt: new Date().toISOString() });
    } catch {
      toast.error("Network error");
    }
  }, [openChat]);

  // Close chat
  const closeChat = useCallback(() => {
    setActiveChatId(null);
    setActiveChatUser(null);
    setView("list");
    setMessages([]);
    setMessageText("");
    // Refresh chats
    if (currentUser) {
      authFetch("/api/chat/list").then((r) => r.json()).then((d) => { if (d.ok) setChats(d.data || []); }).catch(() => {});
    }
  }, [currentUser]);

  // Send message
  const handleSend = useCallback(async () => {
    if (!activeChatId || !messageText.trim() || sending) return;
    const text = messageText.trim();
    setMessageText("");
    setSending(true);

    try {
      const res = await authFetch(`/api/chat/${activeChatId}/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: text }),
      });
      const data = await res.json();
      if (data.ok && data.data) {
        setMessages((prev) => [...prev, data.data]);
        requestAnimationFrame(() => messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }));
      } else {
        toast.error(data.error || "Failed to send");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setSending(false);
    }
  }, [activeChatId, messageText, sending]);

  // Mark as read when viewing
  useEffect(() => {
    if (!activeChatId || view !== "chat") return;
    const unreadIds = messages
      .filter((m) => m.senderId !== currentUser?.id && !m.viewed && m.mediaType !== "view_once_photo")
      .map((m) => m.id);
    if (unreadIds.length > 0) {
      authFetch(`/api/chat/${activeChatId}/mark-read`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messageIds: unreadIds }),
      }).catch(() => {});
      setMessages((prev) => prev.map((m) => unreadIds.includes(m.id) ? { ...m, viewed: true } : m));
    }
  }, [activeChatId, view, messages.length, currentUser]);

  // ---- Render: Chat View ----
  if (view === "chat" && activeChatUser) {
    const photoUrl = activeChatUser.photo;
    return (
      <div className="h-full flex flex-col" style={{ background: "var(--tg-bg)" }}>
        {/* Chat Header */}
        <div className="header-bar">
          <button onClick={closeChat}
            className="h-9 w-9 rounded-full flex items-center justify-center active:scale-90 transition-transform"
            style={{ color: "var(--tg-text)" }}
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="relative shrink-0">
            {photoUrl ? (
              <img src={photoUrl} alt={activeChatUser.nickname} className="w-9 h-9 rounded-full object-cover" />
            ) : (
              <GeometricAvatar nickname={activeChatUser.nickname} size={36} className="rounded-full" />
            )}
            {activeChatUser.isOnline && (
              <span className="online-dot absolute -bottom-0.5 -right-0.5" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-semibold truncate" style={{ color: "var(--tg-text)" }}>{activeChatUser.nickname}</h3>
            <p className="text-[10px]" style={{ color: activeChatUser.isOnline ? "var(--tg-online)" : "var(--tg-text-secondary)" }}>
              {activeChatUser.isOnline ? "Online" : "Offline"}
            </p>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-3 py-3">
          {messagesLoading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-6 h-6 animate-spin" style={{ color: "var(--tg-accent)" }} />
            </div>
          ) : messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3">
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center" style={{ background: "var(--tg-accent-soft)" }}>
                <Lock className="w-7 h-7" style={{ color: "var(--tg-accent)", opacity: 0.5 }} />
              </div>
              <p className="text-xs" style={{ color: "var(--tg-text-secondary)" }}>Messages are end-to-end encrypted</p>
            </div>
          ) : (
            messages.map((msg) => {
              const isMine = msg.senderId === currentUser?.id;
              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 4, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.15 }}
                  className={`flex ${isMine ? "justify-end" : "justify-start"} mb-2`}
                >
                  <div className={`max-w-[80%] ${isMine ? "bubble-sent" : "bubble-received"}`}>
                    <div className="px-3.5 py-2.5">
                      <p className="text-sm whitespace-pre-wrap break-words leading-relaxed" style={{ color: "var(--tg-text)" }}>
                        {msg.isUnsent ? "Message was unsent" : msg.content}
                      </p>
                      <div className={`flex items-center gap-1 mt-1 ${isMine ? "justify-end" : "justify-start"}`}>
                        <span className="text-[10px]" style={{ color: "var(--tg-text-secondary)", opacity: 0.6 }}>{formatTime(msg.sentAt)}</span>
                        {isMine && (
                          msg.viewed ? <CheckCheck className="w-3.5 h-3.5" style={{ color: "var(--tg-accent)" }} /> :
                          msg.delivered ? <CheckCheck className="w-3.5 h-3.5" style={{ color: "var(--tg-text-secondary)", opacity: 0.4 }} /> :
                          <Check className="w-3.5 h-3.5" style={{ color: "var(--tg-text-secondary)", opacity: 0.4 }} />
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Quick Replies */}
        <div className="shrink-0 flex gap-1.5 px-3 py-2 overflow-x-auto" style={{ borderTop: "1px solid var(--tg-border)", background: "var(--tg-bg-secondary)" }}>
          {QUICK_REPLIES.map((qr) => (
            <button key={qr} onClick={() => { setMessageText(qr); }}
              className="chip chip-default shrink-0"
              style={{ fontSize: "10px" }}
            >{qr}</button>
          ))}
        </div>

        {/* Input */}
        <div className="shrink-0 flex items-center gap-2 px-3 py-2.5" style={{ borderTop: "1px solid var(--tg-border)", background: "var(--tg-bg-secondary)" }}>
          <input
            value={messageText}
            onChange={(e) => setMessageText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
            placeholder="Message..."
            className="input-base"
            style={{ borderRadius: "var(--radius-full)", flex: 1 }}
          />
          <button
            onClick={handleSend}
            disabled={!messageText.trim() || sending}
            className="btn-primary shrink-0"
            style={{ borderRadius: "var(--radius-full)", width: "2.75rem", padding: 0, height: "2.75rem" }}
          >
            {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </div>
      </div>
    );
  }

  // ---- Render: Chat List ----
  const filteredChats = searchQuery
    ? chats.filter((c) => c.otherUser.nickname.toLowerCase().includes(searchQuery.toLowerCase()))
    : chats;

  return (
    <div className="h-full flex flex-col">
      {/* Search */}
      <div className="shrink-0 px-4 py-2.5" style={{ borderBottom: "1px solid var(--tg-border)" }}>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: "var(--tg-text-tertiary)" }} />
          <input
            placeholder="Search chats..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input-base"
            style={{ paddingLeft: "2.25rem" }}
          />
        </div>
      </div>

      {/* Chat List */}
      <div className="flex-1 overflow-y-auto overscroll-contain">
        {chatsLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-6 h-6 animate-spin" style={{ color: "var(--tg-accent)" }} />
          </div>
        ) : filteredChats.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center" style={{ background: "var(--tg-accent-soft)" }}>
              <MessageCircle className="w-7 h-7" style={{ color: "var(--tg-accent)" }} />
            </div>
            <h3 className="text-base font-semibold" style={{ color: "var(--tg-text)" }}>No chats yet</h3>
            <p className="text-xs" style={{ color: "var(--tg-text-secondary)" }}>Start a conversation from Discover</p>
          </div>
        ) : (
          <div className="space-y-1 px-2 py-2">
            {filteredChats.map((chat) => {
              const photoUrl = chat.otherUser.photo;
              return (
                <button
                  key={chat.id}
                  onClick={() => openChat(chat)}
                  className="surface-card-interactive w-full flex items-center gap-3 p-3 text-left"
                >
                  <div className="relative shrink-0">
                    {photoUrl ? (
                      <img src={photoUrl} alt={chat.otherUser.nickname} className="w-12 h-12 rounded-2xl object-cover" />
                    ) : (
                      <GeometricAvatar nickname={chat.otherUser.nickname} size={48} className="rounded-2xl" />
                    )}
                    {chat.otherUser.isOnline && (
                      <span className="online-dot absolute -bottom-0.5 -right-0.5" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold truncate" style={{ color: "var(--tg-text)" }}>{chat.otherUser.nickname}</h3>
                      <span className="text-[10px] shrink-0 ml-2" style={{ color: "var(--tg-text-secondary)" }}>
                        {chat.lastMessage ? relativeTime(chat.lastMessage.sentAt) : relativeTime(chat.lastMessageAt)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between mt-0.5">
                      <p className="text-xs truncate" style={{ color: "var(--tg-text-secondary)" }}>
                        {chat.lastMessage?.mediaType ? "🔏 Photo" : chat.lastMessage?.content || "No messages yet"}
                      </p>
                      {chat.unreadCount > 0 && (
                        <span className="badge shrink-0 ml-2">
                          {chat.unreadCount > 99 ? "99+" : chat.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
