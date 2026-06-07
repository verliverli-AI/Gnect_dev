// @ts-nocheck
// ============================================
// GET /api/support/list — List user's support conversations
// ============================================

import type { Route } from "./+types/api.support.list";
import { createDb } from "~/lib/db";
import { supportConversations, supportMessages } from "~/lib/db/schema";
import { eq, desc } from "drizzle-orm";
import { getCurrentUser } from "~/lib/auth.server";

export async function loader({ context, request }: Route.LoaderArgs) {
  const env = context.cloudflare.env;
  const db = createDb(env.DB);
  const jwtSecret = env.JWT_SECRET;

  try {
    const user = await getCurrentUser(db, request, jwtSecret);
    if (!user) {
      return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

    const conversations = await db
      .select()
      .from(supportConversations)
      .where(eq(supportConversations.userId, user.id))
      .orderBy(desc(supportConversations.updatedAt));

    const data = [];
    for (const conv of conversations) {
      const lastMessage = await db
        .select()
        .from(supportMessages)
        .where(eq(supportMessages.conversationId, conv.id))
        .orderBy(desc(supportMessages.createdAt))
        .limit(1)
        .get();

      data.push({
        id: conv.id,
        subject: conv.subject,
        status: conv.status,
        created_at: conv.createdAt,
        updated_at: conv.updatedAt,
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
    console.error("Support list error:", err);
    return Response.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
