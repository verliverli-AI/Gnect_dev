// @ts-nocheck
// ============================================
// POST /api/chat/$chatId/send — Send a message
// ============================================


import type { Route } from "./+types/api.chat.$chatId.send";
import { createDb } from "~/lib/db";
import { getCurrentUser } from "~/lib/auth.server";
import { getChatById, createMessage, isBlockedByEither } from "~/lib/data-store.server";
import { containsLink, MEDIA_LIMITS } from "~/lib/constants";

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

  const otherUserId = chat.user1Id === user.id ? chat.user2Id : chat.user1Id;
  const blocked = await isBlockedByEither(db, user.id, otherUserId);
  if (blocked) return Response.json({ ok: false, error: "Cannot send message" });

  const body = await request.json();
  const { content, mediaType, mediaUrl, replyToId, viewOnceDuration } = body;

  if (!content && !mediaUrl) {
    return Response.json({ ok: false, error: "Message content or media required" });
  }

  // Link detection in text messages
  if (content && containsLink(content)) {
    return Response.json({ ok: false, error: "Links are not allowed in messages" });
  }

  // Auto-delete time based on chat self-destruct setting
  let autoDeleteAt: Date | null = null;
  if (chat.selfDestructHours) {
    autoDeleteAt = new Date(Date.now() + chat.selfDestructHours * 60 * 60 * 1000);
  }

  const isViewOnce = mediaType === "view_once_photo";

  const msg = await createMessage(db, {
    chatId,
    senderId: user.id,
    content: content || null,
    mediaUrl: mediaUrl || null,
    mediaType: mediaType || null,
    isViewOnce,
    viewOnceDuration: isViewOnce ? (viewOnceDuration || 10) : null,
    replyToId: replyToId || null,
    autoDeleteAt,
  });

  return Response.json({ ok: true, data: msg });
}
