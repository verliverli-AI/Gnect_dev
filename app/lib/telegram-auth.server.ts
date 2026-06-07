// ============================================
// GNECT TELEGRAM AUTH — Server-side
// Verify Telegram Mini App initData
// Allows TMA users to auto-login without password
// ============================================

export interface TelegramUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  language_code?: string;
  is_premium?: boolean;
  photo_url?: string;
}

/**
 * Verify Telegram Mini App initData.
 * Validates the HMAC-SHA256 hash using the bot token.
 * Returns parsed user data if valid, null if invalid.
 *
 * How it works:
 * 1. Parse initData search params
 * 2. Sort params alphabetically (except "hash")
 * 3. Build check string: "key=value\nkey=value\n..."
 * 4. Compute HMAC-SHA256(check_string, SHA256(bot_token))
 * 5. Compare with provided hash
 */
export async function verifyTelegramInitData(
  initData: string,
  botToken: string
): Promise<TelegramUser | null> {
  try {
    if (!initData || !botToken) return null;

    const params = new URLSearchParams(initData);
    const hash = params.get("hash");
    if (!hash) return null;

    // Remove hash from params before building check string
    params.delete("hash");

    // Sort remaining params alphabetically by key
    const sortedPairs: string[] = [];
    const keys = Array.from(params.keys()).sort();
    for (const key of keys) {
      sortedPairs.push(`${key}=${params.get(key)}`);
    }
    const checkString = sortedPairs.join("\n");

    // Compute HMAC-SHA256
    // Key = SHA256(bot_token)
    // Message = checkString
    const encoder = new TextEncoder();
    const secretKey = await crypto.subtle.digest(
      "SHA-256",
      encoder.encode(botToken)
    );

    const hmacKey = await crypto.subtle.importKey(
      "raw",
      secretKey,
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );

    const signature = await crypto.subtle.sign(
      "HMAC",
      hmacKey,
      encoder.encode(checkString)
    );

    // Convert to hex string
    const computedHash = Array.from(new Uint8Array(signature))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");

    // Compare hashes (case-insensitive)
    if (computedHash !== hash.toLowerCase()) return null;

    // Parse user data from the "user" param
    const userJson = params.get("user");
    if (!userJson) return null;

    const user: TelegramUser = JSON.parse(userJson);
    return user;
  } catch {
    return null;
  }
}
