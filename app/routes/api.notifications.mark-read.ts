// @ts-nocheck
// ============================================
// POST /api/notifications/mark-read — Mark notifications as read
// ============================================

import type { Route } from "./+types/api.notifications.mark-read";
import { createDb } from "~/lib/db";
import { notifications } from "~/lib/db/schema";
import { eq, and, sql } from "drizzle-orm";
import { getCurrentUser } from "~/lib/auth.server";

export async function action({ context, request }: Route.ActionArgs) {
  if (request.method !== "POST") {
    return Response.json({ ok: false, error: "Method not allowed" }, { status: 405 });
  }

  const env = context.cloudflare.env;
  const db = createDb(env.DB);
  const jwtSecret = env.JWT_SECRET;

  try {
    const user = await getCurrentUser(db, request, jwtSecret);
    if (!user) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

    let body: any = {};
    try { body = await request.json(); } catch {}
    const { notificationId, markAll } = body;

    if (markAll) {
      await db
        .update(notifications)
        .set({ isRead: true })
        .where(and(eq(notifications.userId, user.id), eq(notifications.isRead, false)));
    } else if (notificationId) {
      await db
        .update(notifications)
        .set({ isRead: true })
        .where(and(eq(notifications.id, notificationId), eq(notifications.userId, user.id)));
    }

    const unreadCountResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(notifications)
      .where(and(eq(notifications.userId, user.id), eq(notifications.isRead, false)))
      .get();

    return Response.json({ ok: true, unreadCount: unreadCountResult?.count ?? 0 });
  } catch (err) {
    console.error("Mark read error:", err);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
