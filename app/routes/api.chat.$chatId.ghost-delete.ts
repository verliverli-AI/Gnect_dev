// @ts-nocheck
// ============================================
// POST /api/chat/$chatId/ghost-delete — Ghost delete a message
// ============================================


import type { Route } from "./+types/api.chat.$chatId.ghost-delete";
import { createDb } from "~/lib/db";
import { getCurrentUser } from "~/lib/auth.server";
import { getChatById, ghostDeleteMessage } from "~/lib/data-store.server";
import { eq, and } from "drizzle-orm";
import { messages } from "~/lib/db/schema";

export async function action({ request, context, params }: Route.ActionArgs) {
  const db = createDb((context as any).cloudflare.env.DB);
  const user = await getCurrentUser(db, request, (context as any).cloudflare.env.JWT_SECRET);
  if (!user) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const chatId = params.chatId;
  const chat = await getChatById(db, chatId);
  if (!chat) return Response.json({ ok: false, error: "Chat not found" }, { status: 404 });

  if (chat.user1Id !== user.id && chat.user2Id !== user.id) {
    return Response.json({ ok: false, error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const messageId = body.messageId as string;
  if (!messageId) return Response.json({ ok: false, error: "messageId required" });

  const msg = await db
    .select()
    .from(messages)
    .where(and(eq(messages.id, messageId), eq(messages.chatId, chatId)))
    .get();

  if (!msg) return Response.json({ ok: false, error: "Message not found" }, { status: 404 });

  await ghostDeleteMessage(db, messageId, user.id);
  return Response.json({ ok: true });
}
