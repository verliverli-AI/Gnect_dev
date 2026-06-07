// @ts-nocheck
// ============================================
// POST /api/notifications/subscribe — Register push subscription
// DELETE — Remove push subscription
// ============================================

import type { Route } from "./+types/api.notifications.subscribe";
import { createDb } from "~/lib/db";
import { pushSubscriptions } from "~/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { getCurrentUser } from "~/lib/auth.server";

export async function action({ context, request }: Route.ActionArgs) {
  const env = context.cloudflare.env;
  const db = createDb(env.DB);
  const jwtSecret = env.JWT_SECRET;

  try {
    const user = await getCurrentUser(db, request, jwtSecret);
    if (!user) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

    if (request.method === "DELETE") {
      let body: any = {};
      try { body = await request.json(); } catch {}
      const { endpoint } = body;
      if (!endpoint) {
        return Response.json({ ok: false, error: "Missing endpoint" }, { status: 400 });
      }

      await db
        .delete(pushSubscriptions)
        .where(and(eq(pushSubscriptions.userId, user.id), eq(pushSubscriptions.endpoint, endpoint)));

      return Response.json({ ok: true });
    }

    // POST — subscribe
    const { endpoint, keys, deviceInfo } = await request.json();
    if (!endpoint || !keys?.p256dh || !keys?.auth) {
      return Response.json({ ok: false, error: "Invalid subscription" }, { status: 400 });
    }

    // Upsert: check if exists
    const existing = await db
      .select()
      .from(pushSubscriptions)
      .where(and(eq(pushSubscriptions.userId, user.id), eq(pushSubscriptions.endpoint, endpoint)))
      .get();

    if (existing) {
      await db
        .update(pushSubscriptions)
        .set({ p256dh: keys.p256dh, auth: keys.auth, deviceInfo: deviceInfo || null })
        .where(eq(pushSubscriptions.id, existing.id));
    } else {
      await db.insert(pushSubscriptions).values({
        userId: user.id,
        endpoint,
        p256dh: keys.p256dh,
        auth: keys.auth,
        deviceInfo: deviceInfo || null,
      });
    }

    return Response.json({ ok: true });
  } catch (err) {
    console.error("Subscribe push error:", err);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
