// ============================================
// GNECT HOME — Main page with auth flow
// Age Gate → Seriousness Gate → Register/Login → App
// Premium "Dark Bluish Telegram-Style" loading
// ============================================

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useAuthStore, authFetch, getStoredToken, clearStoredToken, clearStoredToken as removeToken, type User } from "~/lib/store";
import { AgeGate, isAgeConfirmed } from "~/components/auth/age-gate";
import { SeriousnessGate, CommunityRulesGate } from "~/components/auth/seriousness-gate";
import { LoginForm } from "~/components/auth/login-form";
import { RegisterForm } from "~/components/auth/register-form";
import { AppShell } from "~/components/app-shell";

type AuthPhase =
  | "loading"       // checking existing session
  | "age-gate"      // are you 18+?
  | "seriousness"   // password recovery warning
  | "community-rules" // community rules gate
  | "auth"          // login or register form
  | "app";          // authenticated

export default function Home() {
  const { isAuthenticated, user, setUser, clearUser, setLoading, isLoading } = useAuthStore();
  const [phase, setPhase] = useState<AuthPhase>("loading");
  const [authMode, setAuthMode] = useState<"login" | "register">("login");

  // Check existing session on mount
  useEffect(() => {
    async function checkSession() {
      try {
        const res = await authFetch("/api/auth/me");
        const data = await res.json();
        if (data.ok && data.user) {
          setUser(data.user as User);
          setPhase("app");
          return;
        }
      } catch {
        // Session check failed
      }

      // No valid session
      if (isAgeConfirmed()) {
        setPhase("seriousness");
      } else {
        setPhase("age-gate");
      }
      setLoading(false);
    }

    checkSession();
  }, [setUser, setLoading]);

  // Phase transitions
  const handleAgeConfirm = () => setPhase("seriousness");
  const handleSeriousnessConfirm = () => setPhase("community-rules");
  const handleCommunityRulesConfirm = () => setPhase("auth");
  const handleAuthSuccess = () => setPhase("app");

  const handleLogout = async () => {
    try {
      await authFetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Ignore
    }
    clearStoredToken();
    clearUser();
    setPhase("auth");
  };

  // ---- Render based on phase ----

  if (phase === "loading" || isLoading) {
    return <LoadingScreen />;
  }

  if (phase === "age-gate") {
    return <AgeGate onConfirm={handleAgeConfirm} />;
  }

  if (phase === "seriousness") {
    return <SeriousnessGate onConfirm={handleSeriousnessConfirm} />;
  }

  if (phase === "community-rules") {
    return <CommunityRulesGate onConfirm={handleCommunityRulesConfirm} />;
  }

  if (phase === "auth") {
    if (authMode === "login") {
      return <LoginForm onSwitchToRegister={() => setAuthMode("register")} />;
    }
    return <RegisterForm onSwitchToLogin={() => setAuthMode("login")} />;
  }

  // Authenticated — show the full app
  if (phase === "app" && user) {
    return <AppShell />;
  }

  return <LoadingScreen />;
}

// ============================================
// Loading Screen — Premium gradient logo + pulse dots
// ============================================
function LoadingScreen() {
  return (
    <div
      className="flex min-h-screen items-center justify-center"
      style={{ background: "var(--tg-bg)" }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.85, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="text-center"
      >
        {/* Logo with gradient text */}
        <motion.div
          animate={{ opacity: [1, 0.6, 1] }}
          transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
        >
          <h1 className="text-7xl font-extrabold tracking-tighter gradient-text select-none">
            GNECT
          </h1>
        </motion.div>

        {/* Tagline */}
        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.6, ease: "easeOut" }}
          className="mt-3 text-sm font-medium tracking-wide"
          style={{ color: "var(--tg-text-secondary)" }}
        >
          Privacy-first &middot; Real-time &middot; Discreet
        </motion.p>

        {/* Decorative accent line */}
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ delay: 0.8, duration: 0.6, ease: "easeOut" }}
          className="mx-auto mt-4 h-px w-16 origin-center"
          style={{ background: "linear-gradient(90deg, transparent, var(--tg-accent), transparent)" }}
        />

        {/* Pulse dots */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2, duration: 0.5 }}
          className="mt-8 flex justify-center gap-2"
        >
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              className="h-1.5 w-1.5 rounded-full"
              style={{ background: "var(--tg-accent)" }}
              animate={{
                y: [0, -10, 0],
                opacity: [0.4, 1, 0.4],
              }}
              transition={{
                duration: 0.8,
                repeat: Infinity,
                delay: i * 0.2,
                ease: "easeInOut",
              }}
            />
          ))}
        </motion.div>
      </motion.div>
    </div>
  );
}
