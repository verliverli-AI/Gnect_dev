// @ts-nocheck
// ============================================
// GET /api/admin/users — User management list (admin only)
// Paginated, filterable user list for admin panel
// ============================================

import type { Route } from "./+types/api.admin.users";
import { createDb } from "~/lib/db";
import { users } from "~/lib/db/schema";
import { eq, and, like, sql, desc } from "drizzle-orm";
import { checkAdmin } from "~/lib/admin-helpers.server";

export async function loader({ context, request }: Route.LoaderArgs) {
  const env = context.cloudflare.env;
  const db = createDb(env.DB);
  const jwtSecret = env.JWT_SECRET;

  try {
    const result = await checkAdmin(db, request, jwtSecret);
    if ("error" in result) return result.error;

    const url = new URL(request.url);
    const search = url.searchParams.get("search") || undefined;
    const role = url.searchParams.get("role") || undefined;
    const country = url.searchParams.get("country") || undefined;
    const region = url.searchParams.get("region") || undefined;
    const availability = url.searchParams.get("availability") || undefined;
    const isBanned = url.searchParams.get("is_banned");
    const isPremium = url.searchParams.get("is_premium");
    const page = Math.max(1, parseInt(url.searchParams.get("page") || "1"));
    const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get("limit") || "20")));
    const offset = (page - 1) * limit;

    // Build conditions
    const conditions = [eq(users.isAdmin, false)];
    if (search) conditions.push(like(users.nickname, `${search}%`));
    if (role) conditions.push(eq(users.role, role));
    if (country) conditions.push(eq(users.country, country));
    if (region) conditions.push(eq(users.region, region));
    if (availability) conditions.push(eq(users.availability, availability));
    if (isBanned === "true") conditions.push(eq(users.isBanned, true));
    else if (isBanned === "false") conditions.push(eq(users.isBanned, false));
    if (isPremium === "true") conditions.push(eq(users.isPremium, true));
    else if (isPremium === "false") conditions.push(eq(users.isPremium, false));

    const [userList, countResult] = await Promise.all([
      db
        .select({
          id: users.id, nickname: users.nickname, age: users.age,
          country: users.country, region: users.region, role: users.role,
          availability: users.availability, isBanned: users.isBanned,
          isBannedPosting: users.isBannedPosting, isPremium: users.isPremium,
          isEarlyAdopter: users.isEarlyAdopter, isOnline: users.isOnline,
          lastSeen: users.lastSeen, createdAt: users.createdAt,
        })
        .from(users)
        .where(and(...conditions))
        .orderBy(desc(users.createdAt))
        .limit(limit)
        .offset(offset),
      db.select({ count: sql<number>`count(*)` }).from(users).where(and(...conditions)).get(),
    ]);

    const total = countResult?.count ?? 0;

    return Response.json({
      ok: true,
      data: {
        users: userList,
        pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
      },
    });
  } catch (err) {
    console.error("Admin users list error:", err);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
