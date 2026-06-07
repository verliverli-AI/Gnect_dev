// @ts-nocheck
// ============================================
// GET /api/profile/online-status — Check online status
// Also supports POST for heartbeat
// ============================================


import type { Route } from "./+types/api.profile.online-status";
import { createDb } from "~/lib/db";
import { getCurrentUser, getSessionToken } from "~/lib/auth.server";
import { getUserById, updateUserOnline } from "~/lib/data-store.server";
import { eq } from "drizzle-orm";
import { users } from "~/lib/db/schema";

export async function loader({ request, context }: Route.LoaderArgs) {
  const db = createDb((context as any).cloudflare.env.DB);
  const token = getSessionToken(request);
  if (!token) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const url = new URL(request.url);
  const userId = url.searchParams.get("userId");
  if (!userId) return Response.json({ ok: false, error: "userId required" });

  const targetUser = await getUserById(db, userId);
  if (!targetUser) return Response.json({ ok: false, error: "User not found" }, { status: 404 });

  return Response.json({
    ok: true,
    isOnline: targetUser.isOnline,
    lastSeen: targetUser.lastSeen,
  });
}

export async function action({ request, context }: Route.ActionArgs) {
  const db = createDb((context as any).cloudflare.env.DB);
  const user = await getCurrentUser(db, request, (context as any).cloudflare.env.JWT_SECRET);
  if (!user) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const isOnline = body.isOnline as boolean;

  await updateUserOnline(db, user.id, isOnline);
  return Response.json({ ok: true });
}
