// @ts-nocheck
// ============================================
// GET /api/admin/reports — Unified report viewer (admin only)
// View user and post reports with filtering
// ============================================

import type { Route } from "./+types/api.admin.reports";
import { createDb } from "~/lib/db";
import { reports, postReports, users, communityPosts } from "~/lib/db/schema";
import { eq, and, desc, sql } from "drizzle-orm";
import { checkAdmin } from "~/lib/admin-helpers.server";

export async function loader({ context, request }: Route.LoaderArgs) {
  const env = context.cloudflare.env;
  const db = createDb(env.DB);
  const jwtSecret = env.JWT_SECRET;

  try {
    const result = await checkAdmin(db, request, jwtSecret);
    if ("error" in result) return result.error;

    const url = new URL(request.url);
    const type = url.searchParams.get("type") || "user";
    const page = Math.max(1, parseInt(url.searchParams.get("page") || "1"));
    const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get("limit") || "20")));
    const offset = (page - 1) * limit;

    if (type === "user") {
      const [reportList, countResult] = await Promise.all([
        db
          .select({
            id: reports.id, reporterId: reports.reporterId, reportedUserId: reports.reportedUserId,
            reason: reports.reason, description: reports.description, createdAt: reports.createdAt,
          })
          .from(reports)
          .orderBy(desc(reports.createdAt))
          .limit(limit)
          .offset(offset),
        db.select({ count: sql<number>`count(*)` }).from(reports).get(),
      ]);

      // Get reporter and reported nicknames
      const data = [];
      for (const r of reportList) {
        const [reporter, reported] = await Promise.all([
          db.select({ nickname: users.nickname }).from(users).where(eq(users.id, r.reporterId)).get(),
          db.select({ nickname: users.nickname }).from(users).where(eq(users.id, r.reportedUserId)).get(),
        ]);
        data.push({
          id: r.id,
          type: "user",
          reporterNickname: reporter?.nickname || "Unknown",
          reportedNickname: reported?.nickname || "Unknown",
          reason: r.reason,
          description: r.description,
          createdAt: r.createdAt,
          status: "pending",
        });
      }

      const total = countResult?.count ?? 0;
      return Response.json({
        ok: true,
        data: { reports: data, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } },
      });
    } else if (type === "post") {
      const [reportList, countResult] = await Promise.all([
        db
          .select({
            id: postReports.id, postId: postReports.postId, reporterId: postReports.reporterId,
            reason: postReports.reason, createdAt: postReports.createdAt,
          })
          .from(postReports)
          .orderBy(desc(postReports.createdAt))
          .limit(limit)
          .offset(offset),
        db.select({ count: sql<number>`count(*)` }).from(postReports).get(),
      ]);

      const data = [];
      for (const r of reportList) {
        const [reporter, post] = await Promise.all([
          db.select({ nickname: users.nickname }).from(users).where(eq(users.id, r.reporterId)).get(),
          db.select({ content: communityPosts.content, isDeleted: communityPosts.isDeleted, userId: communityPosts.userId })
            .from(communityPosts).where(eq(communityPosts.id, r.postId)).get(),
        ]);
        const author = post ? await db.select({ nickname: users.nickname }).from(users).where(eq(users.id, post.userId)).get() : null;
        const postContent = post?.content || "Post not found";
        data.push({
          id: r.id,
          type: "post",
          reporterNickname: reporter?.nickname || "Unknown",
          postContent: postContent.slice(0, 200) + (postContent.length > 200 ? "..." : ""),
          postAuthorNickname: author?.nickname || "Unknown",
          postIsDeleted: post?.isDeleted || false,
          reason: r.reason,
          createdAt: r.createdAt,
          status: "pending",
        });
      }

      const total = countResult?.count ?? 0;
      return Response.json({
        ok: true,
        data: { reports: data, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } },
      });
    } else {
      return Response.json({ ok: false, error: 'type must be "user" or "post"' }, { status: 400 });
    }
  } catch (err) {
    console.error("Admin reports list error:", err);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
