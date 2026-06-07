// ============================================
// GNECT Geometric Avatar — SVG Deterministic Avatar
// Generates unique geometric patterns from nickname
// "Dark Bluish Telegram-Style with Ninja Glassmorphism"
// ============================================

import { useMemo } from "react";

const GRADIENT_PALETTES = [
  ["#059669", "#34d399"],
  ["#0d9488", "#5eead4"],
  ["#16a34a", "#86efac"],
  ["#ca8a04", "#fde047"],
  ["#dc2626", "#fca5a5"],
  ["#d97706", "#fdba74"],
  ["#065f46", "#6ee7b7"],
  ["#9f1239", "#fda4af"],
  ["#854d0e", "#fde68a"],
  ["#166534", "#bbf7d0"],
  ["#00d4aa", "#00e6b8"],
  ["#0891b2", "#67e8f9"],
];

function hashNickname(nickname: string): number {
  let hash = 0;
  for (let i = 0; i < nickname.length; i++) {
    const ch = nickname.charCodeAt(i);
    hash = ((hash << 5) - hash + ch) | 0;
    hash = (hash * 2654435761) | 0;
  }
  return Math.abs(hash);
}

type PatternType = "overlapping-circles" | "diamond" | "hexagon" | "layered-circles";
const PATTERN_TYPES: PatternType[] = ["overlapping-circles", "diamond", "hexagon", "layered-circles"];

function OverlappingCircles({ color1, color2, rotation }: { color1: string; color2: string; rotation: number }) {
  return (
    <g transform={`rotate(${rotation}, 50, 50)`}>
      <circle cx="35" cy="38" r="28" fill={color1} opacity="0.7" />
      <circle cx="65" cy="38" r="28" fill={color2} opacity="0.7" />
      <circle cx="50" cy="62" r="28" fill={color1} opacity="0.5" />
      <circle cx="40" cy="30" r="8" fill="white" opacity="0.12" />
    </g>
  );
}

function Diamond({ color1, color2, rotation }: { color1: string; color2: string; rotation: number }) {
  return (
    <g transform={`rotate(${rotation}, 50, 50)`}>
      <rect x="22" y="22" width="56" height="56" rx="4" fill={color1} opacity="0.85" transform="rotate(45, 50, 50)" />
      <rect x="32" y="32" width="36" height="36" rx="3" fill={color2} opacity="0.7" transform="rotate(45, 50, 50)" />
      <circle cx="50" cy="50" r="10" fill={color1} opacity="0.9" />
      <circle cx="38" cy="34" r="6" fill="white" opacity="0.1" />
    </g>
  );
}

function HexagonPattern({ color1, color2, rotation }: { color1: string; color2: string; rotation: number }) {
  const hexPoints = (cx: number, cy: number, r: number) => {
    const pts: string[] = [];
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI / 3) * i - Math.PI / 2;
      pts.push(`${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`);
    }
    return pts.join(" ");
  };
  return (
    <g transform={`rotate(${rotation}, 50, 50)`}>
      <polygon points={hexPoints(50, 50, 34)} fill={color1} opacity="0.85" />
      <polygon points={hexPoints(54, 46, 20)} fill={color2} opacity="0.7" />
      <circle cx="50" cy="50" r="5" fill={color1} opacity="0.9" />
      <circle cx="42" cy="38" r="5" fill="white" opacity="0.1" />
    </g>
  );
}

function LayeredCircles({ color1, color2, rotation }: { color1: string; color2: string; rotation: number }) {
  return (
    <g transform={`rotate(${rotation}, 50, 50)`}>
      <circle cx="50" cy="50" r="36" fill={color1} opacity="0.6" />
      <circle cx="50" cy="50" r="26" fill={color2} opacity="0.7" />
      <circle cx="50" cy="50" r="16" fill={color1} opacity="0.85" />
      <circle cx="50" cy="50" r="5" fill={color2} opacity="0.9" />
      <circle cx="42" cy="38" r="6" fill="white" opacity="0.1" />
    </g>
  );
}

function renderPattern(type: PatternType, color1: string, color2: string, rotation: number) {
  switch (type) {
    case "overlapping-circles": return <OverlappingCircles color1={color1} color2={color2} rotation={rotation} />;
    case "diamond": return <Diamond color1={color1} color2={color2} rotation={rotation} />;
    case "hexagon": return <HexagonPattern color1={color1} color2={color2} rotation={rotation} />;
    case "layered-circles": return <LayeredCircles color1={color1} color2={color2} rotation={rotation} />;
  }
}

export interface GeometricAvatarProps {
  nickname: string;
  size?: number | string;
  className?: string;
}

export function GeometricAvatar({ nickname, size = 72, className = "" }: GeometricAvatarProps) {
  const { gradientIndex, patternType, rotation } = useMemo(() => {
    const h = hashNickname(nickname);
    const gradientIndex = h % GRADIENT_PALETTES.length;
    const patternIndex = Math.floor(h / GRADIENT_PALETTES.length) % PATTERN_TYPES.length;
    const patternType = PATTERN_TYPES[patternIndex];
    const rotationOptions = [0, 15, 30, 45];
    const rotationIndex = Math.floor(h / (GRADIENT_PALETTES.length * PATTERN_TYPES.length)) % rotationOptions.length;
    const rotation = rotationOptions[rotationIndex];
    return { gradientIndex, patternType, rotation };
  }, [nickname]);

  const [color1, color2] = GRADIENT_PALETTES[gradientIndex];
  const dimension = typeof size === "number" ? `${size}px` : size;

  return (
    <svg
      viewBox="0 0 100 100"
      xmlns="http://www.w3.org/2000/svg"
      width={dimension}
      height={dimension}
      className={`shrink-0 ${className}`}
      style={{
        minWidth: dimension,
        minHeight: dimension,
        borderRadius: "var(--radius-xl)",
        overflow: "hidden",
        filter: "drop-shadow(0 2px 8px rgba(0,0,0,0.3))",
      }}
      aria-label={`Avatar for ${nickname}`}
      role="img"
    >
      <defs>
        <radialGradient id={`bg-${nickname}`} cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor={color2} stopOpacity="0.4" />
          <stop offset="100%" stopColor={color1} stopOpacity="0.15" />
        </radialGradient>
        <radialGradient id={`vignette-${nickname}`} cx="50%" cy="50%" r="50%">
          <stop offset="60%" stopColor="transparent" />
          <stop offset="100%" stopColor="black" stopOpacity="0.08" />
        </radialGradient>
        {/* Accent glow filter */}
        <filter id={`glow-${nickname}`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>
      <rect width="100" height="100" fill={`url(#bg-${nickname})`} />
      <rect width="100" height="100" fill={color1} opacity="0.08" />
      <g filter={`url(#glow-${nickname})`}>
        {renderPattern(patternType, color1, color2, rotation)}
      </g>
      <rect width="100" height="100" fill={`url(#vignette-${nickname})`} />
      {/* Subtle accent border */}
      <rect
        width="100"
        height="100"
        fill="none"
        stroke="var(--tg-accent)"
        strokeWidth="0.5"
        strokeOpacity="0.15"
        rx="0"
      />
    </svg>
  );
}
