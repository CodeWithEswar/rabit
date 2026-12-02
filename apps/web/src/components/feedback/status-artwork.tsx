"use client"

import { BevelFrame } from "@rabit/ui"
import { useMotionValueEvent, useSpring } from "motion/react"
import { useEffect, useRef } from "react"
import type { PointerEvent, ReactNode } from "react"

const pointerQuery =
  "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (forced-colors: none)"

export function StatusArtwork({ children }: { children: ReactNode }) {
  const artwork = useRef<HTMLDivElement>(null)
  const gaze = useSpring(0, { stiffness: 180, damping: 28 })
  useMotionValueEvent(gaze, "change", (angle) => {
    artwork.current?.style.setProperty("--status-gaze", `${angle}deg`)
    artwork.current?.style.setProperty("--status-eyes", `${angle * 0.35}px`)
  })
  useEffect(() => {
    const panel = artwork.current
    if (!panel) return
    let visible = !window.IntersectionObserver
    function sync() {
      panel?.toggleAttribute("data-scene-visible", visible && !document.hidden)
    }
    const observer = window.IntersectionObserver
      ? new IntersectionObserver(([entry]) => {
          visible = Boolean(entry?.isIntersecting)
          sync()
        })
      : undefined
    observer?.observe(panel)
    document.addEventListener("visibilitychange", sync)
    sync()
    return () => {
      observer?.disconnect()
      document.removeEventListener("visibilitychange", sync)
    }
  }, [])

  function moveLight(event: PointerEvent<HTMLElement>) {
    if (
      event.pointerType !== "mouse" ||
      !event.currentTarget.closest("[data-status-motion]") ||
      !window.matchMedia(pointerQuery).matches
    )
      return
    const panel = event.currentTarget
    const bounds = panel.getBoundingClientRect()
    const x = event.clientX - bounds.left
    const y = event.clientY - bounds.top
    panel.style.setProperty("--status-light-x", `${x}px`)
    panel.style.setProperty("--status-light-y", `${y}px`)
    gaze.set((x / bounds.width - 0.5) * 12)
    panel.dataset.pointerLit = ""
  }

  return (
    <BevelFrame
      ref={artwork}
      className="rabit-status-art"
      innerClassName="rabit-status-art-inner"
      aria-hidden="true"
      onPointerMove={moveLight}
      onPointerLeave={(event) => {
        delete event.currentTarget.dataset.pointerLit
        gaze.set(0)
      }}
    >
      {children}
    </BevelFrame>
  )
}
