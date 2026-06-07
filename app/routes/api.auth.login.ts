// @ts-nocheck
// ============================================
// POST /api/auth/login — Login with nickname + password
// Sets session cookie and returns user data + token
// ============================================

import type { Route } from "./+types/api.auth.login";
import { createDb } from "~/lib/db";
import { users } from "~/lib/db/schema";
import { eq } from "drizzle-orm";
import {
  verifyPassword,
  createSessionToken,
  setSessionCookie,
  isAdminCredentials,
  getUserFromToken,
} from "~/lib/auth.server";

export async function action({ context, request }: Route.ActionArgs) {
  if (request.method !== "POST") {
    return Response.json({ ok: false, error: "Method not allowed" }, { status: 405 });
  }

  const env = context.cloudflare.env;
  const db = createDb(env.DB);
  const jwtSecret = env.JWT_SECRET;

  if (!jwtSecret) {
    return Response.json({ ok: false, error: "Server misconfigured" }, { status: 500 });
  }

  try {
    const body = await request.json<{ nickname?: string; password?: string }>();
    const { nickname, password } = body;

    if (!nickname || !password) {
      return Response.json({ ok: false, error: "Nickname and password are required" }, { status: 400 });
    }

    // Find user by nickname
    const user = await db.select().from(users).where(eq(users.nickname, nickname)).get();

    if (!user) {
      return Response.json({ ok: false, error: "Invalid credentials" }, { status: 401 });
    }

    // Verify password
    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return Response.json({ ok: false, error: "Invalid credentials" }, { status: 401 });
    }

    // Check if banned
    if (user.isBanned) {
      // Allow soft-deleted accounts within grace period
      if (user.bannedReason?.startsWith("__SOFT_DELETE_PENDING__:")) {
        const deadlineStr = user.bannedReason.replace("__SOFT_DELETE_PENDING__:", "");
        const deadline = new Date(deadlineStr);
        if (new Date() > deadline) {
          return Response.json({ ok: false, error: "Account suspended" }, { status: 403 });
        }
      } else {
        return Response.json({ ok: false, error: "Account suspended" }, { status: 403 });
      }
    }

    // If admin credentials match, ensure is_admin is set
    if (
      !user.isAdmin &&
      isAdminCredentials(nickname, password, env.ADMIN_NICKNAME, env.ADMIN_PASSWORD)
    ) {
      await db.update(users).set({ isAdmin: true }).where(eq(users.id, user.id));
      user.isAdmin = true;
    }

    // Create JWT session
    const token = await createSessionToken(user.id, jwtSecret);

    // Get fresh user data (in case admin flag was just updated)
    const freshUser = await getUserFromToken(db, token, jwtSecret) ?? user;

    const userData = {
      id: freshUser.id,
      nickname: freshUser.nickname,
      age: freshUser.age,
      country: freshUser.country,
      region: freshUser.region,
      bio: freshUser.bio,
      height: freshUser.height,
      weight: freshUser.weight,
      bodyType: freshUser.bodyType,
      role: freshUser.role,
      availability: freshUser.availability,
      discretionMode: freshUser.discretionMode,
      notToday: freshUser.notToday,
      isPremium: freshUser.isPremium,
      isPremiumFree: freshUser.isPremiumFree,
      isEarlyAdopter: freshUser.isEarlyAdopter,
      isAdmin: freshUser.isAdmin,
      isBanned: freshUser.isBanned,
      isBannedPosting: freshUser.isBannedPosting,
      isOnline: freshUser.isOnline,
      lastSeen: freshUser.lastSeen,
      chatsThisWeek: freshUser.chatsThisWeek,
      street: freshUser.street,
      cucumberSize: freshUser.cucumberSize,
      showCucumber: freshUser.showCucumber,
      statusText: freshUser.statusText,
      statusGradient: freshUser.statusGradient,
      statusViews: freshUser.statusViews,
      ratingAvg: freshUser.ratingAvg,
      ratingCount: freshUser.ratingCount,
      notificationSettings: freshUser.notificationSettings,
      createdAt: freshUser.createdAt,
    };

    return Response.json(
      { ok: true, user: userData, token },
      {
        headers: { "Set-Cookie": setSessionCookie(token) },
      }
    );
  } catch {
    return Response.json({ ok: false, error: "Something went wrong" }, { status: 500 });
  }
}
