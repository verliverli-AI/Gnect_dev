// @ts-nocheck
// ============================================
// GNECT Post Detail View — Full post with comments
// Telegram dark theme
// ============================================

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { ArrowBigUp, ArrowLeft, MessageSquare, Clock, Pin, Send, Trash2, Flag, X } from "lucide-react";
import { authFetch } from "~/lib/store";
import { toast } from "sonner";

interface PostDetail {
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
  comments: Comment[];
}

interface Comment {
  id: string;
  content: string;
  created_at: string;
  is_own: boolean;
}

interface PostDetailViewProps {
  postId: string;
  onBack: () => void;
  onDeleted: (postId: string) => void;
  onUpvote: (postId: string) => void;
}

const REPORT_REASONS = ["Spam", "Harassment", "Underage", "Illegal", "Other"];

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export function PostDetailView({ postId, onBack, onDeleted, onUpvote }: PostDetailViewProps) {
  const [post, setPost] = useState<PostDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [commentText, setCommentText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showReport, setShowReport] = useState(false);

  useEffect(() => {
    fetchPost();
  }, [postId]);

  const fetchPost = async () => {
    try {
      const res = await authFetch(`/api/community/posts/${postId}`);
      const data = await res.json();
      if (data.ok) setPost(data.post);
      else { toast.error(data.error); onBack(); }
    } catch {
      toast.error("Failed to load post");
      onBack();
    } finally {
      setLoading(false);
    }
  };

  const handleComment = async () => {
    if (!commentText.trim() || submitting) return;
    setSubmitting(true);
    try {
      const res = await authFetch(`/api/community/posts/${postId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: commentText }),
      });
      const data = await res.json();
      if (data.ok) {
        setCommentText("");
        setPost((prev) => prev ? {
          ...prev,
          comments: [...prev.comments, data.comment],
          comments_count: prev.comments_count + 1,
        } : prev);
        toast.success("Comment added");
      } else {
        toast.error(data.error);
      }
    } catch {
      toast.error("Failed to add comment");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!confirm("Delete this comment?")) return;
    try {
      const res = await authFetch(`/api/community/posts/${postId}/comments/${commentId}`, { method: "DELETE" });
      const data = await res.json();
      if (data.ok) {
        setPost((prev) => prev ? {
          ...prev,
          comments: prev.comments.filter((c) => c.id !== commentId),
          comments_count: Math.max(0, prev.comments_count - 1),
        } : prev);
      }
    } catch {}
  };

  const handleReport = async (reason: string) => {
    try {
      const res = await authFetch(`/api/community/posts/${postId}/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      });
      const data = await res.json();
      if (data.ok) toast.success("Post reported");
      else toast.error(data.error);
    } catch {
      toast.error("Failed to report");
    }
    setShowReport(false);
  };

  const handleDeletePost = async () => {
    if (!confirm("Delete this post?")) return;
    try {
      const res = await authFetch(`/api/community/posts/${postId}`, { method: "DELETE" });
      const data = await res.json();
      if (data.ok) onDeleted(postId);
      else toast.error(data.error);
    } catch {}
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin h-6 w-6 border-2 border-[#00a884] border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!post) return null;

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="shrink-0 flex items-center gap-2 px-3 py-2 border-b border-[#1e2f3a]">
        <button onClick={onBack} className="p-1.5 rounded-full hover:bg-[#1e2f3a] transition-colors">
          <ArrowLeft className="w-4 h-4 text-[#00a884]" />
        </button>
        <h3 className="text-sm font-semibold text-[#e9edef]">Post</h3>
        <div className="ml-auto flex gap-1">
          {!post.is_own && (
            <button
              onClick={() => setShowReport(true)}
              className="p-1.5 rounded-full hover:bg-[#1e2f3a] transition-colors"
            >
              <Flag className="w-4 h-4 text-[#8696a0]" />
            </button>
          )}
          {post.is_own && (
            <button
              onClick={handleDeletePost}
              className="p-1.5 rounded-full hover:bg-[#1e2f3a] transition-colors"
            >
              <Trash2 className="w-4 h-4 text-[#8696a0]" />
            </button>
          )}
        </div>
      </div>

      {/* Post content */}
      <div className="flex-1 min-h-0 overflow-y-auto">
        <div className="px-3 py-4">
          <div className="flex items-center gap-2 mb-2">
            <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
              post.category === "NSFW" ? "bg-[#ff6b6b]/20 text-[#ff6b6b]" : "bg-[#00a884]/20 text-[#00a884]"
            }`}>
              {post.category}
            </span>
            {post.region_tag && (
              <span className="text-[10px] text-[#8696a0]">📍 {post.region_tag}</span>
            )}
            <span className="text-[10px] text-[#8696a0] flex items-center gap-0.5 ml-auto">
              <Clock className="w-2.5 h-2.5" />
              {timeAgo(post.created_at)}
            </span>
          </div>

          <p className="text-sm text-[#e9edef] leading-relaxed whitespace-pre-wrap break-words mb-3">
            {post.content}
          </p>

          {/* Upvote */}
          <button
            onClick={() => onUpvote(postId)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
              post.has_upvoted
                ? "bg-[#00a884]/20 text-[#00a884]"
                : "bg-[#1e2f3a] text-[#8696a0] hover:bg-[#00a884]/10"
            }`}
          >
            <ArrowBigUp className="w-4 h-4" fill={post.has_upvoted ? "currentColor" : "none"} />
            {post.upvotes_count} upvotes
          </button>
        </div>

        {/* Comments */}
        <div className="border-t border-[#1e2f3a]">
          <div className="px-3 py-2">
            <h4 className="text-xs font-semibold text-[#8696a0]">
              Comments ({post.comments_count})
            </h4>
          </div>

          {post.comments.length === 0 ? (
            <p className="px-3 pb-4 text-xs text-[#8696a0]/60">No comments yet</p>
          ) : (
            <div className="divide-y divide-[#1e2f3a]/50">
              {post.comments.map((comment) => (
                <div key={comment.id} className="px-3 py-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-[#e9edef] leading-relaxed whitespace-pre-wrap break-words">
                        {comment.content}
                      </p>
                      <span className="text-[10px] text-[#8696a0] mt-0.5 block">{timeAgo(comment.created_at)}</span>
                    </div>
                    {comment.is_own && (
                      <button
                        onClick={() => handleDeleteComment(comment.id)}
                        className="shrink-0 p-1 text-[#8696a0] hover:text-[#ff6b6b] transition-colors"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Comment input */}
      <div className="shrink-0 border-t border-[#1e2f3a] p-2 flex gap-2" style={{ background: "var(--tg-bg)" }}>
        <input
          value={commentText}
          onChange={(e) => setCommentText(e.target.value)}
          placeholder="Add a comment..."
          className="flex-1 bg-[#1e2f3a] text-[#e9edef] text-sm rounded-full px-3 py-2 outline-none placeholder:text-[#8696a0]/50"
          onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleComment()}
        />
        <button
          onClick={handleComment}
          disabled={!commentText.trim() || submitting}
          className="p-2 rounded-full bg-[#00a884] text-[#0a1014] disabled:opacity-30 active:scale-95 transition-transform"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>

      {/* Report modal */}
      {showReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={() => setShowReport(false)}>
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-[#1a2731] rounded-xl p-4 mx-4 w-full max-w-xs border border-[#1e2f3a]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-[#e9edef]">Report Post</h3>
              <button onClick={() => setShowReport(false)} className="text-[#8696a0]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1">
              {REPORT_REASONS.map((reason) => (
                <button
                  key={reason}
                  onClick={() => handleReport(reason)}
                  className="w-full text-left px-3 py-2 text-sm text-[#e9edef] rounded-lg hover:bg-[#1e2f3a] transition-colors"
                >
                  {reason}
                </button>
              ))}
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
