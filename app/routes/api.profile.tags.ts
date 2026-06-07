// @ts-nocheck
// ============================================
// GET /api/profile/tags — Get user's tags
// ============================================


import type { Route } from "./+types/api.profile.tags";
import { createDb } from "~/lib/db";
import { getCurrentUser } from "~/lib/auth.server";
import { getUserTags } from "~/lib/data-store.server";

export async function loader({ request, context }: Route.LoaderArgs) {
  const db = createDb((context as any).cloudflare.env.DB);
  const user = await getCurrentUser(db, request, (context as any).cloudflare.env.JWT_SECRET);
  if (!user) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const tags = await getUserTags(db, user.id);
  return Response.json({ ok: true, data: tags.map((t) => t.tag) });
}
