// @ts-nocheck
// ============================================
// GET /api/admin/errors — Error monitor list (admin only)
// ============================================

import type { Route } from "./+types/api.admin.errors";
import { createDb } from "~/lib/db";
import { errorLogs } from "~/lib/db/schema";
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
    const isResolved = url.searchParams.get("is_resolved");
    const page = Math.max(1, parseInt(url.searchParams.get("page") || "1"));
    const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get("limit") || "20")));
    const offset = (page - 1) * limit;

    const conditions = [];
    if (type) conditions.push(eq(errorLogs.type, type));
    if (isResolved === "true") conditions.push(eq(errorLogs.isResolved, true));
    else if (isResolved === "false") conditions.push(eq(errorLogs.isResolved, false));

    const [errors, countResult] = await Promise.all([
      db
        .select()
        .from(errorLogs)
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(desc(errorLogs.count))
        .limit(limit)
        .offset(offset),
      db.select({ count: sql<number>`count(*)` }).from(errorLogs)
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .get(),
    ]);

    const total = countResult?.count ?? 0;

    return Response.json({
      ok: true,
      data: { errors, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } },
    });
  } catch (err) {
    console.error("Admin errors list error:", err);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
