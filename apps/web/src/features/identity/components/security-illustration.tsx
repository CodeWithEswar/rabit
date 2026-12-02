"use client"

import { cn } from "@rabit/ui/lib/utils"
import {
  RabitIllustration,
  type IllustrationName,
} from "@/components/illustrations"

export type SecurityIllustrationVariant =
  "intro" | "setup" | "verify" | "recovery" | "success"

const variantAssets: Record<SecurityIllustrationVariant, IllustrationName> = {
  intro: "403",
  setup: "login",
  verify: "login",
  recovery: "401",
  success: "success",
}

const variantStatusText: Record<SecurityIllustrationVariant, string> = {
  intro: "Authenticator required",
  setup: "TOTP enrollment",
  verify: "AAL2 challenge",
  recovery: "Recovery readiness",
  success: "Protection active",
}

/**
 * Monochrome dotted-grid Rabit mascot illustration panel for security & MFA steps.
 * Adapts automatically across light, dark, and custom themes via RabitIllustration.
 */
export function SecurityIllustration({
  variant = "intro",
  compact = false,
  className,
}: {
  variant?: SecurityIllustrationVariant
  compact?: boolean
  className?: string
}) {
  const assetName = variantAssets[variant]

  return (
    <div
      className={cn("identity-sec-illustration", className)}
      data-variant={variant}
      data-compact={compact ? "true" : undefined}
      aria-hidden="true"
    >
      <div className="identity-sec-illustration-grid" />
      <div className="identity-sec-illustration-glow" />
      <div className="identity-sec-illustration-emblem">
        <RabitIllustration
          name={assetName}
          size={compact ? "sm" : "md"}
          className="identity-sec-illustration-artwork"
          decorative
          animate
        />
      </div>
      {!compact && (
        <span className="identity-sec-illustration-caption">
          {variantStatusText[variant]}
        </span>
      )}
    </div>
  )
}
