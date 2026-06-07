// @ts-nocheck
// ============================================
// POST /api/admin/support/$convId/close — Admin closes conversation
// ============================================

import type { Route } from "./+types/api.admin.support.$convId.close";
import { createDb } from "~/lib/db";
import { supportConversations } from "~/lib/db/schema";
import { eq } from "drizzle-orm";
import { checkAdmin, logAdminAction } from "~/lib/admin-helpers.server";

export async function action({ context, request, params }: Route.ActionArgs) {
  if (request.method !== "POST") {
    return Response.json({ ok: false, error: "Method not allowed" }, { status: 405 });
  }

  const env = context.cloudflare.env;
  const db = createDb(env.DB);
  const jwtSecret = env.JWT_SECRET;
  const { convId } = params;

  try {
    const result = await checkAdmin(db, request, jwtSecret);
    if ("error" in result) return result.error;
    const admin = result.user;

    if (!convId) {
      return Response.json({ ok: false, error: "Missing conversation ID" }, { status: 400 });
    }

    const conversation = await db
      .select()
      .from(supportConversations)
      .where(eq(supportConversations.id, convId))
      .get();

    if (!conversation) {
      return Response.json({ ok: false, error: "Conversation not found" }, { status: 404 });
    }

    await db
      .update(supportConversations)
      .set({ status: "closed" })
      .where(eq(supportConversations.id, convId));

    await logAdminAction(db, {
      adminId: admin.id,
      action: "support_close_conversation",
      targetType: "support_conversation",
      targetId: convId,
    });

    return Response.json({ ok: true });
  } catch (err) {
    console.error("Admin support close error:", err);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
