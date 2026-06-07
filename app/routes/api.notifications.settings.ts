// @ts-nocheck
// ============================================
// GET/PATCH /api/notifications/settings — Get/update notification settings
// ============================================

import type { Route } from "./+types/api.notifications.settings";
import { createDb } from "~/lib/db";
import { users } from "~/lib/db/schema";
import { eq } from "drizzle-orm";
import { getCurrentUser } from "~/lib/auth.server";
import { DEFAULT_NOTIFICATION_SETTINGS } from "~/lib/constants";

const ALLOWED_KEYS = ["messages", "community", "profileViews", "profileSaves", "quietHoursEnabled", "quietHoursStart", "quietHoursEnd", "discreetNotifStyle", "stealth_icon", "safePageId"];

function parseSettings(raw: string | null): Record<string, any> {
  if (!raw) return { ...DEFAULT_NOTIFICATION_SETTINGS };
  try { return JSON.parse(raw); } catch { return { ...DEFAULT_NOTIFICATION_SETTINGS }; }
}

// GET — Get settings
export async function loader({ context, request }: Route.LoaderArgs) {
  const env = context.cloudflare.env;
  const db = createDb(env.DB);
  const jwtSecret = env.JWT_SECRET;

  try {
    const user = await getCurrentUser(db, request, jwtSecret);
    if (!user) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

    const settings = parseSettings(user.notificationSettings);
    return Response.json({ ok: true, data: settings });
  } catch (err) {
    console.error("Get notification settings error:", err);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}

// POST — Update settings (using POST instead of PUT for Remix compatibility)
export async function action({ context, request }: Route.ActionArgs) {
  const env = context.cloudflare.env;
  const db = createDb(env.DB);
  const jwtSecret = env.JWT_SECRET;

  try {
    const user = await getCurrentUser(db, request, jwtSecret);
    if (!user) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

    const updates = await request.json();

    // Filter to only allowed keys
    const filteredUpdates: Record<string, any> = {};
    for (const [key, value] of Object.entries(updates)) {
      if (ALLOWED_KEYS.includes(key)) {
        filteredUpdates[key] = value;
      }
    }

    const current = parseSettings(user.notificationSettings);
    const merged = { ...current, ...filteredUpdates };

    await db
      .update(users)
      .set({ notificationSettings: JSON.stringify(merged) })
      .where(eq(users.id, user.id));

    return Response.json({ ok: true, data: merged });
  } catch (err) {
    console.error("Update notification settings error:", err);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
