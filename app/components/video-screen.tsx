// @ts-nocheck
// ============================================
// GNECT Video Screen — Search and watch videos
// "Dark Bluish Telegram-Style with Ninja Glassmorphism"
// ============================================

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Play, ExternalLink, ChevronLeft, Loader2 } from "lucide-react";
import { authFetch, useAuthStore } from "~/lib/store";

interface Video {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  channelTitle: string;
  publishedAt: string;
  embedUrl: string;
}

export function VideoScreen() {
  const { user } = useAuthStore();
  const [query, setQuery] = useState("");
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedVideo, setSelectedVideo] = useState<Video | null>(null);
  const [nextPageToken, setNextPageToken] = useState<string | null>(null);

  const searchVideos = async (searchQuery?: string, pageToken?: string) => {
    const q = searchQuery || query;
    if (!q.trim()) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({ query: q });
      if (pageToken) params.set("pageToken", pageToken);
      const res = await authFetch(`/api/video/search?${params}`);
      const data = await res.json();
      if (data.ok) {
        if (pageToken) {
          setVideos((prev) => [...prev, ...data.data.videos]);
        } else {
          setVideos(data.data.videos);
        }
        setNextPageToken(data.data.nextPageToken);
      }
    } catch {} finally { setLoading(false); }
  };

  return (
    <div className="h-full flex flex-col" style={{ background: "var(--tg-bg)" }}>
      {/* Header */}
      <div
        className="shrink-0 px-4 pt-3 pb-3"
        style={{ borderBottom: "1px solid var(--tg-border)" }}
      >
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2" style={{ color: "var(--tg-text)" }}>
          <Play className="w-5 h-5" style={{ color: "var(--tg-accent)" }} />
          Videos
        </h2>
        <div className="flex gap-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search videos..."
            className="input-base flex-1"
            style={{ borderRadius: "var(--radius-full)" }}
            onKeyDown={(e) => e.key === "Enter" && searchVideos()}
          />
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => searchVideos()}
            disabled={loading}
            className="h-11 w-11 rounded-full flex items-center justify-center shrink-0"
            style={{
              background: "var(--tg-accent)",
              color: "var(--tg-bg)",
              opacity: loading ? 0.5 : 1,
            }}
          >
            <Search className="w-4 h-4" />
          </motion.button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
        <AnimatePresence mode="wait">
          {selectedVideo ? (
            <motion.div
              key="player"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="p-3 space-y-3"
            >
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={() => setSelectedVideo(null)}
                className="btn-ghost text-xs gap-1 pl-0"
                style={{ color: "var(--tg-accent)" }}
              >
                <ChevronLeft className="w-4 h-4" />
                Back to results
              </motion.button>
              <div
                className="aspect-video rounded-xl overflow-hidden"
                style={{ background: "#000", boxShadow: "var(--shadow-md)" }}
              >
                <iframe
                  src={selectedVideo.embedUrl}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  title={selectedVideo.title}
                />
              </div>
              <div>
                <h3 className="text-sm font-semibold" style={{ color: "var(--tg-text)" }}>
                  {selectedVideo.title}
                </h3>
                <p className="text-xs mt-0.5" style={{ color: "var(--tg-text-secondary)" }}>
                  {selectedVideo.channelTitle}
                </p>
              </div>
            </motion.div>
          ) : videos.length === 0 && !loading ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center justify-center py-24 gap-4"
            >
              <div
                className="w-16 h-16 rounded-2xl flex items-center justify-center"
                style={{ background: "var(--tg-surface)" }}
              >
                <Play className="w-8 h-8" style={{ color: "var(--tg-text-tertiary)" }} />
              </div>
              <div className="text-center">
                <p className="text-sm font-medium" style={{ color: "var(--tg-text-secondary)" }}>
                  Search for videos
                </p>
                <p className="text-xs mt-1" style={{ color: "var(--tg-text-tertiary)" }}>
                  Find content that interests you
                </p>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="results"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="p-3 space-y-2"
            >
              {videos.map((video, idx) => (
                <motion.button
                  key={video.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.03 }}
                  onClick={() => setSelectedVideo(video)}
                  className="surface-card-interactive w-full text-left p-3 flex gap-3"
                >
                  {/* Thumbnail */}
                  <div
                    className="shrink-0 w-32 aspect-video rounded-lg overflow-hidden relative"
                    style={{ background: "var(--tg-bg-secondary)" }}
                  >
                    {video.thumbnail && (
                      <img src={video.thumbnail} alt={video.title} className="w-full h-full object-cover" />
                    )}
                    <div
                      className="absolute inset-0 flex items-center justify-center"
                      style={{ background: "rgba(0,0,0,0.2)" }}
                    >
                      <div
                        className="w-7 h-7 rounded-full flex items-center justify-center"
                        style={{ background: "rgba(0,0,0,0.6)" }}
                      >
                        <Play className="w-3 h-3" style={{ color: "var(--tg-text)" }} fill="currentColor" />
                      </div>
                    </div>
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0 py-0.5">
                    <p className="text-xs font-semibold line-clamp-2 leading-snug" style={{ color: "var(--tg-text)" }}>
                      {video.title}
                    </p>
                    <p className="text-[10px] mt-1 font-medium" style={{ color: "var(--tg-text-secondary)" }}>
                      {video.channelTitle}
                    </p>
                  </div>
                </motion.button>
              ))}

              {/* Loading indicator */}
              {loading && (
                <div className="flex justify-center py-6">
                  <div
                    className="h-6 w-6 border-2 rounded-full animate-spin"
                    style={{ borderColor: "var(--tg-accent)", borderTopColor: "transparent" }}
                  />
                </div>
              )}

              {/* Load more */}
              {nextPageToken && !loading && (
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={() => searchVideos(undefined, nextPageToken)}
                  className="btn-ghost w-full text-xs"
                  style={{ color: "var(--tg-accent)" }}
                >
                  Load more
                </motion.button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
