"use client"

import { cn } from "@rabit/ui/lib/utils"
import { useEffect, useRef, useState, type CSSProperties } from "react"

export type DotMatrixBackgroundProps = {
  spacing?: number
  dotRadius?: number
  opacity?: number
  animated?: boolean
  edgeFade?: boolean
  interactive?: boolean
  paused?: boolean
  className?: string
}

export function DotMatrixBackground({
  spacing = 18,
  dotRadius = 0.8,
  opacity = 0.35,
  animated = true,
  edgeFade = true,
  interactive = true,
  paused = false,
  className,
}: DotMatrixBackgroundProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const rafRef = useRef<number | null>(null)
  const pendingCoordsRef = useRef<{ x: number; y: number } | null>(null)
  const [inView, setInView] = useState(true)
  const [pageVisible, setPageVisible] = useState(true)
  const [systemReduced, setSystemReduced] = useState(false)

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      typeof window.matchMedia !== "function"
    ) {
      return
    }
    const media = window.matchMedia("(prefers-reduced-motion: reduce)")
    const sync = () => setSystemReduced(media.matches)
    sync()
    media.addEventListener("change", sync)
    return () => media.removeEventListener("change", sync)
  }, [])

  useEffect(() => {
    const onVisibility = () => setPageVisible(!document.hidden)
    onVisibility()
    document.addEventListener("visibilitychange", onVisibility)
    return () => document.removeEventListener("visibilitychange", onVisibility)
  }, [])

  useEffect(() => {
    const node = hostRef.current
    if (!node || typeof IntersectionObserver === "undefined") return
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (entry) setInView(entry.isIntersecting)
      },
      { threshold: 0.01 },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const node = hostRef.current?.parentElement
    if (!node || !interactive) return
    if (
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      (window.matchMedia("(pointer: coarse)")?.matches ||
        window.matchMedia("(prefers-reduced-motion: reduce)")?.matches)
    ) {
      return
    }

    const flush = () => {
      rafRef.current = null
      const coords = pendingCoordsRef.current
      const host = hostRef.current
      if (!coords || !host) return
      host.style.setProperty("--pointer-x", `${coords.x}%`)
      host.style.setProperty("--pointer-y", `${coords.y}%`)
    }

    const handleMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return
      const rect = node.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const rawX = ((event.clientX - rect.left) / rect.width) * 100
      const rawY = ((event.clientY - rect.top) / rect.height) * 100
      // Restrained offset clamped inside the visual surface.
      pendingCoordsRef.current = {
        x: Math.max(12, Math.min(88, 50 + (rawX - 50) * 0.55)),
        y: Math.max(12, Math.min(88, 50 + (rawY - 50) * 0.55)),
      }
      if (rafRef.current === null) {
        rafRef.current = requestAnimationFrame(flush)
      }
    }

    const handleLeave = () => {
      pendingCoordsRef.current = { x: 50, y: 48 }
      if (rafRef.current === null) {
        rafRef.current = requestAnimationFrame(flush)
      }
    }

    node.addEventListener("pointermove", handleMove, { passive: true })
    node.addEventListener("pointerleave", handleLeave, { passive: true })
    return () => {
      node.removeEventListener("pointermove", handleMove)
      node.removeEventListener("pointerleave", handleLeave)
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    }
  }, [interactive])

  const active = animated && !paused && !systemReduced && inView && pageVisible
  const style = {
    "--dot-step": `${spacing}px`,
    "--dot-r": `${dotRadius}px`,
    "--dot-opacity": String(opacity),
  } as CSSProperties

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className={cn("identity-dot-matrix", className)}
      data-animated={active ? "true" : "false"}
      data-edge-fade={edgeFade ? "true" : "false"}
      style={style}
    >
      <div className="identity-dot-base" />
      <div className="identity-dot-glow-mask" />
      <div className="identity-ambient-spot identity-ambient-spot-primary" />
      <div className="identity-ambient-spot identity-ambient-spot-secondary" />
      {interactive && <div className="identity-ambient-pointer" />}
    </div>
  )
}
