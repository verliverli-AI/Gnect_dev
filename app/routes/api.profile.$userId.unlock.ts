// @ts-nocheck
// ============================================
// POST /api/profile/$userId/unlock — Unlock private photos
// ============================================


import type { Route } from "./+types/api.profile.$userId.unlock";
import { createDb } from "~/lib/db";
import { getCurrentUser } from "~/lib/auth.server";
import { getUserById, getUserPhotos, unlockPrivatePhoto } from "~/lib/data-store.server";
import { eq, and } from "drizzle-orm";
import { profilePhotos } from "~/lib/db/schema";

export async function action({ request, context, params }: Route.ActionArgs) {
  const db = createDb((context as any).cloudflare.env.DB);
  const user = await getCurrentUser(db, request, (context as any).cloudflare.env.JWT_SECRET);
  if (!user) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const targetUserId = params.userId;
  const body = await request.json();
  const secretPhrase = body.secretPhrase as string;

  // Get target user's secret phrase
  const targetUser = await getUserById(db, targetUserId);
  if (!targetUser) return Response.json({ ok: false, error: "User not found" }, { status: 404 });

  // Check if phrase matches
  if (targetUser.secretPhrase && targetUser.secretPhrase !== secretPhrase) {
    return Response.json({ ok: false, error: "Incorrect secret phrase" }, { status: 403 });
  }

  // Unlock all locked photos for this user
  const lockedPhotos = await db
    .select()
    .from(profilePhotos)
    .where(and(eq(profilePhotos.userId, targetUserId), eq(profilePhotos.isLocked, true)));

  for (const photo of lockedPhotos) {
    await unlockPrivatePhoto(db, photo.id);
  }

  return Response.json({ ok: true, unlockedCount: lockedPhotos.length });
}
