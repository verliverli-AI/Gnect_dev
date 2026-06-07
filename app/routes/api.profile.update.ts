// @ts-nocheck
// ============================================
// POST /api/profile/update — Update profile fields
// ============================================


import type { Route } from "./+types/api.profile.update";
import { createDb } from "~/lib/db";
import { getCurrentUser } from "~/lib/auth.server";
import { updateUser } from "~/lib/data-store.server";
import { updateProfileSchema } from "~/lib/validation.server";

export async function action({ request, context }: Route.ActionArgs) {
  const db = createDb((context as any).cloudflare.env.DB);
  const user = await getCurrentUser(db, request, (context as any).cloudflare.env.JWT_SECRET);
  if (!user) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ ok: false, error: parsed.error.issues[0]?.message || "Invalid data" }, { status: 400 });
  }

  const data: Record<string, unknown> = {};
  if (parsed.data.bio !== undefined) data.bio = parsed.data.bio;
  if (parsed.data.height !== undefined) data.height = parsed.data.height;
  if (parsed.data.weight !== undefined) data.weight = parsed.data.weight;
  if (parsed.data.body_type !== undefined) data.bodyType = parsed.data.body_type;
  if (parsed.data.availability !== undefined) data.availability = parsed.data.availability;
  if (parsed.data.discretion_mode !== undefined) data.discretionMode = parsed.data.discretion_mode;
  if (parsed.data.street !== undefined) data.street = parsed.data.street;
  if (parsed.data.cucumber_size !== undefined) data.cucumberSize = parsed.data.cucumber_size;
  if (parsed.data.show_cucumber !== undefined) data.showCucumber = parsed.data.show_cucumber;
  if (parsed.data.secret_phrase !== undefined) data.secretPhrase = parsed.data.secret_phrase;

  if (Object.keys(data).length > 0) {
    await updateUser(db, user.id, data);
  }

  return Response.json({ ok: true });
}
