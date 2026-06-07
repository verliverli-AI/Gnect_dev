// @ts-nocheck
// ============================================
// GNECT App Shell — Main app layout with tabs
// Bottom nav: Discover, Chats, Community, Support, Profile
// + Admin panel for admin users
// Telegram dark theme styling
// ============================================

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Compass, MessageCircle, Users, Shield, Bell, LifeBuoy, Lightbulb, Gift, EyeOff, ScrollText, Megaphone } from "lucide-react";
import { useAuthStore, authFetch, type User } from "~/lib/store";
import { usePanicTripleTap } from "~/components/panic-button";
import { GeometricAvatar } from "~/components/geometric-avatar";
import { DiscoverScreen } from "~/components/discover-screen";
import { ChatsScreen } from "~/components/chats-screen";
import { CommunityScreen } from "~/components/community-screen";
import { ProfilePanel } from "~/components/profile-panel";
import { NotificationCenter } from "~/components/notification-center";
import { AdminPanel } from "~/components/admin-panel";
import { BroadcastOverlay } from "~/components/broadcast-overlay";
import { SAFE_PAGES } from "~/lib/constants";
import { toast } from "sonner";

type Screen = "discover" | "chats" | "community" | "support";

export function AppShell() {
  const { user } = useAuthStore();
  const [activeScreen, setActiveScreen] = useState<Screen>("discover");
  const [showProfile, setShowProfile] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);
  const [totalUnread, setTotalUnread] = useState(0);
  const [notifUnread, setNotifUnread] = useState(0);
  const [profilePhotoUrl, setProfilePhotoUrl] = useState<string | null>(null);
  const [appBlurred, setAppBlurred] = useState(false);

  const handleHeaderTripleTap = usePanicTripleTap();

  // Panic redirect setup
  useEffect(() => {
    if (!user) return;
    const safePageId = (() => {
      try { const s = JSON.parse(user.notificationSettings); return s.safePageId || "calculator"; }
      catch { return "calculator"; }
    })();
    const triggerPanic = () => {
      const safePage = SAFE_PAGES.find((p) => p.id === safePageId) || SAFE_PAGES.find((p) => p.id === "calculator")!;
      window.location.replace(safePage.url);
    };
    (window as any).__gnectPanic = triggerPanic;
    return () => { delete (window as any).__gnectPanic; };
  }, [user]);

  // Fetch profile photo
  useEffect(() => {
    if (!user) return;
    authFetch("/api/profile/photos")
      .then((r) => r.json())
      .then((d) => {
        if (d.ok && d.data?.length > 0) {
          const url = d.data[0].catbox_url;
          if (url) setProfilePhotoUrl(url.startsWith("tg:") ? url : url);
        }
      })
      .catch(() => {});
  }, [user]);

  // Fetch unread count
  useEffect(() => {
    if (!user) return;
    authFetch("/api/chat/unread-count")
      .then((r) => r.json())
      .then((d) => { if (d.ok) setTotalUnread(d.count); })
      .catch(() => {});
  }, [user]);

  // Fetch notification unread count
  useEffect(() => {
    if (!user) return;
    const fetchNotifUnread = () => {
      authFetch("/api/notifications/unread-count")
        .then((r) => r.json())
        .then((d) => { if (d.ok) setNotifUnread(d.count); })
        .catch(() => {});
    };
    fetchNotifUnread();
    const interval = setInterval(fetchNotifUnread, 30000);
    return () => clearInterval(interval);
  }, [user]);

  // Heartbeat — keep is_online fresh
  useEffect(() => {
    if (!user) return;
    const heartbeat = () => {
      authFetch("/api/profile/online-status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isOnline: true }),
      }).catch(() => {});
    };
    heartbeat();
    const interval = setInterval(heartbeat, 30000);
    const handleUnload = () => {
      navigator.sendBeacon("/api/profile/online-status", JSON.stringify({ isOnline: false }));
    };
    window.addEventListener("beforeunload", handleUnload);
    return () => {
      clearInterval(interval);
      window.removeEventListener("beforeunload", handleUnload);
    };
  }, [user]);

  // Privacy: blur on focus loss
  useEffect(() => {
    if (!user) return;
    const handleVisibility = () => setAppBlurred(!!document.hidden);
    const handleBlur = () => setAppBlurred(true);
    const handleFocus = () => setAppBlurred(false);
    const handleContextMenu = (e: MouseEvent) => { if ((e.target as HTMLElement).tagName === "IMG") e.preventDefault(); };
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("blur", handleBlur);
    window.addEventListener("focus", handleFocus);
    document.addEventListener("contextmenu", handleContextMenu);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("blur", handleBlur);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("contextmenu", handleContextMenu);
    };
  }, [user]);

  // Open chat from discover
  const [chatWithUserId, setChatWithUserId] = useState<string | null>(null);
  const openChatWithUser = useCallback((userId: string) => {
    setChatWithUserId(userId);
    setActiveScreen("chats");
  }, []);

  const isAdmin = user?.isAdmin;

  // Support screen component — lazy import to avoid circular deps
  const SupportScreen = (() => {
    try {
      // Use dynamic require pattern
      const mod = require("~/components/support/support-screen");
      return mod.SupportScreen;
    } catch {
      return null;
    }
  })();

  const tabs: { key: Screen; label: string; icon: any; badge?: number }[] = [
    { key: "discover", label: "Discover", icon: Compass },
    { key: "chats", label: "Chats", icon: MessageCircle, badge: totalUnread },
    { key: "community", label: "Community", icon: Users },
    { key: "support", label: "Support", icon: LifeBuoy },
  ];

  return (
    <div className="h-dvh flex flex-col overflow-hidden relative" style={{ background: "var(--tg-bg)" }}>
      {/* Broadcast Overlay */}
      <BroadcastOverlay />

      {/* Top Bar */}
      <header className="flex items-center justify-between px-3 py-2.5 bg-[#0d161b] border-b border-[#1e2f3a] z-10 shrink-0">
        <button onClick={() => setShowProfile(true)}
          className="relative h-10 w-10 rounded-full bg-primary/20 flex items-center justify-center shrink-0 active:scale-95 transition-transform overflow-hidden"
          aria-label="Open profile"
        >
          {profilePhotoUrl ? (
            <img src={profilePhotoUrl} alt="Your photo" className="w-full h-full object-cover rounded-full" />
          ) : (
            <GeometricAvatar nickname={user?.nickname || ""} size={40} className="rounded-full" />
          )}
          <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-[#00a884] border-2 border-[#0d161b]" />
          {isAdmin && (
            <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-[#00a884] flex items-center justify-center border-2 border-[#0d161b]">
              <Shield className="w-2.5 h-2.5 text-[#0a1014]" />
            </span>
          )}
        </button>

        <div className="flex flex-col items-center" onClick={handleHeaderTripleTap}>
          <span className="text-sm font-bold tracking-widest text-[#00a884]">GNECT</span>
          <span className="text-[8px] font-semibold tracking-wide text-[#00a884]/50 uppercase flex items-center gap-0.5">
            <Gift className="w-2 h-2" /> Free Test Version
          </span>
          {isAdmin && <span className="text-[9px] font-semibold tracking-wider text-[#00a884]/60 uppercase">Boss Mode</span>}
        </div>

        <div className="flex items-center gap-0.5">
          {isAdmin && (
            <button onClick={() => setShowAdmin(true)}
              className="relative h-10 w-10 rounded-full flex items-center justify-center active:bg-[#00a884]/10 transition-colors"
              aria-label="Admin Panel"
            >
              <ScrollText className="h-4 w-4 text-[#00a884]" />
            </button>
          )}
          <button onClick={() => setShowNotifications(true)}
            className="relative h-10 w-10 rounded-full flex items-center justify-center active:bg-[#00a884]/10 transition-colors"
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4 text-[#8696a0]" />
            {notifUnread > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-destructive text-destructive-foreground text-[9px] font-bold flex items-center justify-center">
                {notifUnread > 99 ? "99+" : notifUnread}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Content Area */}
      <div className="flex-1 min-h-0 relative overflow-hidden" role="main">
        <div key={activeScreen} className="absolute inset-0">
          {activeScreen === "discover" ? (
            <DiscoverScreen onOpenChat={openChatWithUser} />
          ) : activeScreen === "chats" ? (
            <ChatsScreen onUnreadCountChange={setTotalUnread} />
          ) : activeScreen === "community" ? (
            <CommunityScreen />
          ) : (
            <SupportScreen />
          )}
        </div>
      </div>

      {/* Bottom Tab Bar */}
      <div className="shrink-0 flex items-center border-t border-[#1e2f3a] bg-[#0d161b] backdrop-blur-md z-10 safe-bottom">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveScreen(tab.key)}
            className={`flex-1 flex flex-col items-center justify-center gap-0.5 py-2.5 min-h-[52px] transition-colors relative ${
              activeScreen === tab.key ? "text-primary" : "text-[#8696a0]/50"
            }`}
            aria-label={tab.label}
          >
            <div className="relative">
              <tab.icon className={`w-5 h-5 ${activeScreen === tab.key ? "text-primary" : ""}`} />
              {tab.badge && tab.badge > 0 ? (
                <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-destructive text-destructive-foreground text-[9px] font-bold flex items-center justify-center">
                  {tab.badge > 99 ? "99+" : tab.badge}
                </span>
              ) : null}
            </div>
            <span className={`text-[10px] font-semibold ${activeScreen === tab.key ? "text-primary" : ""}`}>{tab.label}</span>
            {activeScreen === tab.key && <div className="absolute top-0 left-2 right-2 h-0.5 bg-primary rounded-full" />}
          </button>
        ))}
      </div>

      {/* Profile Panel */}
      <AnimatePresence>
        {showProfile && <ProfilePanel onClose={() => setShowProfile(false)} />}
      </AnimatePresence>

      {/* Notification Center */}
      <AnimatePresence>
        {showNotifications && <NotificationCenter onClose={() => setShowNotifications(false)} />}
      </AnimatePresence>

      {/* Admin Panel */}
      <AnimatePresence>
        {showAdmin && isAdmin && <AdminPanel onClose={() => setShowAdmin(false)} />}
      </AnimatePresence>

      {/* Screen reader live region */}
      <div aria-live="polite" className="sr-only" id="sr-announcements" />

      {/* Privacy blur overlay */}
      {appBlurred && <div className="fixed inset-0 z-[9999] bg-black" aria-hidden="true" />}
    </div>
  );
}
