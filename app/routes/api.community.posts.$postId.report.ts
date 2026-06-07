// @ts-nocheck
// ============================================
// GNECT Community — Report Post
// POST /api/community/posts/$postId/report — Report a post
// ============================================

import type { Route } from "./+types/api.community.posts.$postId.report";
import { createDb } from "~/lib/db";
import { communityPosts, postReports } from "~/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { getCurrentUser } from "~/lib/auth.server";

const VALID_REPORT_REASONS = ["Spam", "Harassment", "Underage", "Illegal", "Other"];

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
    const { reason } = body;

    if (!reason || typeof reason !== "string") {
      return Response.json({ ok: false, error: "Reason is required" }, { status: 400 });
    }

    // Accept exact match or "Other: ..." prefix
    const isKnownReason = VALID_REPORT_REASONS.includes(reason);
    const isOtherWithDescription = reason.startsWith("Other: ");
    if (!isKnownReason && !isOtherWithDescription) {
      return Response.json(
        { ok: false, error: `Reason must be one of: ${VALID_REPORT_REASONS.join(", ")}` },
        { status: 400 }
      );
    }

    // Check if user already reported this post
    const existingReport = await db
      .select()
      .from(postReports)
      .where(and(eq(postReports.postId, postId), eq(postReports.reporterId, user.id)))
      .get();

    if (existingReport) {
      return Response.json({ ok: false, error: "You have already reported this post" }, { status: 409 });
    }

    // Create the report
    const [report] = await db
      .insert(postReports)
      .values({ postId, reporterId: user.id, reason })
      .returning();

    return Response.json({
      ok: true,
      report: {
        id: report.id,
        reason: report.reason,
        created_at: report.createdAt.toISOString(),
      },
    }, { status: 201 });
  } catch (error) {
    console.error("Community report create error:", error);
    return Response.json({ ok: false, error: "Failed to report post" }, { status: 500 });
  }
}
