// @ts-nocheck
// ============================================
// DELETE /api/admin/support/$convId/delete — Admin deletes entire conversation
// ============================================

import type { Route } from "./+types/api.admin.support.$convId.delete";
import { createDb } from "~/lib/db";
import { supportConversations } from "~/lib/db/schema";
import { eq } from "drizzle-orm";
import { checkAdmin, logAdminAction } from "~/lib/admin-helpers.server";

export async function action({ context, request, params }: Route.ActionArgs) {
  if (request.method !== "DELETE") {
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

    await db.delete(supportConversations).where(eq(supportConversations.id, convId));

    await logAdminAction(db, {
      adminId: admin.id,
      action: "support_delete_conversation",
      targetType: "support_conversation",
      targetId: convId,
      details: { user_id: conversation.userId, subject: conversation.subject },
    });

    return Response.json({ ok: true });
  } catch (err) {
    console.error("Admin support delete error:", err);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
