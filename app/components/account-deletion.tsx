// @ts-nocheck
// ============================================
// GNECT Account Deletion — Soft or nuclear delete
// "Dark Bluish Telegram-Style with Ninja Glassmorphism"
// ============================================

import { useState } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, Trash2, ShieldOff, Zap, ArrowLeft } from "lucide-react";
import { authFetch } from "~/lib/store";
import { toast } from "sonner";

export function AccountDeletion({ onDeleted }: { onDeleted: () => void }) {
  const [step, setStep] = useState<"choose" | "confirm">("choose");
  const [deleteType, setDeleteType] = useState<"soft" | "nuclear">("soft");
  const [confirmNickname, setConfirmNickname] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleDelete = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const res = await authFetch("/api/account/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: deleteType, confirmNickname }),
      });
      const data = await res.json();
      if (data.ok) {
        toast.success(data.message);
        onDeleted();
      } else {
        toast.error(data.error);
      }
    } catch {
      toast.error("Failed to delete account");
    } finally {
      setSubmitting(false);
    }
  };

  if (step === "confirm") {
    return (
      <div className="space-y-4">
        {/* Danger warning */}
        <motion.div
          initial={{ opacity: 0, y: -5 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-start gap-3 p-3.5 rounded-xl"
          style={{
            background: "var(--tg-danger-soft)",
            border: "1px solid rgba(255,71,87,0.2)",
          }}
        >
          <div
            className="shrink-0 w-9 h-9 rounded-xl flex items-center justify-center"
            style={{ background: "rgba(255,71,87,0.15)" }}
          >
            <AlertTriangle className="w-4 h-4" style={{ color: "var(--tg-danger)" }} />
          </div>
          <div>
            <p className="text-sm font-bold" style={{ color: "var(--tg-danger)" }}>
              {deleteType === "soft" ? "Soft Delete" : "Nuclear Self-Destruct"}
            </p>
            <p className="text-xs mt-1 leading-relaxed" style={{ color: "var(--tg-text-secondary)" }}>
              {deleteType === "soft"
                ? "Your account will be suspended for 30 days. You can recover by logging back in during this period."
                : "Your account and ALL data will be permanently deleted. This cannot be undone."}
            </p>
          </div>
        </motion.div>

        {/* Confirm input */}
        <div>
          <label className="text-xs font-semibold block mb-1.5" style={{ color: "var(--tg-text-secondary)" }}>
            Type your nickname to confirm
          </label>
          <input
            value={confirmNickname}
            onChange={(e) => setConfirmNickname(e.target.value)}
            placeholder="Enter your nickname"
            className="input-base"
            style={{
              borderColor: confirmNickname ? "var(--tg-danger)" : "var(--tg-border)",
              boxShadow: confirmNickname ? "0 0 0 3px var(--tg-danger-soft)" : undefined,
            }}
          />
        </div>

        {/* Action buttons */}
        <div className="flex gap-2">
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={() => setStep("choose")}
            className="btn-ghost flex-1"
          >
            <ArrowLeft className="w-4 h-4" />
            Cancel
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={handleDelete}
            disabled={!confirmNickname || submitting}
            className="flex-1 h-11 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-40"
            style={{
              background: "var(--tg-danger)",
              color: "#ffffff",
              cursor: confirmNickname && !submitting ? "pointer" : "not-allowed",
            }}
          >
            {submitting ? (
              <div
                className="h-4 w-4 border-2 rounded-full animate-spin"
                style={{ borderColor: "#ffffff", borderTopColor: "transparent" }}
              />
            ) : deleteType === "soft" ? (
              <>
                <ShieldOff className="w-4 h-4" />
                Soft Delete
              </>
            ) : (
              <>
                <Trash2 className="w-4 h-4" />
                Self-Destruct
              </>
            )}
          </motion.button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Danger zone header */}
      <div className="flex items-center gap-2 mb-1">
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center"
          style={{ background: "var(--tg-danger-soft)" }}
        >
          <AlertTriangle className="w-4 h-4" style={{ color: "var(--tg-danger)" }} />
        </div>
        <div>
          <p className="text-sm font-bold" style={{ color: "var(--tg-danger)" }}>Danger Zone</p>
          <p className="text-[10px]" style={{ color: "var(--tg-text-tertiary)" }}>These actions are irreversible</p>
        </div>
      </div>

      {/* Soft Delete */}
      <motion.button
        whileTap={{ scale: 0.98 }}
        onClick={() => { setDeleteType("soft"); setStep("confirm"); }}
        className="surface-card-interactive w-full text-left p-4"
      >
        <div className="flex items-center gap-3">
          <div
            className="shrink-0 w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ background: "var(--tg-warning-soft)" }}
          >
            <ShieldOff className="w-5 h-5" style={{ color: "var(--tg-warning)" }} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold" style={{ color: "var(--tg-text)" }}>Soft Delete</p>
            <p className="text-xs mt-0.5" style={{ color: "var(--tg-text-secondary)" }}>
              Suspend for 30 days. Recover by logging back in.
            </p>
          </div>
        </div>
      </motion.button>

      {/* Nuclear Delete */}
      <motion.button
        whileTap={{ scale: 0.98 }}
        onClick={() => { setDeleteType("nuclear"); setStep("confirm"); }}
        className="surface-card-interactive w-full text-left p-4"
        style={{
          borderColor: "rgba(255,71,87,0.15)",
        }}
      >
        <div className="flex items-center gap-3">
          <div
            className="shrink-0 w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ background: "var(--tg-danger-soft)" }}
          >
            <Trash2 className="w-5 h-5" style={{ color: "var(--tg-danger)" }} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold" style={{ color: "var(--tg-danger)" }}>Nuclear Self-Destruct</p>
            <p className="text-xs mt-0.5" style={{ color: "var(--tg-text-secondary)" }}>
              Permanently delete all data. Cannot be undone.
            </p>
          </div>
        </div>
      </motion.button>
    </div>
  );
}
