// @ts-nocheck
// ============================================
// GNECT Community — Comments
// GET  /api/community/posts/$postId/comments — List comments
// POST /api/community/posts/$postId/comments — Add a comment
// ============================================

import type { Route } from "./+types/api.community.posts.$postId.comments";
import { createDb } from "~/lib/db";
import { communityPosts, postComments } from "~/lib/db/schema";
import { eq, and, gte, asc, sql } from "drizzle-orm";
import { getCurrentUser } from "~/lib/auth.server";
import { containsLink } from "~/lib/constants";

const MAX_COMMENT_LENGTH = 500;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

// GET — List comments
export async function loader({ context, request, params }: Route.LoaderArgs) {
  const env = context.cloudflare.env;
  const db = createDb(env.DB);
  const jwtSecret = env.JWT_SECRET;
  const { postId } = params;

  try {
    const user = await getCurrentUser(db, request, jwtSecret);
    if (!user) {
      return Response.json({ ok: false, error: "Not authenticated" }, { status: 401 });
    }

    const comments = await db
      .select()
      .from(postComments)
      .where(
        and(
          eq(postComments.postId, postId),
          eq(postComments.isDeleted, false),
          gte(postComments.autoDeleteAt, new Date())
        )
      )
      .orderBy(asc(postComments.createdAt));

    const data = comments.map((c) => ({
      id: c.id,
      content: c.content,
      created_at: c.createdAt.toISOString(),
      is_own: c.userId === user.id,
    }));

    return Response.json({ ok: true, data });
  } catch (error) {
    console.error("Community comments list error:", error);
    return Response.json({ ok: false, error: "Failed to fetch comments" }, { status: 500 });
  }
}

// POST — Add comment
export async function action({ context, request, params }: Route.ActionArgs) {
  if (request.method !== "POST") {
    return Response.json({ ok: false, error: "Method not allowed" }, { status: 405 });
  }

  const env = context.cloudflare.env;
  const db = createDb(env.DB);
  const jwtSecret = env.JWT_SECRET;
  const { postId } = params;

  try {
    const user = await getCurrentUser(db, request, jwtSecret);
    if (!user) {
      return Response.json({ ok: false, error: "Not authenticated" }, { status: 401 });
    }

    // Admin cannot comment on community posts
    if (user.isAdmin) {
      return Response.json({ ok: false, error: "Admins cannot comment on community posts" }, { status: 403 });
    }

    // Verify the post exists
    const post = await db
      .select()
      .from(communityPosts)
      .where(eq(communityPosts.id, postId))
      .get();

    if (!post || post.isDeleted || post.autoDeleteAt < new Date()) {
      return Response.json({ ok: false, error: "Post not found" }, { status: 404 });
    }

    const body = await request.json();
    const { content } = body;

    // Validate content
    if (!content || typeof content !== "string" || content.trim().length < 1) {
      return Response.json({ ok: false, error: "Comment content is required" }, { status: 400 });
    }
    if (content.length > MAX_COMMENT_LENGTH) {
      return Response.json({ ok: false, error: `Comment must be ${MAX_COMMENT_LENGTH} characters or less` }, { status: 400 });
    }

    // Block links
    if (containsLink(content)) {
      return Response.json({ ok: false, error: "Links are not allowed in comments" }, { status: 400 });
    }

    // Rate limit: max 20 comments per hour per user
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const recentCount = await db
      .select({ count: sql<number>`count(*)` })
      .from(postComments)
      .where(and(eq(postComments.userId, user.id), gte(postComments.createdAt, oneHourAgo)))
      .get();

    if ((recentCount?.count ?? 0) >= 20) {
      return Response.json({ ok: false, error: "Rate limit: max 20 comments per hour" }, { status: 429 });
    }

    // Set auto_delete_at = 7 days from now
    const autoDeleteAt = new Date(Date.now() + SEVEN_DAYS_MS);

    // Create comment and increment post's comment count
    const [comment] = await db
      .insert(postComments)
      .values({
        postId,
        userId: user.id,
        content: content.trim(),
        autoDeleteAt,
      })
      .returning();

    await db
      .update(communityPosts)
      .set({ commentsCount: post.commentsCount + 1 })
      .where(eq(communityPosts.id, postId));

    return Response.json({
      ok: true,
      comment: {
        id: comment.id,
        content: comment.content,
        created_at: comment.createdAt.toISOString(),
        is_own: true,
      },
    }, { status: 201 });
  } catch (error) {
    console.error("Community comment create error:", error);
    return Response.json({ ok: false, error: "Failed to add comment" }, { status: 500 });
  }
}
