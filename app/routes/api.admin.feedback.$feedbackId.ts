// @ts-nocheck
// ============================================
// PATCH /api/admin/feedback/$feedbackId — Update feedback status/notes
// ============================================

import type { Route } from "./+types/api.admin.feedback.$feedbackId";
import { createDb } from "~/lib/db";
import { feedback } from "~/lib/db/schema";
import { eq } from "drizzle-orm";
import { checkAdmin, logAdminAction } from "~/lib/admin-helpers.server";

export async function action({ context, request, params }: Route.ActionArgs) {
  const env = context.cloudflare.env;
  const db = createDb(env.DB);
  const jwtSecret = env.JWT_SECRET;
  const { feedbackId } = params;

  try {
    const result = await checkAdmin(db, request, jwtSecret);
    if ("error" in result) return result.error;
    const admin = result.user;

    if (!feedbackId) {
      return Response.json({ ok: false, error: "Missing feedbackId" }, { status: 400 });
    }

    const body = await request.json();
    const { status, admin_notes, is_pinned } = body as {
      status?: string;
      admin_notes?: string;
      is_pinned?: boolean;
    };

    if (status && !["new", "reviewed", "planned", "implemented"].includes(status)) {
      return Response.json(
        { ok: false, error: 'status must be "new", "reviewed", "planned", or "implemented"' },
        { status: 400 }
      );
    }

    const existingFeedback = await db.select().from(feedback).where(eq(feedback.id, feedbackId)).get();
    if (!existingFeedback) {
      return Response.json({ ok: false, error: "Feedback not found" }, { status: 404 });
    }

    const updateData: Record<string, unknown> = {};
    if (status !== undefined) updateData.status = status;
    if (admin_notes !== undefined) updateData.adminNotes = admin_notes;
    if (is_pinned !== undefined) updateData.isPinned = is_pinned;

    const [updated] = await db
      .update(feedback)
      .set(updateData)
      .where(eq(feedback.id, feedbackId))
      .returning();

    await logAdminAction(db, {
      adminId: admin.id,
      action: "update_feedback",
      targetType: "feedback",
      targetId: feedbackId,
      details: { status, admin_notes, is_pinned },
    });

    return Response.json({ ok: true, data: updated });
  } catch (err) {
    console.error("Admin update feedback error:", err);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
