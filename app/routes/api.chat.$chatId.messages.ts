// @ts-nocheck
// ============================================
// GET /api/chat/$chatId/messages — Get messages for a chat
// ============================================


import type { Route } from "./+types/api.chat.$chatId.messages";
import { createDb } from "~/lib/db";
import { getCurrentUser } from "~/lib/auth.server";
import { getChatById, getMessages } from "~/lib/data-store.server";

export async function loader({ request, context, params }: Route.LoaderArgs) {
  const db = createDb((context as any).cloudflare.env.DB);
  const user = await getCurrentUser(db, request, (context as any).cloudflare.env.JWT_SECRET);
  if (!user) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const chatId = params.chatId;
  const chat = await getChatById(db, chatId);
  if (!chat) return Response.json({ ok: false, error: "Chat not found" }, { status: 404 });

  // Verify user is in this chat
  if (chat.user1Id !== user.id && chat.user2Id !== user.id) {
    return Response.json({ ok: false, error: "Forbidden" }, { status: 403 });
  }

  const url = new URL(request.url);
  const cursor = url.searchParams.get("cursor") || undefined;
  const limit = Math.min(parseInt(url.searchParams.get("limit") || "50"), 100);

  const msgs = await getMessages(db, chatId, limit, cursor);
  const nextCursor = msgs.length === limit ? msgs[msgs.length - 1]?.id : null;

  return Response.json({
    ok: true,
    data: msgs.reverse(),
    nextCursor,
  });
}
