// @ts-nocheck
// ============================================
// POST /api/support/$convId/reply — User sends follow-up message
// ============================================

import type { Route } from "./+types/api.support.$convId.reply";
import { createDb } from "~/lib/db";
import { supportConversations, supportMessages } from "~/lib/db/schema";
import { eq } from "drizzle-orm";
import { getCurrentUser } from "~/lib/auth.server";

export async function action({ context, request, params }: Route.ActionArgs) {
  if (request.method !== "POST") {
    return Response.json({ ok: false, error: "Method not allowed" }, { status: 405 });
  }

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

    if (conversation.status === "closed") {
      return Response.json({ ok: false, error: "This conversation is closed" }, { status: 400 });
    }

    const body = await request.json();
    const { content } = body as { content?: string };

    if (!content || content.trim().length < 20) {
      return Response.json({ ok: false, error: "Message must be at least 20 characters" }, { status: 400 });
    }

    const [message] = await db
      .insert(supportMessages)
      .values({
        conversationId: convId,
        senderId: user.id,
        isFromAdmin: false,
        content: content.trim(),
      })
      .returning();

    // Update conversation status to "open" if it was "replied"
    if (conversation.status === "replied") {
      await db
        .update(supportConversations)
        .set({ status: "open" })
        .where(eq(supportConversations.id, convId));
    }

    return Response.json({ ok: true, data: message });
  } catch (err) {
    console.error("Support reply error:", err);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
