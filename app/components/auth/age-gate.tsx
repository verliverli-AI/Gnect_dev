// ============================================
// AGE GATE — World-Class Dark Bluish Telegram Style
// "Are you 18 or older?" — Stunning first impression
// Stores age confirmation in localStorage
// ============================================

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Shield, AlertTriangle, ShieldCheck } from "lucide-react";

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
      transition={{ duration: 0.5 }}
      className="flex min-h-screen flex-col items-center justify-center px-4 relative overflow-y-auto"
      style={{ background: "linear-gradient(180deg, #0b1118 0%, #0d1520 40%, #0f1923 100%)" }}
      role="main"
      aria-label="Age verification"
    >
      {/* Ambient glow orb — top right */}
      <div
        className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full opacity-[0.07]"
        style={{
          background: "radial-gradient(circle, var(--tg-accent) 0%, transparent 70%)",
        }}
      />
      {/* Ambient glow orb — bottom left */}
      <div
        className="pointer-events-none absolute -bottom-32 -left-32 h-96 w-96 rounded-full opacity-[0.04]"
        style={{
          background: "radial-gradient(circle, var(--tg-accent) 0%, transparent 70%)",
        }}
      />

      {/* Logo Section */}
      <motion.div
        initial={{ opacity: 0, y: -30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
        className="mb-8 text-center relative z-10"
      >
        <h1 className="gradient-text text-6xl font-black tracking-tight sm:text-7xl">
          GNECT
        </h1>
        <motion.p
          initial={{ opacity: 0, letterSpacing: "0.1em" }}
          animate={{ opacity: 1, letterSpacing: "0.25em" }}
          transition={{ duration: 0.8, delay: 0.5 }}
          className="mt-3 text-[11px] font-bold tracking-[0.25em] uppercase"
          style={{ color: "var(--tg-text-secondary)" }}
        >
          HOOKUPS ONLY
        </motion.p>
      </motion.div>

      {/* Card */}
      <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className="surface-card w-full max-w-sm p-6 relative z-10"
      >
        <div className="flex flex-col items-center gap-5 text-center">
          {/* Shield icon with accent-soft background */}
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.4, type: "spring", stiffness: 200, damping: 15 }}
            className="flex h-20 w-20 items-center justify-center rounded-2xl"
            style={{ background: "var(--tg-accent-soft)" }}
          >
            <Shield className="h-10 w-10" style={{ color: "var(--tg-accent)" }} />
          </motion.div>

          {/* Title */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
          >
            <h2 className="text-2xl font-bold" style={{ color: "var(--tg-text)" }}>
              Are you 18 or older?
            </h2>
            <p className="mt-3 text-sm leading-relaxed" style={{ color: "var(--tg-text-secondary)" }}>
              This app contains adult content and is intended for consenting adults only. You must be 18 or older to use GNECT.
            </p>
          </motion.div>

          {/* Legal Disclaimer */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="w-full rounded-xl border p-4 text-left"
            style={{ background: "var(--tg-accent-glow)", borderColor: "var(--tg-border)" }}
          >
            <p
              className="mb-3 text-[10px] font-bold uppercase tracking-widest"
              style={{ color: "var(--tg-accent)" }}
            >
              Legal Disclaimer
            </p>
            <ul className="space-y-2.5">
              {[
                "You confirm that you are at least 18 years of age (or the legal age of majority in your jurisdiction).",
                "This platform contains adult-oriented content and is not suitable for minors.",
                "By proceeding, you agree to our Terms of Service and Privacy Policy.",
                "You are solely responsible for ensuring your use of this app complies with local laws.",
                "GNECT is designed for privacy. No email, phone, or real name is required.",
              ].map((item, i) => (
                <li key={i} className="flex gap-2.5 text-xs leading-relaxed" style={{ color: "var(--tg-text-secondary)" }}>
                  <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0" style={{ color: "var(--tg-accent)" }} />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </motion.div>

          {/* Buttons */}
          <AnimatePresence mode="wait">
            {underage ? (
              <motion.div
                key="underage"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="flex w-full items-center gap-3 rounded-xl px-4 py-4"
                style={{ background: "var(--tg-danger-soft)", border: "1px solid rgba(255, 71, 87, 0.15)" }}
              >
                <AlertTriangle className="h-5 w-5 shrink-0" style={{ color: "var(--tg-danger)" }} />
                <p className="text-sm font-bold" style={{ color: "var(--tg-danger)" }}>
                  Sorry, you cannot use GNECT.
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="buttons"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="mt-1 flex w-full flex-col gap-3"
              >
                <button
                  onClick={handleConfirm}
                  className="btn-primary h-12 w-full text-base font-bold"
                  aria-label="Confirm you are 18 or older"
                >
                  I am 18+ — Enter GNECT
                </button>
                <button
                  onClick={() => setUnderage(true)}
                  className="btn-ghost w-full text-sm"
                  aria-label="Indicate you are under 18"
                >
                  I am under 18
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* Footer */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.4 }}
        transition={{ delay: 0.8 }}
        className="mt-8 max-w-sm text-center text-[11px] leading-relaxed relative z-10"
        style={{ color: "var(--tg-text-tertiary)" }}
      >
        By continuing, you confirm you are of legal age, agree to the Terms of Service, and acknowledge the Privacy Policy.
      </motion.p>
    </motion.div>
  );
}
