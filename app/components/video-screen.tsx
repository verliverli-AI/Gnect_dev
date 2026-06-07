// @ts-nocheck
// ============================================
// GNECT Video Screen — Search and watch videos
// Telegram dark theme
// ============================================

import { useState } from "react";
import { Search, Play, ExternalLink } from "lucide-react";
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
      <div className="shrink-0 px-3 pt-2 pb-2 border-b border-[#1e2f3a]">
        <h2 className="text-lg font-bold text-[#e9edef] mb-2">Videos</h2>
        <div className="flex gap-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search videos..."
            className="flex-1 bg-[#1e2f3a] text-[#e9edef] text-sm rounded-full px-3 py-2 outline-none placeholder:text-[#8696a0]/50"
            onKeyDown={(e) => e.key === "Enter" && searchVideos()}
          />
          <button
            onClick={() => searchVideos()}
            disabled={loading}
            className="p-2 rounded-full bg-[#00a884] text-[#0a1014] active:scale-95 transition-transform disabled:opacity-30"
          >
            <Search className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 min-h-0 overflow-y-auto">
        {selectedVideo ? (
          <div className="p-3 space-y-3">
            <button
              onClick={() => setSelectedVideo(null)}
              className="text-xs text-[#00a884] font-semibold"
            >
              ← Back to results
            </button>
            <div className="aspect-video bg-black rounded-lg overflow-hidden">
              <iframe
                src={selectedVideo.embedUrl}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                title={selectedVideo.title}
              />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#e9edef]">{selectedVideo.title}</h3>
              <p className="text-xs text-[#8696a0] mt-0.5">{selectedVideo.channelTitle}</p>
            </div>
          </div>
        ) : videos.length === 0 && !loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-[#8696a0]">
            <Play className="w-10 h-10 mb-3 opacity-30" />
            <p className="text-sm">Search for videos</p>
          </div>
        ) : (
          <div className="divide-y divide-[#1e2f3a]">
            {videos.map((video) => (
              <button
                key={video.id}
                onClick={() => setSelectedVideo(video)}
                className="w-full text-left px-3 py-2.5 hover:bg-[#1e2f3a]/20 active:bg-[#1e2f3a]/40 transition-colors"
              >
                <div className="flex gap-2.5">
                  <div className="shrink-0 w-32 aspect-video rounded overflow-hidden bg-[#1e2f3a]">
                    {video.thumbnail && (
                      <img src={video.thumbnail} alt={video.title} className="w-full h-full object-cover" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-[#e9edef] line-clamp-2">{video.title}</p>
                    <p className="text-[10px] text-[#8696a0] mt-0.5">{video.channelTitle}</p>
                  </div>
                </div>
              </button>
            ))}
            {loading && (
              <div className="flex justify-center py-4">
                <div className="animate-spin h-5 w-5 border-2 border-[#00a884] border-t-transparent rounded-full" />
              </div>
            )}
            {nextPageToken && !loading && (
              <button
                onClick={() => searchVideos(undefined, nextPageToken)}
                className="w-full py-3 text-xs text-[#00a884] font-semibold hover:bg-[#1e2f3a]/30"
              >
                Load more
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
