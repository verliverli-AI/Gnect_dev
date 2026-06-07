// ============================================
// GNECT AUTH — Server-side utilities
// JWT-based session management with jose
// Adapted for Cloudflare Workers (no Next.js cookies)
// ============================================

import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { eq } from "drizzle-orm";
import { createDb, type Database } from "./db";
import { users } from "./db/schema";

const SALT_ROUNDS = 10;
const SESSION_COOKIE_NAME = "gnect_session";
const SESSION_DURATION = "7d";

// ---- Password helpers ----

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// ---- JWT helpers ----

function getSecretKey(jwtSecret: string): Uint8Array {
  return new TextEncoder().encode(jwtSecret);
}

export async function createSessionToken(
  userId: string,
  jwtSecret: string
): Promise<string> {
  const token = await new SignJWT({ userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(SESSION_DURATION)
    .sign(getSecretKey(jwtSecret));
  return token;
}

export async function verifySessionToken(
  token: string,
  jwtSecret: string
): Promise<{ userId: string; iat?: number } | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey(jwtSecret));
    return { userId: payload.userId as string, iat: payload.iat };
  } catch {
    return null;
  }
}

// ---- Cookie helpers (Cloudflare Workers standard Request/Response) ----

/**
 * Parse the session token from a Request's Cookie header.
 * Also falls back to the Authorization header (for Telegram Mini App).
 */
export function getSessionToken(request: Request): string | undefined {
  // 1. Try cookie
  const cookieHeader = request.headers.get("cookie") ?? "";
  const cookies = Object.fromEntries(
    cookieHeader.split(";").map((c) => {
      const [k, ...v] = c.trim().split("=");
      return [k, v.join("=")];
    })
  );
  const cookieToken = cookies[SESSION_COOKIE_NAME];
  if (cookieToken) return cookieToken;

  // 2. Fallback to Authorization header (Telegram Mini App)
  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    return authHeader.slice(7);
  }

  return undefined;
}

/**
 * Build a Set-Cookie header value for the session token.
 * Use this when constructing Response objects.
 */
export function setSessionCookie(token: string): string {
  const maxAge = 60 * 60 * 24 * 7; // 7 days
  return `${SESSION_COOKIE_NAME}=${token}; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}; Path=/`;
}

/**
 * Build a Set-Cookie header that clears the session cookie.
 */
export function clearSessionCookie(): string {
  return `${SESSION_COOKIE_NAME}=; HttpOnly; Secure; SameSite=Lax; Max-Age=0; Path=/`;
}

// ---- Current user ----

export interface SafeUser {
  id: string;
  nickname: string;
  age: number;
  country: string;
  region: string;
  bio: string;
  height: number | null;
  weight: number | null;
  bodyType: string;
  role: string;
  roleLastChanged: Date | null;
  regionLastChanged: Date | null;
  availability: string;
  discretionMode: boolean;
  secretPhrase: string | null;
  notToday: boolean;
  notTodayExpires: Date | null;
  isPremium: boolean;
  isPremiumFree: boolean;
  isEarlyAdopter: boolean;
  isAdmin: boolean;
  isBanned: boolean;
  bannedReason: string | null;
  isBannedPosting: boolean;
  isOnline: boolean;
  lastSeen: Date;
  chatsThisWeek: number;
  chatsWeekReset: Date;
  notTodayCount: number;
  notTodayReset: Date;
  street: string | null;
  cucumberSize: number | null;
  showCucumber: boolean;
  statusText: string | null;
  statusGradient: string | null;
  statusExpiresAt: Date | null;
  statusViews: number;
  ratingAvg: number;
  ratingCount: number;
  notificationSettings: string;
  createdAt: Date;
}

/**
 * Get the current authenticated user from a request.
 * Checks both cookie and Authorization header.
 * Returns null if not authenticated.
 */
export async function getCurrentUser(
  db: Database,
  request: Request,
  jwtSecret: string
): Promise<SafeUser | null> {
  const token = getSessionToken(request);
  if (!token) return null;

  const payload = await verifySessionToken(token, jwtSecret);
  if (!payload) return null;

  const result = await db
    .select()
    .from(users)
    .where(eq(users.id, payload.userId))
    .get();

  if (!result) return null;

  // Banned users can't be authenticated — except soft-deleted within grace period
  if (result.isBanned) {
    if (result.bannedReason?.startsWith("__SOFT_DELETE_PENDING__:")) {
      const deadlineStr = result.bannedReason.replace(
        "__SOFT_DELETE_PENDING__:",
        ""
      );
      const deadline = new Date(deadlineStr);
      if (new Date() > deadline) {
        return null; // grace period expired
      }
    } else {
      return null; // regular ban
    }
  }

  // Check if token was issued before invalidation (logout everywhere)
  if (result.tokenInvalidatedBefore && payload.iat !== undefined) {
    const invalidatedBefore = Math.floor(
      result.tokenInvalidatedBefore.getTime() / 1000
    );
    if (payload.iat < invalidatedBefore) {
      return null;
    }
  }

  return result as SafeUser;
}

/**
 * Overload: get user from a token string directly (useful in API routes)
 */
export async function getUserFromToken(
  db: Database,
  token: string,
  jwtSecret: string
): Promise<SafeUser | null> {
  const payload = await verifySessionToken(token, jwtSecret);
  if (!payload) return null;

  const result = await db
    .select()
    .from(users)
    .where(eq(users.id, payload.userId))
    .get();

  if (!result) return null;

  if (result.isBanned) {
    if (result.bannedReason?.startsWith("__SOFT_DELETE_PENDING__:")) {
      const deadlineStr = result.bannedReason.replace(
        "__SOFT_DELETE_PENDING__:",
        ""
      );
      const deadline = new Date(deadlineStr);
      if (new Date() > deadline) return null;
    } else {
      return null;
    }
  }

  if (result.tokenInvalidatedBefore && payload.iat !== undefined) {
    const invalidatedBefore = Math.floor(
      result.tokenInvalidatedBefore.getTime() / 1000
    );
    if (payload.iat < invalidatedBefore) return null;
  }

  return result as SafeUser;
}

// ---- Admin check ----

export function isAdminCredentials(
  nickname: string,
  password: string,
  adminNickname: string,
  adminPassword: string
): boolean {
  return nickname === adminNickname && password === adminPassword;
}
