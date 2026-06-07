// @ts-nocheck
// ============================================
// GET /api/notifications/unread-count — Get unread notification count
// ============================================

import type { Route } from "./+types/api.notifications.unread-count";
import { createDb } from "~/lib/db";
import { notifications } from "~/lib/db/schema";
import { eq, and, sql } from "drizzle-orm";
import { getCurrentUser } from "~/lib/auth.server";

export async function loader({ context, request }: Route.LoaderArgs) {
  const env = context.cloudflare.env;
  const db = createDb(env.DB);
  const jwtSecret = env.JWT_SECRET;

  try {
    const user = await getCurrentUser(db, request, jwtSecret);
    if (!user) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

    const result = await db
      .select({ count: sql<number>`count(*)` })
      .from(notifications)
      .where(and(eq(notifications.userId, user.id), eq(notifications.isRead, false)))
      .get();

    return Response.json({ ok: true, count: result?.count ?? 0 });
  } catch (err) {
    console.error("Unread count error:", err);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
