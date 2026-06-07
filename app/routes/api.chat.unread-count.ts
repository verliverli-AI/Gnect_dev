// @ts-nocheck
// ============================================
// GET /api/chat/unread-count — Get total unread message count
// ============================================


import type { Route } from "./+types/api.chat.unread-count";
import { createDb } from "~/lib/db";
import { getCurrentUser } from "~/lib/auth.server";
import { getUnreadCount } from "~/lib/data-store.server";

export async function loader({ request, context }: Route.LoaderArgs) {
  const db = createDb((context as any).cloudflare.env.DB);
  const user = await getCurrentUser(db, request, (context as any).cloudflare.env.JWT_SECRET);
  if (!user) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const count = await getUnreadCount(db, user.id);
  return Response.json({ ok: true, count });
}
