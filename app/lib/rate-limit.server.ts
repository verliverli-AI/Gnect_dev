// ============================================
// GNECT RATE LIMITING — Server-side (D1 + Drizzle)
// IP registration limits + action rate limits
// Ported from Prisma/Turso to Drizzle/D1
// ============================================

import { eq, and, lt, gte, sql } from "drizzle-orm";
import type { Database } from "./db";
import { rateLimits, ipRegistrations } from "./db/schema";
import { RATE_LIMITS } from "./constants";

// Check if IP is under the 24h registration limit
export async function checkIPRegistrationLimit(
  db: Database,
  ip: string
): Promise<boolean> {
  const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const result = await db
    .select({ count: sql<number>`count(*)` })
    .from(ipRegistrations)
    .where(
      and(
        eq(ipRegistrations.ipAddress, ip),
        gte(ipRegistrations.registeredAt, twentyFourHoursAgo)
      )
    )
    .get();

  return (result?.count ?? 0) < RATE_LIMITS.MAX_IP_REGS_PER_24H;
}

// Record a new IP registration
export async function recordIPRegistration(
  db: Database,
  ip: string
): Promise<void> {
  await db.insert(ipRegistrations).values({ ipAddress: ip });
}

// Check if user action is under the hourly rate limit
export async function checkActionRateLimit(
  db: Database,
  userId: string,
  actionType: string
): Promise<boolean> {
  const entry = await db
    .select()
    .from(rateLimits)
    .where(
      and(
        eq(rateLimits.userId, userId),
        eq(rateLimits.actionType, actionType)
      )
    )
    .get();

  if (!entry) return true;

  // Check if the hour window has expired — if so, limit resets
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  if (entry.hourWindowStart < oneHourAgo) return true;

  return entry.actionCount < RATE_LIMITS.MAX_ACTIONS_PER_HOUR;
}

// Increment or create the action rate limit counter
export async function incrementActionRateLimit(
  db: Database,
  userId: string,
  actionType: string
): Promise<void> {
  const existing = await db
    .select()
    .from(rateLimits)
    .where(
      and(
        eq(rateLimits.userId, userId),
        eq(rateLimits.actionType, actionType)
      )
    )
    .get();

  if (!existing) {
    await db.insert(rateLimits).values({
      userId,
      actionType,
      actionCount: 1,
    });
    return;
  }

  // Reset counter if the hour window has expired
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  if (existing.hourWindowStart < oneHourAgo) {
    await db
      .update(rateLimits)
      .set({ actionCount: 1, hourWindowStart: new Date() })
      .where(eq(rateLimits.id, existing.id));
    return;
  }

  await db
    .update(rateLimits)
    .set({ actionCount: sql`${rateLimits.actionCount} + 1` })
    .where(eq(rateLimits.id, existing.id));
}

// Login rate limiting (in-memory, per Worker instance)
const loginAttempts = new Map<string, { count: number; windowStart: number }>();
const MAX_LOGIN_ATTEMPTS = 5;
const LOGIN_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

export function checkLoginRateLimit(nickname: string): boolean {
  const entry = loginAttempts.get(nickname);
  if (!entry) return true;
  if (Date.now() - entry.windowStart > LOGIN_WINDOW_MS) return true;
  return entry.count < MAX_LOGIN_ATTEMPTS;
}

export function recordLoginAttempt(nickname: string): void {
  const entry = loginAttempts.get(nickname);
  if (!entry || Date.now() - entry.windowStart > LOGIN_WINDOW_MS) {
    loginAttempts.set(nickname, { count: 1, windowStart: Date.now() });
    return;
  }
  entry.count++;
}

export function clearLoginAttempts(nickname: string): void {
  loginAttempts.delete(nickname);
}

// Clean up expired entries (call periodically)
export function cleanupExpiredEntries(): void {
  const now = Date.now();
  for (const [key, entry] of loginAttempts.entries()) {
    if (now - entry.windowStart > LOGIN_WINDOW_MS) {
      loginAttempts.delete(key);
    }
  }
}

// Clean up expired rate limit entries (older than 1 hour)
export async function cleanupRateLimits(db: Database): Promise<void> {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  await db
    .delete(rateLimits)
    .where(lt(rateLimits.hourWindowStart, oneHourAgo));

  // Also clean up old IP registration records (older than 24h)
  const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  await db
    .delete(ipRegistrations)
    .where(lt(ipRegistrations.registeredAt, twentyFourHoursAgo));
}
