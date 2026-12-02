"use client"

import * as React from "react"
import { Icon, type IconName } from "../icons"
import { cn } from "../lib/utils"

export const levelEmblemSizes = [16, 24, 32, 48, 64, 96, 128, 192] as const
export type LevelEmblemSize = (typeof levelEmblemSizes)[number]

export type LevelEmblemVariant =
  | "foundation"
  | "explorer"
  | "builder"
  | "algorithmist"
  | "architect"
  | "elite"

export function resolveEmblemVariantForLevel(level: number): LevelEmblemVariant {
  if (level >= 80) return "elite"
  if (level >= 40) return "architect"
  if (level >= 20) return "algorithmist"
  if (level >= 10) return "builder"
  if (level >= 5) return "explorer"
  return "foundation"
}

export interface LevelEmblemProps {
  level: number
  rank?: string
  size?: LevelEmblemSize
  variant?: LevelEmblemVariant
  animated?: boolean
  showLevel?: boolean
  className?: string
}

/**
 * Deterministic original geometric SVG level emblem.
 * Uses fine metallic edge hierarchy and theme-aware obsidian/graphite surfaces.
 */
export function LevelEmblem({
  level,
  rank,
  size = 48,
  variant,
  animated = false,
  showLevel = true,
  className,
}: LevelEmblemProps) {
  const uid = React.useId().replace(/:/g, "")
  const safeLevel = Math.max(1, Math.floor(level))
  const resolvedVariant = variant ?? resolveEmblemVariantForLevel(safeLevel)
  const displayNumber = showLevel && size >= 24

  const metallicStops: Record<
    LevelEmblemVariant,
    { start: string; mid: string; end: string; glow: string; glowOpacity: number }
  > = {
    foundation: {
      start: "var(--border-strong)",
      mid: "var(--foreground)",
      end: "var(--border)",
      glow: "var(--foreground)",
      glowOpacity: 0.08,
    },
    explorer: {
      start: "var(--text-secondary)",
      mid: "var(--foreground)",
      end: "var(--border-strong)",
      glow: "var(--foreground)",
      glowOpacity: 0.12,
    },
    builder: {
      start: "#94a3b8",
      mid: "#e2e8f0",
      end: "#475569",
      glow: "#94a3b8",
      glowOpacity: 0.2,
    },
    algorithmist: {
      start: "#60a5fa",
      mid: "#dbeafe",
      end: "#3b82f6",
      glow: "#60a5fa",
      glowOpacity: 0.22,
    },
    architect: {
      start: "#a78bfa",
      mid: "#ede9fe",
      end: "#6d28d9",
      glow: "#a78bfa",
      glowOpacity: 0.22,
    },
    elite: {
      start: "#f59e0b",
      mid: "#fef3c7",
      end: "#b45309",
      glow: "#f59e0b",
      glowOpacity: 0.24,
    },
  }

  const palette = metallicStops[resolvedVariant]
  const fontSize =
    size >= 128
      ? 26
      : size >= 96
        ? 24
        : size >= 64
          ? 24
          : size >= 48
            ? 24
            : size >= 32
              ? 25
              : 28

  return (
    <span
      className={cn("ui-level-emblem", className)}
      data-variant={resolvedVariant}
      data-animated={animated ? "true" : undefined}
      style={{ width: size, height: size }}
      role="img"
      aria-label={rank ? `Level ${safeLevel} · ${rank}` : `Level ${safeLevel}`}
    >
      <svg
        viewBox="0 0 100 100"
        width={size}
        height={size}
        fill="none"
        aria-hidden="true"
        className="ui-level-emblem-svg"
      >
        <defs>
          <linearGradient id={`rim-${uid}`} x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={palette.start} />
            <stop offset="50%" stopColor={palette.mid} />
            <stop offset="100%" stopColor={palette.end} />
          </linearGradient>
          <radialGradient id={`core-${uid}`} cx="50%" cy="42%" r="60%">
            <stop offset="0%" stopColor={palette.glow} stopOpacity={palette.glowOpacity} />
            <stop offset="100%" stopColor={palette.glow} stopOpacity={0} />
          </radialGradient>
          <clipPath id={`clip-${uid}`}>
            <polygon points="50,6 88,28 88,72 50,94 12,72 12,28" />
          </clipPath>
        </defs>

        {/* Theme-aware base surface & metallic outer hexagon frame */}
        <polygon
          points="50,6 88,28 88,72 50,94 12,72 12,28"
          fill="var(--surface-panel)"
        />
        <polygon
          points="50,6 88,28 88,72 50,94 12,72 12,28"
          fill={`url(#core-${uid})`}
          stroke={`url(#rim-${uid})`}
          strokeWidth={size <= 24 ? 5 : 2.6}
          strokeLinejoin="round"
          className="ui-emblem-outer-frame"
        />

        {/* Rank-specific inner geometry */}
        {resolvedVariant === "foundation" && (
          <>
            <polygon
              points="50,15 80,32 80,68 50,85 20,68 20,32"
              stroke="var(--border)"
              strokeWidth="1.2"
              strokeOpacity="0.65"
            />
            <line x1="50" y1="10" x2="50" y2="17" stroke={`url(#rim-${uid})`} strokeWidth="1.5" />
            <line x1="50" y1="83" x2="50" y2="90" stroke={`url(#rim-${uid})`} strokeWidth="1.5" />
          </>
        )}

        {resolvedVariant === "explorer" && (
          <>
            <polygon
              points="50,14 81,32 81,68 50,86 19,68 19,32"
              stroke={`url(#rim-${uid})`}
              strokeWidth="1.4"
              strokeOpacity="0.72"
            />
            <circle cx="50" cy="14" r="2.2" fill={`url(#rim-${uid})`} />
            <circle cx="50" cy="86" r="2.2" fill={`url(#rim-${uid})`} />
            <circle cx="19" cy="50" r="1.8" fill={`url(#rim-${uid})`} />
            <circle cx="81" cy="50" r="1.8" fill={`url(#rim-${uid})`} />
          </>
        )}

        {resolvedVariant === "builder" && (
          <>
            <polygon
              points="50,14 81,32 81,68 50,86 19,68 19,32"
              stroke={`url(#rim-${uid})`}
              strokeWidth="1.5"
              strokeOpacity="0.78"
            />
            <polygon
              points="50,22 74,50 50,78 26,50"
              stroke={`url(#rim-${uid})`}
              strokeWidth="1.15"
              strokeOpacity="0.52"
              className="ui-emblem-inner-draw"
            />
          </>
        )}

        {resolvedVariant === "algorithmist" && (
          <>
            <circle
              cx="50"
              cy="50"
              r="30"
              stroke={`url(#rim-${uid})`}
              strokeWidth="1.3"
              strokeDasharray="4 3"
              strokeOpacity="0.7"
            />
            <path
              d="M50 18 L77 35 L77 65 L50 82 L23 65 L23 35 Z"
              stroke={`url(#rim-${uid})`}
              strokeWidth="1.3"
              strokeOpacity="0.75"
              className="ui-emblem-inner-draw"
            />
            <circle cx="50" cy="18" r="2.4" fill={`url(#rim-${uid})`} />
            <circle cx="77" cy="35" r="2.2" fill={`url(#rim-${uid})`} />
            <circle cx="77" cy="65" r="2.2" fill={`url(#rim-${uid})`} />
            <circle cx="50" cy="82" r="2.4" fill={`url(#rim-${uid})`} />
            <circle cx="23" cy="65" r="2.2" fill={`url(#rim-${uid})`} />
            <circle cx="23" cy="35" r="2.2" fill={`url(#rim-${uid})`} />
          </>
        )}

        {resolvedVariant === "architect" && (
          <>
            <circle cx="50" cy="50" r="32" stroke={`url(#rim-${uid})`} strokeWidth="1.4" strokeOpacity="0.78" />
            <polygon
              points="50,16 79,33 79,67 50,84 21,67 21,33"
              stroke={`url(#rim-${uid})`}
              strokeWidth="1.35"
              className="ui-emblem-inner-draw"
            />
            <line x1="21" y1="33" x2="79" y2="33" stroke={`url(#rim-${uid})`} strokeWidth="0.9" strokeOpacity="0.45" />
            <line x1="21" y1="67" x2="79" y2="67" stroke={`url(#rim-${uid})`} strokeWidth="0.9" strokeOpacity="0.45" />
            <circle cx="50" cy="16" r="2.5" fill={`url(#rim-${uid})`} />
            <circle cx="50" cy="84" r="2.5" fill={`url(#rim-${uid})`} />
          </>
        )}

        {resolvedVariant === "elite" && (
          <>
            <polygon
              points="50,12 83,31 83,69 50,88 17,69 17,31"
              stroke={`url(#rim-${uid})`}
              strokeWidth="1.8"
            />
            <circle cx="50" cy="50" r="30" stroke={`url(#rim-${uid})`} strokeWidth="1.2" strokeOpacity="0.82" />
            <polygon
              points="50,20 75,38 66,73 34,73 25,38"
              stroke={`url(#rim-${uid})`}
              strokeWidth="1.1"
              strokeOpacity="0.58"
              className="ui-emblem-inner-draw"
            />
            <polygon points="50,7 54,14 46,14" fill={`url(#rim-${uid})`} />
            <polygon points="50,93 54,86 46,86" fill={`url(#rim-${uid})`} />
          </>
        )}

        {/* Metallic light sweep on intentional reward animation */}
        {animated && (
          <g clipPath={`url(#clip-${uid})`}>
            <rect
              x="-60"
              y="-10"
              width="34"
              height="120"
              transform="rotate(24 50 50)"
              fill="rgba(255,255,255,0.22)"
              className="ui-emblem-light-sweep"
            />
          </g>
        )}

        {/* Center Level Numeral or Geometric Core */}
        {displayNumber ? (
          <text
            x="50"
            y="51"
            textAnchor="middle"
            dominantBaseline="central"
            fill="var(--foreground)"
            fontSize={fontSize}
            fontWeight="700"
            letterSpacing="-0.03em"
            style={{ fontVariantNumeric: "tabular-nums" }}
          >
            {safeLevel}
          </text>
        ) : (
          <polygon points="50,36 62,50 50,64 38,50" fill={`url(#rim-${uid})`} fillOpacity="0.9" />
        )}
      </svg>
    </span>
  )
}

export type AchievementEmblemShape =
  | "hex_foundation"
  | "circle_engraved"
  | "hex_double"
  | "lattice_nodes"
  | "shield_precision"
  | "elite_cut"
  | string

export type AchievementBadgeRarity =
  | "common"
  | "uncommon"
  | "rare"
  | "epic"
  | "legendary"

export type AchievementBadgeVisualState =
  | "locked"
  | "in_progress"
  | "unlocked"
  | "secret"

export interface AchievementBadgeProps {
  emblemKey?: AchievementEmblemShape
  iconName?: IconName
  rarity?: AchievementBadgeRarity
  state?: AchievementBadgeVisualState
  size?: 24 | 32 | 48 | 64 | 96 | 128
  progressRatio?: number
  animated?: boolean
  label?: string
  className?: string
}

const RARITY_STROKES: Record<
  AchievementBadgeRarity,
  { rimA: string; rimB: string; core: string; coreOpacity: number }
> = {
  common: {
    rimA: "var(--border-strong)",
    rimB: "var(--foreground)",
    core: "var(--foreground)",
    coreOpacity: 0.08,
  },
  uncommon: {
    rimA: "#94a3b8",
    rimB: "#e2e8f0",
    core: "#94a3b8",
    coreOpacity: 0.16,
  },
  rare: {
    rimA: "#60a5fa",
    rimB: "#bfdbfe",
    core: "#60a5fa",
    coreOpacity: 0.18,
  },
  epic: {
    rimA: "#a78bfa",
    rimB: "#ddd6fe",
    core: "#a78bfa",
    coreOpacity: 0.2,
  },
  legendary: {
    rimA: "#f59e0b",
    rimB: "#fde68a",
    core: "#f59e0b",
    coreOpacity: 0.2,
  },
}

/**
 * Original SVG geometric achievement badge with metallic engraving & restrained state cues.
 */
export function AchievementBadge({
  emblemKey = "hex_foundation",
  iconName = "award",
  rarity = "common",
  state = "unlocked",
  size = 48,
  progressRatio = 0,
  animated = false,
  label,
  className,
}: AchievementBadgeProps) {
  const uid = React.useId().replace(/:/g, "")
  const isLocked = state === "locked" || state === "secret"
  const palette = RARITY_STROKES[rarity]
  const clampedRatio = Math.max(0, Math.min(1, progressRatio))
  const circumference = 2 * Math.PI * 43
  const strokeDashoffset = circumference * (1 - clampedRatio)
  const glyphSize = Math.max(12, Math.round(size * 0.36))

  return (
    <span
      className={cn("ui-achievement-badge", className)}
      data-state={state}
      data-rarity={rarity}
      data-animated={animated ? "true" : undefined}
      style={{ width: size, height: size }}
      role="img"
      aria-label={label ?? `${rarity} achievement badge (${state})`}
    >
      <svg
        viewBox="0 0 100 100"
        width={size}
        height={size}
        fill="none"
        aria-hidden="true"
        className="ui-achievement-badge-svg"
      >
        <defs>
          <linearGradient id={`ach-${uid}`} x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={isLocked ? "var(--border)" : palette.rimA} />
            <stop offset="50%" stopColor={isLocked ? "var(--text-muted)" : palette.rimB} />
            <stop offset="100%" stopColor={isLocked ? "var(--border)" : palette.rimA} />
          </linearGradient>
          <clipPath id={`ach-clip-${uid}`}>
            <rect x="6" y="6" width="88" height="88" rx="18" />
          </clipPath>
        </defs>

        {/* Outer geometric frame */}
        {(emblemKey === "circle_engraved" || emblemKey === "lattice_nodes") && (
          <>
            <circle
              cx="50"
              cy="50"
              r="43"
              fill={isLocked ? "var(--surface-recessed)" : palette.core}
              fillOpacity={isLocked ? 1 : palette.coreOpacity}
              stroke={`url(#ach-${uid})`}
              strokeWidth={isLocked ? 1.8 : 2.5}
              strokeDasharray={state === "secret" ? "4 4" : undefined}
            />
            <circle
              cx="50"
              cy="50"
              r="35"
              stroke={isLocked ? "var(--border)" : `url(#ach-${uid})`}
              strokeWidth="1"
              strokeOpacity={isLocked ? 0.5 : 0.65}
            />
          </>
        )}

        {(emblemKey === "hex_foundation" || emblemKey === "hex_double" || emblemKey === "elite_cut") && (
          <>
            <polygon
              points="50,7 87,28 87,72 50,93 13,72 13,28"
              fill={isLocked ? "var(--surface-recessed)" : palette.core}
              fillOpacity={isLocked ? 1 : palette.coreOpacity}
              stroke={`url(#ach-${uid})`}
              strokeWidth={isLocked ? 1.8 : 2.5}
              strokeLinejoin="round"
              strokeDasharray={state === "secret" ? "4 4" : undefined}
            />
            {(emblemKey === "hex_double" || emblemKey === "elite_cut") && (
              <polygon
                points="50,15 79,32 79,68 50,85 21,68 21,32"
                stroke={isLocked ? "var(--border)" : `url(#ach-${uid})`}
                strokeWidth="1.15"
                strokeOpacity={isLocked ? 0.45 : 0.72}
              />
            )}
          </>
        )}

        {emblemKey === "shield_precision" && (
          <>
            <path
              d="M50 8 L84 20 V49 C84 70 68 85 50 93 C32 85 16 70 16 49 V20 Z"
              fill={isLocked ? "var(--surface-recessed)" : palette.core}
              fillOpacity={isLocked ? 1 : palette.coreOpacity}
              stroke={`url(#ach-${uid})`}
              strokeWidth={isLocked ? 1.8 : 2.5}
              strokeLinejoin="round"
              strokeDasharray={state === "secret" ? "4 4" : undefined}
            />
            <path
              d="M50 15 L77 25 V48 C77 65 64 78 50 84 C36 78 23 65 23 48 V25 Z"
              stroke={isLocked ? "var(--border)" : `url(#ach-${uid})`}
              strokeWidth="1"
              strokeOpacity={isLocked ? 0.45 : 0.65}
            />
          </>
        )}

        {emblemKey === "lattice_nodes" && !isLocked && (
          <>
            <circle cx="50" cy="11" r="2.2" fill={`url(#ach-${uid})`} />
            <circle cx="89" cy="50" r="2.2" fill={`url(#ach-${uid})`} />
            <circle cx="50" cy="89" r="2.2" fill={`url(#ach-${uid})`} />
            <circle cx="11" cy="50" r="2.2" fill={`url(#ach-${uid})`} />
          </>
        )}

        {/* In-progress ring indicator */}
        {state === "in_progress" && clampedRatio > 0 && (
          <circle
            cx="50"
            cy="50"
            r="43"
            stroke="var(--foreground)"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            transform="rotate(-90 50 50)"
          />
        )}

        {animated && state === "unlocked" && (
          <g clipPath={`url(#ach-clip-${uid})`}>
            <rect
              x="-60"
              y="-10"
              width="32"
              height="120"
              transform="rotate(24 50 50)"
              fill="rgba(255,255,255,0.22)"
              className="ui-emblem-light-sweep"
            />
          </g>
        )}
      </svg>

      {/* Center Hugeicons technical glyph */}
      <span className="ui-achievement-badge-glyph" aria-hidden="true">
        <Icon
          name={state === "secret" ? "lock" : iconName}
          size={glyphSize <= 14 ? 12 : glyphSize <= 17 ? 16 : glyphSize <= 22 ? 18 : glyphSize <= 28 ? 24 : 32}
        />
      </span>
    </span>
  )
}

export interface XpProgressBarProps {
  currentXpIntoLevel: number
  requiredXpForLevel: number
  rewardDelta?: number
  size?: "xs" | "sm" | "md"
  animated?: boolean
  label?: string
  className?: string
}

export function XpProgressBar({
  currentXpIntoLevel,
  requiredXpForLevel,
  rewardDelta = 0,
  size = "md",
  animated = true,
  label = "Experience progression",
  className,
}: XpProgressBarProps) {
  const safeReq = Math.max(1, requiredXpForLevel)
  const clamped = Math.max(0, Math.min(safeReq, currentXpIntoLevel))
  const totalPct = Math.round((clamped / safeReq) * 1000) / 10
  const baseValue = Math.max(0, clamped - Math.max(0, rewardDelta))
  const basePct = Math.round((baseValue / safeReq) * 1000) / 10

  return (
    <div
      className={cn("ui-xp-progress", className)}
      data-size={size}
      data-animated={animated ? "true" : undefined}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={safeReq}
      aria-valuenow={clamped}
    >
      <div
        className="ui-xp-progress-fill"
        style={{ width: `${totalPct}%` }}
      >
        {animated && clamped > 0 && <span className="ui-xp-progress-glint" />}
      </div>
      {rewardDelta > 0 && totalPct > basePct && (
        <div
          className="ui-xp-progress-delta"
          style={{
            left: `${basePct}%`,
            width: `${Math.max(0, totalPct - basePct)}%`,
          }}
        />
      )}
    </div>
  )
}

export interface XpCounterProps {
  value: number
  durationMs?: number
  prefix?: string
  suffix?: string
  reducedMotion?: boolean
  className?: string
}

export function XpCounter({
  value,
  durationMs = 650,
  prefix = "",
  suffix = "",
  reducedMotion = false,
  className,
}: XpCounterProps) {
  const target = Math.max(0, Math.round(value))
  const [displayed, setDisplayed] = React.useState(target)
  const prevRef = React.useRef(target)

  React.useEffect(() => {
    const startVal = prevRef.current
    if (startVal === target) return
    if (
      reducedMotion ||
      typeof window === "undefined" ||
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      prevRef.current = target
      setDisplayed(target)
      return
    }

    let frame = 0
    const startTime = performance.now()
    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / Math.max(120, durationMs))
      const eased = 1 - Math.pow(1 - t, 3)
      const current = Math.round(startVal + (target - startVal) * eased)
      setDisplayed(current)
      if (t < 1) {
        frame = window.requestAnimationFrame(step)
      } else {
        prevRef.current = target
      }
    }
    frame = window.requestAnimationFrame(step)
    return () => {
      window.cancelAnimationFrame(frame)
      prevRef.current = target
    }
  }, [durationMs, reducedMotion, target])

  return (
    <span className={cn("ui-xp-counter", className)}>
      {prefix}
      {displayed.toLocaleString()}
      {suffix}
    </span>
  )
}
