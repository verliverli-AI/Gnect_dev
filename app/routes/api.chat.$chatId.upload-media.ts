// @ts-nocheck
// ============================================
// POST /api/chat/$chatId/upload-media — Upload media to Telegram
// ============================================


import type { Route } from "./+types/api.chat.$chatId.upload-media";
import { createDb } from "~/lib/db";
import { getCurrentUser } from "~/lib/auth.server";
import { getChatById } from "~/lib/data-store.server";
import { uploadPhoto, formatTelegramFileId } from "~/lib/media";
import { MEDIA_LIMITS } from "~/lib/constants";

export async function action({ request, context, params }: Route.ActionArgs) {
  const db = createDb((context as any).cloudflare.env.DB);
  const user = await getCurrentUser(db, request, (context as any).cloudflare.env.JWT_SECRET);
  if (!user) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const chatId = params.chatId;
  const chat = await getChatById(db, chatId);
  if (!chat) return Response.json({ ok: false, error: "Chat not found" }, { status: 404 });

  if (chat.user1Id !== user.id && chat.user2Id !== user.id) {
    return Response.json({ ok: false, error: "Forbidden" }, { status: 403 });
  }

  const formData = await request.formData();
  const file = formData.get("photo") as File | null;
  if (!file) return Response.json({ ok: false, error: "No file provided" });

  // Validate file
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    return Response.json({ ok: false, error: "Only JPEG, PNG, and WebP images allowed" });
  }
  if (file.size > MEDIA_LIMITS.MAX_PHOTO_SIZE_BYTES) {
    return Response.json({ ok: false, error: "Photo must be under 2MB" });
  }

  try {
    const fileId = await uploadPhoto(
      (context as any).cloudflare.env.TELEGRAM_MEDIA_BOT_TOKEN,
      (context as any).cloudflare.env.TELEGRAM_MEDIA_CHANNEL_ID,
      file
    );

    const storedId = formatTelegramFileId(fileId);
    return Response.json({ ok: true, mediaUrl: storedId });
  } catch (err) {
    return Response.json({ ok: false, error: "Upload failed" }, { status: 500 });
  }
}
