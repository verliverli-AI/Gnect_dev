// @ts-nocheck
// ============================================
// GNECT Post Detail View — Full post with comments
// "Dark Bluish Telegram-Style with Ninja Glassmorphism"
// ============================================

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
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
  const scrollRef = useRef<HTMLDivElement>(null);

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
      <div className="flex items-center justify-center py-24">
        <div
          className="h-8 w-8 border-2 rounded-full animate-spin"
          style={{ borderColor: "var(--tg-accent)", borderTopColor: "transparent" }}
        />
      </div>
    );
  }

  if (!post) return null;

  return (
    <div className="h-full flex flex-col" style={{ background: "var(--tg-bg)" }}>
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
          <ArrowLeft className="w-4 h-4" style={{ color: "var(--tg-accent)" }} />
        </motion.button>
        <h3 className="text-sm font-semibold flex-1" style={{ color: "var(--tg-text)" }}>Post</h3>
        <div className="flex gap-1">
          {!post.is_own && (
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => setShowReport(true)}
              className="h-9 w-9 rounded-full flex items-center justify-center"
              style={{ background: "var(--tg-surface)" }}
            >
              <Flag className="w-4 h-4" style={{ color: "var(--tg-text-secondary)" }} />
            </motion.button>
          )}
          {post.is_own && (
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={handleDeletePost}
              className="h-9 w-9 rounded-full flex items-center justify-center"
              style={{ background: "var(--tg-surface)" }}
            >
              <Trash2 className="w-4 h-4" style={{ color: "var(--tg-text-secondary)" }} />
            </motion.button>
          )}
        </div>
      </div>

      {/* Post content + comments */}
      <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
        {/* Post content */}
        <div className="p-4">
          <div className="surface-card p-4">
            <div className="flex items-center gap-1.5 mb-2 flex-wrap">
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
                className="text-[10px] font-medium flex items-center gap-0.5 ml-auto"
                style={{ color: "var(--tg-text-tertiary)" }}
              >
                <Clock className="w-2.5 h-2.5" />
                {timeAgo(post.created_at)}
              </span>
            </div>

            <p
              className="text-sm leading-relaxed whitespace-pre-wrap break-words mb-3"
              style={{ color: "var(--tg-text)" }}
            >
              {post.content}
            </p>

            {/* Upvote button */}
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => onUpvote(postId)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-colors"
              style={{
                background: post.has_upvoted ? "var(--tg-accent-soft)" : "var(--tg-bg-secondary)",
                color: post.has_upvoted ? "var(--tg-accent)" : "var(--tg-text-secondary)",
                border: `1px solid ${post.has_upvoted ? "rgba(0,212,170,0.2)" : "var(--tg-border)"}`,
              }}
            >
              <ArrowBigUp className="w-4 h-4" fill={post.has_upvoted ? "currentColor" : "none"} />
              {post.upvotes_count} upvotes
            </motion.button>
          </div>
        </div>

        {/* Comments section */}
        <div style={{ borderTop: "1px solid var(--tg-border)" }}>
          <div className="px-4 py-2.5">
            <h4 className="text-xs font-bold" style={{ color: "var(--tg-text-secondary)" }}>
              Comments ({post.comments_count})
            </h4>
          </div>

          {post.comments.length === 0 ? (
            <p className="px-4 pb-4 text-xs" style={{ color: "var(--tg-text-tertiary)" }}>
              No comments yet — be the first!
            </p>
          ) : (
            <div className="px-4 space-y-2 pb-4">
              {post.comments.map((comment, idx) => (
                <motion.div
                  key={comment.id}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.03 }}
                  className="surface-card p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p
                        className="text-xs leading-relaxed whitespace-pre-wrap break-words"
                        style={{ color: "var(--tg-text)" }}
                      >
                        {comment.content}
                      </p>
                      <span
                        className="text-[10px] mt-1 block font-medium"
                        style={{ color: "var(--tg-text-tertiary)" }}
                      >
                        {timeAgo(comment.created_at)}
                      </span>
                    </div>
                    {comment.is_own && (
                      <motion.button
                        whileTap={{ scale: 0.9 }}
                        onClick={() => handleDeleteComment(comment.id)}
                        className="shrink-0 p-1 rounded-lg transition-colors"
                        style={{ color: "var(--tg-text-tertiary)" }}
                        onMouseEnter={(e) => (e.currentTarget.style.color = "var(--tg-danger)")}
                        onMouseLeave={(e) => (e.currentTarget.style.color = "var(--tg-text-tertiary)")}
                      >
                        <Trash2 className="w-3 h-3" />
                      </motion.button>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Comment input */}
      <div
        className="shrink-0 p-3 flex gap-2 safe-bottom"
        style={{ borderTop: "1px solid var(--tg-border)", background: "var(--tg-bg-secondary)" }}
      >
        <input
          value={commentText}
          onChange={(e) => setCommentText(e.target.value)}
          placeholder="Add a comment..."
          className="input-base flex-1"
          style={{ borderRadius: "var(--radius-full)" }}
          onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleComment()}
        />
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={handleComment}
          disabled={!commentText.trim() || submitting}
          className="h-11 w-11 rounded-full flex items-center justify-center shrink-0"
          style={{
            background: "var(--tg-accent)",
            color: "var(--tg-bg)",
            opacity: (!commentText.trim() || submitting) ? 0.4 : 1,
          }}
        >
          <Send className="w-4 h-4" />
        </motion.button>
      </div>

      {/* Report modal */}
      <AnimatePresence>
        {showReport && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center"
            style={{ background: "rgba(0,0,0,0.6)" }}
            onClick={() => setShowReport(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="glass rounded-2xl p-4 mx-4 w-full max-w-xs"
            >
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold" style={{ color: "var(--tg-text)" }}>Report Post</h3>
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setShowReport(false)}
                  className="h-7 w-7 rounded-full flex items-center justify-center"
                  style={{ background: "var(--tg-surface)" }}
                >
                  <X className="w-3.5 h-3.5" style={{ color: "var(--tg-text-secondary)" }} />
                </motion.button>
              </div>
              <div className="space-y-1">
                {REPORT_REASONS.map((reason) => (
                  <motion.button
                    key={reason}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => handleReport(reason)}
                    className="w-full text-left px-3 py-2.5 text-sm rounded-xl transition-colors font-medium"
                    style={{ color: "var(--tg-text)" }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = "var(--tg-surface-hover)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = "transparent";
                    }}
                  >
                    {reason}
                  </motion.button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
