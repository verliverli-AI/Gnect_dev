// @ts-nocheck
// ============================================
// POST /api/profile/update-role — Change role
// ============================================


import type { Route } from "./+types/api.profile.update-role";
import { createDb } from "~/lib/db";
import { getCurrentUser } from "~/lib/auth.server";
import { updateUser } from "~/lib/data-store.server";
import { updateRoleSchema } from "~/lib/validation.server";
import { RATE_LIMITS } from "~/lib/constants";

export async function action({ request, context }: Route.ActionArgs) {
  const db = createDb((context as any).cloudflare.env.DB);
  const user = await getCurrentUser(db, request, (context as any).cloudflare.env.JWT_SECRET);
  if (!user) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const parsed = updateRoleSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ ok: false, error: parsed.error.issues[0]?.message || "Invalid role" }, { status: 400 });
  }

  // Check cooldown
  const cooldownDays = user.isPremium || user.isPremiumFree
    ? RATE_LIMITS.ROLE_CHANGE_PREMIUM_DAYS
    : RATE_LIMITS.ROLE_CHANGE_FREE_DAYS;

  if (user.roleLastChanged) {
    const elapsed = Date.now() - user.roleLastChanged.getTime();
    const cooldownMs = cooldownDays * 24 * 60 * 60 * 1000;
    if (elapsed < cooldownMs) {
      return Response.json({
        ok: false,
        error: `Role change cooldown: ${cooldownDays} days between changes`,
      }, { status: 429 });
    }
  }

  await updateUser(db, user.id, {
    role: parsed.data.role,
    roleLastChanged: new Date(),
  });

  return Response.json({ ok: true });
}
