// @ts-nocheck
// ============================================
// POST /api/admin/support/$convId/reply — Admin replies to conversation
// ============================================

import type { Route } from "./+types/api.admin.support.$convId.reply";
import { createDb } from "~/lib/db";
import { supportConversations, supportMessages } from "~/lib/db/schema";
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

    if (conversation.status === "closed") {
      return Response.json({ ok: false, error: "This conversation is closed" }, { status: 400 });
    }

    const body = await request.json();
    const { content } = body as { content?: string };

    if (!content || content.trim().length < 1) {
      return Response.json({ ok: false, error: "Reply cannot be empty" }, { status: 400 });
    }

    const [message] = await db
      .insert(supportMessages)
      .values({
        conversationId: convId,
        senderId: admin.id,
        isFromAdmin: true,
        content: content.trim(),
      })
      .returning();

    await db
      .update(supportConversations)
      .set({ status: "replied" })
      .where(eq(supportConversations.id, convId));

    await logAdminAction(db, {
      adminId: admin.id,
      action: "support_reply",
      targetType: "support_conversation",
      targetId: convId,
      details: { message_id: message.id },
    });

    return Response.json({ ok: true, data: message });
  } catch (err) {
    console.error("Admin support reply error:", err);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
