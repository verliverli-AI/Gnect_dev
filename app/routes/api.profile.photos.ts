// @ts-nocheck
// ============================================
// GET /api/profile/photos — Get user's photos
// ============================================


import type { Route } from "./+types/api.profile.photos";
import { createDb } from "~/lib/db";
import { getCurrentUser } from "~/lib/auth.server";
import { getUserPhotos } from "~/lib/data-store.server";

export async function loader({ request, context }: Route.LoaderArgs) {
  const db = createDb((context as any).cloudflare.env.DB);
  const user = await getCurrentUser(db, request, (context as any).cloudflare.env.JWT_SECRET);
  if (!user) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const photos = await getUserPhotos(db, user.id);
  return Response.json({
    ok: true,
    data: photos.map((p) => ({
      id: p.id,
      catbox_url: p.catboxUrl,
      is_face_pic: p.isFacePic,
      is_locked: p.isLocked,
      upload_order: p.uploadOrder,
    })),
  });
}
