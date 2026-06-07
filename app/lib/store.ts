// ============================================
// GNECT AUTH STORE (Zustand)
// Manages client-side auth state
// Simplified for React Router v7 migration
// ============================================

import { create } from "zustand";

export interface User {
  id: string;
  nickname: string;
  age: number;
  country: string;
  region: string;
  bio: string;
  height: number | null;
  weight: number | null;
  bodyType: string;
  role: string;
  availability: string;
  discretionMode: boolean;
  notToday: boolean;
  isPremium: boolean;
  isPremiumFree: boolean;
  isEarlyAdopter: boolean;
  isAdmin: boolean;
  isBanned: boolean;
  isBannedPosting: boolean;
  isOnline: boolean;
  lastSeen: string;
  chatsThisWeek: number;
  street: string | null;
  cucumberSize: number | null;
  showCucumber: boolean;
  statusText: string | null;
  statusGradient: string | null;
  statusViews: number;
  ratingAvg: number;
  ratingCount: number;
  notificationSettings: string;
  createdAt: string;
}

type AuthState = {
  isAuthenticated: boolean;
  user: User | null;
  isLoading: boolean;

  setUser: (user: User | null) => void;
  clearUser: () => void;
  setLoading: (loading: boolean) => void;
  hasPremium: () => boolean;
};

export const useAuthStore = create<AuthState>((set, get) => ({
  isAuthenticated: false,
  user: null,
  isLoading: true,

  setUser: (user) =>
    set({
      user,
      isAuthenticated: !!user,
      isLoading: false,
    }),

  clearUser: () =>
    set({
      user: null,
      isAuthenticated: false,
      isLoading: false,
    }),

  setLoading: (isLoading) => set({ isLoading }),

  hasPremium: () => {
    const { user } = get();
    if (!user) return false;
    return user.isPremium || user.isPremiumFree || user.isEarlyAdopter;
  },
}));

// Token key for localStorage (Telegram Mini App fallback)
const GNECT_TOKEN_KEY = "gnect_token";

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(GNECT_TOKEN_KEY);
}

export function setStoredToken(token: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(GNECT_TOKEN_KEY, token);
}

export function clearStoredToken(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(GNECT_TOKEN_KEY);
}

/**
 * Auth-aware fetch for GNECT API calls.
 * Works in BOTH normal browsers (cookies) AND Telegram Mini App (Authorization header).
 */
export async function authFetch(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const token = getStoredToken();
  const headers = new Headers(options.headers || {});

  // Add Authorization header if we have a stored token (Telegram Mini App)
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  return fetch(url, {
    ...options,
    headers,
    credentials: "same-origin",
  });
}
