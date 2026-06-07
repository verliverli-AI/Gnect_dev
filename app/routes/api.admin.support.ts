// @ts-nocheck
// ============================================
// GET /api/admin/support — Admin lists all support conversations
// ============================================

import type { Route } from "./+types/api.admin.support";
import { createDb } from "~/lib/db";
import { supportConversations, supportMessages, users } from "~/lib/db/schema";
import { eq, and, desc, sql } from "drizzle-orm";
import { checkAdmin } from "~/lib/admin-helpers.server";

export async function loader({ context, request }: Route.LoaderArgs) {
  const env = context.cloudflare.env;
  const db = createDb(env.DB);
  const jwtSecret = env.JWT_SECRET;

  try {
    const result = await checkAdmin(db, request, jwtSecret);
    if ("error" in result) return result.error;

    const url = new URL(request.url);
    const status = url.searchParams.get("status");

    const conditions = [];
    if (status && ["open", "replied", "closed"].includes(status)) {
      conditions.push(eq(supportConversations.status, status));
    }

    const conversations = await db
      .select()
      .from(supportConversations)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(supportConversations.updatedAt));

    const data = [];
    for (const conv of conversations) {
      const convUser = await db
        .select({ id: users.id, nickname: users.nickname, region: users.region })
        .from(users)
        .where(eq(users.id, conv.userId))
        .get();

      const lastMessage = await db
        .select()
        .from(supportMessages)
        .where(eq(supportMessages.conversationId, conv.id))
        .orderBy(desc(supportMessages.createdAt))
        .limit(1)
        .get();

      data.push({
        id: conv.id,
        user_id: conv.userId,
        subject: conv.subject,
        status: conv.status,
        created_at: conv.createdAt,
        updated_at: conv.updatedAt,
        user: convUser,
        last_message: lastMessage
          ? {
              content: lastMessage.content,
              is_from_admin: lastMessage.isFromAdmin,
              created_at: lastMessage.createdAt,
            }
          : null,
      });
    }

    return Response.json({ ok: true, data });
  } catch (err) {
    console.error("Admin support list error:", err);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
