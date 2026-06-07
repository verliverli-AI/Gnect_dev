// @ts-nocheck
// ============================================
// GNECT Create Post Sheet — Create anonymous community post
// "Dark Bluish Telegram-Style with Ninja Glassmorphism"
// ============================================

import { useState } from "react";
import { motion } from "framer-motion";
import { X, Send, AlertTriangle, Shield } from "lucide-react";
import { authFetch } from "~/lib/store";
import { toast } from "sonner";

interface CreatePostSheetProps {
  onClose: () => void;
  onCreated: (post: any) => void;
  dailyCount: number;
  dailyLimit: number;
}

export function CreatePostSheet({ onClose, onCreated, dailyCount, dailyLimit }: CreatePostSheetProps) {
  const [content, setContent] = useState("");
  const [category, setCategory] = useState<"SFW" | "NSFW">("SFW");
  const [regionTag, setRegionTag] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const canPost = dailyCount < dailyLimit && content.trim().length > 0 && content.length <= 2000;

  const handleSubmit = async () => {
    if (!canPost || submitting) return;
    setSubmitting(true);
    try {
      const res = await authFetch("/api/community/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: content.trim(),
          category,
          region_tag: regionTag.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (data.ok) {
        onCreated(data.post);
      } else {
        toast.error(data.error);
      }
    } catch {
      toast.error("Failed to create post");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end justify-center"
      style={{ background: "rgba(0,0,0,0.6)" }}
      onClick={onClose}
    >
      <motion.div
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        className="w-full max-w-lg glass rounded-t-2xl safe-bottom"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Handle */}
        <div className="flex justify-center pt-2 pb-0">
          <div className="w-8 h-1 rounded-full" style={{ background: "var(--tg-border-light)" }} />
        </div>

        {/* Header */}
        <div
          className="flex items-center justify-between px-4 py-3"
          style={{ borderBottom: "1px solid var(--tg-border)" }}
        >
          <h3 className="text-base font-bold" style={{ color: "var(--tg-text)" }}>Create Post</h3>
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={onClose}
            className="h-8 w-8 rounded-full flex items-center justify-center"
            style={{ background: "var(--tg-surface)" }}
          >
            <X className="w-4 h-4" style={{ color: "var(--tg-text-secondary)" }} />
          </motion.button>
        </div>

        {/* Form */}
        <div className="px-4 py-4 space-y-3">
          {/* Category chips */}
          <div>
            <p className="text-xs font-semibold mb-2" style={{ color: "var(--tg-text-secondary)" }}>
              Category
            </p>
            <div className="flex gap-2">
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={() => setCategory("SFW")}
                className={`chip ${category === "SFW" ? "chip-active" : "chip-default"}`}
              >
                SFW
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={() => setCategory("NSFW")}
                className={`chip ${
                  category === "NSFW"
                    ? "chip-active"
                    : "chip-default"
                }`}
                style={category === "NSFW" ? {
                  background: "var(--tg-danger)",
                  color: "#ffffff",
                  borderColor: "transparent",
                } : undefined}
              >
                NSFW 🔞
              </motion.button>
            </div>
          </div>

          {/* NSFW warning */}
          {category === "NSFW" && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="flex items-start gap-2 p-3 rounded-xl"
              style={{
                background: "var(--tg-danger-soft)",
                border: "1px solid rgba(255,71,87,0.2)",
              }}
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" style={{ color: "var(--tg-danger)" }} />
              <p className="text-xs leading-relaxed" style={{ color: "var(--tg-danger)" }}>
                NSFW content must follow community guidelines. No illegal content.
              </p>
            </motion.div>
          )}

          {/* Region tag */}
          <input
            value={regionTag}
            onChange={(e) => setRegionTag(e.target.value)}
            placeholder="Region tag (optional, e.g. Dubai Marina)"
            className="input-base"
          />

          {/* Content textarea */}
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="What's on your mind? (anonymous)"
            rows={4}
            maxLength={2000}
            className="input-base resize-none"
            style={{ height: "auto", paddingTop: "0.75rem", paddingBottom: "0.75rem" }}
          />
          <div className="flex items-center justify-between text-[10px] font-medium">
            <span style={{ color: "var(--tg-text-tertiary)" }}>
              <Shield className="w-3 h-3 inline mr-0.5" style={{ color: "var(--tg-accent)" }} />
              Posts auto-delete after 7 days
            </span>
            <span style={{ color: content.length > 1800 ? "var(--tg-danger)" : "var(--tg-text-tertiary)" }}>
              {content.length}/2000
            </span>
          </div>

          {/* Daily limit progress */}
          <div className="flex items-center gap-2 text-xs font-medium" style={{ color: "var(--tg-text-secondary)" }}>
            <span>Daily: {dailyCount}/{dailyLimit}</span>
            <div
              className="flex-1 h-1.5 rounded-full overflow-hidden"
              style={{ background: "var(--tg-bg-secondary)" }}
            >
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(100, (dailyCount / dailyLimit) * 100)}%` }}
                className="h-full rounded-full"
                style={{
                  background: dailyCount >= dailyLimit ? "var(--tg-danger)" : "var(--tg-accent)",
                }}
              />
            </div>
          </div>
        </div>

        {/* Submit */}
        <div className="px-4 py-3" style={{ borderTop: "1px solid var(--tg-border)" }}>
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={handleSubmit}
            disabled={!canPost || submitting}
            className="btn-primary w-full"
          >
            {submitting ? (
              <div
                className="h-4 w-4 border-2 rounded-full animate-spin"
                style={{ borderColor: "var(--tg-bg)", borderTopColor: "transparent" }}
              />
            ) : (
              <>
                <Send className="w-4 h-4" />
                Post Anonymously
              </>
            )}
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
}
