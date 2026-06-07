// @ts-nocheck
// ============================================
// GET /api/admin/support/$convId — Admin reads conversation messages
// ============================================

import type { Route } from "./+types/api.admin.support.$convId";
import { createDb } from "~/lib/db";
import { supportConversations, supportMessages, users } from "~/lib/db/schema";
import { eq, asc } from "drizzle-orm";
import { checkAdmin } from "~/lib/admin-helpers.server";

export async function loader({ context, request, params }: Route.LoaderArgs) {
  const env = context.cloudflare.env;
  const db = createDb(env.DB);
  const jwtSecret = env.JWT_SECRET;
  const { convId } = params;

  try {
    const result = await checkAdmin(db, request, jwtSecret);
    if ("error" in result) return result.error;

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

    const convUser = await db
      .select({ id: users.id, nickname: users.nickname, region: users.region })
      .from(users)
      .where(eq(users.id, conversation.userId))
      .get();

    const messages = await db
      .select()
      .from(supportMessages)
      .where(eq(supportMessages.conversationId, convId))
      .orderBy(asc(supportMessages.createdAt));

    // Get sender info for each message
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
        ...conversation,
        user: convUser,
        messages: messagesWithSender,
      },
    });
  } catch (err) {
    console.error("Admin support read error:", err);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
