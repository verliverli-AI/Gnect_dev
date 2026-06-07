// @ts-nocheck
// ============================================
// POST /api/profile/update-tags — Update user tags
// ============================================


import type { Route } from "./+types/api.profile.update-tags";
import { createDb } from "~/lib/db";
import { getCurrentUser } from "~/lib/auth.server";
import { updateUserTags } from "~/lib/data-store.server";
import { updateTagsSchema } from "~/lib/validation.server";

export async function action({ request, context }: Route.ActionArgs) {
  const db = createDb((context as any).cloudflare.env.DB);
  const user = await getCurrentUser(db, request, (context as any).cloudflare.env.JWT_SECRET);
  if (!user) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const parsed = updateTagsSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ ok: false, error: parsed.error.issues[0]?.message || "Invalid tags" }, { status: 400 });
  }

  await updateUserTags(db, user.id, parsed.data.tags);
  return Response.json({ ok: true });
}
