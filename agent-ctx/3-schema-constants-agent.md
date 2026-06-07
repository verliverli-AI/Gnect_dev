# Task 3 - Schema & Constants Agent

## Task: Build Drizzle ORM schema and constants for GNECT migration from Prisma/Turso to Drizzle/D1

## Work Done:

### 1. Created `drizzle.config.ts` at project root
- Configured with `drizzle-kit` for SQLite dialect
- Schema path: `./app/lib/db/schema.ts`
- Migration output: `./drizzle/migrations`

### 2. Created `app/lib/db/schema.ts` — Full Drizzle Schema (25 tables)
All 25 Prisma models translated to Drizzle ORM SQLite tables:
1. `users` — 44 columns, 13 indexes (including unique on nickname), default country changed to "UAE"
2. `profile_photos` — 7 columns, 1 index, FK to users (cascade)
3. `into_tags` — 3 columns, composite uniqueIndex (user_id + tag), 3 indexes
4. `chats` — 6 columns, uniqueIndex (user1_id + user2_id), 4 indexes
5. `messages` — 19 columns, 5 indexes, FKs to chats and users (cascade)
6. `saved_profiles` — 4 columns, uniqueIndex (user_id + saved_user_id), 3 indexes
7. `reports` — 6 columns, 2 indexes, FKs to users (cascade)
8. `ip_registrations` — 3 columns, 2 indexes
9. `rate_limits` — 5 columns, uniqueIndex (user_id + action_type), 2 indexes
10. `blocks` — 4 columns, uniqueIndex (blocker_id + blocked_id), 3 indexes
11. `app_settings` — 5 columns, default id "app_settings"
12. `community_posts` — 12 columns, 7 indexes, default country "UAE"
13. `post_comments` — 7 columns, 4 indexes
14. `post_upvotes` — 4 columns, uniqueIndex (post_id + user_id), 3 indexes
15. `post_reports` — 5 columns, uniqueIndex (post_id + reporter_id), 3 indexes
16. `push_subscriptions` — 7 columns, uniqueIndex (user_id + endpoint), 2 indexes
17. `notifications` — 8 columns, 5 indexes
18. `admin_broadcasts` — 14 columns, 6 indexes
19. `broadcast_acks` — 4 columns, uniqueIndex (broadcast_id + user_id), 3 indexes
20. `feedback` — 9 columns, 4 indexes
21. `error_logs` — 14 columns, unique on error_hash, 5 indexes, FK to users (set null)
22. `admin_action_logs` — 7 columns, 3 indexes
23. `support_conversations` — 6 columns, 3 indexes
24. `support_messages` — 6 columns, 2 indexes
25. `user_ratings` — 6 columns, uniqueIndex (rater_id + rated_user_id), 4 indexes

**Key decisions:**
- IDs: `text("id").primaryKey().$defaultFn(() => createId())` using cuid2
- Timestamps: `integer("created_at", { mode: "timestamp" }).notNull().default(sql\`(unixepoch())\`)`
- Foreign keys: All use `references(() => tableName.id, { onDelete: "cascade" })` (error_logs uses "set null")
- Booleans: `integer("field", { mode: "boolean" })` — stored as 0/1 in SQLite
- Default country changed from "Tanzania" to "UAE" for Gulf region launch

### 3. Created `app/lib/db/index.ts` — Database connection helper
- `createDb(d1)` function wraps D1Database with Drizzle + schema
- Exports `Database` type for use across the app
- Re-exports `schema` for convenience

### 4. Created `app/lib/constants.ts` — Updated for Gulf Region
**Countries replaced with Gulf region:**
- UAE 🇦🇪: 7 regions (Abu Dhabi, Dubai, Sharjah, Ajman, Umm Al-Quwain, Ras Al-Khaimah, Fujairah)
- Saudi Arabia 🇸🇦: 13 regions (Riyadh, Makkah, Medina, Eastern Province, Al-Qassim, Hail, Tabuk, Al-Jawf, Northern Borders, Jazan, Asir, Al-Bahah, Najran)
- Qatar 🇶🇦: 8 regions (Ad Dawhah/Doha, Al Daayen, Al Khor, Al Wakrah, Al Rayyan, Al Shamal, Umm Salal, Shahaniya)

**Kept from old constants:**
- ROLES, BODY_TYPES, INTO_TAGS, AVAILABILITY_STATUSES
- REPORT_REASONS, QUICK_REPLIES, SAFE_PAGES
- MEDIA_LIMITS, RATE_LIMITS, NICKNAME_RULES
- STATUS_PRESETS, STATUS_DURATIONS
- LINK_PATTERN, containsLink()
- NOTIFICATION_TYPES, BROADCAST_LEVELS
- DEFAULT_NOTIFICATION_SETTINGS
- Helper functions (getRegionsForCountry, getCountryFlag, isValidCountry, isValidRegionForCountry)

**Removed from old constants:**
- Old COUNTRIES (Tanzania, Kenya, Poland, South Korea, Greece, Italy, Singapore, Philippines)
- CATBOX_API (no longer needed)
- MEDIA_WORKER proxy config (no longer needed)
- SUPPORT_CHANNELS (will be updated later)

### 5. Created `app/lib/utils.ts` — Utility functions
- `cn()` function using clsx + tailwind-merge for className composition

### 6. Created `app/lib/media.ts` — Telegram Bot API media helper
- `uploadPhoto(botToken, chatId, file)` — uploads photo to Telegram channel, returns file_id
- `getPhotoUrl(botToken, fileId)` — gets direct URL from Telegram Bot API
- `getMediaUrl(storedFileId)` — constructs URL from stored file_id (handles "tg:" prefix, old Catbox URLs)
- `formatTelegramFileId(fileId)` — formats file_id for DB storage with "tg:" prefix
- Proper TypeScript types for Telegram API responses

### 7. Generated Drizzle migration
- Ran `npx drizzle-kit generate` successfully
- Created `drizzle/migrations/0000_familiar_bug.sql` (21KB SQL file)
- All 25 tables, all indexes, all foreign keys, all unique constraints generated correctly

### 8. TypeScript compilation verified
- Zero TypeScript errors in `app/lib/` directory
- Only pre-existing error in `app/root.tsx` line 75 (isRouteErrorResponse used without calling it)
- Dev server running on port 3000, HTTP 200

## File Map (New Files Created):
```
drizzle.config.ts                        — Drizzle Kit configuration
app/lib/db/schema.ts                     — Full Drizzle ORM schema (25 tables)
app/lib/db/index.ts                      — D1 database connection helper
app/lib/constants.ts                     — Gulf region constants
app/lib/utils.ts                         — cn() utility function
app/lib/media.ts                         — Telegram Bot API media helper
drizzle/migrations/0000_familiar_bug.sql — Generated SQL migration
drizzle/migrations/meta/                 — Migration metadata
```
