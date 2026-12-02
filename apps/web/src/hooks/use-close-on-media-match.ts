"use client"

import { useEffect, useRef } from "react"

/**
 * Closes transient mobile overlays when the viewport crosses to a desktop breakpoint.
 */
export function useCloseOnMediaMatch(
  query: string,
  active: boolean,
  onMatch: () => void,
) {
  const onMatchRef = useRef(onMatch)

  useEffect(() => {
    onMatchRef.current = onMatch
  }, [onMatch])

  useEffect(() => {
    if (!active || typeof window.matchMedia !== "function") return
    const media = window.matchMedia(query)
    if (!media) return

    if (media.matches) {
      onMatchRef.current()
      return
    }

    const handleChange = (event: MediaQueryListEvent) => {
      if (event.matches) onMatchRef.current()
    }

    if (typeof media.addEventListener === "function") {
      media.addEventListener("change", handleChange)
      return () => media.removeEventListener("change", handleChange)
    }

    media.addListener(handleChange)
    return () => media.removeListener(handleChange)
  }, [active, query])
}
