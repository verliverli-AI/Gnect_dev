// @ts-nocheck
// ============================================
// REGISTER FORM — Telegram dark theme
// Full registration with validation
// ============================================

import { useState, useRef, useCallback } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Eye, EyeOff, Check, X, Loader2 } from "lucide-react";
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

  // Input styling
  const inputClass =
    "h-11 w-full rounded-xl border border-[var(--tg-border)] px-4 text-sm text-[var(--tg-text)] placeholder-[var(--tg-text-secondary)] outline-none transition-all duration-200 focus:border-[var(--tg-accent)] focus:ring-1 focus:ring-[var(--tg-accent)]";
  const inputStyle = { background: "var(--tg-surface)" };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="min-h-screen"
      style={{ background: "var(--tg-bg)" }}
    >
      <div className="mx-auto max-w-md px-4 py-6">
        {/* Header */}
        <div className="mb-8 flex items-center gap-3">
          <button
            onClick={onSwitchToLogin}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--tg-text-secondary)] transition-colors hover:text-[var(--tg-text)] hover:bg-white/5"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="text-xl font-bold text-[var(--tg-text)]">Create Account</h1>
        </div>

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
          <div className="space-y-2">
            <label htmlFor="nickname" className="text-sm font-medium text-[var(--tg-text)]">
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
                className={`${inputClass} pr-10`}
                style={inputStyle}
              />
              {nickStatus === "checking" && (
                <Loader2 className="absolute right-3 top-3 h-5 w-5 animate-spin text-[var(--tg-text-secondary)]" />
              )}
              {nickStatus === "available" && (
                <Check className="absolute right-3 top-3 h-5 w-5 text-[var(--tg-green)]" />
              )}
              {nickStatus === "taken" && (
                <X className="absolute right-3 top-3 h-5 w-5 text-[var(--tg-danger)]" />
              )}
              {nickStatus === "invalid" && nickname.length >= 3 && (
                <X className="absolute right-3 top-3 h-5 w-5 text-[var(--tg-danger)]" />
              )}
            </div>
            {nickStatus === "taken" && (
              <p className="text-xs text-[var(--tg-danger)]">Nickname is taken</p>
            )}
            {nickStatus === "invalid" && nickname.length >= 3 && (
              <p className="text-xs text-[var(--tg-danger)]">Only letters, numbers, and underscores</p>
            )}
          </div>

          {/* Password */}
          <div className="space-y-2">
            <label htmlFor="password" className="text-sm font-medium text-[var(--tg-text)]">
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
                className={`${inputClass} pr-10`}
                style={inputStyle}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-1 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-lg text-[var(--tg-text-secondary)] transition-colors hover:text-[var(--tg-text)]"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
          </div>

          {/* Confirm Password */}
          <div className="space-y-2">
            <label htmlFor="confirmPassword" className="text-sm font-medium text-[var(--tg-text)]">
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
                className={`${inputClass} pr-10`}
                style={inputStyle}
              />
              {confirmPassword && (
                <span className="absolute right-3 top-3">
                  {password === confirmPassword ? (
                    <Check className="h-5 w-5 text-[var(--tg-green)]" />
                  ) : (
                    <X className="h-5 w-5 text-[var(--tg-danger)]" />
                  )}
                </span>
              )}
            </div>
          </div>

          {/* Age */}
          <div className="space-y-2">
            <label htmlFor="age" className="text-sm font-medium text-[var(--tg-text)]">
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
              className={inputClass}
              style={inputStyle}
            />
          </div>

          {/* Country */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-[var(--tg-text)]">Country</label>
            <select
              value={country}
              onChange={(e) => {
                setCountry(e.target.value);
                setRegion("");
              }}
              className={inputClass}
              style={inputStyle}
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
          </div>

          {/* Region */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-[var(--tg-text)]">Region</label>
            <select
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              disabled={!country}
              className={inputClass}
              style={inputStyle}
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
          </div>

          {/* Role */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-[var(--tg-text)]">Role</label>
            <div className="grid grid-cols-3 gap-2">
              {ROLES.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  className={`h-11 rounded-full text-sm font-medium transition-all duration-200 border ${
                    role === r
                      ? "border-[var(--tg-accent)] text-white"
                      : "border-[var(--tg-border)] text-[var(--tg-text-secondary)] hover:text-[var(--tg-text)] hover:border-[var(--tg-text-secondary)]"
                  }`}
                  style={{
                    background: role === r ? "var(--tg-accent)" : "var(--tg-surface)",
                  }}
                >
                  {r}
                </button>
              ))}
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
            {loading ? <Loader2 className="mx-auto h-5 w-5 animate-spin" /> : "Create Account"}
          </button>

          <p className="text-center text-sm text-[var(--tg-text-secondary)]">
            Already have an account?{" "}
            <button
              type="button"
              onClick={onSwitchToLogin}
              className="font-semibold text-[var(--tg-accent)] transition-colors hover:underline"
            >
              Sign in
            </button>
          </p>
        </form>
      </div>
    </motion.div>
  );
}
