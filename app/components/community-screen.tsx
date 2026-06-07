// @ts-nocheck
// ============================================
// GNECT Community Screen — Reddit-style anonymous posts
// SFW/NSFW tabs, create post, upvote, comment
// Telegram dark theme
// ============================================

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MessageSquare, ArrowBigUp, ArrowBigDown, Flag, Pin, Clock, Plus, X, Send, Trash2, ChevronDown } from "lucide-react";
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

  const categories: { key: Category; label: string; color: string }[] = [
    { key: "all", label: "All", color: "text-[#8696a0]" },
    { key: "SFW", label: "SFW", color: "text-[#00a884]" },
    { key: "NSFW", label: "NSFW", color: "text-[#ff6b6b]" },
  ];

  return (
    <div className="h-full flex flex-col" style={{ background: "var(--tg-bg)" }}>
      {/* Header */}
      <div className="shrink-0 px-3 pt-2 pb-1 border-b border-[#1e2f3a]">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-lg font-bold text-[#e9edef]">Community</h2>
          <button
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#00a884] text-[#0a1014] text-xs font-semibold active:scale-95 transition-transform"
          >
            <Plus className="w-3.5 h-3.5" />
            Post ({dailyCount}/{dailyLimit})
          </button>
        </div>

        {/* Category tabs */}
        <div className="flex gap-1.5 mb-2">
          {categories.map((cat) => (
            <button
              key={cat.key}
              onClick={() => setCategory(cat.key)}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                category === cat.key
                  ? `bg-[#1e2f3a] ${cat.color}`
                  : "text-[#8696a0] hover:bg-[#1e2f3a]/50"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Sort tabs */}
        <div className="flex gap-1">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                tab === t.key
                  ? "bg-[#00a884]/20 text-[#00a884]"
                  : "text-[#8696a0] hover:bg-[#1e2f3a]/50"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Posts List or Detail */}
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
                  <div className="animate-spin h-6 w-6 border-2 border-[#00a884] border-t-transparent rounded-full" />
                </div>
              ) : posts.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-[#8696a0]">
                  <MessageSquare className="w-10 h-10 mb-3 opacity-30" />
                  <p className="text-sm">No posts yet</p>
                  <p className="text-xs mt-1 opacity-60">Be the first to share something!</p>
                </div>
              ) : (
                <div className="divide-y divide-[#1e2f3a]">
                  {posts.map((post) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      onTap={() => setSelectedPostId(post.id)}
                      onUpvote={handleUpvote}
                      onDeleted={handlePostDeleted}
                    />
                  ))}
                  {nextCursor && (
                    <button
                      onClick={loadMore}
                      disabled={loadingMore}
                      className="w-full py-3 text-xs text-[#00a884] font-semibold hover:bg-[#1e2f3a]/30 transition-colors"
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

      {/* Create Post Sheet */}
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
