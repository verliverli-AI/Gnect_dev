// @ts-nocheck
// ============================================
// GNECT Admin Community — Community moderation
// ============================================

import { useState, useEffect } from "react";
import { Pin, Trash2, MessageSquare, Search } from "lucide-react";
import { authFetch } from "~/lib/store";
import { toast } from "sonner";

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
    <div className="p-3 space-y-3">
      <div className="flex gap-2">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search posts..."
          className="flex-1 bg-[#1e2f3a] text-[#e9edef] text-sm rounded-lg px-3 py-2 outline-none placeholder:text-[#8696a0]/50"
          onKeyDown={(e) => e.key === "Enter" && fetchPosts(1, search)}
        />
        <button onClick={() => fetchPosts(1, search)} className="px-3 py-2 rounded-lg bg-[#00a884] text-[#0a1014]">
          <Search className="w-4 h-4" />
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-10">
          <div className="animate-spin h-5 w-5 border-2 border-[#00a884] border-t-transparent rounded-full" />
        </div>
      ) : posts.length === 0 ? (
        <p className="text-center py-10 text-sm text-[#8696a0]">No posts</p>
      ) : (
        <div className="space-y-2">
          {posts.map((p) => (
            <div key={p.id} className={`bg-[#1e2f3a] rounded-lg p-3 space-y-2 ${p.is_deleted ? "opacity-50" : ""}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 mb-1">
                    {p.is_pinned && <Pin className="w-3 h-3 text-[#00a884]" />}
                    <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                      p.category === "NSFW" ? "bg-[#ff6b6b]/20 text-[#ff6b6b]" : "bg-[#00a884]/20 text-[#00a884]"
                    }`}>{p.category}</span>
                    <span className="text-[10px] text-[#8696a0]">by {p.authorNickname}</span>
                    {p.reportCount > 0 && <span className="text-[10px] text-[#ff6b6b]">⚠ {p.reportCount} reports</span>}
                  </div>
                  <p className="text-xs text-[#e9edef] line-clamp-2">{p.content}</p>
                  <div className="flex items-center gap-2 mt-1 text-[10px] text-[#8696a0]">
                    <span>👍 {p.upvotes_count}</span>
                    <span>💬 {p.comments_count}</span>
                  </div>
                </div>
              </div>
              <div className="flex gap-1.5">
                <button onClick={() => handlePin(p.id, p.is_pinned)} className="px-2 py-1 rounded text-[10px] font-semibold bg-[#00a884]/20 text-[#00a884]">
                  {p.is_pinned ? "Unpin" : "Pin"}
                </button>
                {!p.is_deleted && (
                  <button onClick={() => handleDelete(p.id)} className="px-2 py-1 rounded text-[10px] font-semibold bg-[#ff6b6b]/20 text-[#ff6b6b]">
                    Delete
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
