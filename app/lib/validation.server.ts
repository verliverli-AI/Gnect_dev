// ============================================
// GNECT VALIDATION — Server-side (Zod + custom)
// Input validation + bot prevention
// Ported to work with Cloudflare Workers
// ============================================

import { z } from "zod";
import {
  NICKNAME_RULES,
  RATE_LIMITS,
  ROLES,
  BODY_TYPES,
  INTO_TAGS,
  AVAILABILITY_STATUSES,
} from "./constants";

// ---- Zod Schemas ----

export const loginSchema = z.object({
  nickname: z.string().min(1, "Nickname required"),
  password: z.string().min(1, "Password required"),
});

export const registerSchema = z
  .object({
    nickname: z
      .string()
      .min(NICKNAME_RULES.MIN_LENGTH, `Min ${NICKNAME_RULES.MIN_LENGTH} characters`)
      .max(NICKNAME_RULES.MAX_LENGTH, `Max ${NICKNAME_RULES.MAX_LENGTH} characters`)
      .regex(NICKNAME_RULES.PATTERN, "Only letters, numbers, and underscores"),
    password: z.string().min(6, "Password must be at least 6 characters"),
    confirmPassword: z.string(),
    age: z.number().int().min(18, "You must be at least 18").max(120, "Please enter a valid age"),
    country: z.string().min(1, "Country required"),
    region: z.string().min(1, "Region required"),
    role: z.enum(ROLES as unknown as [string, ...string[]]),
    website: z.string().optional(), // honeypot field
    formStartedAt: z.string().optional(), // timing honeypot
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });

export const updateProfileSchema = z.object({
  bio: z.string().max(300).optional(),
  height: z.number().int().min(100).max(250).optional(),
  weight: z.number().int().min(30).max(300).optional(),
  body_type: z.enum(BODY_TYPES as unknown as [string, ...string[]]).optional(),
  availability: z.enum(AVAILABILITY_STATUSES as unknown as [string, ...string[]]).optional(),
  discretion_mode: z.boolean().optional(),
  street: z.string().max(30).optional(),
  cucumber_size: z.number().int().min(1).max(15).optional(),
  show_cucumber: z.boolean().optional(),
  secret_phrase: z.string().max(50).optional(),
});

export const updateRoleSchema = z.object({
  role: z.enum(ROLES as unknown as [string, ...string[]]),
});

export const updateTagsSchema = z.object({
  tags: z
    .array(z.enum(INTO_TAGS as unknown as [string, ...string[]]))
    .max(5, "Maximum 5 tags allowed"),
});

export const createChatSchema = z.object({
  userId: z.string().min(1),
});

export const sendMessageSchema = z.object({
  content: z.string().max(2000).optional(),
  mediaType: z.enum(["photo", "view_once_photo"]).optional(),
  mediaUrl: z.string().optional(),
  replyToId: z.string().optional(),
  viewOnceDuration: z.number().int().min(5).max(10).optional(),
});

export const markReadSchema = z.object({
  messageIds: z.array(z.string()).min(1),
});

export const blockSchema = z.object({
  userId: z.string().min(1),
});

export const reportSchema = z.object({
  userId: z.string().min(1),
  reason: z.enum(["Fake", "Spam", "Underage", "Harassment"]),
  description: z.string().max(500).optional(),
});

export const ratingSchema = z.object({
  userId: z.string().min(1),
  stars: z.number().int().min(1).max(5),
});

export const selfDestructSchema = z.object({
  hours: z.number().int().min(1).max(72).nullable(),
});

export const updateStatusSchema = z.object({
  status_text: z.string().max(100).nullable(),
  duration: z.enum(["1h", "3h", "tonight", "12h", "24h"]),
});

export const notTodaySchema = z.object({
  activate: z.boolean(),
});

// ---- Plain validation functions (for non-Zod usage) ----

export function validateNickname(
  nickname: string
): { valid: boolean; error?: string } {
  if (nickname.length < NICKNAME_RULES.MIN_LENGTH) {
    return { valid: false, error: `Min ${NICKNAME_RULES.MIN_LENGTH} characters` };
  }
  if (nickname.length > NICKNAME_RULES.MAX_LENGTH) {
    return { valid: false, error: `Max ${NICKNAME_RULES.MAX_LENGTH} characters` };
  }
  if (!NICKNAME_RULES.PATTERN.test(nickname)) {
    return { valid: false, error: "Only letters, numbers, and underscores" };
  }
  if (isBotNickname(nickname)) {
    return { valid: false, error: "Nickname pattern not allowed" };
  }
  return { valid: true };
}

export function validatePassword(
  password: string
): { valid: boolean; error?: string } {
  if (password.length < 6) {
    return { valid: false, error: "Password must be at least 6 characters" };
  }
  return { valid: true };
}

export function validateAge(age: number): { valid: boolean; error?: string } {
  if (!Number.isInteger(age) || age < 18) {
    return { valid: false, error: "You must be at least 18 years old" };
  }
  if (age > 120) {
    return { valid: false, error: "Please enter a valid age" };
  }
  return { valid: true };
}

// Enhanced bot pattern detection
export function isBotNickname(nickname: string): boolean {
  const lower = nickname.toLowerCase();
  // All same characters
  if (new Set(lower).size === 1) return true;
  // All digits
  if (/^\d+$/.test(lower)) return true;
  // 3+ sequential chars
  let sequential = 0;
  for (let i = 1; i < lower.length; i++) {
    if (lower.charCodeAt(i) - lower.charCodeAt(i - 1) === 1) {
      sequential++;
      if (sequential >= 3) return true;
    } else {
      sequential = 0;
    }
  }
  // Repeated short segments
  if (nickname.length >= 6) {
    const half = nickname.slice(0, Math.floor(nickname.length / 2));
    if (half + half === nickname) return true;
  }
  return false;
}

// Honeypot check — if hidden field has a value, it's a bot
export function isHoneypotTriggered(honeypotValue: string | undefined): boolean {
  return !!honeypotValue && honeypotValue.length > 0;
}

// Timing check — reject if form submitted too fast
export function isTimingTooFast(startTime: number): boolean {
  return Date.now() - startTime < RATE_LIMITS.MIN_REGISTER_TIME_MS;
}
