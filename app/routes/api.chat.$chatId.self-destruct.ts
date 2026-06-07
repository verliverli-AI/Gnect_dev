// @ts-nocheck
// ============================================
// POST /api/chat/$chatId/self-destruct — Set self-destruct timer
// ============================================


import type { Route } from "./+types/api.chat.$chatId.self-destruct";
import { createDb } from "~/lib/db";
import { getCurrentUser } from "~/lib/auth.server";
import { getChatById, setSelfDestruct } from "~/lib/data-store.server";

export async function action({ request, context, params }: Route.ActionArgs) {
  const db = createDb((context as any).cloudflare.env.DB);
  const user = await getCurrentUser(db, request, (context as any).cloudflare.env.JWT_SECRET);
  if (!user) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const chatId = params.chatId;
  const chat = await getChatById(db, chatId);
  if (!chat) return Response.json({ ok: false, error: "Chat not found" }, { status: 404 });

  if (chat.user1Id !== user.id && chat.user2Id !== user.id) {
    return Response.json({ ok: false, error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const hours = body.hours as number | null;

  if (hours !== null && (hours < 1 || hours > 72)) {
    return Response.json({ ok: false, error: "Hours must be between 1 and 72, or null to disable" });
  }

  await setSelfDestruct(db, chatId, hours);
  return Response.json({ ok: true, selfDestructHours: hours });
}
