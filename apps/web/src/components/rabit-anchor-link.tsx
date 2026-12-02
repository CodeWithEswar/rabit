"use client"

import type { ComponentProps } from "react"

export function RabitAnchorLink({
  href,
  onClick,
  onNavigate,
  focusTarget = false,
  ...props
}: ComponentProps<"a"> & {
  href: string
  onNavigate?: () => void
  focusTarget?: boolean
}) {
  return (
    <a
      {...props}
      href={href}
      onClick={(event) => {
        onClick?.(event)
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          !href.startsWith("#")
        )
          return
        const heading = document.getElementById(
          decodeURIComponent(href.slice(1)),
        )
        if (!heading) return
        // Preserve the current App Router entry when adding a same-page anchor.
        if (window.location.hash !== href) {
          try {
            window.history.pushState(window.history.state, "", href)
          } catch {
            return
          }
        }
        event.preventDefault()
        if (focusTarget) heading.focus({ preventScroll: true })
        onNavigate?.()
        heading.scrollIntoView({ block: "start" })
      }}
    />
  )
}
