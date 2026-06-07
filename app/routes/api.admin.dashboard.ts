// @ts-nocheck
// ============================================
// GET /api/admin/dashboard — Admin dashboard stats
// Aggregated stats for the admin panel
// ============================================

import type { Route } from "./+types/api.admin.dashboard";
import { createDb } from "~/lib/db";
import { users, chats, messages, communityPosts, reports, postReports, errorLogs, feedback } from "~/lib/db/schema";
import { eq, and, gte, sql } from "drizzle-orm";
import { checkAdmin } from "~/lib/admin-helpers.server";
import { getCountryFlag } from "~/lib/constants";

export async function loader({ context, request }: Route.LoaderArgs) {
  const env = context.cloudflare.env;
  const db = createDb(env.DB);
  const jwtSecret = env.JWT_SECRET;

  try {
    const result = await checkAdmin(db, request, jwtSecret);
    if ("error" in result) return result.error;

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(now);
    weekStart.setDate(weekStart.getDate() - 7);
    weekStart.setHours(0, 0, 0, 0);

    // User stats
    const [totalUsers, totalOnline, newUsersToday, newUsersThisWeek] = await Promise.all([
      db.select({ count: sql<number>`count(*)` }).from(users).where(eq(users.isAdmin, false)).get(),
      db.select({ count: sql<number>`count(*)` }).from(users).where(and(eq(users.isAdmin, false), eq(users.isOnline, true))).get(),
      db.select({ count: sql<number>`count(*)` }).from(users).where(and(eq(users.isAdmin, false), gte(users.createdAt, todayStart))).get(),
      db.select({ count: sql<number>`count(*)` }).from(users).where(and(eq(users.isAdmin, false), gte(users.createdAt, weekStart))).get(),
    ]);

    // Chat & content stats
    const [totalChats, totalMessages, totalCommunityPosts] = await Promise.all([
      db.select({ count: sql<number>`count(*)` }).from(chats).get(),
      db.select({ count: sql<number>`count(*)` }).from(messages).get(),
      db.select({ count: sql<number>`count(*)` }).from(communityPosts).where(eq(communityPosts.isDeleted, false)).get(),
    ]);

    // Report stats
    const [totalPendingUserReports, totalPendingPostReports] = await Promise.all([
      db.select({ count: sql<number>`count(*)` }).from(reports).get(),
      db.select({ count: sql<number>`count(*)` }).from(postReports).get(),
    ]);

    // Error & feedback stats
    const [unresolvedErrors, newFeedbackCount] = await Promise.all([
      db.select({ count: sql<number>`count(*)` }).from(errorLogs).where(eq(errorLogs.isResolved, false)).get(),
      db.select({ count: sql<number>`count(*)` }).from(feedback).where(eq(feedback.status, "new")).get(),
    ]);

    // Region breakdown
    const allUsersList = await db
      .select({ region: users.region, country: users.country })
      .from(users)
      .where(and(eq(users.isAdmin, false), sql`${users.region} != ''`));

    const regionCounts: Record<string, number> = {};
    const regionCountryMap: Record<string, string> = {};
    for (const u of allUsersList) {
      regionCounts[u.region] = (regionCounts[u.region] || 0) + 1;
      if (!regionCountryMap[u.region]) regionCountryMap[u.region] = u.country || "";
    }

    const regionBreakdown = Object.entries(regionCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([region, count]) => ({
        region,
        count,
        country: regionCountryMap[region] || "",
        countryFlag: getCountryFlag(regionCountryMap[region] || ""),
      }));

    // Country breakdown
    const countryCounts: Record<string, number> = {};
    for (const u of allUsersList) {
      const c = u.country || "Unknown";
      countryCounts[c] = (countryCounts[c] || 0) + 1;
    }
    const countryBreakdown = Object.entries(countryCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([country, count]) => ({ country, flag: getCountryFlag(country), count }));

    const userGrowth = [{ date: todayStart.toISOString().split("T")[0], count: newUsersToday?.count ?? 0 }];

    return Response.json({
      ok: true,
      data: {
        users: {
          total: totalUsers?.count ?? 0,
          online: totalOnline?.count ?? 0,
          newToday: newUsersToday?.count ?? 0,
          newThisWeek: newUsersThisWeek?.count ?? 0,
        },
        content: {
          totalChats: totalChats?.count ?? 0,
          totalMessages: totalMessages?.count ?? 0,
          totalCommunityPosts: totalCommunityPosts?.count ?? 0,
        },
        reports: {
          pendingUserReports: totalPendingUserReports?.count ?? 0,
          pendingPostReports: totalPendingPostReports?.count ?? 0,
        },
        errors: { unresolved: unresolvedErrors?.count ?? 0 },
        feedback: { newCount: newFeedbackCount?.count ?? 0 },
        regionBreakdown,
        countryBreakdown,
        userGrowth,
      },
    });
  } catch (err) {
    console.error("Admin dashboard error:", err);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
