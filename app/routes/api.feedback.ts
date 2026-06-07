// @ts-nocheck
// ============================================
// POST /api/feedback — Submit feedback
// ============================================

import type { Route } from "./+types/api.feedback";
import { createDb } from "~/lib/db";
import { feedback } from "~/lib/db/schema";
import { gte, and, eq, sql } from "drizzle-orm";
import { getCurrentUser } from "~/lib/auth.server";
import { notifyAdmins } from "~/lib/notifications.server";

export async function action({ context, request }: Route.ActionArgs) {
  if (request.method !== "POST") {
    return Response.json({ ok: false, error: "Method not allowed" }, { status: 405 });
  }

  const env = context.cloudflare.env;
  const db = createDb(env.DB);
  const jwtSecret = env.JWT_SECRET;

  try {
    const user = await getCurrentUser(db, request, jwtSecret);
    if (!user) return Response.json({ ok: false, error: "Not authenticated" }, { status: 401 });

    const body = await request.json();
    const { type, content } = body as {
      type: "feedback" | "feature_request";
      content: string;
    };

    if (!type || !["feedback", "feature_request"].includes(type)) {
      return Response.json({ ok: false, error: 'type must be "feedback" or "feature_request"' }, { status: 400 });
    }

    if (!content || typeof content !== "string" || content.trim().length === 0) {
      return Response.json({ ok: false, error: "content is required" }, { status: 400 });
    }

    if (content.length > 1000) {
      return Response.json({ ok: false, error: "content must be 1000 characters or less" }, { status: 400 });
    }

    // Rate limit: 3 per day
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const todayCountResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(feedback)
      .where(and(eq(feedback.userId, user.id), gte(feedback.createdAt, oneDayAgo)))
      .get();

    if ((todayCountResult?.count ?? 0) >= 3) {
      return Response.json({ ok: false, error: "Rate limit exceeded: 3 feedback submissions per day" }, { status: 429 });
    }

    const [fb] = await db
      .insert(feedback)
      .values({
        userId: user.id,
        type,
        content: content.trim(),
        region: user.region,
      })
      .returning();

    // Notify admins (non-blocking)
    notifyAdmins(db, {
      type: "admin_event",
      title: `New ${type === "feature_request" ? "Feature Request" : "Feedback"}`,
      body: `${user.nickname}: ${content.trim().slice(0, 80)}${content.trim().length > 80 ? "..." : ""}`,
      data: { eventType: "new_feedback", feedbackId: fb.id, userId: user.id, type },
    }).catch(() => {});

    return Response.json({ ok: true, data: fb }, { status: 201 });
  } catch (err) {
    console.error("Submit feedback error:", err);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
