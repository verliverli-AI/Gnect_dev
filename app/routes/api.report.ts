// @ts-nocheck
// ============================================
// POST /api/report — Report user
// ============================================


import type { Route } from "./+types/api.report";
import { createDb } from "~/lib/db";
import { getCurrentUser } from "~/lib/auth.server";
import { createReport, getReportCount } from "~/lib/data-store.server";
import { reportSchema } from "~/lib/validation.server";
import { updateUser } from "~/lib/data-store.server";
import { RATE_LIMITS } from "~/lib/constants";

export async function action({ request, context }: Route.ActionArgs) {
  const db = createDb((context as any).cloudflare.env.DB);
  const user = await getCurrentUser(db, request, (context as any).cloudflare.env.JWT_SECRET);
  if (!user) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const parsed = reportSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ ok: false, error: parsed.error.issues[0]?.message || "Invalid data" }, { status: 400 });
  }

  await createReport(db, user.id, parsed.data.userId, parsed.data.reason, parsed.data.description);

  // Auto-ban if too many reports
  const reportCount = await getReportCount(db, parsed.data.userId);
  if (reportCount >= RATE_LIMITS.MAX_REPORTS_BEFORE_BAN) {
    await updateUser(db, parsed.data.userId, {
      isBanned: true,
      bannedReason: `Auto-banned: ${reportCount} reports`,
    });
  }

  return Response.json({ ok: true });
}
