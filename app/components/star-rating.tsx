// @ts-nocheck
// ============================================
// GNECT Star Rating — 5-star rating component
// Telegram dark theme
// ============================================

import { useState } from "react";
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

  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={readonly}
          onClick={() => onChange?.(star)}
          onMouseEnter={() => !readonly && setHoverValue(star)}
          onMouseLeave={() => !readonly && setHoverValue(0)}
          className={`transition-transform ${readonly ? "cursor-default" : "cursor-pointer active:scale-90"}`}
        >
          <Star
            className={`${sizeClass} transition-colors ${
              star <= (hoverValue || value)
                ? "text-[#ffd54f] fill-[#ffd54f]"
                : "text-[#8696a0]/30"
            }`}
          />
        </button>
      ))}
      {value > 0 && (
        <span className="text-xs text-[#8696a0] ml-1">{value}/5</span>
      )}
    </div>
  );
}
