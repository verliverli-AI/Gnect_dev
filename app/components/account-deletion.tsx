// @ts-nocheck
// ============================================
// GNECT Account Deletion — Soft or nuclear delete
// Telegram dark theme
// ============================================

import { useState } from "react";
import { AlertTriangle, Trash2, ShieldOff } from "lucide-react";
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
        <div className="flex items-start gap-2 px-3 py-2 rounded-lg bg-[#ff6b6b]/10 border border-[#ff6b6b]/20">
          <AlertTriangle className="w-4 h-4 text-[#ff6b6b] shrink-0 mt-0.5" />
          <div>
            <p className="text-sm text-[#ff6b6b] font-semibold">
              {deleteType === "soft" ? "Soft Delete" : "Nuclear Self-Destruct"}
            </p>
            <p className="text-xs text-[#ff6b6b]/80 mt-1">
              {deleteType === "soft"
                ? "Your account will be suspended for 30 days. You can recover by logging back in during this period."
                : "Your account and ALL data will be permanently deleted. This cannot be undone."}
            </p>
          </div>
        </div>

        <div>
          <label className="text-xs text-[#8696a0] block mb-1">
            Type your nickname to confirm
          </label>
          <input
            value={confirmNickname}
            onChange={(e) => setConfirmNickname(e.target.value)}
            placeholder="Enter your nickname"
            className="w-full bg-[#1e2f3a] text-[#e9edef] text-sm rounded-lg px-3 py-2.5 outline-none placeholder:text-[#8696a0]/50"
          />
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setStep("choose")}
            className="flex-1 py-2.5 rounded-lg bg-[#1e2f3a] text-[#8696a0] text-sm font-semibold"
          >
            Cancel
          </button>
          <button
            onClick={handleDelete}
            disabled={!confirmNickname || submitting}
            className="flex-1 py-2.5 rounded-lg bg-[#ff6b6b] text-white text-sm font-semibold disabled:opacity-30"
          >
            {submitting ? "Deleting..." : deleteType === "soft" ? "Soft Delete" : "Self-Destruct"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Soft Delete */}
      <button
        onClick={() => { setDeleteType("soft"); setStep("confirm"); }}
        className="w-full text-left p-3 rounded-lg bg-[#1e2f3a] hover:bg-[#1e2f3a]/80 transition-colors"
      >
        <div className="flex items-center gap-2 mb-1">
          <ShieldOff className="w-4 h-4 text-[#ff9800]" />
          <span className="text-sm font-semibold text-[#e9edef]">Soft Delete</span>
        </div>
        <p className="text-xs text-[#8696a0]">Suspend your account for 30 days. You can recover it by logging back in.</p>
      </button>

      {/* Nuclear Delete */}
      <button
        onClick={() => { setDeleteType("nuclear"); setStep("confirm"); }}
        className="w-full text-left p-3 rounded-lg bg-[#1e2f3a] hover:bg-[#ff6b6b]/5 border border-[#ff6b6b]/10 transition-colors"
      >
        <div className="flex items-center gap-2 mb-1">
          <Trash2 className="w-4 h-4 text-[#ff6b6b]" />
          <span className="text-sm font-semibold text-[#ff6b6b]">Nuclear Self-Destruct</span>
        </div>
        <p className="text-xs text-[#8696a0]">Permanently delete your account and all data. This cannot be undone.</p>
      </button>
    </div>
  );
}
