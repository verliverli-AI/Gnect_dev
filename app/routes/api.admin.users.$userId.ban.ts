// @ts-nocheck
// ============================================
// POST /api/admin/users/$userId/ban — Ban/unban user
// Full ban or posting ban with audit log
// ============================================

import type { Route } from "./+types/api.admin.users.$userId.ban";
import { createDb } from "~/lib/db";
import { users } from "~/lib/db/schema";
import { eq } from "drizzle-orm";
import { checkAdmin, logAdminAction } from "~/lib/admin-helpers.server";

export async function action({ context, request, params }: Route.ActionArgs) {
  if (request.method !== "POST") {
    return Response.json({ ok: false, error: "Method not allowed" }, { status: 405 });
  }

  const env = context.cloudflare.env;
  const db = createDb(env.DB);
  const jwtSecret = env.JWT_SECRET;
  const { userId } = params;

  try {
    const result = await checkAdmin(db, request, jwtSecret);
    if ("error" in result) return result.error;
    const admin = result.user;

    if (!userId) {
      return Response.json({ ok: false, error: "Missing userId" }, { status: 400 });
    }

    if (userId === admin.id) {
      return Response.json({ ok: false, error: "Cannot ban yourself" }, { status: 400 });
    }

    const body = await request.json();
    const { action, reason, type } = body as {
      action: "ban" | "unban";
      reason?: string;
      type?: "full" | "posting";
    };

    if (!action || !["ban", "unban"].includes(action)) {
      return Response.json({ ok: false, error: 'action must be "ban" or "unban"' }, { status: 400 });
    }

    const banType = type || "full";

    // Check user exists
    const targetUser = await db.select().from(users).where(eq(users.id, userId)).get();
    if (!targetUser) {
      return Response.json({ ok: false, error: "User not found" }, { status: 404 });
    }

    if (banType === "full") {
      await db
        .update(users)
        .set({
          isBanned: action === "ban",
          bannedReason: action === "ban" ? (reason || "Banned by admin") : null,
        })
        .where(eq(users.id, userId));
    } else if (banType === "posting") {
      await db
        .update(users)
        .set({ isBannedPosting: action === "ban" })
        .where(eq(users.id, userId));
    }

    // Log the action
    await logAdminAction(db, {
      adminId: admin.id,
      action: action === "ban" ? (banType === "posting" ? "ban_posting" : "ban_user") : (banType === "posting" ? "unban_posting" : "unban_user"),
      targetType: "user",
      targetId: userId,
      details: { action, type: banType, reason: reason || null },
    });

    return Response.json({ ok: true, data: { userId, action, type: banType } });
  } catch (err) {
    console.error("Admin ban user error:", err);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
