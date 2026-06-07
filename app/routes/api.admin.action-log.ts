// @ts-nocheck
// ============================================
// GET /api/admin/action-log — Audit trail (admin only)
// ============================================

import type { Route } from "./+types/api.admin.action-log";
import { createDb } from "~/lib/db";
import { adminActionLogs, users } from "~/lib/db/schema";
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
    const action = url.searchParams.get("action") || undefined;
    const target_type = url.searchParams.get("target_type") || undefined;
    const page = Math.max(1, parseInt(url.searchParams.get("page") || "1"));
    const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get("limit") || "20")));
    const offset = (page - 1) * limit;

    const conditions = [];
    if (action) conditions.push(eq(adminActionLogs.action, action));
    if (target_type) conditions.push(eq(adminActionLogs.targetType, target_type));

    const [logs, countResult] = await Promise.all([
      db
        .select()
        .from(adminActionLogs)
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(desc(adminActionLogs.createdAt))
        .limit(limit)
        .offset(offset),
      db.select({ count: sql<number>`count(*)` }).from(adminActionLogs)
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .get(),
    ]);

    const data = [];
    for (const l of logs) {
      const admin = await db
        .select({ nickname: users.nickname })
        .from(users)
        .where(eq(users.id, l.adminId))
        .get();

      data.push({
        id: l.id,
        admin_id: l.adminId,
        adminNickname: admin?.nickname || "Unknown",
        action: l.action,
        target_type: l.targetType,
        target_id: l.targetId,
        details: l.details,
        created_at: l.createdAt,
      });
    }

    const total = countResult?.count ?? 0;
    return Response.json({
      ok: true,
      data: { logs: data, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } },
    });
  } catch (err) {
    console.error("Admin action log error:", err);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
