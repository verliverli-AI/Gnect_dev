// @ts-nocheck
// ============================================
// GET /api/support/$convId/messages — Get messages in a conversation
// ============================================

import type { Route } from "./+types/api.support.$convId.messages";
import { createDb } from "~/lib/db";
import { supportConversations, supportMessages, users } from "~/lib/db/schema";
import { eq, asc } from "drizzle-orm";
import { getCurrentUser } from "~/lib/auth.server";

export async function loader({ context, request, params }: Route.LoaderArgs) {
  const env = context.cloudflare.env;
  const db = createDb(env.DB);
  const jwtSecret = env.JWT_SECRET;
  const { convId } = params;

  try {
    const user = await getCurrentUser(db, request, jwtSecret);
    if (!user) {
      return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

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

    if (conversation.userId !== user.id) {
      return Response.json({ ok: false, error: "Access denied" }, { status: 403 });
    }

    const messages = await db
      .select()
      .from(supportMessages)
      .where(eq(supportMessages.conversationId, convId))
      .orderBy(asc(supportMessages.createdAt));

    // Get sender info
    const messagesWithSender = [];
    for (const msg of messages) {
      const sender = await db
        .select({ id: users.id, nickname: users.nickname, isAdmin: users.isAdmin })
        .from(users)
        .where(eq(users.id, msg.senderId))
        .get();

      messagesWithSender.push({
        ...msg,
        sender: sender || null,
      });
    }

    return Response.json({
      ok: true,
      data: {
        conversation: {
          id: conversation.id,
          subject: conversation.subject,
          status: conversation.status,
          created_at: conversation.createdAt,
          updated_at: conversation.updatedAt,
        },
        messages: messagesWithSender,
      },
    });
  } catch (err) {
    console.error("Support messages error:", err);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
