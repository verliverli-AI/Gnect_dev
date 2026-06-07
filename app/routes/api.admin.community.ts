// @ts-nocheck
// ============================================
// GET /api/admin/community — Community moderation list (admin only)
// All posts including deleted, with report counts and author info
// ============================================

import type { Route } from "./+types/api.admin.community";
import { createDb } from "~/lib/db";
import { communityPosts, users, postReports } from "~/lib/db/schema";
import { eq, like, desc, sql } from "drizzle-orm";
import { checkAdmin } from "~/lib/admin-helpers.server";

export async function loader({ context, request }: Route.LoaderArgs) {
  const env = context.cloudflare.env;
  const db = createDb(env.DB);
  const jwtSecret = env.JWT_SECRET;

  try {
    const result = await checkAdmin(db, request, jwtSecret);
    if ("error" in result) return result.error;

    const url = new URL(request.url);
    const search = url.searchParams.get("search") || undefined;
    const category = url.searchParams.get("category") || undefined;
    const page = Math.max(1, parseInt(url.searchParams.get("page") || "1"));
    const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get("limit") || "20")));
    const offset = (page - 1) * limit;

    const conditions = [];
    if (search) conditions.push(like(communityPosts.content, `%${search}%`));
    if (category) conditions.push(eq(communityPosts.category, category));

    const { and: drizzleAnd } = await import("drizzle-orm");

    const [posts, countResult] = await Promise.all([
      db
        .select()
        .from(communityPosts)
        .where(conditions.length > 0 ? drizzleAnd(...conditions) : undefined)
        .orderBy(desc(communityPosts.isPinned), desc(communityPosts.createdAt))
        .limit(limit)
        .offset(offset),
      db.select({ count: sql<number>`count(*)` }).from(communityPosts)
        .where(conditions.length > 0 ? drizzleAnd(...conditions) : undefined)
        .get(),
    ]);

    // Get author info and report counts for each post
    const data = [];
    for (const p of posts) {
      const author = await db.select({ id: users.id, nickname: users.nickname }).from(users).where(eq(users.id, p.userId)).get();
      const reportCountResult = await db.select({ count: sql<number>`count(*)` }).from(postReports).where(eq(postReports.postId, p.id)).get();

      data.push({
        id: p.id,
        content: p.content,
        category: p.category,
        region_tag: p.regionTag,
        upvotes_count: p.upvotesCount,
        comments_count: p.commentsCount,
        is_deleted: p.isDeleted,
        is_pinned: p.isPinned,
        created_at: p.createdAt,
        authorId: author?.id,
        authorNickname: author?.nickname || "Unknown",
        reportCount: reportCountResult?.count ?? 0,
      });
    }

    const total = countResult?.count ?? 0;

    return Response.json({
      ok: true,
      data: { posts: data, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } },
    });
  } catch (err) {
    console.error("Admin community list error:", err);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
