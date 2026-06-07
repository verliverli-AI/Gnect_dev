interface CloudflareEnv {
  DB: D1Database;
  JWT_SECRET: string;
  ADMIN_NICKNAME: string;
  ADMIN_PASSWORD: string;
  TELEGRAM_MEDIA_CHANNEL_ID: string;
  TELEGRAM_MEDIA_BOT_TOKEN: string;
  TELEGRAM_MINIAPP_BOT_TOKEN: string;
}

export type { CloudflareEnv };
