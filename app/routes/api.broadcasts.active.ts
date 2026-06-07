// @ts-nocheck
// ============================================
// GET /api/broadcasts/active — Get active broadcasts for user
// ============================================

import type { Route } from "./+types/api.broadcasts.active";
import { createDb } from "~/lib/db";
import { adminBroadcasts, broadcastAcks } from "~/lib/db/schema";
import { eq, and, gte, or, desc, sql } from "drizzle-orm";
import { getCurrentUser } from "~/lib/auth.server";

export async function loader({ context, request }: Route.LoaderArgs) {
  const env = context.cloudflare.env;
  const db = createDb(env.DB);
  const jwtSecret = env.JWT_SECRET;

  try {
    const user = await getCurrentUser(db, request, jwtSecret);
    if (!user) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

    const now = new Date();

    const broadcasts = await db
      .select()
      .from(adminBroadcasts)
      .where(
        and(
          eq(adminBroadcasts.isSent, true),
          gte(adminBroadcasts.expiresAt, now),
          or(
            eq(adminBroadcasts.targetRegion, user.region),
            sql`${adminBroadcasts.targetRegion} IS NULL`
          )
        )
      )
      .orderBy(desc(adminBroadcasts.createdAt));

    const result = [];
    for (const b of broadcasts) {
      const ack = await db
        .select()
        .from(broadcastAcks)
        .where(and(eq(broadcastAcks.broadcastId, b.id), eq(broadcastAcks.userId, user.id)))
        .get();

      result.push({
        id: b.id,
        title: b.title,
        message: b.message,
        level: b.level,
        action_label: b.actionLabel,
        action_url: b.actionUrl,
        created_at: b.createdAt,
        is_acknowledged: !!ack,
      });
    }

    // Separate urgent (unacknowledged) from info
    const urgent = result.filter((b) => b.level === "urgent" && !b.is_acknowledged);
    const info = result.filter((b) => b.level === "info" || b.is_acknowledged);

    return Response.json({ ok: true, urgent, info });
  } catch (err) {
    console.error("Active broadcasts error:", err);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
