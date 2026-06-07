// @ts-nocheck
// ============================================
// GNECT Community — Posts List & Create
// GET  /api/community/posts  — List posts (paginated, anonymous)
// POST /api/community/posts  — Create a new anonymous post
// ============================================

import type { Route } from "./+types/api.community.posts";
import { createDb } from "~/lib/db";
import { communityPosts, postUpvotes } from "~/lib/db/schema";
import { eq, and, or, lt, desc, sql, gte } from "drizzle-orm";
import { getCurrentUser } from "~/lib/auth.server";
import { checkActionRateLimit, incrementActionRateLimit } from "~/lib/rate-limit.server";
import { containsLink } from "~/lib/constants";

const DAILY_POST_LIMIT = 5;
const PAGE_SIZE = 20;
const VALID_CATEGORIES = ["SFW", "NSFW"];
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function startOfToday(): Date {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return now;
}

// POST — Create post
export async function action({ context, request }: Route.ActionArgs) {
  if (request.method !== "POST") {
    return Response.json({ ok: false, error: "Method not allowed" }, { status: 405 });
  }

  const env = context.cloudflare.env;
  const db = createDb(env.DB);
  const jwtSecret = env.JWT_SECRET;

  try {
    const user = await getCurrentUser(db, request, jwtSecret);
    if (!user) {
      return Response.json({ ok: false, error: "Not authenticated" }, { status: 401 });
    }

    // Admin cannot create community posts
    if (user.isAdmin) {
      return Response.json({ ok: false, error: "Admins cannot create community posts" }, { status: 403 });
    }

    // Check if user is banned from posting
    if (user.isBannedPosting) {
      return Response.json({ ok: false, error: "You are banned from posting in Community" }, { status: 403 });
    }

    const body = await request.json();
    const { content, category, region_tag } = body;

    // Validate content
    if (!content || typeof content !== "string" || content.trim().length < 1) {
      return Response.json({ ok: false, error: "Content is required" }, { status: 400 });
    }
    if (content.length > 2000) {
      return Response.json({ ok: false, error: "Content must be 2000 characters or less" }, { status: 400 });
    }

    // Block links
    if (containsLink(content)) {
      return Response.json({ ok: false, error: "Links are not allowed in posts" }, { status: 400 });
    }

    // Validate category
    if (!category || !VALID_CATEGORIES.includes(category)) {
      return Response.json({ ok: false, error: "Category must be 'SFW' or 'NSFW'" }, { status: 400 });
    }

    // Check daily post limit
    const todayStart = startOfToday();
    const todayCountResult = await db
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

    const todayCount = todayCountResult?.count ?? 0;
    if (todayCount >= DAILY_POST_LIMIT) {
      return Response.json({ ok: false, error: `Daily post limit reached (${DAILY_POST_LIMIT}/day)` }, { status: 429 });
    }

    // Hourly rate limit
    const withinHourlyLimit = await checkActionRateLimit(db, user.id, "community_post");
    if (!withinHourlyLimit) {
      return Response.json({ ok: false, error: "Slow down — you're posting too frequently" }, { status: 429 });
    }

    // Set auto_delete_at = 7 days from now
    const autoDeleteAt = new Date(Date.now() + SEVEN_DAYS_MS);

    // Create the post
    const [post] = await db
      .insert(communityPosts)
      .values({
        userId: user.id,
        content: content.trim(),
        category,
        country: user.country,
        regionTag: region_tag || null,
        autoDeleteAt,
      })
      .returning();

    // Increment hourly rate limit counter
    await incrementActionRateLimit(db, user.id, "community_post");

    return Response.json({
      ok: true,
      post: {
        id: post.id,
        content: post.content,
        category: post.category,
        region_tag: post.regionTag,
        upvotes_count: post.upvotesCount,
        comments_count: post.commentsCount,
        auto_delete_at: post.autoDeleteAt.toISOString(),
        created_at: post.createdAt.toISOString(),
        is_own: true,
        has_upvoted: false,
      },
    }, { status: 201 });
  } catch (error) {
    console.error("Community post create error:", error);
    return Response.json({ ok: false, error: "Failed to create post" }, { status: 500 });
  }
}

// GET — List posts
export async function loader({ context, request }: Route.LoaderArgs) {
  const env = context.cloudflare.env;
  const db = createDb(env.DB);
  const jwtSecret = env.JWT_SECRET;

  try {
    const user = await getCurrentUser(db, request, jwtSecret);
    if (!user) {
      return Response.json({ ok: false, error: "Not authenticated" }, { status: 401 });
    }

    const url = new URL(request.url);
    const tab = url.searchParams.get("tab") || "new";
    const category = url.searchParams.get("category") || "all";
    const cursorParam = url.searchParams.get("cursor") || null;
    const limitParam = parseInt(url.searchParams.get("limit") || String(PAGE_SIZE), 10);
    const limit = Math.min(Math.max(limitParam, 1), 50);

    const now = new Date();

    // Build conditions
    const conditions = [
      eq(communityPosts.isDeleted, false),
      gte(communityPosts.autoDeleteAt, now),
      eq(communityPosts.country, user.country),
    ];

    // Category filter
    if (category === "SFW" || category === "NSFW") {
      conditions.push(eq(communityPosts.category, category));
    }

    // "My Posts" tab
    if (tab === "my") {
      conditions.push(eq(communityPosts.userId, user.id));
    }

    // Cursor-based pagination
    if (cursorParam) {
      if (tab === "hot" && cursorParam.includes("::")) {
        // Hot tab cursor: "created_at_iso::upvotes_count"
        // This is complex for Drizzle — simplified: just use created_at cursor
        conditions.push(lt(communityPosts.createdAt, new Date(cursorParam.split("::")[0])));
      } else {
        conditions.push(lt(communityPosts.createdAt, new Date(cursorParam)));
      }
    }

    // Determine sort
    const orderBy = tab === "hot"
      ? [desc(communityPosts.upvotesCount), desc(communityPosts.createdAt)]
      : [desc(communityPosts.createdAt)];

    // Fetch one extra to detect next page
    const posts = await db
      .select()
      .from(communityPosts)
      .where(and(...conditions))
      .orderBy(...orderBy)
      .limit(limit + 1);

    const hasNextPage = posts.length > limit;
    if (hasNextPage) posts.length = limit;

    // Check upvotes for each post
    const postIds = posts.map((p) => p.id);
    const userUpvotes = postIds.length > 0
      ? await db
          .select({ postId: postUpvotes.postId })
          .from(postUpvotes)
          .where(
            and(
              eq(postUpvotes.userId, user.id),
              sql`${postUpvotes.postId} IN (${sql.join(postIds.map(id => sql`${id}`), sql`, `)})`
            )
          )
      : [];

    const upvotedPostIds = new Set(userUpvotes.map((u) => u.postId));

    // Build next cursor
    const lastPost = posts[posts.length - 1];
    const nextCursor = hasNextPage
      ? tab === "hot"
        ? `${lastPost.createdAt.toISOString()}::${lastPost.upvotesCount}`
        : lastPost.createdAt.toISOString()
      : null;

    // Format response — strip userId for anonymity
    const data = posts.map((post) => ({
      id: post.id,
      content: post.content,
      category: post.category,
      region_tag: post.regionTag,
      upvotes_count: post.upvotesCount,
      comments_count: post.commentsCount,
      auto_delete_at: post.autoDeleteAt.toISOString(),
      created_at: post.createdAt.toISOString(),
      is_pinned: post.isPinned,
      is_own: post.userId === user.id,
      has_upvoted: upvotedPostIds.has(post.id),
    }));

    return Response.json({ ok: true, data, nextCursor });
  } catch (error) {
    console.error("Community posts list error:", error);
    return Response.json({ ok: false, error: "Failed to fetch posts" }, { status: 500 });
  }
}
