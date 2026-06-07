// @ts-nocheck
// ============================================
// POST /api/profile/not-today — Toggle Not Today
// ============================================


import type { Route } from "./+types/api.profile.not-today";
import { createDb } from "~/lib/db";
import { getCurrentUser } from "~/lib/auth.server";
import { toggleNotToday } from "~/lib/data-store.server";
import { notTodaySchema } from "~/lib/validation.server";

export async function action({ request, context }: Route.ActionArgs) {
  const db = createDb((context as any).cloudflare.env.DB);
  const user = await getCurrentUser(db, request, (context as any).cloudflare.env.JWT_SECRET);
  if (!user) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const parsed = notTodaySchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ ok: false, error: parsed.error.issues[0]?.message || "Invalid data" }, { status: 400 });
  }

  await toggleNotToday(db, user.id, parsed.data.activate);
  return Response.json({ ok: true, notToday: parsed.data.activate });
}
