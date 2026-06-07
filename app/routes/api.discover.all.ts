// @ts-nocheck
// ============================================
// GET /api/discover/all — All discoverable users
// ============================================


import type { Route } from "./+types/api.discover.all";
import { createDb } from "~/lib/db";
import { getCurrentUser } from "~/lib/auth.server";
import { getAllUsers } from "~/lib/data-store.server";
import { getUserPhotos, getUserTags, isProfileSaved } from "~/lib/data-store.server";

export async function loader({ request, context }: Route.LoaderArgs) {
  const db = createDb((context as any).cloudflare.env.DB);
  const user = await getCurrentUser(db, request, (context as any).cloudflare.env.JWT_SECRET);
  if (!user) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const url = new URL(request.url);
  const limit = Math.min(parseInt(url.searchParams.get("limit") || "20"), 50);
  const search = url.searchParams.get("search") || undefined;
  const availability = url.searchParams.get("availability") || undefined;

  const allUsers = await getAllUsers(db, user.id, limit, search, availability);

  const data = await Promise.all(
    allUsers.map(async (u) => {
      const [photos, tags, saved] = await Promise.all([
        getUserPhotos(db, u.id),
        getUserTags(db, u.id),
        isProfileSaved(db, user.id, u.id),
      ]);

      return {
        id: u.id,
        nickname: u.nickname,
        age: u.age,
        country: u.country,
        region: u.region,
        role: u.role,
        body_type: u.bodyType,
        availability: u.availability,
        is_online: u.isOnline,
        last_seen: u.lastSeen,
        discretion_mode: u.discretionMode,
        status_text: u.statusText,
        status_gradient: u.statusGradient,
        created_at: u.createdAt,
        photos: photos.map((p) => ({
          id: p.id,
          catbox_url: p.catboxUrl,
          is_face_pic: p.isFacePic,
          is_locked: p.isLocked,
        })),
        into_tags: tags.map((t) => t.tag),
        is_saved: !!saved,
        rating_avg: u.ratingAvg,
        rating_count: u.ratingCount,
      };
    })
  );

  return Response.json({ ok: true, data });
}
