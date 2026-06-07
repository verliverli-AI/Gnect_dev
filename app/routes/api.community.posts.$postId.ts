// @ts-nocheck
// ============================================
// GNECT Community — Single Post Detail & Delete
// GET    /api/community/posts/$postId — Get post + comments
// DELETE /api/community/posts/$postId — Soft-delete own post
// ============================================

import type { Route } from "./+types/api.community.posts.$postId";
import { createDb } from "~/lib/db";
import { communityPosts, postComments, postUpvotes } from "~/lib/db/schema";
import { eq, and, gte, asc, sql } from "drizzle-orm";
import { getCurrentUser } from "~/lib/auth.server";

// GET — Single post with comments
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

    // Fetch the post
    const post = await db
      .select()
      .from(communityPosts)
      .where(eq(communityPosts.id, postId))
      .get();

    if (!post || post.isDeleted || post.autoDeleteAt < new Date()) {
      return Response.json({ ok: false, error: "Post not found" }, { status: 404 });
    }

    // Check if user upvoted
    const upvote = await db
      .select({ id: postUpvotes.id })
      .from(postUpvotes)
      .where(and(eq(postUpvotes.postId, postId), eq(postUpvotes.userId, user.id)))
      .get();

    // Fetch non-deleted, non-expired comments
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

    const postData = {
      id: post.id,
      content: post.content,
      category: post.category,
      region_tag: post.regionTag,
      upvotes_count: post.upvotesCount,
      comments_count: post.commentsCount,
      auto_delete_at: post.autoDeleteAt.toISOString(),
      created_at: post.createdAt.toISOString(),
      is_own: post.userId === user.id,
      has_upvoted: !!upvote,
      comments: comments.map((comment) => ({
        id: comment.id,
        content: comment.content,
        created_at: comment.createdAt.toISOString(),
        is_own: comment.userId === user.id,
      })),
    };

    return Response.json({ ok: true, post: postData });
  } catch (error) {
    console.error("Community post detail error:", error);
    return Response.json({ ok: false, error: "Failed to fetch post" }, { status: 500 });
  }
}

// DELETE — Soft-delete own post
export async function action({ context, request, params }: Route.ActionArgs) {
  if (request.method !== "DELETE") {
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

    const post = await db
      .select()
      .from(communityPosts)
      .where(eq(communityPosts.id, postId))
      .get();

    if (!post) {
      return Response.json({ ok: false, error: "Post not found" }, { status: 404 });
    }

    if (post.userId !== user.id) {
      return Response.json({ ok: false, error: "You can only delete your own posts" }, { status: 403 });
    }

    if (post.isDeleted) {
      return Response.json({ ok: false, error: "Post already deleted" }, { status: 400 });
    }

    // Soft delete
    await db
      .update(communityPosts)
      .set({ isDeleted: true })
      .where(eq(communityPosts.id, postId));

    return Response.json({ ok: true, message: "Post deleted" });
  } catch (error) {
    console.error("Community post delete error:", error);
    return Response.json({ ok: false, error: "Failed to delete post" }, { status: 500 });
  }
}
