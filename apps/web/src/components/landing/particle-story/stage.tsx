"use client"

import { useEffect, useRef, useState } from "react"
import { RabitAnchorLink } from "@/components/rabit-anchor-link"
import type { ParticleOptions, ParticleReadout } from "@/lib/particles/engine"

const chapters = [
  { id: "rabit", label: "Rabit", status: "" },
  { id: "discover", label: "Discover", status: "DISCOVER" },
  { id: "understand", label: "Understand", status: "UNDERSTAND" },
  { id: "build", label: "Build", status: "BUILD" },
] as const

const initialSample: ParticleReadout = {
  ready: false,
  titleFormed: false,
  active: 0,
  frameMs: 0,
  chapter: 0,
  progress: 0,
}

type Engine = ReturnType<
  typeof import("@/lib/particles/engine").createParticleEngine
>

export function ParticleCanvas({
  assets,
  story,
  options,
  onFrame,
}: {
  assets: readonly [string, string]
  story?: boolean
  options?: ParticleOptions
  onFrame: (sample: ParticleReadout) => void
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const engine = useRef<Engine>(null)
  const lastOptions = useRef(options)
  const callback = useRef(onFrame)
  const [wordmark, logo] = assets

  useEffect(() => {
    callback.current = onFrame
  }, [onFrame])
  useEffect(() => {
    lastOptions.current = options
    if (options) engine.current?.update(options)
  }, [options])

  useEffect(() => {
    const node = canvas.current
    if (!node) return
    const wrapper = story
      ? (node.closest<HTMLElement>("[data-particle-story]") ?? undefined)
      : undefined
    const controller = new AbortController()

    async function mount() {
      if (!node) return
      if (!window.WebGLRenderingContext) {
        fallback()
        return
      }
      try {
        const [
          { createParticleEngine },
          { buildParticleBuffer, sampleSvg, desktopParticleCount },
        ] = await Promise.all([
          import("@/lib/particles/engine"),
          import("@/lib/particles/shapes"),
        ])
        if (controller.signal.aborted) return
        const [title, mascot] = await Promise.all([
          sampleSvg(wordmark, controller.signal),
          sampleSvg(logo, controller.signal),
        ])
        if (controller.signal.aborted) return
        engine.current = createParticleEngine(
          node,
          buildParticleBuffer(title, mascot, desktopParticleCount),
          {
            story: wrapper,
            onFrame: (sample) => callback.current(sample),
            onError: fallback,
          },
        )
        if (lastOptions.current) engine.current.update(lastOptions.current)
      } catch (error) {
        if (!controller.signal.aborted) fallback(error)
      }
    }

    function fallback(error?: unknown) {
      callback.current(initialSample)
      if (error && process.env.NODE_ENV === "development")
        console.warn("Rabit particle fallback", error)
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return
        observer.disconnect()
        void mount()
      },
      { rootMargin: "200px" },
    )
    observer.observe(node)
    return () => {
      observer.disconnect()
      controller.abort()
      engine.current?.destroy()
      engine.current = null
    }
  }, [logo, story, wordmark])

  return <canvas ref={canvas} className="cinema-canvas" aria-hidden="true" />
}

export function ParticleStage({
  assets,
}: {
  assets: readonly [string, string]
}) {
  const stage = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)
  const rendered = useRef<ParticleReadout | null>(null)

  function update(sample: ParticleReadout) {
    const last = rendered.current
    if ((last?.chapter ?? 0) !== sample.chapter) setActive(sample.chapter)
    if (
      last &&
      last.ready === sample.ready &&
      last.titleFormed === sample.titleFormed &&
      last.active === sample.active &&
      last.chapter === sample.chapter
    )
      return
    rendered.current = sample
    const story = stage.current?.closest<HTMLElement>("[data-particle-story]")
    if (!story) return
    story.dataset.particleStatus = sample.ready ? "ready" : "fallback"
    story.dataset.particleTitle = sample.titleFormed ? "formed" : "waiting"
    story.dataset.particleCount = String(sample.active)
    story.dataset.currentChapter = String(sample.chapter)
  }

  useEffect(() => {
    const wrapper = stage.current?.closest<HTMLElement>("[data-particle-story]")
    if (!wrapper) return
    const sections = Array.from(
      wrapper.querySelectorAll<HTMLElement>("[data-particle-chapter]"),
    )
    const observer = new IntersectionObserver(
      (entries) => {
        if (rendered.current?.ready) return
        const section = entries
          .filter((entry) => entry.intersectionRatio >= 0.4)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]?.target
        if (section instanceof HTMLElement)
          setActive(Number(section.dataset.particleChapter))
      },
      { threshold: 0.4 },
    )
    for (const section of sections) observer.observe(section)
    return () => observer.disconnect()
  }, [])

  return (
    <div className="cinema-stage" ref={stage}>
      <ParticleCanvas assets={assets} story onFrame={update} />
      <nav className="cinema-rail" aria-label="Story chapters">
        {chapters.map(({ id, label }, index) => (
          <RabitAnchorLink
            key={id}
            href={`#${id}`}
            aria-label={label}
            aria-current={active === index ? "location" : undefined}
          >
            <span>{label}</span>
            <i />
          </RabitAnchorLink>
        ))}
      </nav>
      {active > 0 && (
        <p className="cinema-readout" aria-hidden="true">
          <span>{String(active).padStart(2, "0")} / 03</span>
          {chapters[active]?.status}
        </p>
      )}
    </div>
  )
}
