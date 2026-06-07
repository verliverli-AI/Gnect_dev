// ============================================
// GNECT Panic Button — Phase 6 Privacy Feature
// Triple-tap header triggers panic redirect
// "Dark Bluish Telegram-Style with Ninja Glassmorphism"
// ============================================

import { useEffect, useCallback, useRef } from "react";
import { SAFE_PAGES } from "~/lib/constants";

export function usePanicTripleTap() {
  const tapRef = useRef<{ count: number; lastTap: number }>({ count: 0, lastTap: 0 });

  const handleHeaderTap = useCallback(() => {
    const now = Date.now();
    if (now - tapRef.current.lastTap < 500) {
      tapRef.current.count++;
      if (tapRef.current.count >= 3) {
        tapRef.current.count = 0;
        if (typeof window !== "undefined" && (window as any).__gnectPanic) {
          (window as any).__gnectPanic();
        }
      }
    } else {
      tapRef.current.count = 1;
    }
    tapRef.current.lastTap = now;
  }, []);

  return handleHeaderTap;
}

export function SafePagePicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  return (
    <div className="space-y-3">
      <div>
        <p className="text-sm font-semibold" style={{ color: "var(--tg-text)" }}>
          Panic Button Safe Page
        </p>
        <p className="text-xs mt-0.5" style={{ color: "var(--tg-text-secondary)" }}>
          Where to redirect when panic button is pressed (triple-tap header)
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {SAFE_PAGES.map((page) => (
          <button
            key={page.id}
            onClick={() => onChange(page.id)}
            className={`chip ${value === page.id ? "chip-active" : "chip-default"}`}
          >
            {page.name}
          </button>
        ))}
      </div>
    </div>
  );
}
