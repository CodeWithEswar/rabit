"use client"

import { RabitScrollbar } from "@rabit/ui/components/scrollbar"
import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"
import { RabitHead } from "@/components/landing/mascot"
import { RabitAnchorLink } from "@/components/rabit-anchor-link"

export function RabitScroll() {
  const pathname = usePathname()
  const [insideStory, setInsideStory] = useState(true)
  const [shellScrollActive, setShellScrollActive] = useState(false)

  useEffect(() => {
    const checkShellScroll = () => {
      const frame = document.getElementById("rabit-workspace-scroll")
      const desktop = window.matchMedia("(min-width: 64rem)").matches
      if (!frame || !desktop) {
        setShellScrollActive(false)
        return
      }
      const overflowY = getComputedStyle(frame).overflowY
      setShellScrollActive(
        (overflowY === "auto" || overflowY === "scroll") &&
          frame.scrollHeight > frame.clientHeight + 1,
      )
    }

    checkShellScroll()
    const media = window.matchMedia("(min-width: 64rem)")
    const frame = document.getElementById("rabit-workspace-scroll")
    const resize = new ResizeObserver(checkShellScroll)
    if (frame) resize.observe(frame)
    resize.observe(document.body)
    media.addEventListener("change", checkShellScroll)
    window.addEventListener("resize", checkShellScroll)
    return () => {
      resize.disconnect()
      media.removeEventListener("change", checkShellScroll)
      window.removeEventListener("resize", checkShellScroll)
    }
  }, [pathname])

  useEffect(() => {
    if (pathname !== "/") return
    const story = document.querySelector("[data-particle-story]")
    if (!story) return
    const observer = new IntersectionObserver(
      ([entry]) => setInsideStory((entry?.intersectionRatio ?? 0) >= 0.001),
      { rootMargin: "-18% 0px -18% 0px", threshold: 0.001 },
    )
    observer.observe(story)
    return () => observer.disconnect()
  }, [pathname])
  if (pathname === "/")
    return (
      <RabitScrollbar
        key={pathname}
        className="rabit-home-scroll"
        variant={insideStory ? "cinematic" : "signature"}
        visibility="always"
        showMascot
        mascot={<RabitHead size={22} />}
        showMarkers
        markerSelector="[data-particle-chapter][id]"
        markerLabel="Story chapters"
        markerLink={RabitAnchorLink}
      />
    )
  const docs = pathname === "/docs" || pathname.startsWith("/docs/")
  return (
    <RabitScrollbar
      key={`${pathname}:${shellScrollActive ? "shell" : "doc"}`}
      className={shellScrollActive ? "rabit-shell-scroll" : undefined}
      targetId={shellScrollActive ? "rabit-workspace-scroll" : undefined}
      variant={docs ? "obsidian" : "signature"}
      showMarkers={docs}
      markerSelector={docs ? ".docs-prose :is(h2[id],h3[id])" : undefined}
      markerLabel="Article scroll markers"
      markerLink={RabitAnchorLink}
    />
  )
}
