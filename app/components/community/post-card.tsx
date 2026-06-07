// @ts-nocheck
// ============================================
// GNECT Post Card — Individual post in community feed
// "Dark Bluish Telegram-Style with Ninja Glassmorphism"
// ============================================

import { motion } from "framer-motion";
import { ArrowBigUp, MessageSquare, Clock, Pin, Trash2, Flame } from "lucide-react";
import { authFetch } from "~/lib/store";
import { toast } from "sonner";

interface Post {
  id: string;
  content: string;
  category: string;
  region_tag: string | null;
  upvotes_count: number;
  comments_count: number;
  auto_delete_at: string;
  created_at: string;
  is_own: boolean;
  has_upvoted: boolean;
  is_pinned?: boolean;
}

interface PostCardProps {
  post: Post;
  onTap: () => void;
  onUpvote: (postId: string) => void;
  onDeleted: (postId: string) => void;
}

function timeAgo(dateStr: string): string {
  const now = Date.now();
  const date = new Date(dateStr).getTime();
  const diff = now - date;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  return `${days}d`;
}

function timeUntil(dateStr: string): string {
  const now = Date.now();
  const date = new Date(dateStr).getTime();
  const diff = date - now;
  if (diff <= 0) return "expired";
  const days = Math.floor(diff / (24 * 60 * 60 * 1000));
  const hours = Math.floor((diff % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
  if (days > 0) return `${days}d ${hours}h left`;
  return `${hours}h left`;
}

export function PostCard({ post, onTap, onUpvote, onDeleted }: PostCardProps) {
  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Delete this post?")) return;
    try {
      const res = await authFetch(`/api/community/posts/${post.id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.ok) onDeleted(post.id);
      else toast.error(data.error);
    } catch {
      toast.error("Failed to delete");
    }
  };

  const handleUpvote = (e: React.MouseEvent) => {
    e.stopPropagation();
    onUpvote(post.id);
  };

  return (
    <motion.div
      layout
      onClick={onTap}
      className="surface-card-interactive p-3.5 cursor-pointer"
    >
      <div className="flex gap-3">
        {/* Upvote column */}
        <div className="flex flex-col items-center gap-0.5 pt-0.5">
          <motion.button
            whileTap={{ scale: 0.85 }}
            onClick={handleUpvote}
            className="p-1 rounded-lg transition-colors"
            style={{
              background: post.has_upvoted ? "var(--tg-accent-soft)" : "transparent",
              color: post.has_upvoted ? "var(--tg-accent)" : "var(--tg-text-tertiary)",
            }}
          >
            <ArrowBigUp className="w-5 h-5" fill={post.has_upvoted ? "currentColor" : "none"} />
          </motion.button>
          <span
            className="text-xs font-bold"
            style={{ color: post.has_upvoted ? "var(--tg-accent)" : "var(--tg-text-secondary)" }}
          >
            {post.upvotes_count}
          </span>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {/* Meta row */}
          <div className="flex items-center gap-1.5 mb-1.5 flex-wrap">
            {post.is_pinned && (
              <Pin className="w-3 h-3" style={{ color: "var(--tg-accent)" }} />
            )}
            <span
              className="text-[10px] font-bold px-2 py-0.5 rounded-full"
              style={{
                background: post.category === "NSFW" ? "var(--tg-danger-soft)" : "var(--tg-accent-soft)",
                color: post.category === "NSFW" ? "var(--tg-danger)" : "var(--tg-accent)",
              }}
            >
              {post.category}
            </span>
            {post.region_tag && (
              <span className="text-[10px] font-medium" style={{ color: "var(--tg-text-tertiary)" }}>
                📍 {post.region_tag}
              </span>
            )}
            <span
              className="text-[10px] font-medium ml-auto flex items-center gap-0.5 shrink-0"
              style={{ color: "var(--tg-text-tertiary)" }}
            >
              <Clock className="w-2.5 h-2.5" />
              {timeUntil(post.auto_delete_at)}
            </span>
          </div>

          {/* Post text */}
          <p
            className="text-sm leading-relaxed line-clamp-4 whitespace-pre-wrap break-words"
            style={{ color: "var(--tg-text)" }}
          >
            {post.content}
          </p>

          {/* Bottom row */}
          <div className="flex items-center gap-3 mt-2">
            <span
              className="text-[11px] font-medium flex items-center gap-1"
              style={{ color: "var(--tg-text-secondary)" }}
            >
              <MessageSquare className="w-3 h-3" />
              {post.comments_count}
            </span>
            <span className="text-[11px] font-medium" style={{ color: "var(--tg-text-tertiary)" }}>
              {timeAgo(post.created_at)}
            </span>
            {post.is_own && (
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={handleDelete}
                className="text-[11px] flex items-center gap-0.5 ml-auto font-medium transition-colors"
                style={{ color: "var(--tg-text-tertiary)" }}
                onMouseEnter={(e) => (e.currentTarget.style.color = "var(--tg-danger)")}
                onMouseLeave={(e) => (e.currentTarget.style.color = "var(--tg-text-tertiary)")}
              >
                <Trash2 className="w-3 h-3" />
                Delete
              </motion.button>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
