// @ts-nocheck
// ============================================
// POST /api/admin/errors/$errorId/resolve — Resolve error
// ============================================

import type { Route } from "./+types/api.admin.errors.$errorId.resolve";
import { createDb } from "~/lib/db";
import { errorLogs } from "~/lib/db/schema";
import { eq } from "drizzle-orm";
import { checkAdmin, logAdminAction } from "~/lib/admin-helpers.server";

export async function action({ context, request, params }: Route.ActionArgs) {
  if (request.method !== "POST") {
    return Response.json({ ok: false, error: "Method not allowed" }, { status: 405 });
  }

  const env = context.cloudflare.env;
  const db = createDb(env.DB);
  const jwtSecret = env.JWT_SECRET;
  const { errorId } = params;

  try {
    const result = await checkAdmin(db, request, jwtSecret);
    if ("error" in result) return result.error;
    const admin = result.user;

    if (!errorId) {
      return Response.json({ ok: false, error: "Missing errorId" }, { status: 400 });
    }

    const error = await db.select().from(errorLogs).where(eq(errorLogs.id, errorId)).get();
    if (!error) {
      return Response.json({ ok: false, error: "Error not found" }, { status: 404 });
    }

    await db
      .update(errorLogs)
      .set({ isResolved: true, resolvedBy: admin.id, resolvedAt: new Date() })
      .where(eq(errorLogs.id, errorId));

    await logAdminAction(db, {
      adminId: admin.id,
      action: "resolve_error",
      targetType: "error",
      targetId: errorId,
      details: { errorMessage: error.message, errorType: error.type },
    });

    return Response.json({ ok: true, data: { errorId, is_resolved: true } });
  } catch (err) {
    console.error("Admin resolve error error:", err);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
