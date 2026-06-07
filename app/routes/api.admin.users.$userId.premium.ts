// @ts-nocheck
// ============================================
// POST /api/admin/users/$userId/premium — Toggle premium/early adopter
// ============================================

import type { Route } from "./+types/api.admin.users.$userId.premium";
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
      return Response.json({ ok: false, error: "Cannot modify yourself" }, { status: 400 });
    }

    const body = await request.json();
    const { action } = body as { action: "toggle_premium" | "toggle_early_adopter" };

    if (!action || !["toggle_premium", "toggle_early_adopter"].includes(action)) {
      return Response.json(
        { ok: false, error: 'action must be "toggle_premium" or "toggle_early_adopter"' },
        { status: 400 }
      );
    }

    const targetUser = await db
      .select({ id: users.id, isPremium: users.isPremium, isEarlyAdopter: users.isEarlyAdopter })
      .from(users)
      .where(eq(users.id, userId))
      .get();

    if (!targetUser) {
      return Response.json({ ok: false, error: "User not found" }, { status: 404 });
    }

    let newValue: boolean;
    if (action === "toggle_premium") {
      newValue = !targetUser.isPremium;
      await db.update(users).set({ isPremium: newValue }).where(eq(users.id, userId));
    } else {
      newValue = !targetUser.isEarlyAdopter;
      await db.update(users).set({ isEarlyAdopter: newValue }).where(eq(users.id, userId));
    }

    await logAdminAction(db, {
      adminId: admin.id,
      action,
      targetType: "user",
      targetId: userId,
      details: { field: action === "toggle_premium" ? "isPremium" : "isEarlyAdopter", newValue },
    });

    return Response.json({ ok: true, data: { userId, action, newValue } });
  } catch (err) {
    console.error("Admin premium toggle error:", err);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
