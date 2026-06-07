// ============================================
// AGE GATE — Telegram dark theme
// "Are you 18 or older?" with Confirm/Under 18
// Stores age confirmation in localStorage
// ============================================

import { useState } from "react";
import { motion } from "framer-motion";
import { Shield, AlertTriangle } from "lucide-react";

interface AgeGateProps {
  onConfirm: () => void;
}

const AGE_KEY = "gnect_age_confirmed";

export function isAgeConfirmed(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(AGE_KEY) === "true";
}

export function setAgeConfirmed(): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(AGE_KEY, "true");
}

export function AgeGate({ onConfirm }: AgeGateProps) {
  const [underage, setUnderage] = useState(false);

  const handleConfirm = () => {
    setAgeConfirmed();
    onConfirm();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="flex min-h-screen flex-col items-center justify-center px-4"
      style={{ background: "var(--tg-bg)" }}
      role="main"
      aria-label="Age verification"
    >
      {/* Logo */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
        className="mb-8 text-center"
      >
        <h1 className="text-5xl font-black tracking-tight text-[var(--tg-accent)]">
          GNECT
        </h1>
        <p className="mt-2 text-sm font-bold tracking-widest text-[var(--tg-text-secondary)]">
          HOOKUPS ONLY
        </p>
      </motion.div>

      {/* Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.2 }}
        className="w-full max-w-sm rounded-2xl border border-[var(--tg-border)] p-6"
        style={{ background: "var(--tg-surface)" }}
      >
        <div className="flex flex-col items-center gap-5 text-center">
          {/* Shield icon */}
          <div
            className="flex h-16 w-16 items-center justify-center rounded-full"
            style={{ background: "rgba(106, 178, 242, 0.12)" }}
          >
            <Shield className="h-8 w-8 text-[var(--tg-accent)]" />
          </div>

          {/* Title */}
          <div>
            <h2 className="text-xl font-bold text-[var(--tg-text)]">
              Are you 18 or older?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--tg-text-secondary)]">
              This app contains adult content and is intended for consenting adults only. You must be 18 or older to use GNECT.
            </p>
          </div>

          {/* Legal Disclaimer */}
          <div
            className="w-full rounded-xl border p-4 text-left"
            style={{ background: "rgba(106, 178, 242, 0.05)", borderColor: "rgba(106, 178, 242, 0.1)" }}
          >
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--tg-text-secondary)]">
              Legal Disclaimer
            </p>
            <ul className="space-y-2 text-xs leading-relaxed text-[var(--tg-text-secondary)]">
              {[
                "You confirm that you are at least 18 years of age (or the legal age of majority in your jurisdiction).",
                "This platform contains adult-oriented content and is not suitable for minors.",
                "By proceeding, you agree to our Terms of Service and Privacy Policy.",
                "You are solely responsible for ensuring your use of this app complies with local laws.",
                "GNECT is designed for privacy. No email, phone, or real name is required.",
              ].map((item) => (
                <li key={item} className="flex gap-2">
                  <span className="shrink-0 text-[var(--tg-accent)]">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Buttons */}
          {underage ? (
            <div className="flex w-full items-center gap-2 rounded-xl px-4 py-3" style={{ background: "rgba(229, 57, 53, 0.1)" }}>
              <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--tg-danger)]" />
              <p className="text-sm font-semibold text-[var(--tg-danger)]">
                Sorry, you cannot use GNECT.
              </p>
            </div>
          ) : (
            <div className="mt-1 flex w-full flex-col gap-3">
              <button
                onClick={handleConfirm}
                className="h-12 w-full rounded-xl text-base font-bold transition-all duration-200 active:scale-[0.98]"
                style={{
                  background: "var(--tg-accent)",
                  color: "#fff",
                }}
                aria-label="Confirm you are 18 or older"
              >
                I am 18+ — Enter GNECT
              </button>
              <button
                onClick={() => setUnderage(true)}
                className="text-sm text-[var(--tg-text-secondary)] transition-colors hover:text-[var(--tg-text)]"
                aria-label="Indicate you are under 18"
              >
                I am under 18
              </button>
            </div>
          )}
        </div>
      </motion.div>

      <p className="mt-8 max-w-sm text-center text-xs text-[var(--tg-text-secondary)] opacity-50">
        By continuing, you confirm you are of legal age, agree to the Terms of Service, and acknowledge the Privacy Policy.
      </p>
    </motion.div>
  );
}
