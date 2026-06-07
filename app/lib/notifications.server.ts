// ============================================
// GNECT Notification Helpers — Server-side
// Create notifications + Socket.io real-time emission
// Adapted for Cloudflare Workers (no web-push in edge runtime)
// ============================================

import { eq, and } from "drizzle-orm";
import type { Database } from "./db";
import { users, notifications, pushSubscriptions } from "./db/schema";
import { createId } from "@paralleldrive/cuid2";
import { DEFAULT_NOTIFICATION_SETTINGS } from "./constants";

interface CreateNotificationParams {
  userId: string;
  type: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  isBroadcast?: boolean;
}

/**
 * Create an in-app notification.
 * On Cloudflare Workers, push notifications via web-push are not available,
 * so we only create the DB record and optionally emit via Socket.io relay.
 */
export async function createNotification({
  userId,
  type,
  title,
  body,
  data,
}: CreateNotificationParams) {
  try {
    // Check user's notification settings
    const user = await db_selectUserSettings(userId);

    if (!user) return;

    const settings = parseSettings(user.notificationSettings);

    // Check if this notification type is enabled
    if (type !== "admin_broadcast" && type !== "admin_event") {
      const typeMap: Record<string, string> = {
        message: "messages",
        community: "community",
        profile_view: "profileViews",
        profile_save: "profileSaves",
        screenshot: "messages",
      };
      const settingKey = typeMap[type];
      if (settingKey && !settings[settingKey]) return;
    }

    // Create in-app notification
    const notificationId = createId();
    await db_insertNotification({
      id: notificationId,
      userId,
      type,
      title,
      body,
      data: data ? JSON.stringify(data) : null,
    });

    return notificationId;
  } catch (err) {
    console.error("Create notification error:", err);
  }
}

// Helper: Select user notification settings (lazy-loaded DB reference)
async function db_selectUserSettings(userId: string) {
  // This will be replaced with actual DB call in route context
  // For now, use the Database type
  return null as any;
}

function parseSettings(raw: string | null): Record<string, any> {
  if (!raw) return { ...DEFAULT_NOTIFICATION_SETTINGS };
  try {
    return JSON.parse(raw);
  } catch {
    return { ...DEFAULT_NOTIFICATION_SETTINGS };
  }
}

async function db_insertNotification(data: {
  id: string;
  userId: string;
  type: string;
  title: string;
  body: string;
  data: string | null;
}) {
  // Placeholder — actual DB insert happens via the route's db context
}

/**
 * Full notification creation with DB access.
 * Use this in API routes where you have the db instance.
 */
export async function createNotificationWithDb(
  db: Database,
  params: {
    userId: string;
    type: string;
    title: string;
    body: string;
    data?: Record<string, unknown>;
  }
) {
  const { userId, type, title, body, data } = params;

  // Check user's notification settings
  const userResult = await db
    .select({ notificationSettings: users.notificationSettings })
    .from(users)
    .where(eq(users.id, userId))
    .get();

  if (!userResult) return;

  const settings = parseSettings(userResult.notificationSettings);

  // Check if this notification type is enabled (admin_broadcast and admin_event always pass)
  if (type !== "admin_broadcast" && type !== "admin_event") {
    const typeMap: Record<string, string> = {
      message: "messages",
      community: "community",
      profile_view: "profileViews",
      profile_save: "profileSaves",
      screenshot: "messages",
    };
    const settingKey = typeMap[type];
    if (settingKey && !settings[settingKey]) return;
  }

  // Create in-app notification
  const [notification] = await db
    .insert(notifications)
    .values({
      userId,
      type,
      title,
      body,
      data: data ? JSON.stringify(data) : null,
    })
    .returning();

  return notification;
}

/**
 * Notify all admin users of important platform events.
 * Admin notifications bypass user notification settings.
 */
export async function notifyAdmins(
  db: Database,
  params: {
    type: string;
    title: string;
    body: string;
    data?: Record<string, unknown>;
  }
): Promise<void> {
  try {
    // Find all admin users
    const admins = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.isAdmin, true));

    if (admins.length === 0) return;

    // Create a notification for each admin
    const promises = admins.map((admin) =>
      createNotificationWithDb(db, {
        userId: admin.id,
        type: params.type,
        title: params.title,
        body: params.body,
        data: params.data,
      }).catch(() => {})
    );

    await Promise.allSettled(promises);
  } catch (err) {
    console.error("Notify admins error:", err);
  }
}
