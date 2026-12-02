"use client"

import { BevelFrame, Tabs, TabsContent, TabsList, TabsTrigger } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import {
  AnimatePresence,
  LayoutGroup,
  LazyMotion,
  domMax,
  useInView,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react"
import * as m from "motion/react-m"
import dynamic from "next/dynamic"
import Link from "next/link"
import { useEffect, useId, useRef, useState, type ReactNode } from "react"
import { rabitMotion } from "@/lib/landing/motion"
import { useRabitReducedMotion } from "@/lib/landing/reduced-motion"
import { PortalScene, RabitHead } from "./mascot"

const BinarySearch = dynamic(() =>
  import("./learning-demos").then((module) => module.AlgorithmLab),
)
const RequestFlow = dynamic(() =>
  import("./learning-demos").then((module) => module.ArchitectureDemo),
)

export function DeferredDemo({ kind }: { kind: "search" | "architecture" }) {
  const gate = useRef<HTMLDivElement>(null)
  const visible = useInView(gate, { once: true, margin: "0px 0px 380px 0px" })
  return (
    <div className="home-demo-gate" ref={gate}>
      {visible && (kind === "search" ? <BinarySearch /> : <RequestFlow />)}
      <noscript>
        <p>Enable JavaScript to use the interactive demonstration.</p>
      </noscript>
    </div>
  )
}

export function RabitGesture({ gesture }: { gesture: "peek" | "focus" }) {
  const element = useRef<HTMLSpanElement>(null)
  const shown = useInView(element, { once: true, amount: 0.25 })
  const reduced = useRabitReducedMotion()
  const peek = gesture === "peek"
  return (
    <span
      ref={element}
      className="rabit-gesture"
      data-rabit-gesture={gesture}
      data-gesture-seen={shown || undefined}
    >
      <LazyMotion features={domMax}>
        <m.span
          initial={false}
          animate={
            !reduced && shown && peek
              ? { y: [25, -8, -8, 25] }
              : { y: peek ? 25 : 0 }
          }
          whileHover={!reduced && !peek ? { rotate: -8, y: -2 } : undefined}
          transition={
            peek
              ? {
                  duration: 1.6,
                  times: [0, 0.25, 0.66, 1],
                  ease: rabitMotion.ease.standard,
                }
              : rabitMotion.spring.responsive
          }
        >
          <RabitHead size={64} />
        </m.span>
      </LazyMotion>
    </span>
  )
}

export type LandingTab = {
  id: string
  label: string
  content: ReactNode
  outline?: readonly { id: string; title: string }[]
}

export function LandingTabs({
  tabs,
  title,
  sidebar,
  scrollDriven = false,
}: {
  tabs: readonly LandingTab[]
  title: string
  sidebar?: ReactNode
  scrollDriven?: boolean
}) {
  const [selected, setSelected] = useState(tabs[0]?.id ?? "")
  const id = useId()
  const container = useRef<HTMLDivElement>(null)
  const currentBoundary = useRef("")
  const manualBoundary = useRef<string | undefined>(undefined)
  const reduced = useRabitReducedMotion()
  const outline = tabs.find(({ id }) => id === selected)?.outline
  useEffect(() => {
    if (!scrollDriven) return
    const scene = container.current?.closest("[data-preview-scene]")
    if (!scene) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (window.matchMedia("(max-width: 850px)").matches) return
        const active = entries
          .filter(({ isIntersecting }) => isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]?.target
        const value =
          active instanceof HTMLElement ? active.dataset.preview : undefined
        if (!value) return
        currentBoundary.current = value
        if (manualBoundary.current === value) return
        manualBoundary.current = undefined
        setSelected(value)
      },
      { rootMargin: "-120px 0px -35% 0px", threshold: 0.2 },
    )
    scene
      .querySelectorAll("[data-preview]")
      .forEach((step) => observer.observe(step))
    return () => observer.disconnect()
  }, [scrollDriven])

  return (
    <LazyMotion features={domMax}>
      <BevelFrame
        ref={container}
        className="home-tech home-tabs"
        data-sticky-preview={scrollDriven || undefined}
      >
        <Tabs
          value={selected}
          onValueChange={(next) => {
            manualBoundary.current = currentBoundary.current
            setSelected(next)
          }}
        >
          <div className="home-tech-toolbar">
            <strong>{title}</strong>
            <LayoutGroup id={id}>
              <TabsList aria-label={title}>
                {tabs.map(({ id, label }) => (
                  <TabsTrigger key={id} value={id}>
                    {label}
                    {selected === id && (
                      <m.span
                        className="home-tab-active"
                        layoutId={reduced ? undefined : "active-tab"}
                        transition={
                          reduced
                            ? { duration: 0 }
                            : rabitMotion.spring.responsive
                        }
                        aria-hidden="true"
                      />
                    )}
                  </TabsTrigger>
                ))}
              </TabsList>
            </LayoutGroup>
          </div>
          <div
            className="home-preview-layout"
            data-has-sidebar={!!sidebar || undefined}
          >
            {sidebar && (
              <aside className="home-preview-rail">
                {sidebar}
                {outline && (
                  <nav
                    aria-label="Preview table of contents"
                    className="home-preview-outline"
                  >
                    <p>On this page</p>
                    {outline.map(({ id, title }) => (
                      <a href={`#${id}`} key={id}>
                        {title}
                      </a>
                    ))}
                  </nav>
                )}
                <RabitGesture gesture="focus" />
              </aside>
            )}
            <div className="home-preview-article">
              {tabs.map(({ id, content }) => (
                <TabsContent
                  key={id}
                  value={id}
                  className="home-tab-panel"
                  data-native-scrollbar="compact"
                  forceMount
                  hidden={selected !== id}
                >
                  <AnimatePresence initial={false} mode="wait">
                    {selected === id && (
                      <m.div
                        initial={reduced ? false : { opacity: 0.78, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0.85 }}
                        transition={{
                          duration: reduced ? 0 : rabitMotion.duration.standard,
                        }}
                      >
                        {content}
                      </m.div>
                    )}
                  </AnimatePresence>
                </TabsContent>
              ))}
            </div>
          </div>
        </Tabs>
      </BevelFrame>
    </LazyMotion>
  )
}

export function LearningJourney({
  steps,
}: {
  steps: readonly { href: string; title: string }[]
}) {
  const region = useRef<HTMLOListElement>(null)
  const { scrollYProgress } = useScroll({
    target: region,
    offset: ["start end", "center center"],
  })
  const smooth = useSpring(scrollYProgress, rabitMotion.spring.soft)
  const drawn = useTransform(smooth, (progress) =>
    Math.max(0, Math.min(1, progress)),
  )
  const position = useTransform(drawn, (progress) => `${progress * 96 + 2}%`)
  const reduced = useRabitReducedMotion()
  const [active, setActive] = useState(0)
  const trackedStep = useRef(0)
  const hop = useTransform(
    drawn,
    (progress) =>
      -7 *
      Math.abs(Math.sin(progress * Math.PI * Math.max(1, steps.length - 1))),
  )
  useMotionValueEvent(scrollYProgress, "change", (progress) => {
    const next = Math.max(
      0,
      Math.min(steps.length - 1, Math.floor(progress * steps.length)),
    )
    if (next !== trackedStep.current) {
      trackedStep.current = next
      setActive(next)
    }
  })
  return (
    <LazyMotion features={domMax}>
      <LayoutGroup id="journey">
        <ol className="home-roadmap" ref={region}>
          {steps.map(({ href, title }, index) => (
            <li key={href}>
              <Link
                href={href}
                data-current-step={index === active || undefined}
              >
                <span className="home-roadmap-number">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <strong>{title}</strong>
                <Icon name="arrow" size={16} />
              </Link>
            </li>
          ))}
          <li className="home-roadmap-trace" aria-hidden="true">
            <svg viewBox="0 0 600 12" preserveAspectRatio="none">
              <m.path
                d="M0 6H600"
                style={reduced ? undefined : { pathLength: drawn }}
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            <m.span
              style={{ left: reduced ? "98%" : position, y: reduced ? 0 : hop }}
            >
              <RabitHead size={40} />
            </m.span>
          </li>
        </ol>
      </LayoutGroup>
    </LazyMotion>
  )
}

export function FinalPortal() {
  const region = useRef<HTMLDivElement>(null)
  const shown = useInView(region, { once: true, amount: 0.25 })
  const reduced = useRabitReducedMotion()
  return (
    <BevelFrame
      ref={region}
      className="home-final-portal"
      data-portal-entered={shown || undefined}
      data-landing-spotlight=""
    >
      <PortalScene final enter={shown && !reduced} />
    </BevelFrame>
  )
}
