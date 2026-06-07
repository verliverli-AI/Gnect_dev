// @ts-nocheck
// ============================================
// POST /api/block — Block user
// DELETE /api/block — Unblock user
// ============================================


import type { Route } from "./+types/api.block";
import { createDb } from "~/lib/db";
import { getCurrentUser } from "~/lib/auth.server";
import { blockUser, unblockUser } from "~/lib/data-store.server";
import { blockSchema } from "~/lib/validation.server";

export async function action({ request, context }: Route.ActionArgs) {
  const db = createDb((context as any).cloudflare.env.DB);
  const user = await getCurrentUser(db, request, (context as any).cloudflare.env.JWT_SECRET);
  if (!user) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const parsed = blockSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ ok: false, error: parsed.error.issues[0]?.message || "Invalid data" }, { status: 400 });
  }

  const targetUserId = parsed.data.userId;

  if (request.method === "DELETE") {
    await unblockUser(db, user.id, targetUserId);
    return Response.json({ ok: true, blocked: false });
  }

  // POST — block
  await blockUser(db, user.id, targetUserId);
  return Response.json({ ok: true, blocked: true });
}
