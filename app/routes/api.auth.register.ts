// @ts-nocheck
// ============================================
// POST /api/auth/register — Register a new account
// Validates, creates user in D1, sets session
// ============================================

import type { Route } from "./+types/api.auth.register";
import { createDb } from "~/lib/db";
import { users } from "~/lib/db/schema";
import { eq } from "drizzle-orm";
import {
  hashPassword,
  createSessionToken,
  setSessionCookie,
  isAdminCredentials,
  getUserFromToken,
} from "~/lib/auth.server";
import {
  isValidCountry,
  isValidRegionForCountry,
  NICKNAME_RULES,
  RATE_LIMITS,
} from "~/lib/constants";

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
    const body = await request.json<{
      nickname?: string;
      password?: string;
      age?: number | string;
      country?: string;
      region?: string;
      role?: string;
      website?: string;
      startTime?: number;
      street?: string;
      cucumber_size?: number;
      show_cucumber?: boolean;
    }>();

    // Honeypot check — bots fill this hidden field
    if (body.website) {
      return Response.json({ ok: true, user: null, token: null });
    }

    // Honeypot timing check — humans take at least 2 seconds
    if (body.startTime && Date.now() - body.startTime < RATE_LIMITS.MIN_REGISTER_TIME_MS) {
      return Response.json({ ok: false, error: "Registration too fast" }, { status: 400 });
    }

    const { nickname, password, country, region, role } = body;
    const age = typeof body.age === "string" ? parseInt(body.age) : body.age;

    // ---- Validation ----
    if (!nickname || !password || !age || !country || !region || !role) {
      return Response.json({ ok: false, error: "All fields are required" }, { status: 400 });
    }

    // Nickname validation
    if (
      nickname.length < NICKNAME_RULES.MIN_LENGTH ||
      nickname.length > NICKNAME_RULES.MAX_LENGTH ||
      !NICKNAME_RULES.PATTERN.test(nickname)
    ) {
      return Response.json(
        { ok: false, error: "Nickname must be 3-20 chars, letters/numbers/underscore only" },
        { status: 400 }
      );
    }

    // Password validation
    if (password.length < 6) {
      return Response.json({ ok: false, error: "Password must be at least 6 characters" }, { status: 400 });
    }

    // Age validation
    if (age < 18 || age > 120 || isNaN(age)) {
      return Response.json({ ok: false, error: "Age must be between 18 and 120" }, { status: 400 });
    }

    // Country validation
    if (!isValidCountry(country)) {
      return Response.json({ ok: false, error: "Invalid country" }, { status: 400 });
    }

    // Region validation
    if (!isValidRegionForCountry(country, region)) {
      return Response.json({ ok: false, error: "Invalid region for selected country" }, { status: 400 });
    }

    // Check if nickname is taken
    const existing = await db.select({ id: users.id }).from(users).where(eq(users.nickname, nickname)).get();
    if (existing) {
      return Response.json({ ok: false, error: "Nickname is already taken" }, { status: 409 });
    }

    // Hash the password
    const passwordHash = await hashPassword(password);

    // Check admin credentials
    const isAdmin = isAdminCredentials(
      nickname,
      password,
      env.ADMIN_NICKNAME,
      env.ADMIN_PASSWORD
    );

    // Create user
    const newId = crypto.randomUUID();
    await db.insert(users).values({
      id: newId,
      nickname,
      passwordHash,
      age,
      country,
      region,
      role,
      isAdmin,
      street: body.street?.trim() || null,
      cucumberSize: body.cucumber_size || null,
      showCucumber: body.show_cucumber ?? false,
    });

    // Create JWT session
    const token = await createSessionToken(newId, jwtSecret);

    // Get the full user back
    const freshUser = await getUserFromToken(db, token, jwtSecret);

    if (!freshUser) {
      return Response.json({ ok: false, error: "Registration failed" }, { status: 500 });
    }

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
  } catch (err) {
    console.error("Registration error:", err);
    return Response.json({ ok: false, error: "Something went wrong" }, { status: 500 });
  }
}
