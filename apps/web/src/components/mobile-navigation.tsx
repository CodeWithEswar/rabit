"use client"

import { sanitizeInternalPath } from "@rabit/auth"
import { Icon } from "@rabit/ui/icons"
import { cn } from "@rabit/ui/lib/utils"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useState, type ReactNode } from "react"

export function resolveSafeBackAction({
  explicitHref,
  referrer,
  origin,
  historyLength,
  fallbackHref = "/docs",
  currentPathname,
}: {
  explicitHref?: string
  referrer: string
  origin: string
  historyLength: number
  fallbackHref?: string
  currentPathname: string
}): { type: "href"; href: string } | { type: "history" } {
  if (explicitHref) {
    return {
      type: "href",
      href: sanitizeInternalPath(explicitHref, fallbackHref),
    }
  }

  if (historyLength > 1 && referrer) {
    try {
      const refUrl = new URL(referrer)
      if (
        refUrl.origin === origin &&
        !refUrl.pathname.startsWith("/auth/callback") &&
        refUrl.pathname !== currentPathname
      ) {
        return { type: "history" }
      }
    } catch {
      // Invalid referrer falls through to sanitized fallback.
    }
  }

  return { type: "href", href: sanitizeInternalPath(fallbackHref, "/docs") }
}

export function NavigationBackButton({
  fallbackHref = "/docs",
  explicitHref,
  label = "Go back",
  icon = "arrow-left",
  onBack,
  className,
}: {
  fallbackHref?: string
  explicitHref?: string
  label?: string
  icon?: "arrow-left" | "close"
  onBack?: () => void
  className?: string
}) {
  const router = useRouter()
  const pathname = usePathname()

  function handleClick() {
    if (onBack) {
      onBack()
      return
    }
    const decision = resolveSafeBackAction({
      explicitHref,
      referrer: typeof document !== "undefined" ? document.referrer : "",
      origin: typeof window !== "undefined" ? window.location.origin : "",
      historyLength: typeof window !== "undefined" ? window.history.length : 0,
      fallbackHref,
      currentPathname: pathname,
    })
    if (decision.type === "history") {
      router.back()
      return
    }
    router.push(decision.href)
  }

  return (
    <button
      type="button"
      className={cn("rabit-back-button", className)}
      aria-label={label}
      onClick={handleClick}
    >
      <span className="rabit-back-button-disc" aria-hidden="true">
        <Icon name={icon} size={18} />
      </span>
    </button>
  )
}

export function MobileNavigationHeader({
  title,
  subtitle,
  leading,
  backHref,
  explicitBackHref,
  backLabel,
  onBack,
  trailing,
  className,
}: {
  title: string
  subtitle?: string
  leading?: ReactNode
  backHref?: string
  explicitBackHref?: string
  backLabel?: string
  onBack?: () => void
  trailing?: ReactNode
  className?: string
}) {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const sync = () => setScrolled(window.scrollY > 4)
    sync()
    window.addEventListener("scroll", sync, { passive: true })
    return () => window.removeEventListener("scroll", sync)
  }, [])

  return (
    <header
      className={cn("rabit-mobile-header", className)}
      data-scrolled={scrolled || undefined}
    >
      <div className="rabit-mobile-header-inner">
        <div className="rabit-mobile-header-leading">
          {leading ?? (
            <NavigationBackButton
              fallbackHref={backHref}
              explicitHref={explicitBackHref}
              label={backLabel}
              onBack={onBack}
            />
          )}
        </div>

        <div className="rabit-mobile-header-center">
          <span className="rabit-mobile-header-title">{title}</span>
          {subtitle && (
            <span className="rabit-mobile-header-subtitle">{subtitle}</span>
          )}
        </div>

        <div className="rabit-mobile-header-trailing">{trailing}</div>
      </div>
    </header>
  )
}

export function MobileActionBar({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  useEffect(() => {
    const root = document.documentElement
    root.style.setProperty("--ui-toast-clearance", "4.75rem")
    return () => {
      root.style.removeProperty("--ui-toast-clearance")
    }
  }, [])

  return (
    <div className={cn("rabit-mobile-action-bar", className)}>
      <div className="rabit-mobile-action-bar-inner">{children}</div>
    </div>
  )
}
