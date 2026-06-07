// @ts-nocheck
// ============================================
// POST /api/chat/$chatId/view-once — View-once photo handling
// PUT: mark as viewed, DELETE: delete viewed photo
// ============================================


import type { Route } from "./+types/api.chat.$chatId.view-once";
import { createDb } from "~/lib/db";
import { getCurrentUser } from "~/lib/auth.server";
import { getChatById, markViewOnce, deleteViewOnceMedia } from "~/lib/data-store.server";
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

  const url = new URL(request.url);
  const messageId = url.searchParams.get("messageId");
  if (!messageId) return Response.json({ ok: false, error: "messageId required" });

  const msg = await db
    .select()
    .from(messages)
    .where(and(eq(messages.id, messageId), eq(messages.chatId, chatId)))
    .get();

  if (!msg) return Response.json({ ok: false, error: "Message not found" }, { status: 404 });

  const method = request.method;

  if (method === "PUT") {
    // Mark as viewed
    await markViewOnce(db, messageId);
    return Response.json({ ok: true });
  }

  if (method === "DELETE") {
    // Delete the photo media (receiver deletes after viewing)
    await deleteViewOnceMedia(db, messageId);
    return Response.json({ ok: true });
  }

  return Response.json({ ok: false, error: "Method not supported" }, { status: 405 });
}
