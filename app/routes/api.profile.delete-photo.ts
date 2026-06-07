// @ts-nocheck
// ============================================
// POST /api/profile/delete-photo — Delete a profile photo
// ============================================


import type { Route } from "./+types/api.profile.delete-photo";
import { createDb } from "~/lib/db";
import { getCurrentUser } from "~/lib/auth.server";
import { deletePhoto } from "~/lib/data-store.server";
import { eq, and } from "drizzle-orm";
import { profilePhotos } from "~/lib/db/schema";

export async function action({ request, context }: Route.ActionArgs) {
  const db = createDb((context as any).cloudflare.env.DB);
  const user = await getCurrentUser(db, request, (context as any).cloudflare.env.JWT_SECRET);
  if (!user) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const photoId = body.photoId as string;
  if (!photoId) return Response.json({ ok: false, error: "photoId required" });

  // Verify photo belongs to user
  const photo = await db
    .select()
    .from(profilePhotos)
    .where(and(eq(profilePhotos.id, photoId), eq(profilePhotos.userId, user.id)))
    .get();

  if (!photo) return Response.json({ ok: false, error: "Photo not found" }, { status: 404 });

  await deletePhoto(db, photoId);
  return Response.json({ ok: true });
}
