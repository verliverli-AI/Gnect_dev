// @ts-nocheck
// ============================================
// GET /api/profile/view-status — Get status views
// ============================================


import type { Route } from "./+types/api.profile.view-status";
import { createDb } from "~/lib/db";
import { getCurrentUser } from "~/lib/auth.server";

export async function loader({ request, context }: Route.LoaderArgs) {
  const db = createDb((context as any).cloudflare.env.DB);
  const user = await getCurrentUser(db, request, (context as any).cloudflare.env.JWT_SECRET);
  if (!user) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  return Response.json({
    ok: true,
    data: {
      statusText: user.statusText,
      statusGradient: user.statusGradient,
      statusExpiresAt: user.statusExpiresAt,
      statusViews: user.statusViews,
    },
  });
}
