// @ts-nocheck
// ============================================
// POST /api/admin/reports/$reportId/action — Handle report action
// Dismiss, warn, ban user, ban posting, or delete post
// ============================================

import type { Route } from "./+types/api.admin.reports.$reportId.action";
import { createDb } from "~/lib/db";
import { users, reports, postReports, communityPosts, notifications } from "~/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { checkAdmin, logAdminAction } from "~/lib/admin-helpers.server";
import { createNotificationWithDb } from "~/lib/notifications.server";

export async function action({ context, request, params }: Route.ActionArgs) {
  if (request.method !== "POST") {
    return Response.json({ ok: false, error: "Method not allowed" }, { status: 405 });
  }

  const env = context.cloudflare.env;
  const db = createDb(env.DB);
  const jwtSecret = env.JWT_SECRET;
  const { reportId } = params;

  try {
    const result = await checkAdmin(db, request, jwtSecret);
    if ("error" in result) return result.error;
    const admin = result.user;

    if (!reportId) {
      return Response.json({ ok: false, error: "Missing reportId" }, { status: 400 });
    }

    const body = await request.json();
    const { action, reportType } = body as {
      action: "dismiss" | "warn" | "ban_user" | "ban_posting" | "delete_post";
      reportType: "user" | "post";
    };

    if (!action || !["dismiss", "warn", "ban_user", "ban_posting", "delete_post"].includes(action)) {
      return Response.json({ ok: false, error: "Invalid action" }, { status: 400 });
    }
    if (!reportType || !["user", "post"].includes(reportType)) {
      return Response.json({ ok: false, error: 'reportType must be "user" or "post"' }, { status: 400 });
    }

    if (reportType === "user") {
      const report = await db.select().from(reports).where(eq(reports.id, reportId)).get();
      if (!report) {
        return Response.json({ ok: false, error: "Report not found" }, { status: 404 });
      }

      switch (action) {
        case "dismiss":
          await db.delete(reports).where(eq(reports.id, reportId));
          break;
        case "warn":
          await db.delete(reports).where(eq(reports.id, reportId));
          try {
            await createNotificationWithDb(db, {
              userId: report.reportedUserId,
              type: "admin_broadcast",
              title: "⚠️ Warning from GNECT Team",
              body: "You've received a warning. Please review community guidelines.",
            });
          } catch {}
          break;
        case "ban_user":
          await db.update(users).set({
            isBanned: true,
            bannedReason: `Banned by admin due to report: ${report.reason}`,
          }).where(eq(users.id, report.reportedUserId));
          await db.delete(reports).where(eq(reports.id, reportId));
          break;
        case "ban_posting":
          await db.update(users).set({ isBannedPosting: true }).where(eq(users.id, report.reportedUserId));
          await db.delete(reports).where(eq(reports.id, reportId));
          break;
        case "delete_post":
          return Response.json({ ok: false, error: "delete_post action is only for post reports" }, { status: 400 });
      }

      await logAdminAction(db, {
        adminId: admin.id,
        action: `report_${action}`,
        targetType: "report",
        targetId: reportId,
        details: { reportType, reportedUserId: report.reportedUserId, originalReason: report.reason },
      });
    } else {
      // Post report
      const report = await db.select().from(postReports).where(eq(postReports.id, reportId)).get();
      if (!report) {
        return Response.json({ ok: false, error: "Report not found" }, { status: 404 });
      }

      const post = await db.select().from(communityPosts).where(eq(communityPosts.id, report.postId)).get();

      switch (action) {
        case "dismiss":
          await db.delete(postReports).where(eq(postReports.id, reportId));
          break;
        case "warn":
          await db.delete(postReports).where(eq(postReports.id, reportId));
          if (post) {
            try {
              await createNotificationWithDb(db, {
                userId: post.userId,
                type: "admin_broadcast",
                title: "⚠️ Warning from GNECT Team",
                body: "You've received a warning. Please review community guidelines.",
              });
            } catch {}
          }
          break;
        case "ban_user":
          if (post) {
            await db.update(users).set({
              isBanned: true,
              bannedReason: `Banned by admin due to post report: ${report.reason}`,
            }).where(eq(users.id, post.userId));
          }
          await db.delete(postReports).where(eq(postReports.id, reportId));
          break;
        case "ban_posting":
          if (post) {
            await db.update(users).set({ isBannedPosting: true }).where(eq(users.id, post.userId));
          }
          await db.delete(postReports).where(eq(postReports.id, reportId));
          break;
        case "delete_post":
          await db.update(communityPosts).set({ isDeleted: true }).where(eq(communityPosts.id, report.postId));
          await db.delete(postReports).where(eq(postReports.id, reportId));
          break;
      }

      await logAdminAction(db, {
        adminId: admin.id,
        action: `report_${action}`,
        targetType: "report",
        targetId: reportId,
        details: { reportType, postId: report.postId, postAuthorId: post?.userId, originalReason: report.reason },
      });
    }

    return Response.json({ ok: true, data: { reportId, action, reportType } });
  } catch (err) {
    console.error("Admin report action error:", err);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
