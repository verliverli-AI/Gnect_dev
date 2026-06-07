// ============================================
// GNECT DATA STORE — Server-side query helpers
// Clean Drizzle ORM query functions for D1
// ============================================

import { eq, and, or, lt, gt, gte, desc, asc, sql, ne, like, inArray, notInArray } from "drizzle-orm";
import type { Database } from "./db";
import * as s from "./db/schema";

// ---- User Queries ----

export async function getUserById(db: Database, userId: string) {
  return db.select().from(s.users).where(eq(s.users.id, userId)).get();
}

export async function getUserByNickname(db: Database, nickname: string) {
  return db.select().from(s.users).where(eq(s.users.nickname, nickname)).get();
}

export async function updateUserOnline(db: Database, userId: string, isOnline: boolean) {
  await db
    .update(s.users)
    .set({ isOnline, lastSeen: new Date() })
    .where(eq(s.users.id, userId));
}

export async function updateUser(db: Database, userId: string, data: Partial<typeof s.users.$inferInsert>) {
  await db.update(s.users).set(data).where(eq(s.users.id, userId));
}

// ---- Chat Queries ----

export async function getChatById(db: Database, chatId: string) {
  return db.select().from(s.chats).where(eq(s.chats.id, chatId)).get();
}

export async function getChatBetweenUsers(db: Database, userId1: string, userId2: string) {
  // Check both orderings
  return db
    .select()
    .from(s.chats)
    .where(
      or(
        and(eq(s.chats.user1Id, userId1), eq(s.chats.user2Id, userId2)),
        and(eq(s.chats.user1Id, userId2), eq(s.chats.user2Id, userId1))
      )
    )
    .get();
}

export async function getUserChats(db: Database, userId: string, limit = 50) {
  return db
    .select()
    .from(s.chats)
    .where(or(eq(s.chats.user1Id, userId), eq(s.chats.user2Id, userId)))
    .orderBy(desc(s.chats.lastMessageAt))
    .limit(limit);
}

export async function createChat(db: Database, user1Id: string, user2Id: string) {
  const [chat] = await db
    .insert(s.chats)
    .values({ user1Id, user2Id })
    .returning();
  return chat;
}

export async function deleteChat(db: Database, chatId: string) {
  await db.delete(s.chats).where(eq(s.chats.id, chatId));
}

// ---- Message Queries ----

export async function getMessages(
  db: Database,
  chatId: string,
  limit = 50,
  cursor?: string
) {
  let query = db
    .select()
    .from(s.messages)
    .where(eq(s.messages.chatId, chatId))
    .orderBy(desc(s.messages.sentAt))
    .limit(limit);

  if (cursor) {
    // Get messages older than the cursor
    const cursorMsg = await db
      .select({ sentAt: s.messages.sentAt })
      .from(s.messages)
      .where(eq(s.messages.id, cursor))
      .get();

    if (cursorMsg) {
      return db
        .select()
        .from(s.messages)
        .where(
          and(
            eq(s.messages.chatId, chatId),
            lt(s.messages.sentAt, cursorMsg.sentAt)
          )
        )
        .orderBy(desc(s.messages.sentAt))
        .limit(limit);
    }
  }

  return query;
}

export async function createMessage(
  db: Database,
  data: {
    chatId: string;
    senderId: string;
    content?: string | null;
    mediaUrl?: string | null;
    mediaType?: string | null;
    isViewOnce?: boolean;
    viewOnceDuration?: number | null;
    replyToId?: string | null;
    autoDeleteAt?: Date | null;
  }
) {
  const [msg] = await db.insert(s.messages).values(data).returning();
  // Update chat's lastMessageAt
  await db
    .update(s.chats)
    .set({ lastMessageAt: new Date() })
    .where(eq(s.chats.id, data.chatId));
  return msg;
}

export async function markMessagesRead(db: Database, messageIds: string[]) {
  if (messageIds.length === 0) return;
  await db
    .update(s.messages)
    .set({ viewed: true })
    .where(inArray(s.messages.id, messageIds));
}

export async function markMessagesDelivered(db: Database, messageIds: string[]) {
  if (messageIds.length === 0) return;
  await db
    .update(s.messages)
    .set({ delivered: true, deliveredAt: new Date() })
    .where(inArray(s.messages.id, messageIds));
}

export async function unsendMessage(db: Database, messageId: string) {
  await db
    .update(s.messages)
    .set({ isUnsent: true, content: "Message was unsent", mediaUrl: null, mediaType: null })
    .where(eq(s.messages.id, messageId));
}

export async function ghostDeleteMessage(db: Database, messageId: string, deletedBy: string) {
  await db
    .update(s.messages)
    .set({ isGhostDeleted: true, ghostDeletedBy: deletedBy })
    .where(eq(s.messages.id, messageId));
}

export async function markViewOnce(db: Database, messageId: string) {
  await db
    .update(s.messages)
    .set({ viewed: true, viewedAt: new Date() })
    .where(eq(s.messages.id, messageId));
}

export async function deleteViewOnceMedia(db: Database, messageId: string) {
  await db
    .update(s.messages)
    .set({ mediaUrl: null, content: "🔏 Photo was viewed and deleted", isUnsent: true })
    .where(eq(s.messages.id, messageId));
}

export async function getUnreadCount(db: Database, userId: string) {
  // Get all chats for user
  const userChats = await db
    .select({ id: s.chats.id })
    .from(s.chats)
    .where(or(eq(s.chats.user1Id, userId), eq(s.chats.user2Id, userId)));

  if (userChats.length === 0) return 0;

  const chatIds = userChats.map((c) => c.id);

  // Count unread messages where user is NOT the sender and not viewed
  const result = await db
    .select({ count: sql<number>`count(*)` })
    .from(s.messages)
    .where(
      and(
        inArray(s.messages.chatId, chatIds),
        ne(s.messages.senderId, userId),
        eq(s.messages.viewed, false),
        eq(s.messages.isUnsent, false)
      )
    )
    .get();

  return result?.count ?? 0;
}

// ---- Profile Photo Queries ----

export async function getUserPhotos(db: Database, userId: string) {
  return db
    .select()
    .from(s.profilePhotos)
    .where(eq(s.profilePhotos.userId, userId))
    .orderBy(asc(s.profilePhotos.uploadOrder));
}

export async function addPhoto(
  db: Database,
  userId: string,
  catboxUrl: string,
  isLocked = false,
  isFacePic = true,
  uploadOrder = 1
) {
  const [photo] = await db
    .insert(s.profilePhotos)
    .values({ userId, catboxUrl, isLocked, isFacePic, uploadOrder })
    .returning();
  return photo;
}

export async function deletePhoto(db: Database, photoId: string) {
  await db.delete(s.profilePhotos).where(eq(s.profilePhotos.id, photoId));
}

// ---- Tag Queries ----

export async function getUserTags(db: Database, userId: string) {
  return db
    .select({ tag: s.intoTags.tag })
    .from(s.intoTags)
    .where(eq(s.intoTags.userId, userId));
}

export async function updateUserTags(db: Database, userId: string, tags: string[]) {
  // Delete existing tags
  await db.delete(s.intoTags).where(eq(s.intoTags.userId, userId));
  // Insert new tags
  if (tags.length > 0) {
    await db.insert(s.intoTags).values(
      tags.map((tag) => ({ userId, tag }))
    );
  }
}

// ---- Block Queries ----

export async function isBlocked(db: Database, blockerId: string, blockedId: string) {
  return db
    .select()
    .from(s.blocks)
    .where(and(eq(s.blocks.blockerId, blockerId), eq(s.blocks.blockedId, blockedId)))
    .get();
}

export async function isBlockedByEither(db: Database, userId1: string, userId2: string) {
  const b1 = await isBlocked(db, userId1, userId2);
  const b2 = await isBlocked(db, userId2, userId1);
  return !!(b1 || b2);
}

export async function blockUser(db: Database, blockerId: string, blockedId: string) {
  await db.insert(s.blocks).values({ blockerId, blockedId });
}

export async function unblockUser(db: Database, blockerId: string, blockedId: string) {
  await db
    .delete(s.blocks)
    .where(and(eq(s.blocks.blockerId, blockerId), eq(s.blocks.blockedId, blockedId)));
}

export async function getBlockedUserIds(db: Database, userId: string) {
  const blocked = await db
    .select({ blockedId: s.blocks.blockedId })
    .from(s.blocks)
    .where(eq(s.blocks.blockerId, userId));
  return blocked.map((b) => b.blockedId);
}

// ---- Report Queries ----

export async function createReport(
  db: Database,
  reporterId: string,
  reportedUserId: string,
  reason: string,
  description?: string
) {
  await db.insert(s.reports).values({ reporterId, reportedUserId, reason, description });
}

export async function getReportCount(db: Database, userId: string) {
  const result = await db
    .select({ count: sql<number>`count(*)` })
    .from(s.reports)
    .where(eq(s.reports.reportedUserId, userId))
    .get();
  return result?.count ?? 0;
}

// ---- Saved Profile Queries ----

export async function isProfileSaved(db: Database, userId: string, savedUserId: string) {
  return db
    .select()
    .from(s.savedProfiles)
    .where(and(eq(s.savedProfiles.userId, userId), eq(s.savedProfiles.savedUserId, savedUserId)))
    .get();
}

export async function saveProfile(db: Database, userId: string, savedUserId: string) {
  await db.insert(s.savedProfiles).values({ userId, savedUserId });
}

export async function unsaveProfile(db: Database, userId: string, savedUserId: string) {
  await db
    .delete(s.savedProfiles)
    .where(and(eq(s.savedProfiles.userId, userId), eq(s.savedProfiles.savedUserId, savedUserId)));
}

// ---- Rating Queries ----

export async function rateUser(db: Database, raterId: string, ratedUserId: string, stars: number) {
  // Upsert: if rating exists, update it
  const existing = await db
    .select()
    .from(s.userRatings)
    .where(and(eq(s.userRatings.raterId, raterId), eq(s.userRatings.ratedUserId, ratedUserId)))
    .get();

  if (existing) {
    await db
      .update(s.userRatings)
      .set({ stars, updatedAt: new Date() })
      .where(eq(s.userRatings.id, existing.id));
  } else {
    await db.insert(s.userRatings).values({ raterId, ratedUserId, stars });
  }

  // Recalculate average
  await recalculateRating(db, ratedUserId);
}

export async function recalculateRating(db: Database, userId: string) {
  const result = await db
    .select({
      avg: sql<number>`COALESCE(AVG(${s.userRatings.stars}), 0)`,
      count: sql<number>`COUNT(*)`,
    })
    .from(s.userRatings)
    .where(eq(s.userRatings.ratedUserId, userId))
    .get();

  if (result) {
    await db
      .update(s.users)
      .set({ ratingAvg: result.avg, ratingCount: result.count })
      .where(eq(s.users.id, userId));
  }
}

export async function getUserRating(db: Database, raterId: string, ratedUserId: string) {
  const result = await db
    .select({ stars: s.userRatings.stars })
    .from(s.userRatings)
    .where(and(eq(s.userRatings.raterId, raterId), eq(s.userRatings.ratedUserId, ratedUserId)))
    .get();
  return result?.stars ?? null;
}

// ---- Discover Queries ----

export async function getNearbyUsers(
  db: Database,
  userId: string,
  country: string,
  region: string,
  limit = 20,
  filters?: {
    role?: string;
    availability?: string;
    bodyType?: string;
    street?: string;
    tag?: string;
    ageMin?: number;
    ageMax?: number;
    onlineOnly?: boolean;
    sort?: string;
  }
) {
  // Get blocked user IDs to exclude
  const blockedIds = await getBlockedUserIds(db, userId);
  const blockConditions = blockedIds.length > 0
    ? notInArray(s.users.id, blockedIds)
    : undefined;

  // Build conditions
  const conditions = [
    eq(s.users.country, country),
    eq(s.users.region, region),
    ne(s.users.id, userId),
    eq(s.users.isBanned, false),
    eq(s.users.notToday, false),
    blockConditions,
  ].filter(Boolean);

  if (filters?.role) conditions.push(eq(s.users.role, filters.role));
  if (filters?.availability) conditions.push(eq(s.users.availability, filters.availability));
  if (filters?.bodyType) conditions.push(eq(s.users.bodyType, filters.bodyType));
  if (filters?.onlineOnly) conditions.push(eq(s.users.isOnline, true));
  if (filters?.ageMin) conditions.push(gte(s.users.age, filters.ageMin));
  if (filters?.ageMax) conditions.push(lte(s.users.age, filters.ageMax));

  // Sort
  let orderBy;
  switch (filters?.sort) {
    case "available_now":
      orderBy = [desc(s.users.availability), desc(s.users.isOnline), desc(s.users.lastSeen)];
      break;
    case "online":
      orderBy = [desc(s.users.isOnline), desc(s.users.lastSeen)];
      break;
    case "newest":
      orderBy = [desc(s.users.createdAt)];
      break;
    default:
      orderBy = [desc(s.users.isOnline), desc(s.users.lastSeen)];
  }

  return db
    .select()
    .from(s.users)
    .where(and(...conditions))
    .orderBy(...orderBy)
    .limit(limit);
}

export async function getAllUsers(
  db: Database,
  userId: string,
  limit = 20,
  search?: string,
  availability?: string
) {
  const blockedIds = await getBlockedUserIds(db, userId);
  const blockConditions = blockedIds.length > 0
    ? notInArray(s.users.id, blockedIds)
    : undefined;

  const conditions = [
    ne(s.users.id, userId),
    eq(s.users.isBanned, false),
    eq(s.users.notToday, false),
    blockConditions,
  ].filter(Boolean);

  if (search) {
    conditions.push(like(s.users.nickname, `${search}%`));
  }
  if (availability) {
    conditions.push(eq(s.users.availability, availability));
  }

  return db
    .select()
    .from(s.users)
    .where(and(...conditions))
    .orderBy(desc(s.users.isOnline), desc(s.users.lastSeen))
    .limit(limit);
}

// ---- Other User Profile (for discover/chat) ----

export async function getOtherUserProfile(db: Database, currentUserId: string, targetUserId: string) {
  const user = await getUserById(db, targetUserId);
  if (!user || user.isBanned) return null;

  const photos = await getUserPhotos(db, targetUserId);
  const tags = await getUserTags(db, targetUserId);
  const isSaved = !!(await isProfileSaved(db, currentUserId, targetUserId));
  const myRating = await getUserRating(db, currentUserId, targetUserId);

  return {
    id: user.id,
    nickname: user.nickname,
    age: user.age,
    country: user.country,
    region: user.region,
    bio: user.bio,
    height: user.height,
    weight: user.weight,
    bodyType: user.bodyType,
    role: user.role,
    availability: user.availability,
    isOnline: user.isOnline,
    lastSeen: user.lastSeen,
    street: user.street,
    cucumberSize: user.showCucumber ? user.cucumberSize : null,
    discretionMode: user.discretionMode,
    statusText: user.statusText,
    statusGradient: user.statusGradient,
    statusExpiresAt: user.statusExpiresAt,
    ratingAvg: user.ratingAvg,
    ratingCount: user.ratingCount,
    isPremium: user.isPremium || user.isPremiumFree,
    createdAt: user.createdAt,
    photos: photos.map((p) => ({
      id: p.id,
      catboxUrl: p.catboxUrl,
      isFacePic: p.isFacePic,
      isLocked: p.isLocked,
    })),
    tags: tags.map((t) => t.tag),
    isSaved,
    myRating,
  };
}

// ---- Unlock Private Photo ----

export async function unlockPrivatePhoto(db: Database, photoId: string) {
  await db
    .update(s.profilePhotos)
    .set({ isLocked: false })
    .where(eq(s.profilePhotos.id, photoId));
}

// ---- Notification Queries ----

export async function createNotification(
  db: Database,
  userId: string,
  type: string,
  title: string,
  body: string,
  data?: Record<string, unknown>
) {
  await db.insert(s.notifications).values({
    userId,
    type,
    title,
    body,
    data: data ? JSON.stringify(data) : null,
  });
}

export async function getUnreadNotificationCount(db: Database, userId: string) {
  const result = await db
    .select({ count: sql<number>`count(*)` })
    .from(s.notifications)
    .where(and(eq(s.notifications.userId, userId), eq(s.notifications.isRead, false)))
    .get();
  return result?.count ?? 0;
}

// ---- Status Queries ----

export async function updateStatus(
  db: Database,
  userId: string,
  statusText: string | null,
  duration: string,
  gradient?: string
) {
  let expiresAt: Date | null = null;

  const now = new Date();
  switch (duration) {
    case "1h":
      expiresAt = new Date(now.getTime() + 60 * 60 * 1000);
      break;
    case "3h":
      expiresAt = new Date(now.getTime() + 3 * 60 * 60 * 1000);
      break;
    case "tonight":
      // Until midnight local time
      const midnight = new Date(now);
      midnight.setHours(23, 59, 59, 999);
      expiresAt = midnight;
      break;
    case "12h":
      expiresAt = new Date(now.getTime() + 12 * 60 * 60 * 1000);
      break;
    case "24h":
    default:
      expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);
      break;
  }

  await db
    .update(s.users)
    .set({
      statusText,
      statusGradient: gradient || null,
      statusExpiresAt: expiresAt,
      statusViews: 0,
    })
    .where(eq(s.users.id, userId));
}

// ---- Not Today ----

export async function toggleNotToday(db: Database, userId: string, activate: boolean) {
  const expiresAt = activate ? new Date(Date.now() + 24 * 60 * 60 * 1000) : null;
  await db
    .update(s.users)
    .set({ notToday: activate, notTodayExpires: expiresAt })
    .where(eq(s.users.id, userId));
}

// ---- Self Destruct Chat ----

export async function setSelfDestruct(db: Database, chatId: string, hours: number | null) {
  await db
    .update(s.chats)
    .set({ selfDestructHours: hours })
    .where(eq(s.chats.id, chatId));
}

// Helper to import lte
import { lte } from "drizzle-orm";
