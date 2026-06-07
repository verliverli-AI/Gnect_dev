// ============================================
// SERIOUSNESS GATE — World-Class Dark Bluish Telegram Style
// "BEFORE YOU CONTINUE" — Bold danger/warning emphasis
// Checkbox to acknowledge, Continue button
// ============================================

import { useState } from "react";
import { motion } from "framer-motion";
import { ShieldCheck, CheckCircle2, XCircle, AlertTriangle, PenLine, Smartphone, Brain, Flame, Skull } from "lucide-react";

interface SeriousnessGateProps {
  onConfirm: () => void;
}

export function SeriousnessGate({ onConfirm }: SeriousnessGateProps) {
  const [acknowledged, setAcknowledged] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="flex min-h-screen flex-col items-center justify-center p-4 relative overflow-y-auto"
      style={{ background: "linear-gradient(180deg, #0b1118 0%, #0f1319 40%, #110f14 100%)" }}
      role="main"
      aria-label="Seriousness screening"
    >
      {/* Subtle red ambient glow */}
      <div
        className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 h-72 w-72 rounded-full opacity-[0.06]"
        style={{
          background: "radial-gradient(circle, var(--tg-danger) 0%, transparent 70%)",
        }}
      />

      <div className="w-full max-w-sm space-y-6 relative z-10">
        {/* Warning Icon with animated pulse */}
        <motion.div
          initial={{ scale: 0, rotate: -10 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ delay: 0.1, type: "spring", stiffness: 200, damping: 12 }}
          className="text-center"
        >
          <div
            className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl"
            style={{ background: "var(--tg-danger-soft)" }}
          >
            <AlertTriangle className="h-10 w-10" style={{ color: "var(--tg-danger)" }} />
          </div>
        </motion.div>

        {/* Title */}
        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.4 }}
          className="text-center text-2xl font-black tracking-tight"
          style={{ color: "var(--tg-text)" }}
        >
          BEFORE YOU CONTINUE
        </motion.h1>

        {/* Body */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.4 }}
          className="space-y-4"
        >
          {/* Password warning card */}
          <div
            className="surface-card p-5"
            style={{ borderColor: "rgba(255, 71, 87, 0.2)" }}
          >
            {/* NO password recovery */}
            <div className="flex items-center gap-3 mb-3">
              <div
                className="flex h-8 w-8 items-center justify-center rounded-lg shrink-0"
                style={{ background: "var(--tg-danger-soft)" }}
              >
                <Skull className="h-4 w-4" style={{ color: "var(--tg-danger)" }} />
              </div>
              <p className="text-lg font-black" style={{ color: "var(--tg-danger)" }}>
                NO PASSWORD RECOVERY
              </p>
            </div>

            <p className="text-sm font-bold leading-relaxed" style={{ color: "var(--tg-danger)", opacity: 0.85 }}>
              No email reset. No phone reset. No admin reset. NOTHING.
            </p>

            <div
              className="my-4 h-px"
              style={{ background: "rgba(255, 71, 87, 0.12)" }}
            />

            <div className="flex items-start gap-2.5">
              <Flame className="h-4 w-4 mt-0.5 shrink-0" style={{ color: "var(--tg-warning)" }} />
              <div>
                <p className="text-sm font-bold leading-relaxed" style={{ color: "var(--tg-text)" }}>
                  If you forget your password,
                </p>
                <p className="text-sm font-black leading-relaxed" style={{ color: "var(--tg-danger)" }}>
                  your account is GONE FOREVER.
                </p>
                <p className="mt-1 text-xs font-bold" style={{ color: "var(--tg-text-tertiary)" }}>
                  Bye bye. No second chances.
                </p>
              </div>
            </div>
          </div>

          {/* Save password suggestions */}
          <div
            className="surface-card p-5"
            style={{ borderColor: "rgba(0, 212, 170, 0.15)" }}
          >
            <p
              className="mb-3 text-[10px] font-bold uppercase tracking-widest"
              style={{ color: "var(--tg-accent)" }}
            >
              What you should do
            </p>
            <div className="space-y-3">
              {[
                { icon: PenLine, label: "WRITE YOUR PASSWORD DOWN" },
                { icon: Smartphone, label: "Save it in your password manager" },
                { icon: Brain, label: "MEMORIZE IT" },
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div
                    className="flex h-7 w-7 items-center justify-center rounded-lg shrink-0"
                    style={{ background: "var(--tg-accent-soft)" }}
                  >
                    <item.icon className="h-3.5 w-3.5" style={{ color: "var(--tg-accent)" }} />
                  </div>
                  <p className="text-sm font-bold" style={{ color: "var(--tg-accent)" }}>
                    {item.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Checkbox + Button */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="space-y-4"
        >
          <label className="flex items-start gap-3 cursor-pointer select-none group">
            <div
              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition-all duration-200 ${
                acknowledged
                  ? "border-transparent"
                  : ""
              }`}
              style={{
                background: acknowledged ? "var(--tg-accent)" : "transparent",
                borderColor: acknowledged ? "transparent" : "var(--tg-text-secondary)",
              }}
            >
              {acknowledged && (
                <svg
                  className="h-3 w-3"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="var(--tg-bg)"
                  strokeWidth={3}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              )}
            </div>
            <input
              type="checkbox"
              className="sr-only"
              checked={acknowledged}
              onChange={(e) => setAcknowledged(e.target.checked)}
            />
            <span className="text-xs font-medium leading-snug" style={{ color: "var(--tg-text-secondary)" }}>
              I understand — if I forget my password, my account is gone forever and cannot be recovered
            </span>
          </label>

          <button
            onClick={onConfirm}
            disabled={!acknowledged}
            className="btn-primary h-12 w-full text-base font-bold"
          >
            Continue to Register
          </button>
        </motion.div>
      </div>
    </motion.div>
  );
}

// ============================================
// Community Rules Gate — Shown before register
// ============================================

interface CommunityRulesGateProps {
  onConfirm: () => void;
}

export function CommunityRulesGate({ onConfirm }: CommunityRulesGateProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="flex min-h-screen flex-col items-center justify-center px-4 relative overflow-y-auto"
      style={{ background: "linear-gradient(180deg, #0b1118 0%, #0d1520 40%, #0f1923 100%)" }}
      role="main"
      aria-label="Community rules"
    >
      {/* Ambient glow */}
      <div
        className="pointer-events-none absolute -right-20 top-1/4 h-64 w-64 rounded-full opacity-[0.05]"
        style={{
          background: "radial-gradient(circle, var(--tg-accent) 0%, transparent 70%)",
        }}
      />

      {/* Logo */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.05 }}
        className="mb-6 text-center relative z-10"
      >
        <h1 className="flex items-center justify-center gap-2.5 text-3xl font-bold tracking-tight gradient-text">
          <ShieldCheck className="h-7 w-7" style={{ color: "var(--tg-accent)" }} /> GNECT
        </h1>
      </motion.div>

      {/* Card */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
        className="surface-card w-full max-w-sm p-6 relative z-10"
      >
        <div className="flex flex-col items-center gap-4 text-center">
          {/* Icon */}
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: "spring", stiffness: 200, damping: 15 }}
            className="flex h-16 w-16 items-center justify-center rounded-2xl"
            style={{ background: "var(--tg-accent-soft)" }}
          >
            <ShieldCheck className="h-8 w-8" style={{ color: "var(--tg-accent)" }} />
          </motion.div>

          <h2 className="text-xl font-bold" style={{ color: "var(--tg-text)" }}>
            This app is for REAL ones only.
          </h2>

          {/* What we expect */}
          <div
            className="w-full rounded-xl border p-4 text-left"
            style={{ background: "var(--tg-accent-glow)", borderColor: "var(--tg-border)" }}
          >
            <p
              className="mb-3 text-[10px] font-bold uppercase tracking-widest"
              style={{ color: "var(--tg-accent)" }}
            >
              You confirm that:
            </p>
            <ul className="space-y-2">
              {[
                "You are genuinely interested",
                "You are serious about meeting",
                "You respect others' privacy",
                "You are NOT a scammer",
                "You are NOT here to waste people's time",
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-2.5 text-sm" style={{ color: "var(--tg-text)" }}>
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0"
                    style={{ color: "var(--tg-green)" }}
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* What we don't want */}
          <div
            className="w-full rounded-xl border p-4 text-left"
            style={{ background: "var(--tg-danger-soft)", borderColor: "rgba(255, 71, 87, 0.12)" }}
          >
            <p
              className="mb-3 text-[10px] font-bold uppercase tracking-widest"
              style={{ color: "var(--tg-danger)" }}
            >
              We don&apos;t want:
            </p>
            <ul className="space-y-2">
              {[
                "Time wasters",
                "Fake profiles",
                "Catfish",
                "People pretending to be something they're not",
                "Straight guys trolling or spying",
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-2.5 text-sm" style={{ color: "var(--tg-text)" }}>
                  <XCircle
                    className="mt-0.5 h-4 w-4 shrink-0"
                    style={{ color: "var(--tg-danger)" }}
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Confirm */}
          <div className="mt-1 flex w-full flex-col gap-3">
            <button
              onClick={onConfirm}
              className="btn-primary h-12 w-full text-base font-bold"
              aria-label="Confirm you are a real, serious user"
            >
              I&apos;m Real, Let Me In
            </button>
          </div>

          <p
            className="text-[10px] text-center leading-relaxed"
            style={{ color: "var(--tg-text-tertiary)" }}
          >
            Violating these rules = instant permanent ban. No second chances.
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
}
