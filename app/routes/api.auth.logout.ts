// @ts-nocheck
// ============================================
// POST /api/auth/logout — Clear session cookie
// ============================================

import type { Route } from "./+types/api.auth.logout";
import { clearSessionCookie } from "~/lib/auth.server";

export async function action({ context, request }: Route.ActionArgs) {
  if (request.method !== "POST") {
    return Response.json({ ok: false, error: "Method not allowed" }, { status: 405 });
  }

  return Response.json(
    { ok: true },
    {
      headers: { "Set-Cookie": clearSessionCookie() },
    }
  );
}
