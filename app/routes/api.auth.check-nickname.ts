// @ts-nocheck
// ============================================
// GET /api/auth/check-nickname?nickname=xxx
// Returns { available: boolean }
// ============================================

import type { Route } from "./+types/api.auth.check-nickname";
import { createDb } from "~/lib/db";
import { users } from "~/lib/db/schema";
import { eq } from "drizzle-orm";
import { NICKNAME_RULES } from "~/lib/constants";

export async function loader({ context, request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const nickname = url.searchParams.get("nickname")?.trim();

  if (!nickname) {
    return Response.json({ available: false });
  }

  // Check format
  if (
    nickname.length < NICKNAME_RULES.MIN_LENGTH ||
    nickname.length > NICKNAME_RULES.MAX_LENGTH ||
    !NICKNAME_RULES.PATTERN.test(nickname)
  ) {
    return Response.json({ available: false });
  }

  const env = context.cloudflare.env;
  const db = createDb(env.DB);

  const existing = await db.select({ id: users.id }).from(users).where(eq(users.nickname, nickname)).get();

  return Response.json({ available: !existing });
}
