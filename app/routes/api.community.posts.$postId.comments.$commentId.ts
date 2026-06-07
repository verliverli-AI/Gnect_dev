// @ts-nocheck
// ============================================
// GNECT Community — Delete Comment
// DELETE /api/community/posts/$postId/comments/$commentId — Soft-delete own comment
// ============================================

import type { Route } from "./+types/api.community.posts.$postId.comments.$commentId";
import { createDb } from "~/lib/db";
import { communityPosts, postComments } from "~/lib/db/schema";
import { eq } from "drizzle-orm";
import { getCurrentUser } from "~/lib/auth.server";

export async function action({ context, request, params }: Route.ActionArgs) {
  if (request.method !== "DELETE") {
    return Response.json({ ok: false, error: "Method not allowed" }, { status: 405 });
  }

  const env = context.cloudflare.env;
  const db = createDb(env.DB);
  const jwtSecret = env.JWT_SECRET;
  const { postId, commentId } = params;

  try {
    const user = await getCurrentUser(db, request, jwtSecret);
    if (!user) {
      return Response.json({ ok: false, error: "Not authenticated" }, { status: 401 });
    }

    // Fetch the comment
    const comment = await db
      .select()
      .from(postComments)
      .where(eq(postComments.id, commentId))
      .get();

    if (!comment) {
      return Response.json({ ok: false, error: "Comment not found" }, { status: 404 });
    }

    // Ensure the comment belongs to the specified post
    if (comment.postId !== postId) {
      return Response.json({ ok: false, error: "Comment does not belong to this post" }, { status: 400 });
    }

    // Only the author can delete their own comment
    if (comment.userId !== user.id) {
      return Response.json({ ok: false, error: "You can only delete your own comments" }, { status: 403 });
    }

    if (comment.isDeleted) {
      return Response.json({ ok: false, error: "Comment already deleted" }, { status: 400 });
    }

    // Soft delete comment and decrement post's comment count
    await db
      .update(postComments)
      .set({ isDeleted: true })
      .where(eq(postComments.id, commentId));

    // Get current post to update count
    const post = await db
      .select({ commentsCount: communityPosts.commentsCount })
      .from(communityPosts)
      .where(eq(communityPosts.id, postId))
      .get();

    if (post) {
      await db
        .update(communityPosts)
        .set({ commentsCount: Math.max(0, post.commentsCount - 1) })
        .where(eq(communityPosts.id, postId));
    }

    return Response.json({ ok: true, message: "Comment deleted" });
  } catch (error) {
    console.error("Community comment delete error:", error);
    return Response.json({ ok: false, error: "Failed to delete comment" }, { status: 500 });
  }
}
