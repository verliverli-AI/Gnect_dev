// @ts-nocheck
// ============================================
// GNECT Create Post Sheet — Create anonymous community post
// Telegram dark theme
// ============================================

import { useState } from "react";
import { motion } from "framer-motion";
import { X, Send, AlertTriangle } from "lucide-react";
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
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        className="w-full max-w-lg bg-[#0d161b] rounded-t-2xl border-t border-[#1e2f3a]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#1e2f3a]">
          <h3 className="text-base font-bold text-[#e9edef]">Create Post</h3>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-[#1e2f3a] transition-colors">
            <X className="w-4 h-4 text-[#8696a0]" />
          </button>
        </div>

        {/* Form */}
        <div className="px-4 py-3 space-y-3">
          {/* Category toggle */}
          <div className="flex gap-2">
            <button
              onClick={() => setCategory("SFW")}
              className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-colors ${
                category === "SFW"
                  ? "bg-[#00a884]/20 text-[#00a884] border border-[#00a884]/30"
                  : "bg-[#1e2f3a] text-[#8696a0] border border-transparent"
              }`}
            >
              SFW
            </button>
            <button
              onClick={() => setCategory("NSFW")}
              className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-colors ${
                category === "NSFW"
                  ? "bg-[#ff6b6b]/20 text-[#ff6b6b] border border-[#ff6b6b]/30"
                  : "bg-[#1e2f3a] text-[#8696a0] border border-transparent"
              }`}
            >
              NSFW 🔞
            </button>
          </div>

          {category === "NSFW" && (
            <div className="flex items-start gap-2 px-3 py-2 rounded-lg bg-[#ff6b6b]/10 border border-[#ff6b6b]/20">
              <AlertTriangle className="w-4 h-4 text-[#ff6b6b] shrink-0 mt-0.5" />
              <p className="text-xs text-[#ff6b6b]">NSFW content must follow community guidelines. No illegal content.</p>
            </div>
          )}

          {/* Region tag (optional) */}
          <input
            value={regionTag}
            onChange={(e) => setRegionTag(e.target.value)}
            placeholder="Region tag (optional, e.g. Dubai Marina)"
            className="w-full bg-[#1e2f3a] text-[#e9edef] text-sm rounded-lg px-3 py-2.5 outline-none placeholder:text-[#8696a0]/50 focus:ring-1 focus:ring-[#00a884]/30"
          />

          {/* Content */}
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="What's on your mind? (anonymous)"
            rows={4}
            maxLength={2000}
            className="w-full bg-[#1e2f3a] text-[#e9edef] text-sm rounded-lg px-3 py-2.5 outline-none placeholder:text-[#8696a0]/50 resize-none focus:ring-1 focus:ring-[#00a884]/30"
          />
          <div className="flex items-center justify-between text-[10px] text-[#8696a0]">
            <span>Posts auto-delete after 7 days</span>
            <span className={content.length > 1800 ? "text-[#ff6b6b]" : ""}>
              {content.length}/2000
            </span>
          </div>

          {/* Daily limit */}
          <div className="flex items-center gap-2 text-xs text-[#8696a0]">
            <span>Daily posts: {dailyCount}/{dailyLimit}</span>
            <div className="flex-1 h-1 bg-[#1e2f3a] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#00a884] rounded-full transition-all"
                style={{ width: `${Math.min(100, (dailyCount / dailyLimit) * 100)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Submit */}
        <div className="px-4 py-3 border-t border-[#1e2f3a]">
          <button
            onClick={handleSubmit}
            disabled={!canPost || submitting}
            className="w-full py-2.5 rounded-lg bg-[#00a884] text-[#0a1014] text-sm font-semibold disabled:opacity-30 active:scale-[0.98] transition-transform flex items-center justify-center gap-2"
          >
            {submitting ? (
              <div className="animate-spin h-4 w-4 border-2 border-[#0a1014] border-t-transparent rounded-full" />
            ) : (
              <>
                <Send className="w-4 h-4" />
                Post Anonymously
              </>
            )}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
