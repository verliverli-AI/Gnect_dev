// @ts-nocheck
// ============================================
// POST /api/profile/update-status — Set quick status
// ============================================


import type { Route } from "./+types/api.profile.update-status";
import { createDb } from "~/lib/db";
import { getCurrentUser } from "~/lib/auth.server";
import { updateStatus } from "~/lib/data-store.server";
import { updateStatusSchema } from "~/lib/validation.server";

const STATUS_GRADIENTS = [
  "linear-gradient(90deg, #059669, #10b981)",
  "linear-gradient(90deg, #7c3aed, #a78bfa)",
  "linear-gradient(90deg, #dc2626, #f87171)",
  "linear-gradient(90deg, #d97706, #fbbf24)",
  "linear-gradient(90deg, #0891b2, #22d3ee)",
  "linear-gradient(90deg, #be185d, #f472b6)",
  "linear-gradient(90deg, #4338ca, #818cf8)",
  "linear-gradient(90deg, #065f46, #34d399)",
];

export async function action({ request, context }: Route.ActionArgs) {
  const db = createDb((context as any).cloudflare.env.DB);
  const user = await getCurrentUser(db, request, (context as any).cloudflare.env.JWT_SECRET);
  if (!user) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const parsed = updateStatusSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ ok: false, error: parsed.error.issues[0]?.message || "Invalid data" }, { status: 400 });
  }

  const gradient = parsed.data.status_text
    ? STATUS_GRADIENTS[Math.floor(Math.random() * STATUS_GRADIENTS.length)]
    : undefined;

  await updateStatus(db, user.id, parsed.data.status_text, parsed.data.duration, gradient);
  return Response.json({ ok: true });
}
