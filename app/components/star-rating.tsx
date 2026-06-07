// @ts-nocheck
// ============================================
// GNECT Star Rating — 5-star rating component
// "Dark Bluish Telegram-Style with Ninja Glassmorphism"
// ============================================

import { useState } from "react";
import { motion } from "framer-motion";
import { Star } from "lucide-react";

interface StarRatingProps {
  value: number;
  onChange?: (stars: number) => void;
  readonly?: boolean;
  size?: "sm" | "md" | "lg";
}

export function StarRating({ value, onChange, readonly = false, size = "md" }: StarRatingProps) {
  const [hoverValue, setHoverValue] = useState(0);

  const sizeClass = size === "sm" ? "w-4 h-4" : size === "lg" ? "w-7 h-7" : "w-5 h-5";
  const gapClass = size === "sm" ? "gap-0.5" : size === "lg" ? "gap-1" : "gap-0.5";

  return (
    <div className={`flex items-center ${gapClass}`}>
      {[1, 2, 3, 4, 5].map((star) => {
        const isActive = star <= (hoverValue || value);
        return (
          <motion.button
            key={star}
            type="button"
            disabled={readonly}
            onClick={() => onChange?.(star)}
            onMouseEnter={() => !readonly && setHoverValue(star)}
            onMouseLeave={() => !readonly && setHoverValue(0)}
            whileTap={!readonly ? { scale: 0.85 } : undefined}
            whileHover={!readonly ? { scale: 1.1 } : undefined}
            className={readonly ? "cursor-default" : "cursor-pointer"}
          >
            <Star
              className={`${sizeClass} transition-colors duration-150`}
              style={{
                color: isActive ? "var(--tg-accent)" : "var(--tg-text-tertiary)",
                fill: isActive ? "var(--tg-accent)" : "transparent",
              }}
            />
          </motion.button>
        );
      })}
      {value > 0 && (
        <span className="text-xs font-semibold ml-1.5" style={{ color: "var(--tg-text-secondary)" }}>
          {value}/5
        </span>
      )}
    </div>
  );
}
