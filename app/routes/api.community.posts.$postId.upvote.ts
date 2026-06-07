// @ts-nocheck
// ============================================
// GNECT Community — Toggle Upvote
// POST /api/community/posts/$postId/upvote — Toggle upvote on a post
// ============================================

import type { Route } from "./+types/api.community.posts.$postId.upvote";
import { createDb } from "~/lib/db";
import { communityPosts, postUpvotes } from "~/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { getCurrentUser } from "~/lib/auth.server";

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

    // Verify the post exists, is not deleted, and hasn't auto-expired
    const post = await db
      .select()
      .from(communityPosts)
      .where(eq(communityPosts.id, postId))
      .get();

    if (!post || post.isDeleted || post.autoDeleteAt < new Date()) {
      return Response.json({ ok: false, error: "Post not found" }, { status: 404 });
    }

    // Check if user already upvoted
    const existingUpvote = await db
      .select()
      .from(postUpvotes)
      .where(and(eq(postUpvotes.postId, postId), eq(postUpvotes.userId, user.id)))
      .get();

    if (existingUpvote) {
      // TOGGLE OFF — remove upvote, decrement count
      await db.delete(postUpvotes).where(eq(postUpvotes.id, existingUpvote.id));
      await db
        .update(communityPosts)
        .set({ upvotesCount: post.upvotesCount - 1 })
        .where(eq(communityPosts.id, postId));

      return Response.json({
        ok: true,
        upvoted: false,
        upvotes_count: post.upvotesCount - 1,
      });
    } else {
      // TOGGLE ON — create upvote, increment count
      await db.insert(postUpvotes).values({ postId, userId: user.id });
      await db
        .update(communityPosts)
        .set({ upvotesCount: post.upvotesCount + 1 })
        .where(eq(communityPosts.id, postId));

      return Response.json({
        ok: true,
        upvoted: true,
        upvotes_count: post.upvotesCount + 1,
      });
    }
  } catch (error) {
    console.error("Community upvote toggle error:", error);
    return Response.json({ ok: false, error: "Failed to toggle upvote" }, { status: 500 });
  }
}
