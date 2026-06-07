// @ts-nocheck
// ============================================
// GNECT Feedback Form — Submit feedback/feature request
// Telegram dark theme
// ============================================

import { useState } from "react";
import { Lightbulb, MessageSquare, Send } from "lucide-react";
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
    <form onSubmit={handleSubmit} className="space-y-3">
      {/* Type toggle */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setType("feedback")}
          className={`flex-1 py-2 rounded-lg text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors ${
            type === "feedback" ? "bg-[#00a884]/20 text-[#00a884] border border-[#00a884]/30" : "bg-[#1e2f3a] text-[#8696a0]"
          }`}
        >
          <MessageSquare className="w-4 h-4" /> Feedback
        </button>
        <button
          type="button"
          onClick={() => setType("feature_request")}
          className={`flex-1 py-2 rounded-lg text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors ${
            type === "feature_request" ? "bg-[#ffd54f]/20 text-[#ffd54f] border border-[#ffd54f]/30" : "bg-[#1e2f3a] text-[#8696a0]"
          }`}
        >
          <Lightbulb className="w-4 h-4" /> Feature Request
        </button>
      </div>

      {/* Content */}
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder={type === "feedback" ? "Share your thoughts..." : "Describe the feature you'd like..."}
        rows={4}
        maxLength={1000}
        className="w-full bg-[#1e2f3a] text-[#e9edef] text-sm rounded-lg px-3 py-2.5 outline-none placeholder:text-[#8696a0]/50 resize-none focus:ring-1 focus:ring-[#00a884]/30"
      />
      <div className="flex items-center justify-between">
        <span className="text-[10px] text-[#8696a0]">Rate limit: 3 per day</span>
        <span className={`text-[10px] ${content.length > 900 ? "text-[#ff6b6b]" : "text-[#8696a0]"}`}>{content.length}/1000</span>
      </div>

      {/* Submit */}
      <button
        type="submit"
        disabled={!content.trim() || submitting}
        className="w-full py-2.5 rounded-lg bg-[#00a884] text-[#0a1014] text-sm font-semibold disabled:opacity-30 active:scale-[0.98] transition-transform flex items-center justify-center gap-2"
      >
        <Send className="w-4 h-4" />
        {submitting ? "Submitting..." : "Submit"}
      </button>
    </form>
  );
}
