// ============================================
// GNECT MEDIA — Telegram Bot API media helper
// Replaces old Catbox + Cloudflare Worker proxy
// Uses Telegram Bot API directly for photo storage
// ============================================

const TELEGRAM_API_BASE = "https://api.telegram.org";

/**
 * Upload a photo to a Telegram channel via Bot API
 * Returns the file_id for storage in the database
 */
export async function uploadPhoto(
  botToken: string,
  chatId: string,
  file: File
): Promise<string> {
  const formData = new FormData();
  formData.append("photo", file);
  formData.append("chat_id", chatId);

  const response = await fetch(`${TELEGRAM_API_BASE}/bot${botToken}/sendPhoto`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Telegram upload failed: ${response.status} — ${errorText}`);
  }

  const data = (await response.json()) as {
    ok: boolean;
    result?: { photo?: { file_id: string }[] };
  };

  if (!data.ok || !data.result?.photo?.[0]?.file_id) {
    throw new Error(`Telegram upload returned no file_id: ${JSON.stringify(data)}`);
  }

  // Return the largest photo size's file_id
  const photos = data.result.photo;
  const largestPhoto = photos[photos.length - 1];
  return largestPhoto.file_id as string;
}

/**
 * Get a direct URL for a Telegram file using the Bot API
 * Returns the URL that can be used to display the photo
 */
export async function getPhotoUrl(
  botToken: string,
  fileId: string
): Promise<string> {
  const response = await fetch(
    `${TELEGRAM_API_BASE}/bot${botToken}/getFile?file_id=${fileId}`
  );

  if (!response.ok) {
    throw new Error(`Telegram getFile failed: ${response.status}`);
  }

  const data = (await response.json()) as {
    ok: boolean;
    result?: { file_path?: string };
  };

  if (!data.ok || !data.result?.file_path) {
    throw new Error(`Telegram getFile returned no file_path: ${JSON.stringify(data)}`);
  }

  return `${TELEGRAM_API_BASE}/file/bot${botToken}/${data.result.file_path}`;
}

/**
 * Construct a media URL from a stored file_id
 * Database stores file_ids with "tg:" prefix for Telegram photos
 * Old Catbox URLs (https://) are returned as-is for backward compatibility
 */
export function getMediaUrl(storedFileId: string | null): string | null {
  if (!storedFileId) return null;

  // Old Catbox URLs — return as-is (backward compatibility)
  if (storedFileId.startsWith("https://")) return storedFileId;

  // Telegram file_id — return the raw file_id
  // Client should use getPhotoUrl() to get the actual URL, or
  // the server constructs the URL at render time
  if (storedFileId.startsWith("tg:")) {
    const fileId = storedFileId.slice(3); // Remove "tg:" prefix
    return fileId;
  }

  // Unknown format — return as-is
  return storedFileId;
}

/**
 * Format a file_id for database storage with "tg:" prefix
 */
export function formatTelegramFileId(fileId: string): string {
  return `tg:${fileId}`;
}
