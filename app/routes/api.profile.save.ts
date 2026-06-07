// @ts-nocheck
// ============================================
// POST /api/profile/save — Save/unsave profile
// ============================================


import type { Route } from "./+types/api.profile.save";
import { createDb } from "~/lib/db";
import { getCurrentUser } from "~/lib/auth.server";
import { isProfileSaved, saveProfile, unsaveProfile } from "~/lib/data-store.server";

export async function action({ request, context }: Route.ActionArgs) {
  const db = createDb((context as any).cloudflare.env.DB);
  const user = await getCurrentUser(db, request, (context as any).cloudflare.env.JWT_SECRET);
  if (!user) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const targetUserId = body.userId as string;
  if (!targetUserId) return Response.json({ ok: false, error: "userId required" });

  const method = request.method;
  const saved = await isProfileSaved(db, user.id, targetUserId);

  if (method === "DELETE") {
    if (saved) await unsaveProfile(db, user.id, targetUserId);
    return Response.json({ ok: true, saved: false });
  }

  // POST — save
  if (!saved) await saveProfile(db, user.id, targetUserId);
  return Response.json({ ok: true, saved: true });
}
