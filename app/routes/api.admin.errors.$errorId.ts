// @ts-nocheck
// ============================================
// GET /api/admin/errors/$errorId — Error detail (admin only)
// ============================================

import type { Route } from "./+types/api.admin.errors.$errorId";
import { createDb } from "~/lib/db";
import { errorLogs } from "~/lib/db/schema";
import { eq } from "drizzle-orm";
import { checkAdmin } from "~/lib/admin-helpers.server";

export async function loader({ context, request, params }: Route.LoaderArgs) {
  const env = context.cloudflare.env;
  const db = createDb(env.DB);
  const jwtSecret = env.JWT_SECRET;
  const { errorId } = params;

  try {
    const result = await checkAdmin(db, request, jwtSecret);
    if ("error" in result) return result.error;

    if (!errorId) {
      return Response.json({ ok: false, error: "Missing errorId" }, { status: 400 });
    }

    const error = await db.select().from(errorLogs).where(eq(errorLogs.id, errorId)).get();
    if (!error) {
      return Response.json({ ok: false, error: "Error not found" }, { status: 404 });
    }

    return Response.json({ ok: true, data: error });
  } catch (err) {
    console.error("Admin error detail error:", err);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
