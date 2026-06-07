// @ts-nocheck
// ============================================
// GET /api/admin/feedback — Feedback list (admin only)
// PATCH via POST /api/admin/feedback — Update feedback status
// ============================================

import type { Route } from "./+types/api.admin.feedback";
import { createDb } from "~/lib/db";
import { feedback, users } from "~/lib/db/schema";
import { eq, and, desc, sql } from "drizzle-orm";
import { checkAdmin } from "~/lib/admin-helpers.server";

export async function loader({ context, request }: Route.LoaderArgs) {
  const env = context.cloudflare.env;
  const db = createDb(env.DB);
  const jwtSecret = env.JWT_SECRET;

  try {
    const result = await checkAdmin(db, request, jwtSecret);
    if ("error" in result) return result.error;

    const url = new URL(request.url);
    const type = url.searchParams.get("type") || undefined;
    const status = url.searchParams.get("status") || undefined;
    const region = url.searchParams.get("region") || undefined;
    const page = Math.max(1, parseInt(url.searchParams.get("page") || "1"));
    const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get("limit") || "20")));
    const offset = (page - 1) * limit;

    const conditions = [];
    if (type) conditions.push(eq(feedback.type, type));
    if (status) conditions.push(eq(feedback.status, status));
    if (region) conditions.push(eq(feedback.region, region));

    const [feedbackList, countResult] = await Promise.all([
      db
        .select()
        .from(feedback)
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(desc(feedback.isPinned), desc(feedback.createdAt))
        .limit(limit)
        .offset(offset),
      db.select({ count: sql<number>`count(*)` }).from(feedback)
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .get(),
    ]);

    const data = [];
    for (const f of feedbackList) {
      const userResult = await db.select({ nickname: users.nickname }).from(users).where(eq(users.id, f.userId)).get();
      data.push({
        id: f.id,
        type: f.type,
        content: f.content,
        region: f.region,
        status: f.status,
        is_pinned: f.isPinned,
        admin_notes: f.adminNotes,
        created_at: f.createdAt,
        userNickname: userResult?.nickname || "Unknown",
      });
    }

    const total = countResult?.count ?? 0;
    return Response.json({
      ok: true,
      data: { feedbacks: data, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } },
    });
  } catch (err) {
    console.error("Admin feedback list error:", err);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
