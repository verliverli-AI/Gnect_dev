// @ts-nocheck
// ============================================
// POST /api/error-log — Log client-side error (no auth required)
// Rate limit: 10 per minute per IP
// ============================================

import type { Route } from "./+types/api.error-log";
import { createDb } from "~/lib/db";
import { errorLogs } from "~/lib/db/schema";
import { eq, sql } from "drizzle-orm";
import { simpleHash } from "~/lib/admin-helpers.server";
import { getCurrentUser } from "~/lib/auth.server";

// In-memory rate limiting per IP
const ipRateMap = new Map<string, { count: number; resetAt: number }>();

function checkIpRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = ipRateMap.get(ip);
  if (!entry || now > entry.resetAt) {
    ipRateMap.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= 10) return false;
  entry.count++;
  return true;
}

export async function action({ context, request }: Route.ActionArgs) {
  if (request.method !== "POST") {
    return Response.json({ ok: false, error: "Method not allowed" }, { status: 405 });
  }

  const env = context.cloudflare.env;
  const db = createDb(env.DB);

  try {
    // Rate limit by IP
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
      || request.headers.get("x-real-ip")
      || "unknown";

    if (!checkIpRateLimit(ip)) {
      return Response.json({ ok: false, error: "Rate limit exceeded: 10 per minute" }, { status: 429 });
    }

    const body = await request.json();
    const { message, type, stack_trace, screen, user_agent } = body as {
      message: string;
      type: string;
      stack_trace?: string;
      screen?: string;
      user_agent?: string;
    };

    if (!message || typeof message !== "string") {
      return Response.json({ ok: false, error: "message is required" }, { status: 400 });
    }
    if (!type || typeof type !== "string") {
      return Response.json({ ok: false, error: "type is required" }, { status: 400 });
    }

    const errorHash = simpleHash(`${message}::${type}`);

    // Truncate stack_trace to first 5 lines
    let truncatedStack: string | null = null;
    if (stack_trace) {
      truncatedStack = stack_trace.split("\n").slice(0, 5).join("\n");
    }

    // Try to get current user if authenticated (optional)
    let userId: string | null = null;
    try {
      const jwtSecret = env.JWT_SECRET;
      const user = await getCurrentUser(db, request, jwtSecret);
      userId = user?.id || null;
    } catch {
      // Not authenticated — that's fine
    }

    // Check if error_hash already exists
    const existing = await db
      .select()
      .from(errorLogs)
      .where(eq(errorLogs.errorHash, errorHash))
      .get();

    if (existing) {
      await db
        .update(errorLogs)
        .set({
          count: sql`${errorLogs.count} + 1`,
          lastSeenAt: new Date(),
          ...(userId && userId !== existing.userId ? { userId } : {}),
          ...(truncatedStack && !existing.stackTrace ? { stackTrace: truncatedStack } : {}),
        })
        .where(eq(errorLogs.id, existing.id));
    } else {
      await db.insert(errorLogs).values({
        errorHash,
        message,
        type,
        stackTrace: truncatedStack,
        screen: screen || null,
        userId,
        userAgent: user_agent ? user_agent.slice(0, 500) : null,
      });
    }

    return Response.json({ ok: true }, { status: 201 });
  } catch (err) {
    console.error("Error log submission error:", err);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
