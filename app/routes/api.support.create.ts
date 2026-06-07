// @ts-nocheck
// ============================================
// POST /api/support/create — Create new support conversation
// ============================================

import type { Route } from "./+types/api.support.create";
import { createDb } from "~/lib/db";
import { supportConversations, supportMessages } from "~/lib/db/schema";
import { getCurrentUser } from "~/lib/auth.server";
import { notifyAdmins } from "~/lib/notifications.server";

const VALID_SUBJECTS = ["Account Issue", "Bug Report", "Safety Concern", "Feature Request", "Other"];

export async function action({ context, request }: Route.ActionArgs) {
  if (request.method !== "POST") {
    return Response.json({ ok: false, error: "Method not allowed" }, { status: 405 });
  }

  const env = context.cloudflare.env;
  const db = createDb(env.DB);
  const jwtSecret = env.JWT_SECRET;

  try {
    const user = await getCurrentUser(db, request, jwtSecret);
    if (!user) {
      return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { subject, content } = body as { subject?: string; content?: string };

    if (!subject || !VALID_SUBJECTS.includes(subject)) {
      return Response.json(
        { ok: false, error: `Subject must be one of: ${VALID_SUBJECTS.join(", ")}` },
        { status: 400 }
      );
    }

    if (!content || content.trim().length < 20) {
      return Response.json({ ok: false, error: "Message must be at least 20 characters" }, { status: 400 });
    }

    // Create conversation + first message
    const [conversation] = await db
      .insert(supportConversations)
      .values({
        userId: user.id,
        subject,
      })
      .returning();

    const [message] = await db
      .insert(supportMessages)
      .values({
        conversationId: conversation.id,
        senderId: user.id,
        isFromAdmin: false,
        content: content.trim(),
      })
      .returning();

    // Notify admins (non-blocking)
    notifyAdmins(db, {
      type: "admin_event",
      title: "New Support Ticket",
      body: `${user.nickname} opened a ticket: ${subject}`,
      data: { eventType: "new_support_ticket", conversationId: conversation.id, userId: user.id, subject },
    }).catch(() => {});

    return Response.json({ ok: true, data: { ...conversation, messages: [message] } });
  } catch (err) {
    console.error("Support create error:", err);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
