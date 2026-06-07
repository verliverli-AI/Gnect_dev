// @ts-nocheck
// ============================================
// REGISTER FORM — World-Class Dark Bluish Telegram Style
// Full registration with validation
// ============================================

import { useState, useRef, useCallback } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Eye, EyeOff, Check, X, Loader2, UserPlus } from "lucide-react";
import {
  useAuthStore,
  setStoredToken,
  type User,
} from "~/lib/store";
import {
  COUNTRIES,
  COUNTRY_NAMES,
  getRegionsForCountry,
  getCountryFlag,
  ROLES,
} from "~/lib/constants";
import { toast } from "sonner";

interface RegisterFormProps {
  onSwitchToLogin: () => void;
}

type NicknameStatus = "idle" | "checking" | "available" | "taken" | "invalid";

export function RegisterForm({ onSwitchToLogin }: RegisterFormProps) {
  const { setUser } = useAuthStore();
  const [nickname, setNickname] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [age, setAge] = useState("");
  const [country, setCountry] = useState("");
  const [region, setRegion] = useState("");
  const [role, setRole] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [nickStatus, setNickStatus] = useState<NicknameStatus>("idle");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountTimeRef = useRef(Date.now());

  const checkNickname = useCallback(async (value: string) => {
    if (value.length < 3 || !/^[a-zA-Z0-9_]+$/.test(value)) {
      setNickStatus("invalid");
      return;
    }
    setNickStatus("checking");
    try {
      const res = await fetch(
        `/api/auth/check-nickname?nickname=${encodeURIComponent(value)}`,
        { credentials: "same-origin" }
      );
      const data = await res.json();
      setNickStatus(data.available ? "available" : "taken");
    } catch {
      setNickStatus("idle");
    }
  }, []);

  const handleNickChange = (value: string) => {
    if (value.length > 20) return;
    setNickname(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (value.length < 3) {
      setNickStatus("idle");
      return;
    }
    setNickStatus("checking");
    debounceRef.current = setTimeout(() => checkNickname(value), 400);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nickname || !password || !age || !country || !region || !role) {
      toast.error("Please fill in all required fields");
      return;
    }
    const ageNum = Number(age);
    if (ageNum < 18 || ageNum > 120) {
      toast.error("Age must be between 18 and 120");
      return;
    }
    if (password !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    if (nickStatus !== "available") {
      toast.error("Please choose an available nickname");
      return;
    }
    setLoading(true);
    try {
      const body: Record<string, unknown> = {
        nickname,
        password,
        age: Number(age),
        country,
        region,
        role,
        website: "",
        startTime: mountTimeRef.current,
      };

      let data: { ok?: boolean; user?: User; error?: string; token?: string } = {};
      for (let attempt = 0; attempt < 3; attempt++) {
        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify(body),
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
        toast.success("Account created!");
      } else {
        toast.error(data.error || "Registration failed");
      }
    } catch {
      toast.error("Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  // Select styling matching input-base
  const selectClass =
    "input-base appearance-none cursor-pointer";

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="min-h-screen relative overflow-hidden"
      style={{ background: "linear-gradient(180deg, #0b1118 0%, #0d1520 40%, #0f1923 100%)" }}
    >
      {/* Ambient glow */}
      <div
        className="pointer-events-none absolute -left-20 top-1/4 h-72 w-72 rounded-full opacity-[0.04]"
        style={{
          background: "radial-gradient(circle, var(--tg-accent) 0%, transparent 70%)",
        }}
      />

      <div className="mx-auto max-w-md px-4 py-6 relative z-10">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="mb-6 flex items-center gap-3"
        >
          <button
            onClick={onSwitchToLogin}
            className="btn-ghost h-9 w-9 !p-0 flex items-center justify-center rounded-xl"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="text-xl font-bold" style={{ color: "var(--tg-text)" }}>
            Create Account
          </h1>
        </motion.div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Honeypot */}
          <input
            name="website"
            aria-hidden="true"
            tabIndex={-1}
            autoComplete="off"
            className="absolute left-[-9999px] h-0 w-0 opacity-0"
            style={{ position: "absolute", left: "-9999px" }}
          />

          {/* Nickname */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="space-y-2"
          >
            <label htmlFor="nickname" className="text-sm font-semibold" style={{ color: "var(--tg-text)" }}>
              Nickname
            </label>
            <div className="relative">
              <input
                id="nickname"
                placeholder="3-20 chars, letters/numbers/_"
                value={nickname}
                onChange={(e) => handleNickChange(e.target.value)}
                autoComplete="username"
                maxLength={20}
                className="input-base pr-10"
              />
              {nickStatus === "checking" && (
                <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin" style={{ color: "var(--tg-text-secondary)" }} />
              )}
              {nickStatus === "available" && (
                <Check className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4" style={{ color: "var(--tg-green)" }} />
              )}
              {nickStatus === "taken" && (
                <X className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4" style={{ color: "var(--tg-danger)" }} />
              )}
              {nickStatus === "invalid" && nickname.length >= 3 && (
                <X className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4" style={{ color: "var(--tg-danger)" }} />
              )}
            </div>
            {nickStatus === "taken" && (
              <p className="text-xs" style={{ color: "var(--tg-danger)" }}>Nickname is taken</p>
            )}
            {nickStatus === "invalid" && nickname.length >= 3 && (
              <p className="text-xs" style={{ color: "var(--tg-danger)" }}>Only letters, numbers, and underscores</p>
            )}
          </motion.div>

          {/* Password */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="space-y-2"
          >
            <label htmlFor="password" className="text-sm font-semibold" style={{ color: "var(--tg-text)" }}>
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Min 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                maxLength={50}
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
          </motion.div>

          {/* Confirm Password */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="space-y-2"
          >
            <label htmlFor="confirmPassword" className="text-sm font-semibold" style={{ color: "var(--tg-text)" }}>
              Confirm Password
            </label>
            <div className="relative">
              <input
                id="confirmPassword"
                type={showPassword ? "text" : "password"}
                placeholder="Confirm your password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                maxLength={50}
                className="input-base pr-10"
              />
              {confirmPassword && (
                <span className="absolute right-3 top-1/2 -translate-y-1/2">
                  {password === confirmPassword ? (
                    <Check className="h-4 w-4" style={{ color: "var(--tg-green)" }} />
                  ) : (
                    <X className="h-4 w-4" style={{ color: "var(--tg-danger)" }} />
                  )}
                </span>
              )}
            </div>
          </motion.div>

          {/* Age */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="space-y-2"
          >
            <label htmlFor="age" className="text-sm font-semibold" style={{ color: "var(--tg-text)" }}>
              Age
            </label>
            <input
              id="age"
              type="number"
              min={18}
              max={120}
              placeholder="18+"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              className="input-base"
            />
          </motion.div>

          {/* Country */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="space-y-2"
          >
            <label className="text-sm font-semibold" style={{ color: "var(--tg-text)" }}>
              Country
            </label>
            <div className="relative">
              <select
                value={country}
                onChange={(e) => {
                  setCountry(e.target.value);
                  setRegion("");
                }}
                className={selectClass}
                style={{ color: country ? "var(--tg-text)" : "var(--tg-text-tertiary)" }}
              >
                <option value="" disabled>
                  Select your country
                </option>
                {COUNTRY_NAMES.map((c) => (
                  <option key={c} value={c}>
                    {getCountryFlag(c)} {c}
                  </option>
                ))}
              </select>
              {/* Custom chevron */}
              <svg
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4"
                style={{ color: "var(--tg-text-tertiary)" }}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </motion.div>

          {/* Region */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
            className="space-y-2"
          >
            <label className="text-sm font-semibold" style={{ color: "var(--tg-text)" }}>
              Region
            </label>
            <div className="relative">
              <select
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                disabled={!country}
                className={`${selectClass} ${!country ? "opacity-40" : ""}`}
                style={{ color: region ? "var(--tg-text)" : "var(--tg-text-tertiary)" }}
              >
                <option value="" disabled>
                  {country ? "Select your region" : "Select country first"}
                </option>
                {country &&
                  getRegionsForCountry(country).map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
              </select>
              {/* Custom chevron */}
              <svg
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4"
                style={{ color: "var(--tg-text-tertiary)" }}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </motion.div>

          {/* Role — using chip/chip-active */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="space-y-2"
          >
            <label className="text-sm font-semibold" style={{ color: "var(--tg-text)" }}>
              Role
            </label>
            <div className="flex flex-wrap gap-2">
              {ROLES.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  className={`chip ${role === r ? "chip-active" : "chip-default"}`}
                >
                  {r}
                </button>
              ))}
            </div>
          </motion.div>

          {/* Submit */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45 }}
          >
            <button
              type="submit"
              disabled={loading}
              className="btn-primary h-12 w-full text-base font-bold"
            >
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <>
                  <UserPlus className="h-4 w-4" />
                  Create Account
                </>
              )}
            </button>
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="text-center text-sm pb-4"
            style={{ color: "var(--tg-text-secondary)" }}
          >
            Already have an account?{" "}
            <button
              type="button"
              onClick={onSwitchToLogin}
              className="font-bold transition-opacity hover:opacity-80"
              style={{ color: "var(--tg-accent)" }}
            >
              Sign in
            </button>
          </motion.p>
        </form>
      </div>
    </motion.div>
  );
}
