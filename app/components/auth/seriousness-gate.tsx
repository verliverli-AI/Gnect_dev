// ============================================
// SERIOUSNESS GATE — Telegram dark theme
// "BEFORE YOU CONTINUE" warning about password recovery
// Checkbox to acknowledge, Continue button
// ============================================

import { useState } from "react";
import { motion } from "framer-motion";
import { ShieldCheck, CheckCircle2, XCircle, AlertTriangle, PenLine, Smartphone, Brain } from "lucide-react";

interface SeriousnessGateProps {
  onConfirm: () => void;
}

export function SeriousnessGate({ onConfirm }: SeriousnessGateProps) {
  const [acknowledged, setAcknowledged] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="flex min-h-screen flex-col items-center justify-center p-6"
      style={{ background: "var(--tg-bg)" }}
      role="main"
      aria-label="Seriousness screening"
    >
      <div className="w-full max-w-sm space-y-8">
        {/* Warning Icon */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.1, type: "spring", stiffness: 200 }}
          className="text-center"
        >
          <AlertTriangle className="mx-auto h-16 w-16 text-[var(--tg-danger)]" />
        </motion.div>

        {/* Title */}
        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-center text-2xl font-black tracking-tight text-[var(--tg-text)]"
        >
          BEFORE YOU CONTINUE
        </motion.h1>

        {/* Body */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="space-y-4 text-center"
        >
          {/* Password warning */}
          <div
            className="rounded-2xl border p-4"
            style={{ background: "rgba(229, 57, 53, 0.05)", borderColor: "rgba(229, 57, 53, 0.1)" }}
          >
            <p className="text-sm font-bold leading-relaxed text-[var(--tg-danger)]">
              There is NO password recovery.
            </p>
            <p className="mt-1 text-sm leading-relaxed text-[var(--tg-danger)] opacity-80">
              No email reset. No phone reset. No admin reset. NOTHING.
            </p>
            <div className="my-3 h-px" style={{ background: "rgba(229, 57, 53, 0.1)" }} />
            <p className="text-sm font-semibold leading-relaxed text-[var(--tg-text)]">
              If you forget your password,<br />
              your account is GONE FOREVER.
            </p>
            <p className="mt-1 text-sm font-bold leading-relaxed text-[var(--tg-text)]">
              Bye bye. No second chances.
            </p>
          </div>

          {/* Save password suggestions */}
          <div
            className="rounded-2xl border p-4"
            style={{ background: "rgba(106, 178, 242, 0.05)", borderColor: "rgba(106, 178, 242, 0.1)" }}
          >
            <p className="text-lg font-bold text-[var(--tg-accent)] flex items-center gap-2">
              <PenLine className="h-5 w-5" /> WRITE YOUR PASSWORD DOWN
            </p>
            <p className="mt-2 text-lg font-bold text-[var(--tg-accent)] flex items-center gap-2">
              <Smartphone className="h-5 w-5" /> Save it in your password manager
            </p>
            <p className="mt-2 text-lg font-bold text-[var(--tg-accent)] flex items-center gap-2">
              <Brain className="h-4 w-4" /> MEMORIZE IT
            </p>
          </div>
        </motion.div>

        {/* Checkbox + Button */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="space-y-4"
        >
          <label className="flex items-start gap-3 cursor-pointer select-none">
            <div
              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 transition-all duration-200 ${
                acknowledged
                  ? "border-[var(--tg-accent)]"
                  : "border-[var(--tg-text-secondary)]"
              }`}
              style={{
                background: acknowledged ? "var(--tg-accent)" : "transparent",
              }}
            >
              {acknowledged && (
                <svg
                  className="h-3 w-3 text-white"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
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
            <span className="text-xs font-medium leading-snug text-[var(--tg-text-secondary)]">
              I understand — if I forget my password, my account is gone forever and cannot be recovered
            </span>
          </label>

          <button
            onClick={onConfirm}
            disabled={!acknowledged}
            className="h-12 w-full rounded-xl text-base font-bold transition-all duration-200 active:scale-[0.98] disabled:opacity-40 disabled:active:scale-100"
            style={{
              background: acknowledged ? "var(--tg-accent)" : "var(--tg-surface)",
              color: acknowledged ? "#fff" : "var(--tg-text-secondary)",
            }}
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
      transition={{ duration: 0.3 }}
      className="flex min-h-screen flex-col items-center justify-center px-4"
      style={{ background: "var(--tg-bg)" }}
      role="main"
      aria-label="Community rules"
    >
      {/* Logo */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.05 }}
        className="mb-6 text-center"
      >
        <h1 className="flex items-center gap-2 text-3xl font-bold tracking-tight text-[var(--tg-accent)]">
          <ShieldCheck className="h-7 w-7" /> GNECT
        </h1>
      </motion.div>

      {/* Card */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.1 }}
        className="w-full max-w-sm rounded-2xl border border-[var(--tg-border)] p-6"
        style={{ background: "var(--tg-surface)" }}
      >
        <div className="flex flex-col items-center gap-4 text-center">
          {/* Icon */}
          <div
            className="flex h-14 w-14 items-center justify-center rounded-full"
            style={{ background: "rgba(106, 178, 242, 0.12)" }}
          >
            <ShieldCheck className="h-7 w-7 text-[var(--tg-accent)]" />
          </div>

          <h2 className="text-lg font-bold text-[var(--tg-text)]">
            This app is for REAL ones only.
          </h2>

          {/* What we expect */}
          <div
            className="w-full rounded-xl border p-3 text-left"
            style={{ background: "rgba(106, 178, 242, 0.05)", borderColor: "rgba(106, 178, 242, 0.1)" }}
          >
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--tg-accent)] opacity-70">
              You confirm that:
            </p>
            <ul className="space-y-1.5">
              {[
                "You are genuinely interested",
                "You are serious about meeting",
                "You respect others' privacy",
                "You are NOT a scammer",
                "You are NOT here to waste people's time",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2 text-sm text-[var(--tg-text)]">
                  <span className="mt-0.5 shrink-0 text-[var(--tg-green)]">
                    <CheckCircle2 className="h-4 w-4" />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* What we don't want */}
          <div
            className="w-full rounded-xl border p-3 text-left"
            style={{ background: "rgba(229, 57, 53, 0.05)", borderColor: "rgba(229, 57, 53, 0.1)" }}
          >
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--tg-danger)] opacity-70">
              We don&apos;t want:
            </p>
            <ul className="space-y-1.5">
              {[
                "Time wasters",
                "Fake profiles",
                "Catfish",
                "People pretending to be something they're not",
                "Straight guys trolling or spying",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2 text-sm text-[var(--tg-text)]">
                  <span className="mt-0.5 shrink-0 text-[var(--tg-danger)]">
                    <XCircle className="h-4 w-4" />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Confirm */}
          <div className="mt-1 flex w-full flex-col gap-3">
            <button
              onClick={onConfirm}
              className="h-12 w-full rounded-xl text-base font-bold transition-all duration-200 active:scale-[0.98]"
              style={{ background: "var(--tg-accent)", color: "#fff" }}
              aria-label="Confirm you are a real, serious user"
            >
              I&apos;m Real, Let Me In
            </button>
          </div>

          <p className="text-[10px] text-center leading-relaxed text-[var(--tg-text-secondary)] opacity-60">
            Violating these rules = instant permanent ban. No second chances.
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
}
