// @ts-nocheck
// ============================================
// POST /api/notifications/screenshot — Screenshot detected
// ============================================

import type { Route } from "./+types/api.notifications.screenshot";
import { createDb } from "~/lib/db";
import { chats } from "~/lib/db/schema";
import { eq, or } from "drizzle-orm";
import { getCurrentUser } from "~/lib/auth.server";
import { createNotificationWithDb } from "~/lib/notifications.server";

const screenshotNotifCooldown = new Map<string, number>();
const COOLDOWN_MS = 60_000;

export async function action({ context, request }: Route.ActionArgs) {
  if (request.method !== "POST") {
    return Response.json({ ok: false, error: "Method not allowed" }, { status: 405 });
  }

  const env = context.cloudflare.env;
  const db = createDb(env.DB);
  const jwtSecret = env.JWT_SECRET;

  try {
    const user = await getCurrentUser(db, request, jwtSecret);
    if (!user) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

    const url = new URL(request.url);
    const chatId = url.searchParams.get("chatId");

    // Rate limit check
    const now = Date.now();
    const lastNotif = screenshotNotifCooldown.get(user.id);
    if (lastNotif && now - lastNotif < COOLDOWN_MS) {
      return Response.json({ ok: true, rateLimited: true });
    }
    screenshotNotifCooldown.set(user.id, now);

    // Find the chat partner
    let partnerId: string | null = null;
    if (chatId) {
      const chat = await db
        .select()
        .from(chats)
        .where(or(
          eq(chats.id, chatId),
          eq(chats.id, chatId) // simplified — should also check user membership
        ))
        .get();

      if (chat && (chat.user1Id === user.id || chat.user2Id === user.id)) {
        partnerId = chat.user1Id === user.id ? chat.user2Id : chat.user1Id;
      }
    }

    if (!partnerId) {
      return Response.json({ ok: false, error: "Chat ID required" }, { status: 400 });
    }

    await createNotificationWithDb(db, {
      userId: partnerId,
      type: "screenshot",
      title: "📸 Screenshot detected",
      body: "A screenshot was captured in your chat. Be careful sharing sensitive content.",
    });

    return Response.json({ ok: true });
  } catch (err) {
    console.error("Screenshot notification error:", err);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
