// @ts-nocheck
// ============================================
// GET /api/video/search — Search videos (YouTube proxy)
// Simplified for Cloudflare Workers — uses YouTube Data API v3
// ============================================

import type { Route } from "./+types/api.video.search";
import { createDb } from "~/lib/db";
import { getCurrentUser } from "~/lib/auth.server";

const YOUTUBE_API_BASE = "https://www.googleapis.com/youtube/v3/search";

export async function loader({ context, request }: Route.LoaderArgs) {
  const env = context.cloudflare.env;
  const db = createDb(env.DB);
  const jwtSecret = env.JWT_SECRET;

  try {
    const user = await getCurrentUser(db, request, jwtSecret);
    if (!user) return Response.json({ ok: false, error: "Not authenticated" }, { status: 401 });

    const url = new URL(request.url);
    const query = url.searchParams.get("query");
    const pageToken = url.searchParams.get("pageToken") || undefined;
    const maxResults = Math.min(50, Math.max(1, parseInt(url.searchParams.get("maxResults") || "10")));

    if (!query) {
      return Response.json({ ok: false, error: "query parameter is required" }, { status: 400 });
    }

    // YouTube API key — must be set via wrangler secret
    const apiKey = (env as any).YOUTUBE_API_KEY;
    if (!apiKey) {
      return Response.json({ ok: false, error: "Video search not configured" }, { status: 501 });
    }

    const searchUrl = new URL(YOUTUBE_API_BASE);
    searchUrl.searchParams.set("part", "snippet");
    searchUrl.searchParams.set("q", query);
    searchUrl.searchParams.set("type", "video");
    searchUrl.searchParams.set("maxResults", String(maxResults));
    searchUrl.searchParams.set("videoEmbeddable", "true");
    searchUrl.searchParams.set("key", apiKey);
    if (pageToken) searchUrl.searchParams.set("pageToken", pageToken);

    const res = await fetch(searchUrl.toString(), {
      signal: AbortSignal.timeout(8000),
      headers: { "User-Agent": "GNECT/1.0" },
    });

    if (!res.ok) {
      return Response.json({ ok: false, error: "Video search failed" }, { status: 502 });
    }

    const data = await res.json();

    const videos = (data.items || []).map((item: any) => ({
      id: item.id?.videoId || "",
      title: item.snippet?.title || "",
      description: item.snippet?.description || "",
      thumbnail: item.snippet?.thumbnails?.high?.url || item.snippet?.thumbnails?.default?.url || "",
      channelTitle: item.snippet?.channelTitle || "",
      publishedAt: item.snippet?.publishedAt || "",
      embedUrl: `https://www.youtube.com/embed/${item.id?.videoId}?playsinline=1&fs=0`,
    }));

    return Response.json({
      ok: true,
      data: {
        videos,
        nextPageToken: data.nextPageToken || null,
        prevPageToken: data.prevPageToken || null,
        totalResults: data.pageInfo?.totalResults || 0,
      },
    });
  } catch (err) {
    console.error("Video search error:", err);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
