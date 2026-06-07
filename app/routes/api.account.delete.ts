// @ts-nocheck
// ============================================
// POST /api/account/delete — Soft-delete or nuclear delete account
// ============================================

import type { Route } from "./+types/api.account.delete";
import { createDb } from "~/lib/db";
import {
  users, profilePhotos, intoTags, feedback, supportMessages, supportConversations,
  broadcastAcks, notifications, pushSubscriptions, userRatings, postReports,
  postUpvotes, postComments, communityPosts, rateLimits, blocks, reports,
  savedProfiles, chats, messages, errorLogs,
} from "~/lib/db/schema";
import { eq, or, and, inArray, sql } from "drizzle-orm";
import { getCurrentUser, clearSessionCookie } from "~/lib/auth.server";

export async function action({ context, request }: Route.ActionArgs) {
  if (request.method !== "POST") {
    return Response.json({ ok: false, error: "Method not allowed" }, { status: 405 });
  }

  const env = context.cloudflare.env;
  const db = createDb(env.DB);
  const jwtSecret = env.JWT_SECRET;

  try {
    const user = await getCurrentUser(db, request, jwtSecret);
    if (!user) return Response.json({ ok: false, error: "Not authenticated" }, { status: 401 });

    // Admin accounts cannot be deleted
    if (user.isAdmin) {
      return Response.json({ ok: false, error: "Admin accounts cannot be deleted" }, { status: 403 });
    }

    const body = await request.json();
    const { type, confirmNickname } = body;

    if (!type || !["soft", "nuclear"].includes(type)) {
      return Response.json({ ok: false, error: 'Invalid deletion type. Use "soft" or "nuclear"' }, { status: 400 });
    }

    if (!confirmNickname || confirmNickname !== user.nickname) {
      return Response.json({ ok: false, error: "Nickname confirmation does not match" }, { status: 400 });
    }

    if (type === "soft") {
      const deadline = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

      await db
        .update(users)
        .set({
          isBanned: true,
          bannedReason: `__SOFT_DELETE_PENDING__:${deadline.toISOString()}`,
          isOnline: false,
          availability: "Not Now",
          tokenInvalidatedBefore: new Date(),
        })
        .where(eq(users.id, user.id));

      return Response.json(
        {
          ok: true,
          message: "Account scheduled for deletion. You have 30 days to recover by logging back in.",
          recoveryDeadline: deadline.toISOString(),
        },
        { headers: { "Set-Cookie": clearSessionCookie() } }
      );
    }

    // Nuclear delete — delete everything
    await db.delete(feedback).where(eq(feedback.userId, user.id));
    await db.delete(supportMessages).where(eq(supportMessages.senderId, user.id));
    await db.delete(supportConversations).where(eq(supportConversations.userId, user.id));
    await db.delete(broadcastAcks).where(eq(broadcastAcks.userId, user.id));
    await db.delete(notifications).where(eq(notifications.userId, user.id));
    await db.delete(pushSubscriptions).where(eq(pushSubscriptions.userId, user.id));
    await db.delete(userRatings).where(or(eq(userRatings.raterId, user.id), eq(userRatings.ratedUserId, user.id)));
    await db.delete(postReports).where(eq(postReports.reporterId, user.id));
    await db.delete(postUpvotes).where(eq(postUpvotes.userId, user.id));
    await db.delete(postComments).where(eq(postComments.userId, user.id));
    await db.delete(communityPosts).where(eq(communityPosts.userId, user.id));
    await db.delete(rateLimits).where(eq(rateLimits.userId, user.id));
    await db.delete(blocks).where(or(eq(blocks.blockerId, user.id), eq(blocks.blockedId, user.id)));
    await db.delete(reports).where(or(eq(reports.reporterId, user.id), eq(reports.reportedUserId, user.id)));
    await db.delete(savedProfiles).where(or(eq(savedProfiles.userId, user.id), eq(savedProfiles.savedUserId, user.id)));

    // Delete chats and messages
    const userChats = await db
      .select({ id: chats.id })
      .from(chats)
      .where(or(eq(chats.user1Id, user.id), eq(chats.user2Id, user.id)));

    if (userChats.length > 0) {
      const chatIds = userChats.map((c) => c.id);
      for (const chatId of chatIds) {
        await db.delete(messages).where(eq(messages.chatId, chatId));
      }
      for (const chatId of chatIds) {
        await db.delete(chats).where(eq(chats.id, chatId));
      }
    }

    await db.delete(messages).where(eq(messages.senderId, user.id));
    await db.delete(profilePhotos).where(eq(profilePhotos.userId, user.id));
    await db.delete(intoTags).where(eq(intoTags.userId, user.id));

    // Finally delete the user
    await db.delete(users).where(eq(users.id, user.id));

    return Response.json(
      { ok: true, message: "Account permanently deleted. All data has been removed." },
      { headers: { "Set-Cookie": clearSessionCookie() } }
    );
  } catch (error) {
    console.error("Account deletion error:", error);
    return Response.json({ ok: false, error: "Failed to delete account. Please try again." }, { status: 500 });
  }
}
