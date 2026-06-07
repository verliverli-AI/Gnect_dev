// @ts-nocheck
// ============================================
// GET /api/discover/nearby — Nearby users (same country + region)
// ============================================


import type { Route } from "./+types/api.discover.nearby";
import { createDb } from "~/lib/db";
import { getCurrentUser } from "~/lib/auth.server";
import { getNearbyUsers } from "~/lib/data-store.server";
import { getUserPhotos, getUserTags, isProfileSaved } from "~/lib/data-store.server";

export async function loader({ request, context }: Route.LoaderArgs) {
  const db = createDb((context as any).cloudflare.env.DB);
  const user = await getCurrentUser(db, request, (context as any).cloudflare.env.JWT_SECRET);
  if (!user) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const url = new URL(request.url);
  const limit = Math.min(parseInt(url.searchParams.get("limit") || "20"), 50);
  const sort = url.searchParams.get("sort") || "nearby";

  const filters: Record<string, any> = {};
  if (url.searchParams.get("role")) filters.role = url.searchParams.get("role")!;
  if (url.searchParams.get("availability")) filters.availability = url.searchParams.get("availability")!;
  if (url.searchParams.get("bodyType")) filters.bodyType = url.searchParams.get("bodyType")!;
  if (url.searchParams.get("street")) filters.street = url.searchParams.get("street")!;
  if (url.searchParams.get("tag")) filters.tag = url.searchParams.get("tag")!;
  if (url.searchParams.get("onlineOnly") === "true") filters.onlineOnly = true;
  if (url.searchParams.get("ageMin")) filters.ageMin = parseInt(url.searchParams.get("ageMin")!);
  if (url.searchParams.get("ageMax")) filters.ageMax = parseInt(url.searchParams.get("ageMax")!);
  filters.sort = sort;

  const nearbyUsers = await getNearbyUsers(db, user.id, user.country, user.region, limit, filters);

  // Enrich with photos, tags, saved status
  const data = await Promise.all(
    nearbyUsers.map(async (u) => {
      const [photos, tags, saved] = await Promise.all([
        getUserPhotos(db, u.id),
        getUserTags(db, u.id),
        isProfileSaved(db, user.id, u.id),
      ]);

      return {
        id: u.id,
        nickname: u.nickname,
        age: u.age,
        region: u.region,
        role: u.role,
        body_type: u.bodyType,
        availability: u.availability,
        is_online: u.isOnline,
        last_seen: u.lastSeen,
        street: u.street,
        cucumber_size: u.showCucumber ? u.cucumberSize : null,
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
