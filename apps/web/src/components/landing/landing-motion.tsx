"use client"

import {
  LazyMotion,
  domAnimation,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react"
import * as m from "motion/react-m"
import { useEffect, useRef, type ReactNode } from "react"
import { rabitMotion } from "@/lib/landing/motion"
import { useRabitReducedMotion } from "@/lib/landing/reduced-motion"

export function LandingReveal({
  children,
  className,
  immediate = false,
  kind = "copy",
}: {
  children: ReactNode
  className?: string
  immediate?: boolean
  kind?: "heading" | "copy" | "demo"
}) {
  const element = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const target = element.current
    if (
      !target ||
      immediate ||
      window.CSS?.supports("animation-timeline", "view()") ||
      !window.IntersectionObserver
    )
      return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return
        target.dataset.landingEntered = "true"
        observer.disconnect()
      },
      { threshold: 0.1 },
    )
    observer.observe(target)
    return () => observer.disconnect()
  }, [immediate])
  return (
    <div
      ref={element}
      className={className}
      data-landing-reveal={kind}
      data-landing-immediate={immediate || undefined}
    >
      {children}
    </div>
  )
}

export type StackVariant =
  "features" | "documentation" | "roadmap" | "achievements"

function StackPanel({
  children,
  index,
  hasNext,
}: {
  children: ReactNode
  index: number
  hasNext: boolean
}) {
  const anchor = useRef<HTMLDivElement>(null)
  const reduced = useRabitReducedMotion()
  const { scrollYProgress } = useScroll({
    target: anchor,
    offset: ["end 0.8", "end 0.14"],
  })
  const settled = useSpring(scrollYProgress, rabitMotion.spring.soft)
  const scale = useTransform(settled, [0, 1], [1, 0.96])
  const y = useTransform(settled, [0, 1], [0, -16])
  const { scrollYProgress: entry } = useScroll({
    target: anchor,
    offset: ["start end", "start 0.28"],
  })
  const scene = useTransform(entry, [0.18, 0.86], [0, 1])
  const visualMotion = {
    "--scene-progress": scene,
    scale: hasNext ? scale : undefined,
    y: hasNext ? y : undefined,
  }
  const placement = { gridArea: `${index + 1} / 1`, "--stack-order": index }
  return (
    <>
      <div
        ref={anchor}
        className="home-stack-anchor"
        aria-hidden
        style={placement}
      />
      <div className="home-stack-panel" style={placement}>
        <m.div
          className="home-stack-motion"
          style={reduced ? undefined : visualMotion}
        >
          {children}
        </m.div>
      </div>
    </>
  )
}

export function ScrollStack({
  panels,
  variant = "features",
}: {
  panels: readonly ReactNode[]
  variant?: StackVariant
}) {
  return (
    <LazyMotion features={domAnimation}>
      <div className="home-stack" data-stack={variant}>
        {panels.map((panel, index) => (
          <StackPanel
            key={index}
            index={index}
            hasNext={index < panels.length - 1}
          >
            {panel}
          </StackPanel>
        ))}
      </div>
    </LazyMotion>
  )
}
