// @ts-nocheck
// ============================================
// GET /api/profile/$userId — Get other user's profile
// ============================================


import type { Route } from "./+types/api.profile.$userId";
import { createDb } from "~/lib/db";
import { getCurrentUser } from "~/lib/auth.server";
import { getOtherUserProfile } from "~/lib/data-store.server";

export async function loader({ request, context, params }: Route.LoaderArgs) {
  const db = createDb((context as any).cloudflare.env.DB);
  const user = await getCurrentUser(db, request, (context as any).cloudflare.env.JWT_SECRET);
  if (!user) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const targetUserId = params.userId;
  const profile = await getOtherUserProfile(db, user.id, targetUserId);

  if (!profile) return Response.json({ ok: false, error: "User not found" }, { status: 404 });

  return Response.json({ ok: true, data: profile });
}
