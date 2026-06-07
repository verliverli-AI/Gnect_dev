// @ts-nocheck
// ============================================
// POST /api/broadcasts/$broadcastId/acknowledge — Acknowledge a broadcast
// ============================================

import type { Route } from "./+types/api.broadcasts.$broadcastId.acknowledge";
import { createDb } from "~/lib/db";
import { broadcastAcks } from "~/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { getCurrentUser } from "~/lib/auth.server";

export async function action({ context, request, params }: Route.ActionArgs) {
  if (request.method !== "POST") {
    return Response.json({ ok: false, error: "Method not allowed" }, { status: 405 });
  }

  const env = context.cloudflare.env;
  const db = createDb(env.DB);
  const jwtSecret = env.JWT_SECRET;
  const { broadcastId } = params;

  try {
    const user = await getCurrentUser(db, request, jwtSecret);
    if (!user) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

    if (!broadcastId) {
      return Response.json({ ok: false, error: "Missing broadcastId" }, { status: 400 });
    }

    // Upsert: check if already acked
    const existing = await db
      .select()
      .from(broadcastAcks)
      .where(and(eq(broadcastAcks.broadcastId, broadcastId), eq(broadcastAcks.userId, user.id)))
      .get();

    if (!existing) {
      await db.insert(broadcastAcks).values({
        broadcastId,
        userId: user.id,
      });
    }

    return Response.json({ ok: true });
  } catch (err) {
    console.error("Acknowledge broadcast error:", err);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
