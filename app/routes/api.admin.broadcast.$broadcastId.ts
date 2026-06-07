// @ts-nocheck
// ============================================
// DELETE /api/admin/broadcast/$broadcastId — Delete a broadcast (admin only)
// ============================================

import type { Route } from "./+types/api.admin.broadcast.$broadcastId";
import { createDb } from "~/lib/db";
import { adminBroadcasts, notifications } from "~/lib/db/schema";
import { eq, and, like, sql } from "drizzle-orm";
import { getCurrentUser } from "~/lib/auth.server";

export async function action({ context, request, params }: Route.ActionArgs) {
  if (request.method !== "DELETE") {
    return Response.json({ ok: false, error: "Method not allowed" }, { status: 405 });
  }

  const env = context.cloudflare.env;
  const db = createDb(env.DB);
  const jwtSecret = env.JWT_SECRET;
  const { broadcastId } = params;

  try {
    const user = await getCurrentUser(db, request, jwtSecret);
    if (!user) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    if (!user.isAdmin) return Response.json({ ok: false, error: "Admin only" }, { status: 403 });

    if (!broadcastId) {
      return Response.json({ ok: false, error: "Missing broadcastId" }, { status: 400 });
    }

    // Delete associated notifications
    await db.delete(notifications).where(
      and(
        eq(notifications.type, "admin_broadcast"),
        like(notifications.data, `%"broadcastId":"${broadcastId}"%`)
      )
    );

    await db.delete(adminBroadcasts).where(eq(adminBroadcasts.id, broadcastId));

    return Response.json({ ok: true });
  } catch (err) {
    console.error("Delete broadcast error:", err);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
