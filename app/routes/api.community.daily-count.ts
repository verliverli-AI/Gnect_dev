// @ts-nocheck
// ============================================
// GNECT Community — Daily Post Count
// GET /api/community/daily-count — Check today's post count for current user
// ============================================

import type { Route } from "./+types/api.community.daily-count";
import { createDb } from "~/lib/db";
import { communityPosts } from "~/lib/db/schema";
import { eq, and, gte, sql } from "drizzle-orm";
import { getCurrentUser } from "~/lib/auth.server";

const DAILY_POST_LIMIT = 5;

function startOfToday(): Date {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return now;
}

export async function loader({ context, request }: Route.LoaderArgs) {
  const env = context.cloudflare.env;
  const db = createDb(env.DB);
  const jwtSecret = env.JWT_SECRET;

  try {
    const user = await getCurrentUser(db, request, jwtSecret);
    if (!user) {
      return Response.json({ ok: false, error: "Not authenticated" }, { status: 401 });
    }

    const todayStart = startOfToday();

    const result = await db
      .select({ count: sql<number>`count(*)` })
      .from(communityPosts)
      .where(
        and(
          eq(communityPosts.userId, user.id),
          gte(communityPosts.createdAt, todayStart),
          eq(communityPosts.isDeleted, false)
        )
      )
      .get();

    const count = result?.count ?? 0;

    return Response.json({ ok: true, count, limit: DAILY_POST_LIMIT });
  } catch (error) {
    console.error("Community daily count error:", error);
    return Response.json({ ok: false, error: "Failed to get daily count" }, { status: 500 });
  }
}
