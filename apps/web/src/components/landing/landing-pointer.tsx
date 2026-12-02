"use client"

import { motion, useMotionValueEvent, useSpring } from "motion/react"
import { useEffect, useRef } from "react"
import { rabitMotion } from "@/lib/landing/motion"

const pointerQuery =
  "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (forced-colors: none)"

export function LandingPointer() {
  const ring = useRef<HTMLDivElement>(null)
  const spotlight = useRef<HTMLElement | null>(null)
  const magnet = useRef<HTMLElement | null>(null)
  const x = useSpring(0, rabitMotion.spring.responsive)
  const y = useSpring(0, rabitMotion.spring.responsive)
  const pullX = useSpring(0, rabitMotion.spring.responsive)
  const pullY = useSpring(0, rabitMotion.spring.responsive)

  useMotionValueEvent(pullX, "change", (value) =>
    magnet.current?.style.setProperty("--magnet-x", `${value}px`),
  )
  useMotionValueEvent(pullY, "change", (value) =>
    magnet.current?.style.setProperty("--magnet-y", `${value}px`),
  )

  useEffect(() => {
    const follower = ring.current
    const home = follower?.closest<HTMLElement>(".rabit-home")
    if (!follower || !home) return
    const media = window.matchMedia(pointerQuery)

    function clearLight() {
      spotlight.current?.removeAttribute("data-pointer-lit")
      spotlight.current = null
    }

    function hide() {
      follower?.removeAttribute("data-cursor-mode")
      clearLight()
      pullX.set(0)
      pullY.set(0)
    }

    function move(event: PointerEvent) {
      if (!(event.target instanceof Element) || event.pointerType !== "mouse")
        return
      const { target, clientX, clientY } = event
      if (
        target.closest(
          'input, textarea, select, [contenteditable], [role="textbox"], [role="combobox"], [role="dialog"], [role="menu"], [role="separator"], .ui-rabit-scroll, .cinema-footer',
        )
      ) {
        hide()
        return
      }
      if (target.closest(".cinema-story")) {
        // The particle engine handles pointer feedback over the story.
        follower?.removeAttribute("data-cursor-mode")
      } else {
        if (!follower?.hasAttribute("data-cursor-mode")) {
          x.jump(clientX)
          y.jump(clientY)
        } else {
          x.set(clientX)
          y.set(clientY)
        }
        const mode = target.closest("a, button")
          ? "action"
          : target.closest(".motion-carousel-track")
            ? "drag"
            : "default"
        follower?.setAttribute("data-cursor-mode", mode)
      }

      const card = target.closest<HTMLElement>("[data-landing-spotlight]")
      if (spotlight.current !== card) {
        clearLight()
        spotlight.current = card
        card?.setAttribute("data-pointer-lit", "")
      }
      if (card) {
        const bounds = card.getBoundingClientRect()
        const localX = clientX - bounds.left
        const localY = clientY - bounds.top
        const relativeX = Math.max(0, Math.min(1, localX / bounds.width)) - 0.5
        const relativeY = Math.max(0, Math.min(1, localY / bounds.height)) - 0.5
        card.style.setProperty("--light-x", `${localX}px`)
        card.style.setProperty("--light-y", `${localY}px`)
        card.style.setProperty("--art-x", `${relativeX * 8}px`)
        card.style.setProperty("--art-y", `${relativeY * 6}px`)
      }

      const button = target.closest<HTMLElement>(
        "[data-magnetic]:not(:disabled)",
      )
      if (button && magnet.current !== button) {
        magnet.current?.style.removeProperty("--magnet-x")
        magnet.current?.style.removeProperty("--magnet-y")
        magnet.current = button
        pullX.jump(0)
        pullY.jump(0)
      }
      const bounds = button?.getBoundingClientRect()
      const strength = button
        ? getComputedStyle(button)
            .getPropertyValue("--studio-cursor-magnet")
            .trim()
        : ""
      const multiplier = strength ? Number(strength) : 1
      pullX.set(
        bounds
          ? multiplier *
              Math.max(
                -5,
                Math.min(
                  5,
                  ((clientX - bounds.left) / bounds.width - 0.5) * 10,
                ),
              )
          : 0,
      )
      pullY.set(
        bounds
          ? multiplier *
              Math.max(
                -4,
                Math.min(4, ((clientY - bounds.top) / bounds.height - 0.5) * 8),
              )
          : 0,
      )
    }

    function sync() {
      if (media.matches) home?.addEventListener("pointermove", move)
      else {
        home?.removeEventListener("pointermove", move)
        hide()
      }
    }

    sync()
    media.addEventListener("change", sync)
    home.addEventListener("pointerleave", hide)
    window.addEventListener("scroll", hide, { passive: true, capture: true })
    window.addEventListener("blur", hide)
    document.addEventListener("visibilitychange", hide)
    return () => {
      hide()
      home.removeEventListener("pointermove", move)
      home.removeEventListener("pointerleave", hide)
      media.removeEventListener("change", sync)
      window.removeEventListener("scroll", hide, true)
      window.removeEventListener("blur", hide)
      document.removeEventListener("visibilitychange", hide)
    }
  }, [pullX, pullY, x, y])

  return (
    <motion.div
      ref={ring}
      aria-hidden="true"
      className="home-cursor"
      style={{ x, y }}
    >
      <span />
    </motion.div>
  )
}
