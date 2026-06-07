// @ts-nocheck
// ============================================
// GET /api/notifications/list — Get user's notifications
// ============================================

import type { Route } from "./+types/api.notifications.list";
import { createDb } from "~/lib/db";
import { notifications } from "~/lib/db/schema";
import { eq, and, desc, sql, inArray } from "drizzle-orm";
import { getCurrentUser } from "~/lib/auth.server";

export async function loader({ context, request }: Route.LoaderArgs) {
  const env = context.cloudflare.env;
  const db = createDb(env.DB);
  const jwtSecret = env.JWT_SECRET;

  try {
    const user = await getCurrentUser(db, request, jwtSecret);
    if (!user) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

    const url = new URL(request.url);
    const cursor = url.searchParams.get("cursor");
    const limit = parseInt(url.searchParams.get("limit") || "30");
    const type = url.searchParams.get("type");

    const conditions = [eq(notifications.userId, user.id)];
    if (type === "other") {
      conditions.push(inArray(notifications.type, ["profile_view", "profile_save", "screenshot", "admin_broadcast"]));
    } else if (type) {
      conditions.push(eq(notifications.type, type));
    }

    const notifList = await db
      .select()
      .from(notifications)
      .where(and(...conditions))
      .orderBy(desc(notifications.createdAt))
      .limit(limit + 1);

    const hasMore = notifList.length > limit;
    const data = hasMore ? notifList.slice(0, -1) : notifList;
    const nextCursor = hasMore ? data[data.length - 1].id : null;

    const unreadCountResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(notifications)
      .where(and(eq(notifications.userId, user.id), eq(notifications.isRead, false)))
      .get();

    return Response.json({
      ok: true,
      data: data.map((n) => ({
        ...n,
        data: n.data ? JSON.parse(n.data) : null,
      })),
      nextCursor,
      unreadCount: unreadCountResult?.count ?? 0,
    });
  } catch (err) {
    console.error("List notifications error:", err);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
