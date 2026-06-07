// ============================================
// GNECT DATABASE SCHEMA — Drizzle ORM + SQLite (D1)
// Privacy-first hookup web app — Multi-country
// Migrated from Prisma/Turso to Drizzle/D1
// ============================================

import { sqliteTable, text, integer, real, uniqueIndex, index } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";
import { createId } from "@paralleldrive/cuid2";

// ============================================
// TABLE 1: users
// ============================================
export const users = sqliteTable(
  "users",
  {
    id: text("id").primaryKey().$defaultFn(() => createId()),
    nickname: text("nickname").notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    age: integer("age").notNull(),
    country: text("country").notNull().default("UAE"),
    region: text("region").notNull(),
    bio: text("bio").notNull().default(""),
    height: integer("height"),
    weight: integer("weight"),
    bodyType: text("body_type").notNull().default("Average"),
    role: text("role").notNull().default("Versatile"),
    roleLastChanged: integer("role_last_changed", { mode: "timestamp" }),
    regionLastChanged: integer("region_last_changed", { mode: "timestamp" }),
    availability: text("availability").notNull().default("Not Now"),
    discretionMode: integer("discretion_mode", { mode: "boolean" }).notNull().default(false),
    secretPhrase: text("secret_phrase"),
    notToday: integer("not_today", { mode: "boolean" }).notNull().default(false),
    notTodayExpires: integer("not_today_expires", { mode: "timestamp" }),
    isPremium: integer("is_premium", { mode: "boolean" }).notNull().default(false),
    isPremiumFree: integer("is_premium_free", { mode: "boolean" }).notNull().default(true),
    isEarlyAdopter: integer("is_early_adopter", { mode: "boolean" }).notNull().default(false),
    isAdmin: integer("is_admin", { mode: "boolean" }).notNull().default(false),
    isBanned: integer("is_banned", { mode: "boolean" }).notNull().default(false),
    bannedReason: text("banned_reason"),
    isBannedPosting: integer("is_banned_posting", { mode: "boolean" }).notNull().default(false),
    isOnline: integer("is_online", { mode: "boolean" }).notNull().default(false),
    lastSeen: integer("last_seen", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
    chatsThisWeek: integer("chats_this_week").notNull().default(0),
    chatsWeekReset: integer("chats_week_reset", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
    notTodayCount: integer("not_today_count").notNull().default(0),
    notTodayReset: integer("not_today_reset", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
    street: text("street"),
    cucumberSize: integer("cucumber_size"),
    showCucumber: integer("show_cucumber", { mode: "boolean" }).notNull().default(false),
    statusText: text("status_text"),
    statusGradient: text("status_gradient"),
    statusExpiresAt: integer("status_expires_at", { mode: "timestamp" }),
    statusViews: integer("status_views").notNull().default(0),
    ratingAvg: real("rating_avg").notNull().default(0),
    ratingCount: integer("rating_count").notNull().default(0),
    notificationSettings: text("notification_settings").notNull().default(
      '{"messages":true,"community":false,"profileViews":false,"profileSaves":false,"quietHoursEnabled":false,"quietHoursStart":"23:00","quietHoursEnd":"07:00","discreetNotifStyle":"default","admin_broadcast":true}'
    ),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
    tokenInvalidatedBefore: integer("token_invalidated_before", { mode: "timestamp" }),
  },
  (table) => [
    index("idx_users_nickname").on(table.nickname),
    index("idx_users_country").on(table.country),
    index("idx_users_region").on(table.region),
    index("idx_users_country_region").on(table.country, table.region),
    index("idx_users_role").on(table.role),
    index("idx_users_availability").on(table.availability),
    index("idx_users_is_online").on(table.isOnline),
    index("idx_users_street").on(table.street),
    index("idx_users_not_today").on(table.notToday),
    index("idx_users_is_banned").on(table.isBanned),
    index("idx_users_is_admin").on(table.isAdmin),
    index("idx_users_created_at").on(table.createdAt),
  ]
);

// ============================================
// TABLE 2: profile_photos
// ============================================
export const profilePhotos = sqliteTable(
  "profile_photos",
  {
    id: text("id").primaryKey().$defaultFn(() => createId()),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    catboxUrl: text("catbox_url").notNull(),
    isLocked: integer("is_locked", { mode: "boolean" }).notNull().default(false),
    isFacePic: integer("is_face_pic", { mode: "boolean" }).notNull().default(true),
    uploadOrder: integer("upload_order").notNull().default(1),
    uploadedAt: integer("uploaded_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  },
  (table) => [index("idx_profile_photos_user_id").on(table.userId)]
);

// ============================================
// TABLE 3: into_tags
// ============================================
export const intoTags = sqliteTable(
  "into_tags",
  {
    id: text("id").primaryKey().$defaultFn(() => createId()),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    tag: text("tag").notNull(),
  },
  (table) => [
    uniqueIndex("idx_into_tags_user_id_tag").on(table.userId, table.tag),
    index("idx_into_tags_user_id").on(table.userId),
    index("idx_into_tags_tag").on(table.tag),
  ]
);

// ============================================
// TABLE 4: chats
// ============================================
export const chats = sqliteTable(
  "chats",
  {
    id: text("id").primaryKey().$defaultFn(() => createId()),
    user1Id: text("user1_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    user2Id: text("user2_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    selfDestructHours: integer("self_destruct_hours"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
    lastMessageAt: integer("last_message_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  },
  (table) => [
    uniqueIndex("idx_chats_user1_user2").on(table.user1Id, table.user2Id),
    index("idx_chats_user1_id").on(table.user1Id),
    index("idx_chats_user2_id").on(table.user2Id),
    index("idx_chats_last_message_at").on(table.lastMessageAt),
  ]
);

// ============================================
// TABLE 5: messages
// ============================================
export const messages = sqliteTable(
  "messages",
  {
    id: text("id").primaryKey().$defaultFn(() => createId()),
    chatId: text("chat_id").notNull().references(() => chats.id, { onDelete: "cascade" }),
    senderId: text("sender_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    content: text("content"),
    mediaUrl: text("media_url"),
    mediaType: text("media_type"),
    isViewOnce: integer("is_view_once", { mode: "boolean" }).notNull().default(false),
    viewOnceDuration: integer("view_once_duration"),
    viewed: integer("viewed", { mode: "boolean" }).notNull().default(false),
    viewedAt: integer("viewed_at", { mode: "timestamp" }),
    replyToId: text("reply_to_id"),
    isGhostDeleted: integer("is_ghost_deleted", { mode: "boolean" }).notNull().default(false),
    ghostDeletedBy: text("ghost_deleted_by"),
    isUnsent: integer("is_unsent", { mode: "boolean" }).notNull().default(false),
    delivered: integer("delivered", { mode: "boolean" }).notNull().default(false),
    deliveredAt: integer("delivered_at", { mode: "timestamp" }),
    sentAt: integer("sent_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
    autoDeleteAt: integer("auto_delete_at", { mode: "timestamp" }),
    hardDeleteAt: integer("hard_delete_at", { mode: "timestamp" }),
  },
  (table) => [
    index("idx_messages_chat_id").on(table.chatId),
    index("idx_messages_chat_id_sent_at").on(table.chatId, table.sentAt),
    index("idx_messages_sender_id").on(table.senderId),
    index("idx_messages_auto_delete_at").on(table.autoDeleteAt),
    index("idx_messages_hard_delete_at").on(table.hardDeleteAt),
  ]
);

// ============================================
// TABLE 6: saved_profiles
// ============================================
export const savedProfiles = sqliteTable(
  "saved_profiles",
  {
    id: text("id").primaryKey().$defaultFn(() => createId()),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    savedUserId: text("saved_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  },
  (table) => [
    uniqueIndex("idx_saved_profiles_user_saved").on(table.userId, table.savedUserId),
    index("idx_saved_profiles_user_id").on(table.userId),
    index("idx_saved_profiles_saved_user_id").on(table.savedUserId),
  ]
);

// ============================================
// TABLE 7: reports
// ============================================
export const reports = sqliteTable(
  "reports",
  {
    id: text("id").primaryKey().$defaultFn(() => createId()),
    reporterId: text("reporter_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    reportedUserId: text("reported_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    reason: text("reason").notNull(),
    description: text("description"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  },
  (table) => [
    index("idx_reports_reported_user_id").on(table.reportedUserId),
    index("idx_reports_reporter_id").on(table.reporterId),
  ]
);

// ============================================
// TABLE 8: ip_registrations
// ============================================
export const ipRegistrations = sqliteTable(
  "ip_registrations",
  {
    id: text("id").primaryKey().$defaultFn(() => createId()),
    ipAddress: text("ip_address").notNull(),
    registeredAt: integer("registered_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  },
  (table) => [
    index("idx_ip_registrations_ip").on(table.ipAddress),
    index("idx_ip_registrations_registered_at").on(table.registeredAt),
  ]
);

// ============================================
// TABLE 9: rate_limits
// ============================================
export const rateLimits = sqliteTable(
  "rate_limits",
  {
    id: text("id").primaryKey().$defaultFn(() => createId()),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    actionType: text("action_type").notNull(),
    actionCount: integer("action_count").notNull().default(0),
    hourWindowStart: integer("hour_window_start", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  },
  (table) => [
    uniqueIndex("idx_rate_limits_user_action").on(table.userId, table.actionType),
    index("idx_rate_limits_user_id").on(table.userId),
  ]
);

// ============================================
// TABLE 10: blocks
// ============================================
export const blocks = sqliteTable(
  "blocks",
  {
    id: text("id").primaryKey().$defaultFn(() => createId()),
    blockerId: text("blocker_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    blockedId: text("blocked_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  },
  (table) => [
    uniqueIndex("idx_blocks_blocker_blocked").on(table.blockerId, table.blockedId),
    index("idx_blocks_blocker_id").on(table.blockerId),
    index("idx_blocks_blocked_id").on(table.blockedId),
  ]
);

// ============================================
// TABLE 11: app_settings
// ============================================
export const appSettings = sqliteTable("app_settings", {
  id: text("id").primaryKey().default("app_settings"),
  isPremiumFree: integer("is_premium_free", { mode: "boolean" }).notNull().default(true),
  earlyAdopterCount: integer("early_adopter_count").notNull().default(0),
  maxEarlyAdopters: integer("max_early_adopters").notNull().default(100),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
});

// ============================================
// COMMUNITY (ASK) — Anonymous Reddit-style text-only posts
// ============================================

// TABLE 12: community_posts
export const communityPosts = sqliteTable(
  "community_posts",
  {
    id: text("id").primaryKey().$defaultFn(() => createId()),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    content: text("content").notNull(),
    category: text("category").notNull(),
    country: text("country").notNull().default("UAE"),
    regionTag: text("region_tag"),
    upvotesCount: integer("upvotes_count").notNull().default(0),
    commentsCount: integer("comments_count").notNull().default(0),
    isDeleted: integer("is_deleted", { mode: "boolean" }).notNull().default(false),
    isPinned: integer("is_pinned", { mode: "boolean" }).notNull().default(false),
    autoDeleteAt: integer("auto_delete_at", { mode: "timestamp" }).notNull(),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  },
  (table) => [
    index("idx_community_posts_user_id").on(table.userId),
    index("idx_community_posts_category").on(table.category),
    index("idx_community_posts_country").on(table.country),
    index("idx_community_posts_is_deleted").on(table.isDeleted),
    index("idx_community_posts_created_at").on(table.createdAt),
    index("idx_community_posts_upvotes").on(table.upvotesCount),
    index("idx_community_posts_auto_delete").on(table.autoDeleteAt),
  ]
);

// TABLE 13: post_comments
export const postComments = sqliteTable(
  "post_comments",
  {
    id: text("id").primaryKey().$defaultFn(() => createId()),
    postId: text("post_id").notNull().references(() => communityPosts.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    content: text("content").notNull(),
    isDeleted: integer("is_deleted", { mode: "boolean" }).notNull().default(false),
    autoDeleteAt: integer("auto_delete_at", { mode: "timestamp" }).notNull(),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  },
  (table) => [
    index("idx_post_comments_post_id").on(table.postId),
    index("idx_post_comments_user_id").on(table.userId),
    index("idx_post_comments_created_at").on(table.createdAt),
    index("idx_post_comments_auto_delete").on(table.autoDeleteAt),
  ]
);

// TABLE 14: post_upvotes
export const postUpvotes = sqliteTable(
  "post_upvotes",
  {
    id: text("id").primaryKey().$defaultFn(() => createId()),
    postId: text("post_id").notNull().references(() => communityPosts.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  },
  (table) => [
    uniqueIndex("idx_post_upvotes_post_user").on(table.postId, table.userId),
    index("idx_post_upvotes_post_id").on(table.postId),
    index("idx_post_upvotes_user_id").on(table.userId),
  ]
);

// TABLE 15: post_reports
export const postReports = sqliteTable(
  "post_reports",
  {
    id: text("id").primaryKey().$defaultFn(() => createId()),
    postId: text("post_id").notNull().references(() => communityPosts.id, { onDelete: "cascade" }),
    reporterId: text("reporter_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    reason: text("reason").notNull(),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  },
  (table) => [
    uniqueIndex("idx_post_reports_post_reporter").on(table.postId, table.reporterId),
    index("idx_post_reports_post_id").on(table.postId),
    index("idx_post_reports_reporter_id").on(table.reporterId),
  ]
);

// ============================================
// NOTIFICATIONS + QUICK STATUS
// ============================================

// TABLE 16: push_subscriptions
export const pushSubscriptions = sqliteTable(
  "push_subscriptions",
  {
    id: text("id").primaryKey().$defaultFn(() => createId()),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    endpoint: text("endpoint").notNull(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    deviceInfo: text("device_info"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  },
  (table) => [
    uniqueIndex("idx_push_subs_user_endpoint").on(table.userId, table.endpoint),
    index("idx_push_subs_user_id").on(table.userId),
  ]
);

// TABLE 17: notifications
export const notifications = sqliteTable(
  "notifications",
  {
    id: text("id").primaryKey().$defaultFn(() => createId()),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    data: text("data"),
    isRead: integer("is_read", { mode: "boolean" }).notNull().default(false),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  },
  (table) => [
    index("idx_notifications_user_id").on(table.userId),
    index("idx_notifications_user_unread").on(table.userId, table.isRead),
    index("idx_notifications_is_read").on(table.isRead),
    index("idx_notifications_created_at").on(table.createdAt),
    index("idx_notifications_type").on(table.type),
  ]
);

// TABLE 18: admin_broadcasts
export const adminBroadcasts = sqliteTable(
  "admin_broadcasts",
  {
    id: text("id").primaryKey().$defaultFn(() => createId()),
    adminId: text("admin_id").notNull(),
    title: text("title").notNull(),
    message: text("message").notNull(),
    level: text("level").notNull().default("info"),
    targetCountry: text("target_country"),
    targetRegion: text("target_region"),
    actionLabel: text("action_label"),
    actionUrl: text("action_url"),
    scheduledAt: integer("scheduled_at", { mode: "timestamp" }),
    isSent: integer("is_sent", { mode: "boolean" }).notNull().default(false),
    sentAt: integer("sent_at", { mode: "timestamp" }),
    expiresAt: integer("expires_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  },
  (table) => [
    index("idx_broadcasts_is_sent").on(table.isSent),
    index("idx_broadcasts_scheduled_at").on(table.scheduledAt),
    index("idx_broadcasts_level").on(table.level),
    index("idx_broadcasts_target_country").on(table.targetCountry),
    index("idx_broadcasts_target_region").on(table.targetRegion),
    index("idx_broadcasts_created_at").on(table.createdAt),
  ]
);

// TABLE 19: broadcast_acks
export const broadcastAcks = sqliteTable(
  "broadcast_acks",
  {
    id: text("id").primaryKey().$defaultFn(() => createId()),
    broadcastId: text("broadcast_id").notNull().references(() => adminBroadcasts.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    ackedAt: integer("acked_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  },
  (table) => [
    uniqueIndex("idx_broadcast_acks_broadcast_user").on(table.broadcastId, table.userId),
    index("idx_broadcast_acks_broadcast_id").on(table.broadcastId),
    index("idx_broadcast_acks_user_id").on(table.userId),
  ]
);

// ============================================
// ADMIN PANEL
// ============================================

// TABLE 20: feedback
export const feedback = sqliteTable(
  "feedback",
  {
    id: text("id").primaryKey().$defaultFn(() => createId()),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    content: text("content").notNull(),
    region: text("region").notNull(),
    status: text("status").notNull().default("new"),
    isPinned: integer("is_pinned", { mode: "boolean" }).notNull().default(false),
    adminNotes: text("admin_notes"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  },
  (table) => [
    index("idx_feedback_type").on(table.type),
    index("idx_feedback_region").on(table.region),
    index("idx_feedback_status").on(table.status),
    index("idx_feedback_created_at").on(table.createdAt),
  ]
);

// TABLE 21: error_logs
export const errorLogs = sqliteTable(
  "error_logs",
  {
    id: text("id").primaryKey().$defaultFn(() => createId()),
    errorHash: text("error_hash").notNull().unique(),
    message: text("message").notNull(),
    type: text("type").notNull(),
    stackTrace: text("stack_trace"),
    screen: text("screen"),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
    userAgent: text("user_agent"),
    count: integer("count").notNull().default(1),
    firstSeenAt: integer("first_seen_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
    lastSeenAt: integer("last_seen_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
    isResolved: integer("is_resolved", { mode: "boolean" }).notNull().default(false),
    resolvedBy: text("resolved_by"),
    resolvedAt: integer("resolved_at", { mode: "timestamp" }),
  },
  (table) => [
    index("idx_error_logs_type").on(table.type),
    index("idx_error_logs_is_resolved").on(table.isResolved),
    index("idx_error_logs_last_seen_at").on(table.lastSeenAt),
    index("idx_error_logs_count").on(table.count),
  ]
);

// TABLE 22: admin_action_logs
export const adminActionLogs = sqliteTable(
  "admin_action_logs",
  {
    id: text("id").primaryKey().$defaultFn(() => createId()),
    adminId: text("admin_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    action: text("action").notNull(),
    targetType: text("target_type").notNull(),
    targetId: text("target_id").notNull(),
    details: text("details"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  },
  (table) => [
    index("idx_admin_action_logs_admin_id").on(table.adminId),
    index("idx_admin_action_logs_target_type").on(table.targetType),
    index("idx_admin_action_logs_created_at").on(table.createdAt),
  ]
);

// ============================================
// SUPPORT DM — Direct messaging between users and admin
// ============================================

// TABLE 23: support_conversations
export const supportConversations = sqliteTable(
  "support_conversations",
  {
    id: text("id").primaryKey().$defaultFn(() => createId()),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    subject: text("subject").notNull(),
    status: text("status").notNull().default("open"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  },
  (table) => [
    index("idx_support_convs_user_id").on(table.userId),
    index("idx_support_convs_status").on(table.status),
    index("idx_support_convs_updated_at").on(table.updatedAt),
  ]
);

// TABLE 24: support_messages
export const supportMessages = sqliteTable(
  "support_messages",
  {
    id: text("id").primaryKey().$defaultFn(() => createId()),
    conversationId: text("conversation_id").notNull().references(() => supportConversations.id, {
      onDelete: "cascade",
    }),
    senderId: text("sender_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    isFromAdmin: integer("is_from_admin", { mode: "boolean" }).notNull().default(false),
    content: text("content").notNull(),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  },
  (table) => [
    index("idx_support_msgs_conv_id").on(table.conversationId),
    index("idx_support_msgs_created_at").on(table.createdAt),
  ]
);

// ============================================
// RATING SYSTEM — 5-Star Hotel Style
// ============================================

// TABLE 25: user_ratings
export const userRatings = sqliteTable(
  "user_ratings",
  {
    id: text("id").primaryKey().$defaultFn(() => createId()),
    raterId: text("rater_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    ratedUserId: text("rated_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    stars: integer("stars").notNull(),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  },
  (table) => [
    uniqueIndex("idx_user_ratings_rater_rated").on(table.raterId, table.ratedUserId),
    index("idx_user_ratings_rater_id").on(table.raterId),
    index("idx_user_ratings_rated_user_id").on(table.ratedUserId),
    index("idx_user_ratings_stars").on(table.stars),
  ]
);
