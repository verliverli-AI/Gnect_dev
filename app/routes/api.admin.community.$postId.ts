// @ts-nocheck
// ============================================
// DELETE /api/admin/community/$postId — Admin soft-delete post
// ============================================

import type { Route } from "./+types/api.admin.community.$postId";
import { createDb } from "~/lib/db";
import { communityPosts } from "~/lib/db/schema";
import { eq } from "drizzle-orm";
import { checkAdmin, logAdminAction } from "~/lib/admin-helpers.server";

export async function action({ context, request, params }: Route.ActionArgs) {
  if (request.method !== "DELETE") {
    return Response.json({ ok: false, error: "Method not allowed" }, { status: 405 });
  }

  const env = context.cloudflare.env;
  const db = createDb(env.DB);
  const jwtSecret = env.JWT_SECRET;
  const { postId } = params;

  try {
    const result = await checkAdmin(db, request, jwtSecret);
    if ("error" in result) return result.error;
    const admin = result.user;

    if (!postId) {
      return Response.json({ ok: false, error: "Missing postId" }, { status: 400 });
    }

    const post = await db.select().from(communityPosts).where(eq(communityPosts.id, postId)).get();
    if (!post) {
      return Response.json({ ok: false, error: "Post not found" }, { status: 404 });
    }

    await db.update(communityPosts).set({ isDeleted: true }).where(eq(communityPosts.id, postId));

    await logAdminAction(db, {
      adminId: admin.id,
      action: "delete_post",
      targetType: "post",
      targetId: postId,
      details: { postAuthorId: post.userId, contentPreview: post.content.slice(0, 100) },
    });

    return Response.json({ ok: true, data: { postId, is_deleted: true } });
  } catch (err) {
    console.error("Admin delete post error:", err);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
