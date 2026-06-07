// @ts-nocheck
// ============================================
// POST /api/ratings — Rate user
// GET /api/ratings — Get ratings for a user
// ============================================


import type { Route } from "./+types/api.ratings";
import { createDb } from "~/lib/db";
import { getCurrentUser } from "~/lib/auth.server";
import { rateUser, getUserRating } from "~/lib/data-store.server";
import { ratingSchema } from "~/lib/validation.server";
import { getUserById } from "~/lib/data-store.server";

export async function loader({ request, context }: Route.LoaderArgs) {
  const db = createDb((context as any).cloudflare.env.DB);
  const user = await getCurrentUser(db, request, (context as any).cloudflare.env.JWT_SECRET);
  if (!user) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const url = new URL(request.url);
  const userId = url.searchParams.get("userId");
  if (!userId) return Response.json({ ok: false, error: "userId required" });

  const targetUser = await getUserById(db, userId);
  if (!targetUser) return Response.json({ ok: false, error: "User not found" }, { status: 404 });

  const myRating = await getUserRating(db, user.id, userId);

  return Response.json({
    ok: true,
    data: {
      ratingAvg: targetUser.ratingAvg,
      ratingCount: targetUser.ratingCount,
      myRating,
    },
  });
}

export async function action({ request, context }: Route.ActionArgs) {
  const db = createDb((context as any).cloudflare.env.DB);
  const user = await getCurrentUser(db, request, (context as any).cloudflare.env.JWT_SECRET);
  if (!user) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const parsed = ratingSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ ok: false, error: parsed.error.issues[0]?.message || "Invalid data" }, { status: 400 });
  }

  if (parsed.data.userId === user.id) {
    return Response.json({ ok: false, error: "Cannot rate yourself" });
  }

  await rateUser(db, user.id, parsed.data.userId, parsed.data.stars);
  return Response.json({ ok: true });
}
