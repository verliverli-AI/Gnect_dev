// ============================================
// GNECT ADMIN HELPER UTILITIES — Server-side
// Shared functions for Admin Panel API routes
// Adapted for Cloudflare Workers + Drizzle/D1
// ============================================

import type { Database } from "./db";
import { getCurrentUser, type SafeUser } from "./auth.server";
import { adminActionLogs } from "./db/schema";
import { createId } from "@paralleldrive/cuid2";

// Type for admin user returned by checkAdmin
type AdminUser = SafeUser;

interface CheckAdminResult {
  user: AdminUser;
  db: Database;
}

/**
 * Verify the current user is an admin.
 * Returns the user + db if admin, or a Response error if not.
 */
export async function checkAdmin(
  db: Database,
  request: Request,
  jwtSecret: string
): Promise<CheckAdminResult | { error: Response }> {
  const user = await getCurrentUser(db, request, jwtSecret);
  if (!user) {
    return { error: Response.json({ ok: false, error: "Unauthorized" }, { status: 401 }) };
  }
  if (!user.isAdmin) {
    return { error: Response.json({ ok: false, error: "Admin only" }, { status: 403 }) };
  }
  return { user, db };
}

/**
 * Log an admin action to the audit trail.
 */
export async function logAdminAction(
  db: Database,
  params: {
    adminId: string;
    action: string;
    targetType: string;
    targetId: string;
    details?: Record<string, unknown>;
  }
) {
  await db.insert(adminActionLogs).values({
    id: createId(),
    adminId: params.adminId,
    action: params.action,
    targetType: params.targetType,
    targetId: params.targetId,
    details: params.details ? JSON.stringify(params.details) : null,
  });
}

/**
 * Create a simple hash from a string (for error_hash)
 * Uses a basic hash function since we don't need crypto-level security
 */
export function simpleHash(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0; // Convert to 32bit integer
  }
  return Math.abs(hash).toString(36);
}
