// @ts-nocheck
// ============================================
// GET /api/admin/broadcast — List all broadcasts (admin only)
// POST /api/admin/broadcast — Create a new broadcast (admin only)
// ============================================

import type { Route } from "./+types/api.admin.broadcast";
import { createDb } from "~/lib/db";
import { adminBroadcasts, broadcastAcks, users, notifications } from "~/lib/db/schema";
import { eq, and, desc, sql } from "drizzle-orm";
import { getCurrentUser } from "~/lib/auth.server";

// GET — List broadcasts
export async function loader({ context, request }: Route.LoaderArgs) {
  const env = context.cloudflare.env;
  const db = createDb(env.DB);
  const jwtSecret = env.JWT_SECRET;

  try {
    const user = await getCurrentUser(db, request, jwtSecret);
    if (!user) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    if (!user.isAdmin) return Response.json({ ok: false, error: "Admin only" }, { status: 403 });

    const broadcasts = await db
      .select()
      .from(adminBroadcasts)
      .orderBy(desc(adminBroadcasts.createdAt));

    // Get total user count for analytics
    const totalUsersResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(users)
      .where(and(eq(users.isBanned, false), eq(users.isAdmin, false)))
      .get();

    const totalUsers = totalUsersResult?.count ?? 0;

    // Get ack count for each broadcast
    const data = [];
    for (const b of broadcasts) {
      const ackResult = await db
        .select({ count: sql<number>`count(*)` })
        .from(broadcastAcks)
        .where(eq(broadcastAcks.broadcastId, b.id))
        .get();

      data.push({
        ...b,
        ack_count: ackResult?.count ?? 0,
        total_users: totalUsers,
      });
    }

    return Response.json({ ok: true, data });
  } catch (err) {
    console.error("List broadcasts error:", err);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}

// POST — Create broadcast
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
    if (!user.isAdmin) return Response.json({ ok: false, error: "Admin only" }, { status: 403 });

    const { title, message, level, target_region, target_country, action_label, action_url, scheduled_at } = await request.json();

    if (!title || !message) {
      return Response.json({ ok: false, error: "Title and message required" }, { status: 400 });
    }

    const scheduledDate = scheduled_at ? new Date(scheduled_at) : null;
    const isImmediate = !scheduledDate || scheduledDate <= new Date();

    const [broadcast] = await db
      .insert(adminBroadcasts)
      .values({
        adminId: user.id,
        title,
        message,
        level: level || "info",
        targetCountry: target_country || null,
        targetRegion: target_region || null,
        actionLabel: action_label || null,
        actionUrl: action_url || null,
        scheduledAt: scheduledDate,
        isSent: isImmediate,
        sentAt: isImmediate ? new Date() : null,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      })
      .returning();

    // If immediate, create notification records for all eligible users
    if (isImmediate) {
      const conditions = [eq(users.isBanned, false), eq(users.isAdmin, false)];
      if (target_region) conditions.push(eq(users.region, target_region));
      if (target_country) conditions.push(eq(users.country, target_country));

      const allUsers = await db
        .select({ id: users.id, notificationSettings: users.notificationSettings })
        .from(users)
        .where(and(...conditions));

      const eligibleUsers = allUsers.filter((u) => {
        try {
          const settings = u.notificationSettings ? JSON.parse(u.notificationSettings) : {};
          return settings.admin_broadcast !== false;
        } catch { return true; }
      });

      if (eligibleUsers.length > 0) {
        await db.insert(notifications).values(
          eligibleUsers.map((u) => ({
            userId: u.id,
            type: "admin_broadcast",
            title: "🔔 Admin Notice",
            body: message.slice(0, 100),
            data: JSON.stringify({ broadcastId: broadcast.id, level }),
          }))
        );
      }
    }

    return Response.json({ ok: true, data: broadcast });
  } catch (err) {
    console.error("Create broadcast error:", err);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
