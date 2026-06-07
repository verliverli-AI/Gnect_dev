// ============================================
// LOGIN FORM — Telegram dark theme
// Nickname + Password → Sign In
// ============================================

import { useState } from "react";
import { motion } from "framer-motion";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useAuthStore, setStoredToken, type User } from "~/lib/store";
import { toast } from "sonner";

interface LoginFormProps {
  onSwitchToRegister: () => void;
}

export function LoginForm({ onSwitchToRegister }: LoginFormProps) {
  const { setUser } = useAuthStore();
  const [nickname, setNickname] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nickname || !password) {
      toast.error("Please fill in all fields");
      return;
    }
    setLoading(true);
    try {
      let data: { ok?: boolean; user?: User; error?: string; token?: string } = {};
      for (let attempt = 0; attempt < 3; attempt++) {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ nickname, password }),
        });
        data = await res.json();
        if (res.status >= 500 && attempt < 2) {
          await new Promise((r) => setTimeout(r, 1500));
          continue;
        }
        break;
      }
      if (data.ok && data.user) {
        if (data.token) setStoredToken(data.token);
        setUser(data.user as User);
        toast.success("Welcome back!");
      } else {
        toast.error(data.error || "Login failed");
      }
    } catch {
      toast.error("Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="flex min-h-screen flex-col items-center justify-center px-4"
      style={{ background: "var(--tg-bg)" }}
    >
      {/* Logo */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.05 }}
        className="mb-8 text-center"
      >
        <h1 className="text-4xl font-black tracking-tight text-[var(--tg-accent)]">
          GNECT
        </h1>
        <p className="mt-2 text-sm text-[var(--tg-text-secondary)]">Welcome back</p>
      </motion.div>

      {/* Form */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.1 }}
        className="w-full max-w-sm"
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Nickname */}
          <div className="space-y-2">
            <label htmlFor="login-nickname" className="text-sm font-medium text-[var(--tg-text)]">
              Nickname
            </label>
            <input
              id="login-nickname"
              placeholder="Your nickname"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              autoComplete="username"
              className="h-11 w-full rounded-xl border border-[var(--tg-border)] px-4 text-sm text-[var(--tg-text)] placeholder-[var(--tg-text-secondary)] outline-none transition-all duration-200 focus:border-[var(--tg-accent)] focus:ring-1 focus:ring-[var(--tg-accent)]"
              style={{ background: "var(--tg-surface)" }}
            />
          </div>

          {/* Password */}
          <div className="space-y-2">
            <label htmlFor="login-password" className="text-sm font-medium text-[var(--tg-text)]">
              Password
            </label>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                placeholder="Your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                className="h-11 w-full rounded-xl border border-[var(--tg-border)] px-4 pr-10 text-sm text-[var(--tg-text)] placeholder-[var(--tg-text-secondary)] outline-none transition-all duration-200 focus:border-[var(--tg-accent)] focus:ring-1 focus:ring-[var(--tg-accent)]"
                style={{ background: "var(--tg-surface)" }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-1 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-lg text-[var(--tg-text-secondary)] transition-colors hover:text-[var(--tg-text)] active:bg-white/5"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="h-12 w-full rounded-xl text-base font-bold transition-all duration-200 active:scale-[0.98] disabled:opacity-50"
            style={{
              background: loading ? "var(--tg-surface)" : "var(--tg-accent)",
              color: loading ? "var(--tg-text-secondary)" : "#fff",
            }}
          >
            {loading ? <Loader2 className="mx-auto h-5 w-5 animate-spin" /> : "Sign In"}
          </button>

          <p className="text-center text-sm text-[var(--tg-text-secondary)]">
            Don&apos;t have an account?{" "}
            <button
              type="button"
              onClick={onSwitchToRegister}
              className="font-semibold text-[var(--tg-accent)] transition-colors hover:underline"
            >
              Create one
            </button>
          </p>
        </form>
      </motion.div>
    </motion.div>
  );
}
