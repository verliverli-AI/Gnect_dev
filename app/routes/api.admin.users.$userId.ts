// @ts-nocheck
// ============================================
// GET /api/admin/users/$userId — Full user detail for admin
// ============================================

import type { Route } from "./+types/api.admin.users.$userId";
import { createDb } from "~/lib/db";
import { users, profilePhotos, intoTags, reports, chats } from "~/lib/db/schema";
import { eq, or, and, sql } from "drizzle-orm";
import { checkAdmin } from "~/lib/admin-helpers.server";

export async function loader({ context, request, params }: Route.LoaderArgs) {
  const env = context.cloudflare.env;
  const db = createDb(env.DB);
  const jwtSecret = env.JWT_SECRET;
  const { userId } = params;

  try {
    const result = await checkAdmin(db, request, jwtSecret);
    if ("error" in result) return result.error;

    if (!userId) {
      return Response.json({ ok: false, error: "Missing userId" }, { status: 400 });
    }

    const user = await db.select().from(users).where(eq(users.id, userId)).get();
    if (!user) {
      return Response.json({ ok: false, error: "User not found" }, { status: 404 });
    }

    // Get related data
    const [photos, tags, reportCount, chatCount1, chatCount2, postCount] = await Promise.all([
      db.select().from(profilePhotos).where(eq(profilePhotos.userId, userId)).orderBy(profilePhotos.uploadOrder),
      db.select({ tag: intoTags.tag }).from(intoTags).where(eq(intoTags.userId, userId)),
      db.select({ count: sql<number>`count(*)` }).from(reports).where(eq(reports.reportedUserId, userId)).get(),
      db.select({ count: sql<number>`count(*)` }).from(chats).where(eq(chats.user1Id, userId)).get(),
      db.select({ count: sql<number>`count(*)` }).from(chats).where(eq(chats.user2Id, userId)).get(),
      db.select({ count: sql<number>`count(*)` }).from(chats).where(eq(chats.user1Id, userId)).get(), // placeholder
    ]);

    const chatCount = (chatCount1?.count ?? 0) + (chatCount2?.count ?? 0);

    // Return user data without password hash
    const { passwordHash, ...safeUser } = user;

    return Response.json({
      ok: true,
      data: {
        ...safeUser,
        photos,
        tags: tags.map((t) => t.tag),
        reportCount: reportCount?.count ?? 0,
        chatCount,
      },
    });
  } catch (err) {
    console.error("Admin user detail error:", err);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
