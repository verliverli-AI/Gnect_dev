// @ts-nocheck
// ============================================
// GET /api/auth/me — Get current authenticated user
// Checks cookie or Authorization header for JWT
// ============================================

import type { Route } from "./+types/api.auth.me";
import { createDb } from "~/lib/db";
import { getCurrentUser } from "~/lib/auth.server";

export async function loader({ context, request }: Route.LoaderArgs) {
  const env = context.cloudflare.env;
  const db = createDb(env.DB);
  const jwtSecret = env.JWT_SECRET;

  if (!jwtSecret) {
    return Response.json({ ok: false, error: "Server misconfigured" }, { status: 500 });
  }

  const user = await getCurrentUser(db, request, jwtSecret);

  if (!user) {
    return Response.json({ ok: false });
  }

  return Response.json({
    ok: true,
    user: {
      id: user.id,
      nickname: user.nickname,
      age: user.age,
      country: user.country,
      region: user.region,
      bio: user.bio,
      height: user.height,
      weight: user.weight,
      bodyType: user.bodyType,
      role: user.role,
      roleLastChanged: user.roleLastChanged,
      regionLastChanged: user.regionLastChanged,
      availability: user.availability,
      discretionMode: user.discretionMode,
      secretPhrase: user.secretPhrase,
      notToday: user.notToday,
      notTodayExpires: user.notTodayExpires,
      isPremium: user.isPremium,
      isPremiumFree: user.isPremiumFree,
      isEarlyAdopter: user.isEarlyAdopter,
      isAdmin: user.isAdmin,
      isBanned: user.isBanned,
      isBannedPosting: user.isBannedPosting,
      isOnline: user.isOnline,
      lastSeen: user.lastSeen,
      chatsThisWeek: user.chatsThisWeek,
      street: user.street,
      cucumberSize: user.cucumberSize,
      showCucumber: user.showCucumber,
      statusText: user.statusText,
      statusGradient: user.statusGradient,
      statusExpiresAt: user.statusExpiresAt,
      statusViews: user.statusViews,
      ratingAvg: user.ratingAvg,
      ratingCount: user.ratingCount,
      notificationSettings: user.notificationSettings,
      createdAt: user.createdAt,
    },
  });
}
