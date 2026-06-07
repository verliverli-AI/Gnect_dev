// @ts-nocheck
// ============================================
// GNECT Post Card — Individual post in community feed
// Telegram dark theme
// ============================================

import { ArrowBigUp, ArrowBigDown, MessageSquare, Clock, Pin, Trash2, Flag } from "lucide-react";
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
    <div
      onClick={onTap}
      className="px-3 py-3 cursor-pointer hover:bg-[#1e2f3a]/20 transition-colors active:bg-[#1e2f3a]/40"
    >
      <div className="flex gap-2.5">
        {/* Upvote column */}
        <div className="flex flex-col items-center gap-0.5 pt-0.5">
          <button
            onClick={handleUpvote}
            className={`p-0.5 rounded active:scale-90 transition-transform ${
              post.has_upvoted ? "text-[#00a884]" : "text-[#8696a0]"
            }`}
          >
            <ArrowBigUp className="w-5 h-5" fill={post.has_upvoted ? "currentColor" : "none"} />
          </button>
          <span className={`text-xs font-bold ${post.has_upvoted ? "text-[#00a884]" : "text-[#8696a0]"}`}>
            {post.upvotes_count}
          </span>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-1">
            {post.is_pinned && (
              <Pin className="w-3 h-3 text-[#00a884]" />
            )}
            <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
              post.category === "NSFW"
                ? "bg-[#ff6b6b]/20 text-[#ff6b6b]"
                : "bg-[#00a884]/20 text-[#00a884]"
            }`}>
              {post.category}
            </span>
            {post.region_tag && (
              <span className="text-[10px] text-[#8696a0]">📍 {post.region_tag}</span>
            )}
            <span className="text-[10px] text-[#8696a0] ml-auto flex items-center gap-0.5">
              <Clock className="w-2.5 h-2.5" />
              {timeUntil(post.auto_delete_at)}
            </span>
          </div>

          <p className="text-sm text-[#e9edef] leading-relaxed line-clamp-4 whitespace-pre-wrap break-words">
            {post.content}
          </p>

          <div className="flex items-center gap-3 mt-1.5">
            <span className="text-[11px] text-[#8696a0] flex items-center gap-1">
              <MessageSquare className="w-3 h-3" />
              {post.comments_count}
            </span>
            <span className="text-[11px] text-[#8696a0]">{timeAgo(post.created_at)}</span>
            {post.is_own && (
              <button
                onClick={handleDelete}
                className="text-[11px] text-[#8696a0] flex items-center gap-0.5 hover:text-[#ff6b6b] transition-colors ml-auto"
              >
                <Trash2 className="w-3 h-3" />
                Delete
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
