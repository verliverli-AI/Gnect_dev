// @ts-nocheck
// ============================================
// DELETE /api/admin/support/$convId/delete-message — Admin deletes single message
// ============================================

import type { Route } from "./+types/api.admin.support.$convId.delete-message";
import { createDb } from "~/lib/db";
import { supportMessages } from "~/lib/db/schema";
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

    const body = await request.json();
    const { messageId } = body as { messageId?: string };

    if (!messageId) {
      return Response.json({ ok: false, error: "Missing messageId" }, { status: 400 });
    }

    const message = await db
      .select()
      .from(supportMessages)
      .where(eq(supportMessages.id, messageId))
      .get();

    if (!message || message.conversationId !== convId) {
      return Response.json({ ok: false, error: "Message not found" }, { status: 404 });
    }

    await db.delete(supportMessages).where(eq(supportMessages.id, messageId));

    await logAdminAction(db, {
      adminId: admin.id,
      action: "support_delete_message",
      targetType: "support_message",
      targetId: messageId,
      details: { conversation_id: convId },
    });

    return Response.json({ ok: true });
  } catch (err) {
    console.error("Admin support delete message error:", err);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
