// @ts-nocheck
// ============================================
// POST /api/chat/create — Create or get existing chat
// ============================================


import type { Route } from "./+types/api.chat.create";
import { createDb } from "~/lib/db";
import { getCurrentUser } from "~/lib/auth.server";
import { getChatBetweenUsers, createChat, isBlockedByEither } from "~/lib/data-store.server";

export async function action({ request, context }: Route.ActionArgs) {
  const db = createDb((context as any).cloudflare.env.DB);
  const user = await getCurrentUser(db, request, (context as any).cloudflare.env.JWT_SECRET);
  if (!user) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const targetUserId = body.userId as string;
  if (!targetUserId) return Response.json({ ok: false, error: "userId required" });

  if (targetUserId === user.id) return Response.json({ ok: false, error: "Cannot chat with yourself" });

  // Check if blocked
  const blocked = await isBlockedByEither(db, user.id, targetUserId);
  if (blocked) return Response.json({ ok: false, error: "Cannot start chat" });

  // Check if chat already exists
  const existing = await getChatBetweenUsers(db, user.id, targetUserId);
  if (existing) {
    return Response.json({ ok: true, data: { id: existing.id, isNew: false } });
  }

  // Create new chat
  const chat = await createChat(db, user.id, targetUserId);
  return Response.json({ ok: true, data: { id: chat.id, isNew: true } });
}
