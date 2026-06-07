// @ts-nocheck
// ============================================
// GNECT Admin Community — Community moderation
// "Dark Bluish Telegram-Style with Ninja Glassmorphism"
// ============================================

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Pin, Trash2, MessageSquare, Search, ThumbsUp, MessageCircle, AlertTriangle, PinOff } from "lucide-react";
import { authFetch } from "~/lib/store";
import { toast } from "sonner";

const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.04 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { type: "spring", damping: 22, stiffness: 300 } },
};

export function AdminCommunity() {
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchPosts = async (p = 1, s = "") => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(p), limit: "20" });
      if (s) params.set("search", s);
      const res = await authFetch(`/api/admin/community?${params}`);
      const data = await res.json();
      if (data.ok) {
        setPosts(data.data.posts);
        setTotalPages(data.data.pagination.totalPages);
        setPage(p);
      }
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { fetchPosts(); }, []);

  const handleDelete = async (postId: string) => {
    if (!confirm("Delete this post?")) return;
    try {
      const res = await authFetch(`/api/admin/community/${postId}`, { method: "DELETE" });
      const data = await res.json();
      if (data.ok) { toast.success("Post deleted"); fetchPosts(page, search); }
      else toast.error(data.error);
    } catch {}
  };

  const handlePin = async (postId: string, pinned: boolean) => {
    try {
      const res = await authFetch(`/api/admin/community/${postId}/pin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pinned: !pinned }),
      });
      const data = await res.json();
      if (data.ok) { toast.success(!pinned ? "Post pinned" : "Post unpinned"); fetchPosts(page, search); }
    } catch {}
  };

  return (
    <div className="p-4 space-y-4">
      {/* Search */}
      <div className="flex gap-2">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: "var(--tg-text-tertiary)" }} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search posts..."
            className="input-base"
            style={{ paddingLeft: "2.5rem" }}
            onKeyDown={(e) => e.key === "Enter" && fetchPosts(1, search)}
          />
        </div>
        <motion.button
          onClick={() => fetchPosts(1, search)}
          whileTap={{ scale: 0.95 }}
          className="btn-primary"
        >
          <Search className="w-4 h-4" />
        </motion.button>
      </div>

      {loading ? (
        <div className="flex justify-center py-10">
          <div className="animate-spin h-5 w-5 border-2 border-t-transparent rounded-full" style={{ borderColor: "var(--tg-accent)", borderTopColor: "transparent" }} />
        </div>
      ) : posts.length === 0 ? (
        <div className="text-center py-16">
          <MessageSquare className="w-10 h-10 mx-auto mb-3" style={{ color: "var(--tg-text-tertiary)" }} />
          <p className="text-sm font-medium" style={{ color: "var(--tg-text-secondary)" }}>No posts</p>
        </div>
      ) : (
        <AnimatePresence>
          <motion.div variants={containerVariants} initial="hidden" animate="show" className="space-y-3">
            {posts.map((p) => (
              <motion.div
                key={p.id}
                variants={itemVariants}
                className="surface-card p-4 space-y-3"
                style={{ opacity: p.is_deleted ? 0.5 : 1 }}
              >
                {/* Post Meta */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      {p.is_pinned && (
                        <span className="chip chip-active">
                          <Pin className="w-3 h-3" /> Pinned
                        </span>
                      )}
                      <span
                        className="chip"
                        style={{
                          background: p.category === "NSFW" ? "var(--tg-danger-soft)" : "var(--tg-accent-soft)",
                          color: p.category === "NSFW" ? "var(--tg-danger)" : "var(--tg-accent)",
                          border: "none",
                        }}
                      >
                        {p.category}
                      </span>
                      <span className="text-[11px] font-medium" style={{ color: "var(--tg-text-tertiary)" }}>
                        by {p.authorNickname}
                      </span>
                      {p.reportCount > 0 && (
                        <span className="chip" style={{ background: "var(--tg-danger-soft)", color: "var(--tg-danger)", border: "none" }}>
                          <AlertTriangle className="w-3 h-3" /> {p.reportCount}
                        </span>
                      )}
                    </div>
                    <p className="text-sm leading-relaxed" style={{ color: "var(--tg-text)" }}>{p.content}</p>
                    <div className="flex items-center gap-3 mt-2">
                      <span className="text-[11px] font-medium flex items-center gap-1" style={{ color: "var(--tg-text-tertiary)" }}>
                        <ThumbsUp className="w-3 h-3" /> {p.upvotes_count}
                      </span>
                      <span className="text-[11px] font-medium flex items-center gap-1" style={{ color: "var(--tg-text-tertiary)" }}>
                        <MessageCircle className="w-3 h-3" /> {p.comments_count}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-2">
                  <motion.button
                    whileTap={{ scale: 0.93 }}
                    onClick={() => handlePin(p.id, p.is_pinned)}
                    className="chip"
                    style={{ background: "var(--tg-accent-soft)", color: "var(--tg-accent)", border: "none" }}
                  >
                    {p.is_pinned ? <PinOff className="w-3 h-3" /> : <Pin className="w-3 h-3" />}
                    {p.is_pinned ? "Unpin" : "Pin"}
                  </motion.button>
                  {!p.is_deleted && (
                    <motion.button
                      whileTap={{ scale: 0.93 }}
                      onClick={() => handleDelete(p.id)}
                      className="chip"
                      style={{ background: "var(--tg-danger-soft)", color: "var(--tg-danger)", border: "none" }}
                    >
                      <Trash2 className="w-3 h-3" />
                      Delete
                    </motion.button>
                  )}
                </div>
              </motion.div>
            ))}
          </motion.div>
        </AnimatePresence>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-2 pb-4">
          <motion.button
            whileTap={{ scale: 0.93 }}
            onClick={() => fetchPosts(page - 1, search)}
            disabled={page <= 1}
            className="btn-ghost"
            style={{ opacity: page <= 1 ? 0.3 : 1 }}
          >
            Prev
          </motion.button>
          <span className="text-xs font-semibold" style={{ color: "var(--tg-text-secondary)" }}>
            {page} / {totalPages}
          </span>
          <motion.button
            whileTap={{ scale: 0.93 }}
            onClick={() => fetchPosts(page + 1, search)}
            disabled={page >= totalPages}
            className="btn-ghost"
            style={{ opacity: page >= totalPages ? 0.3 : 1 }}
          >
            Next
          </motion.button>
        </div>
      )}
    </div>
  );
}
