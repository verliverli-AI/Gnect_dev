// @ts-nocheck
// ============================================
// GNECT Feedback Form — Submit feedback/feature request
// "Dark Bluish Telegram-Style with Ninja Glassmorphism"
// ============================================

import { useState } from "react";
import { motion } from "framer-motion";
import { Lightbulb, MessageSquare, Send, Zap } from "lucide-react";
import { authFetch } from "~/lib/store";
import { toast } from "sonner";

export function FeedbackForm() {
  const [type, setType] = useState<"feedback" | "feature_request">("feedback");
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || submitting) return;
    setSubmitting(true);
    try {
      const res = await authFetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, content: content.trim() }),
      });
      const data = await res.json();
      if (data.ok) {
        toast.success("Thank you for your feedback!");
        setContent("");
      } else {
        toast.error(data.error);
      }
    } catch {
      toast.error("Failed to submit feedback");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Type selection with chips */}
      <div>
        <p className="text-xs font-semibold mb-2" style={{ color: "var(--tg-text-secondary)" }}>
          Category
        </p>
        <div className="flex gap-2">
          <motion.button
            whileTap={{ scale: 0.95 }}
            type="button"
            onClick={() => setType("feedback")}
            className={`chip gap-1.5 ${
              type === "feedback" ? "chip-active" : "chip-default"
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Feedback
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.95 }}
            type="button"
            onClick={() => setType("feature_request")}
            className={`chip gap-1.5 ${
              type === "feature_request"
                ? "chip-active"
                : "chip-default"
            }`}
          >
            <Lightbulb className="w-3.5 h-3.5" />
            Feature Request
          </motion.button>
        </div>
      </div>

      {/* Content textarea */}
      <div>
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={type === "feedback" ? "Share your thoughts..." : "Describe the feature you'd like..."}
          rows={4}
          maxLength={1000}
          className="input-base resize-none"
          style={{ height: "auto", paddingTop: "0.75rem", paddingBottom: "0.75rem" }}
        />
        <div className="flex items-center justify-between mt-1.5">
          <span className="text-[10px] font-medium" style={{ color: "var(--tg-text-tertiary)" }}>
            <Zap className="w-3 h-3 inline mr-0.5" style={{ color: "var(--tg-accent)" }} />
            Rate limit: 3 per day
          </span>
          <span
            className="text-[10px] font-medium"
            style={{ color: content.length > 900 ? "var(--tg-danger)" : "var(--tg-text-tertiary)" }}
          >
            {content.length}/1000
          </span>
        </div>
      </div>

      {/* Submit */}
      <motion.button
        whileTap={{ scale: 0.97 }}
        type="submit"
        disabled={!content.trim() || submitting}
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
            Submit
          </>
        )}
      </motion.button>
    </form>
  );
}
