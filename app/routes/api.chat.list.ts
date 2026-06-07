// @ts-nocheck
// ============================================
// GET /api/chat/list — List user's chats
// ============================================


import type { Route } from "./+types/api.chat.list";
import { createDb } from "~/lib/db";
import { getCurrentUser } from "~/lib/auth.server";
import { getUserChats, getUserPhotos, getBlockedUserIds } from "~/lib/data-store.server";
import { or, eq, desc, and, ne, sql } from "drizzle-orm";
import { chats, messages, users, profilePhotos, blocks } from "~/lib/db/schema";
import { getMediaUrl } from "~/lib/media";

export async function loader({ request, context }: Route.LoaderArgs) {
  const db = createDb((context as any).cloudflare.env.DB);
  const user = await getCurrentUser(db, request, (context as any).cloudflare.env.JWT_SECRET);
  if (!user) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const userChats = await getUserChats(db, user.id, 50);

  // Build response with other user info + last message
  const chatList = await Promise.all(
    userChats.map(async (chat) => {
      const otherUserId = chat.user1Id === user.id ? chat.user2Id : chat.user1Id;

      const [otherUser, lastMsg, otherPhotos] = await Promise.all([
        db.select().from(users).where(eq(users.id, otherUserId)).get(),
        db
          .select()
          .from(messages)
          .where(eq(messages.chatId, chat.id))
          .orderBy(desc(messages.sentAt))
          .limit(1)
          .get(),
        db
          .select()
          .from(profilePhotos)
          .where(eq(profilePhotos.userId, otherUserId))
          .limit(1),
      ]);

      const unreadCount = await db
        .select({ count: sql<number>`count(*)` })
        .from(messages)
        .where(
          and(
            eq(messages.chatId, chat.id),
            ne(messages.senderId, user.id),
            eq(messages.viewed, false),
            eq(messages.isUnsent, false)
          )
        )
        .get();

      return {
        id: chat.id,
        otherUser: {
          id: otherUserId,
          nickname: otherUser?.nickname || "User",
          photo: otherPhotos?.[0]?.catboxUrl ? getMediaUrl(otherPhotos[0].catboxUrl) : null,
          isOnline: otherUser?.isOnline || false,
        },
        lastMessage: lastMsg
          ? {
              content: lastMsg.content,
              sentAt: lastMsg.sentAt,
              senderId: lastMsg.senderId,
              mediaType: lastMsg.mediaType,
              isViewOnce: lastMsg.isViewOnce,
            }
          : null,
        unreadCount: unreadCount?.count ?? 0,
        lastMessageAt: chat.lastMessageAt,
        selfDestructHours: chat.selfDestructHours,
      };
    })
  );

  return Response.json({ ok: true, data: chatList });
}
