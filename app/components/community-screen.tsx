// @ts-nocheck
// ============================================
// GNECT Community Screen — Reddit-style anonymous posts
// SFW/NSFW tabs, create post, upvote, comment
// Premium "Dark Bluish Telegram-Style"
// ============================================

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MessageSquare, ArrowBigUp, ArrowBigDown, Flag, Pin, Clock, Plus, X, Send, Trash2, ChevronDown, Loader2 } from "lucide-react";
import { authFetch, useAuthStore } from "~/lib/store";
import { toast } from "sonner";
import { PostCard } from "./community/post-card";
import { PostDetailView } from "./community/post-detail-view";
import { CreatePostSheet } from "./community/create-post-sheet";

type Tab = "new" | "hot" | "my";
type Category = "all" | "SFW" | "NSFW";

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

export function CommunityScreen() {
  const { user } = useAuthStore();
  const [tab, setTab] = useState<Tab>("new");
  const [category, setCategory] = useState<Category>("all");
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [dailyCount, setDailyCount] = useState(0);
  const [dailyLimit] = useState(5);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);

  // Fetch posts
  const fetchPosts = useCallback(async (cursor?: string) => {
    try {
      const params = new URLSearchParams({ tab, category: category === "all" ? "all" : category });
      if (cursor) params.set("cursor", cursor);
      const res = await authFetch(`/api/community/posts?${params}`);
      const data = await res.json();
      if (data.ok) {
        if (cursor) {
          setPosts((prev) => [...prev, ...data.data]);
        } else {
          setPosts(data.data);
        }
        setNextCursor(data.nextCursor);
      }
    } catch (err) {
      console.error("Fetch posts error:", err);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [tab, category]);

  // Fetch daily count
  const fetchDailyCount = useCallback(async () => {
    try {
      const res = await authFetch("/api/community/daily-count");
      const data = await res.json();
      if (data.ok) setDailyCount(data.count);
    } catch {}
  }, []);

  useEffect(() => {
    setLoading(true);
    fetchPosts();
  }, [tab, category, fetchPosts]);

  useEffect(() => {
    fetchDailyCount();
  }, [fetchDailyCount]);

  // Load more
  const loadMore = () => {
    if (nextCursor && !loadingMore) {
      setLoadingMore(true);
      fetchPosts(nextCursor);
    }
  };

  // Handle post created
  const handlePostCreated = (newPost: Post) => {
    setPosts((prev) => [newPost, ...prev]);
    setDailyCount((prev) => prev + 1);
    setShowCreate(false);
    toast.success("Post created!");
  };

  // Handle post deleted
  const handlePostDeleted = (postId: string) => {
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    toast.success("Post deleted");
  };

  // Handle upvote toggle
  const handleUpvote = async (postId: string) => {
    try {
      const res = await authFetch(`/api/community/posts/${postId}/upvote`, { method: "POST" });
      const data = await res.json();
      if (data.ok) {
        setPosts((prev) =>
          prev.map((p) =>
            p.id === postId
              ? { ...p, upvotes_count: data.upvotes_count, has_upvoted: data.upvoted }
              : p
          )
        );
      }
    } catch {}
  };

  const tabs: { key: Tab; label: string }[] = [
    { key: "new", label: "New" },
    { key: "hot", label: "Hot" },
    { key: "my", label: "My Posts" },
  ];

  const categories: { key: Category; label: string }[] = [
    { key: "all", label: "All" },
    { key: "SFW", label: "SFW" },
    { key: "NSFW", label: "NSFW" },
  ];

  return (
    <div className="h-full flex flex-col" style={{ background: "var(--tg-bg)" }}>
      {/* ---- Header ---- */}
      <div className="shrink-0 px-4 pt-3 pb-2" style={{ borderBottom: "1px solid var(--tg-border)" }}>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-bold gradient-text">Community</h2>
          <button
            onClick={() => setShowCreate(true)}
            className="btn-primary"
            style={{ fontSize: "0.75rem", height: "2.25rem", padding: "0 0.875rem", borderRadius: "var(--radius-full)" }}
          >
            <Plus className="w-3.5 h-3.5" />
            Post ({dailyCount}/{dailyLimit})
          </button>
        </div>

        {/* Category chips */}
        <div className="flex gap-1.5 mb-2">
          {categories.map((cat) => (
            <button
              key={cat.key}
              onClick={() => setCategory(cat.key)}
              className={`chip ${category === cat.key ? "chip-active" : "chip-default"}`}
              style={{
                fontSize: "0.6875rem",
                ...(cat.key === "NSFW" && category !== cat.key ? { color: "var(--tg-danger)" } : {}),
                ...(cat.key === "NSFW" && category === cat.key ? { background: "var(--tg-danger)", color: "#fff" } : {}),
              }}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Sort chips */}
        <div className="flex gap-1.5">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`chip ${tab === t.key ? "chip-active" : "chip-default"}`}
              style={{ fontSize: "0.6875rem" }}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* ---- Posts List or Detail ---- */}
      <div className="flex-1 min-h-0 overflow-y-auto">
        <AnimatePresence mode="wait">
          {selectedPostId ? (
            <PostDetailView
              postId={selectedPostId}
              onBack={() => setSelectedPostId(null)}
              onDeleted={handlePostDeleted}
              onUpvote={handleUpvote}
            />
          ) : (
            <motion.div
              key={`${tab}-${category}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.15 }}
            >
              {loading ? (
                <div className="flex items-center justify-center py-20">
                  <Loader2 className="w-6 h-6 animate-spin" style={{ color: "var(--tg-accent)" }} />
                </div>
              ) : posts.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20" style={{ color: "var(--tg-text-secondary)" }}>
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-3" style={{ background: "var(--tg-accent-soft)" }}>
                    <MessageSquare className="w-7 h-7" style={{ color: "var(--tg-accent)", opacity: 0.5 }} />
                  </div>
                  <p className="text-sm font-medium" style={{ color: "var(--tg-text)" }}>No posts yet</p>
                  <p className="text-xs mt-1" style={{ color: "var(--tg-text-secondary)" }}>Be the first to share something!</p>
                </div>
              ) : (
                <div className="space-y-2 px-3 py-3">
                  {posts.map((post) => (
                    <div key={post.id} className="surface-card-interactive" onClick={() => setSelectedPostId(post.id)} style={{ cursor: "pointer" }}>
                      <PostCard
                        post={post}
                        onTap={() => setSelectedPostId(post.id)}
                        onUpvote={handleUpvote}
                        onDeleted={handlePostDeleted}
                      />
                    </div>
                  ))}
                  {nextCursor && (
                    <button
                      onClick={loadMore}
                      disabled={loadingMore}
                      className="btn-ghost w-full text-xs"
                      style={{ color: "var(--tg-accent)" }}
                    >
                      {loadingMore ? "Loading..." : "Load more"}
                    </button>
                  )}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ---- Create Post Sheet ---- */}
      <AnimatePresence>
        {showCreate && (
          <CreatePostSheet
            onClose={() => setShowCreate(false)}
            onCreated={handlePostCreated}
            dailyCount={dailyCount}
            dailyLimit={dailyLimit}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
