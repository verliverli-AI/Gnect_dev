// ============================================
// LOGIN FORM — World-Class Dark Bluish Telegram Style
// Nickname + Password → Sign In
// ============================================

import { useState } from "react";
import { motion } from "framer-motion";
import { Eye, EyeOff, Loader2, LogIn } from "lucide-react";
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
      transition={{ duration: 0.5 }}
      className="flex min-h-screen flex-col items-center justify-center px-4 relative overflow-y-auto"
      style={{ background: "linear-gradient(180deg, #0b1118 0%, #0d1520 40%, #0f1923 100%)" }}
    >
      {/* Ambient glow */}
      <div
        className="pointer-events-none absolute -right-20 top-1/4 h-72 w-72 rounded-full opacity-[0.05]"
        style={{
          background: "radial-gradient(circle, var(--tg-accent) 0%, transparent 70%)",
        }}
      />

      {/* Logo */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
        className="mb-8 text-center relative z-10"
      >
        <h1 className="gradient-text text-5xl font-black tracking-tight">
          GNECT
        </h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="mt-2 text-sm font-medium"
          style={{ color: "var(--tg-text-secondary)" }}
        >
          Welcome back
        </motion.p>
      </motion.div>

      {/* Form Card */}
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="surface-card w-full max-w-sm p-6 relative z-10"
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Nickname */}
          <div className="space-y-2">
            <label
              htmlFor="login-nickname"
              className="text-sm font-semibold"
              style={{ color: "var(--tg-text)" }}
            >
              Nickname
            </label>
            <input
              id="login-nickname"
              placeholder="Your nickname"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              autoComplete="username"
              className="input-base"
            />
          </div>

          {/* Password */}
          <div className="space-y-2">
            <label
              htmlFor="login-password"
              className="text-sm font-semibold"
              style={{ color: "var(--tg-text)" }}
            >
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
                className="input-base pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-1 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-lg transition-colors"
                style={{ color: "var(--tg-text-secondary)" }}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="btn-primary h-12 w-full text-base font-bold"
          >
            {loading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <>
                <LogIn className="h-4 w-4" />
                Sign In
              </>
            )}
          </button>

          {/* Switch to register */}
          <p className="text-center text-sm" style={{ color: "var(--tg-text-secondary)" }}>
            Don&apos;t have an account?{" "}
            <button
              type="button"
              onClick={onSwitchToRegister}
              className="font-bold transition-opacity hover:opacity-80"
              style={{ color: "var(--tg-accent)" }}
            >
              Create one
            </button>
          </p>
        </form>
      </motion.div>

      {/* Footer hint */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.3 }}
        transition={{ delay: 0.6 }}
        className="mt-6 text-[11px] relative z-10"
        style={{ color: "var(--tg-text-tertiary)" }}
      >
        Privacy-first. No email. No phone. No real name.
      </motion.p>
    </motion.div>
  );
}
