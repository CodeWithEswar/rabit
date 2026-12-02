"use client"

import { Button } from "@rabit/ui"
import { Icon, type IconName } from "@rabit/ui/icons"
import { cn } from "@rabit/ui/lib/utils"
import { AnimatePresence, domAnimation, LazyMotion, m } from "motion/react"
import { useEffect, useState, type ReactNode } from "react"
import { RabitBrand } from "@/components/brand"
import { DotMatrixBackground } from "@/components/dot-matrix-background"
import {
  RabitIllustration,
  type IllustrationName,
} from "@/components/illustrations"
import { MobileActionBar } from "@/components/mobile-navigation"
import { IdentityShell } from "@/features/identity/components/identity-shell"

export type IdentityVisualScene =
  | "auth"
  | "profile"
  | "experience"
  | "interests"
  | "goals"
  | "appearance"
  | "verify"
  | "mcp"

type SceneConfig = {
  asset: IllustrationName
  alt: string
  caption: string
  subtitle: string
  symbols: readonly IconName[]
}

const sceneRegistry: Record<IdentityVisualScene, SceneConfig> = {
  auth: {
    asset: "get-started",
    alt: "Rabit leaping through a portal",
    caption: "Your next rabbit hole.",
    subtitle: "Google identity and session protection, ready when you are.",
    symbols: ["code", "terminal", "lock"],
  },
  profile: {
    asset: "welcome",
    alt: "Welcome Rabit illustration",
    caption: "Make it yours.",
    subtitle: "Pick a handle and short bio for your Rabit workspace.",
    symbols: ["user", "code", "bookmark"],
  },
  experience: {
    asset: "documentation",
    alt: "Rabit reading beside stacked books",
    caption: "Start where you are.",
    subtitle:
      "Calibrate walkthrough depth to match your engineering experience.",
    symbols: ["book", "brain", "code"],
  },
  interests: {
    asset: "no-search-results",
    alt: "Rabit exploring connected topics",
    caption: "Follow your curiosity.",
    subtitle: "Highlight systems, algorithms, and topics you want upfront.",
    symbols: ["search", "terminal", "folder"],
  },
  goals: {
    asset: "no-progress",
    alt: "Rabit at the start of a winding technical roadmap",
    caption: "Build toward something.",
    subtitle: "Set focused milestones and a pace that fits your week.",
    symbols: ["task", "award", "book"],
  },
  appearance: {
    asset: "celebrate",
    alt: "Rabit celebrating customized workspace appearance",
    caption: "Your space. Your style.",
    subtitle: "Theme tokens, font families, and reading density update live.",
    symbols: ["sun", "settings", "code"],
  },
  verify: {
    asset: "401",
    alt: "Rabit inspecting a secured authentication gate",
    caption: "Protected session.",
    subtitle: "Two-factor verification keeps your Rabit identity secured.",
    symbols: ["shield", "lock", "terminal"],
  },
  mcp: {
    asset: "welcome",
    alt: "Rabit welcoming a verified MCP connection",
    caption: "Authorize connection.",
    subtitle:
      "Review the exact permissions requested by this MCP client before granting access.",
    symbols: ["lock", "terminal", "shield"],
  },
}

export function IdentityVisualPanel({
  scene,
  className,
}: {
  scene: IdentityVisualScene
  className?: string
}) {
  const [reduced, setReduced] = useState(false)
  const config = sceneRegistry[scene]

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      typeof window.matchMedia !== "function"
    ) {
      return
    }
    const media = window.matchMedia("(prefers-reduced-motion: reduce)")
    const sync = () => setReduced(media.matches)
    sync()
    media.addEventListener("change", sync)
    return () => media.removeEventListener("change", sync)
  }, [])

  return (
    <aside
      aria-hidden="true"
      className={cn("identity-visual-panel", className)}
    >
      <DotMatrixBackground
        spacing={18}
        dotRadius={0.8}
        opacity={0.35}
        animated={!reduced}
        edgeFade
        interactive={!reduced}
      />

      <svg
        className="identity-orbit-svg"
        viewBox="0 0 400 400"
        fill="none"
        focusable="false"
      >
        <circle
          cx="200"
          cy="190"
          r="138"
          stroke="currentColor"
          strokeWidth="1"
          strokeDasharray="4 6"
          opacity="0.22"
        />
        <circle
          cx="200"
          cy="190"
          r="98"
          stroke="currentColor"
          strokeWidth="1"
          opacity="0.14"
        />
        <path
          d="M64 190 H102 M298 190 H336 M200 52 V92 M200 288 V328"
          stroke="currentColor"
          strokeWidth="1"
          opacity="0.16"
        />
      </svg>

      <div className="identity-tech-symbols">
        {config.symbols.map((iconName, idx) => (
          <span key={iconName} className="identity-tech-symbol" data-slot={idx}>
            <Icon name={iconName} size={16} />
          </span>
        ))}
      </div>

      <div className="identity-visual-stage">
        <LazyMotion features={domAnimation}>
          <AnimatePresence mode="wait" initial={false}>
            <m.div
              key={scene}
              className="identity-visual-scene"
              initial={reduced ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -6 }}
              transition={{
                duration: reduced ? 0 : 0.24,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              <div className="identity-mascot-idle">
                <RabitIllustration
                  name={config.asset}
                  size="lg"
                  decorative
                  priority
                  className="identity-visual-artwork"
                />
              </div>
              <div className="identity-visual-caption">
                <p className="identity-visual-title">{config.caption}</p>
                <p className="identity-visual-subtitle">{config.subtitle}</p>
              </div>
            </m.div>
          </AnimatePresence>
        </LazyMotion>
      </div>

      <div className="identity-visual-footnote">
        <span>Learn. Build. Evolve.</span>
      </div>
    </aside>
  )
}

export function IdentityProgress({
  current,
  total,
  stepLabel,
}: {
  current: number
  total: number
  stepLabel: string
}) {
  return (
    <div className="identity-progress">
      <div className="identity-progress-meta">
        <span>
          Step {current + 1} of {total}
        </span>
        <span className="identity-progress-step-name">{stepLabel}</span>
      </div>
      <div
        className="identity-progress-track"
        role="progressbar"
        aria-label="Onboarding progress"
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={current + 1}
        aria-valuetext={`Step ${current + 1} of ${total}: ${stepLabel}`}
      >
        {Array.from({ length: total }, (_, idx) => {
          const state =
            idx < current
              ? "complete"
              : idx === current
                ? "current"
                : "upcoming"
          return (
            <span
              key={idx}
              className="identity-progress-segment"
              data-state={state}
            />
          )
        })}
      </div>
    </div>
  )
}

export function IdentityFormActions({
  canGoBack,
  onBack,
  canSkip,
  onSkip,
  primaryLabel,
  pendingLabel,
  loading,
  disabled,
  onPrimary,
}: {
  canGoBack?: boolean
  onBack?: () => void
  canSkip?: boolean
  onSkip?: () => void
  primaryLabel: string
  pendingLabel: string
  loading?: boolean
  disabled?: boolean
  onPrimary: () => void
}) {
  return (
    <MobileActionBar className="identity-onboarding-actions">
      <div className="identity-action-group">
        {canGoBack && onBack && (
          <Button
            type="button"
            variant="ghost"
            disabled={loading}
            onClick={onBack}
          >
            Back
          </Button>
        )}
      </div>

      <div className="identity-action-group">
        {canSkip && onSkip && (
          <Button
            type="button"
            variant="ghost"
            disabled={loading}
            onClick={onSkip}
          >
            Skip for now
          </Button>
        )}
        <Button
          type="button"
          variant="primary"
          loading={loading}
          loadingText={pendingLabel}
          disabled={disabled}
          className="identity-primary-submit"
          onClick={onPrimary}
        >
          {primaryLabel}
        </Button>
      </div>
    </MobileActionBar>
  )
}

export function IdentityCard({
  scene,
  children,
  showBrandHeader = true,
  className,
}: {
  scene: IdentityVisualScene
  children: ReactNode
  showBrandHeader?: boolean
  className?: string
}) {
  const showCompactMobileVisual = scene === "auth" || scene === "verify"
  return (
    <section
      className={cn("identity-card", className)}
      data-mobile-visual={showCompactMobileVisual ? "compact" : "hidden"}
    >
      <div className="identity-card-inner">
        <div className="identity-form-pane">
          <div className="identity-form-container">
            {showBrandHeader && (
              <div className="identity-card-brand">
                <RabitBrand home size="sm" />
              </div>
            )}
            {children}
          </div>
        </div>
        <IdentityVisualPanel scene={scene} />
      </div>
    </section>
  )
}

export function IdentityLayout({
  authenticated = false,
  scene,
  showBrandHeader = true,
  mobileTitle,
  mobileSubtitle,
  mobileBackHref = "/docs",
  onMobileBack,
  children,
}: {
  authenticated?: boolean
  scene: IdentityVisualScene
  showBrandHeader?: boolean
  mobileTitle?: string
  mobileSubtitle?: string
  mobileBackHref?: string
  onMobileBack?: () => void
  children: ReactNode
}) {
  return (
    <IdentityShell
      authenticated={authenticated}
      mobileTitle={mobileTitle}
      mobileSubtitle={mobileSubtitle}
      mobileBackHref={mobileBackHref}
      onMobileBack={onMobileBack}
    >
      <main className="identity-split-main">
        <IdentityCard scene={scene} showBrandHeader={showBrandHeader}>
          {children}
        </IdentityCard>
      </main>
    </IdentityShell>
  )
}
