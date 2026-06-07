// @ts-nocheck
// ============================================
// POST /api/profile/upload-photo — Upload photo to Telegram
// ============================================


import type { Route } from "./+types/api.profile.upload-photo";
import { createDb } from "~/lib/db";
import { getCurrentUser } from "~/lib/auth.server";
import { addPhoto, getUserPhotos } from "~/lib/data-store.server";
import { uploadPhoto, formatTelegramFileId } from "~/lib/media";
import { MEDIA_LIMITS } from "~/lib/constants";

export async function action({ request, context }: Route.ActionArgs) {
  const db = createDb((context as any).cloudflare.env.DB);
  const user = await getCurrentUser(db, request, (context as any).cloudflare.env.JWT_SECRET);
  if (!user) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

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

  // Check photo limit
  const existingPhotos = await getUserPhotos(db, user.id);
  const maxPhotos = user.isPremium || user.isPremiumFree
    ? MEDIA_LIMITS.MAX_PREMIUM_PROFILE_PHOTOS
    : MEDIA_LIMITS.MAX_FREE_PROFILE_PHOTOS;
  if (existingPhotos.length >= maxPhotos) {
    return Response.json({ ok: false, error: `Photo limit reached (${maxPhotos} photos max)` });
  }

  try {
    const fileId = await uploadPhoto(
      (context as any).cloudflare.env.TELEGRAM_MEDIA_BOT_TOKEN,
      (context as any).cloudflare.env.TELEGRAM_MEDIA_CHANNEL_ID,
      file
    );

    const storedId = formatTelegramFileId(fileId);
    const isLocked = formData.get("isLocked") === "true";
    const isFacePic = formData.get("isFacePic") !== "false";
    const uploadOrder = existingPhotos.length + 1;

    const photo = await addPhoto(db, user.id, storedId, isLocked, isFacePic, uploadOrder);
    return Response.json({ ok: true, data: photo });
  } catch (err) {
    return Response.json({ ok: false, error: "Upload failed" }, { status: 500 });
  }
}
