"use client"

import { Button, SelectField } from "@rabit/ui"
import {
  LazyMotion,
  MotionConfig,
  domAnimation,
  useSpring,
  useTransform,
} from "motion/react"
import * as m from "motion/react-m"
import { useEffect, useRef, useState } from "react"
import { LandingTabs } from "@/components/landing/landing-interactions"
import {
  ScrollStack,
  type StackVariant,
} from "@/components/landing/landing-motion"
import {
  MotionCarousel,
  type CarouselVariant,
} from "@/components/landing/motion-carousel"
import { rabitMotion } from "@/lib/landing/motion"

const examples = ["Carousel", "Stack", "Tabs", "Spring"] as const
const slides = [
  {
    id: "initial",
    title: "Initial position",
    description: "Walk through the preview with the keyboard, mouse, or touch.",
  },
  {
    id: "selected",
    title: "Selected position",
    description: "Compare active and adjacent states.",
  },
  {
    id: "final",
    title: "Approaching the end",
    description: "Compare the same card widths as the track moves.",
  },
  {
    id: "boundary",
    title: "Track boundary",
    description: "Verify that the next control stops at the end.",
  },
]

export function MotionExamples({ reduced }: { reduced: boolean }) {
  const [scene, setScene] = useState("Carousel")
  const [carousel, setCarousel] = useState<CarouselVariant>("subject")
  const [stack, setStack] = useState<StackVariant>("features")
  const [preset, setPreset] =
    useState<keyof typeof rabitMotion.spring>("responsive")
  const [progress, setProgress] = useState(0)
  const [sampling, setSampling] = useState(false)
  const [interval, setInterval] = useState<number>()
  const position = useSpring(progress, rabitMotion.spring[preset])
  const left = useTransform(position, (value) => `${value * 0.95}%`)
  const sampled = useRef(0)

  useEffect(() => {
    position.set(progress)
  }, [position, progress, preset])
  useEffect(() => {
    if (!sampling) return
    let frame = 0
    let previous = 0
    let total = 0
    sampled.current = 0
    function measure(now: number) {
      if (previous) {
        total += now - previous
        sampled.current++
      }
      previous = now
      if (sampled.current < 60) frame = requestAnimationFrame(measure)
      else {
        setInterval(total / sampled.current)
        setSampling(false)
      }
    }
    frame = requestAnimationFrame(measure)
    return () => cancelAnimationFrame(frame)
  }, [sampling])

  return (
    <section
      className="motion-demo-examples"
      data-motion-preview-reduced={reduced || undefined}
      aria-labelledby="motion-examples-title"
    >
      <h2 id="motion-examples-title">Interaction previews</h2>
      <div className="landing-actions">
        <SelectField
          label="Interaction"
          options={examples.map((value) => ({ value, label: value }))}
          value={scene}
          onValueChange={setScene}
        />
        <Button
          variant="outline"
          onClick={() => setSampling(true)}
          disabled={sampling}
        >
          {sampling ? "Measuring…" : "Sample animation frames"}
        </Button>
        {interval !== undefined && (
          <output>
            {interval.toFixed(1)} ms mean frame interval over 60 frames
          </output>
        )}
      </div>
      <MotionConfig reducedMotion={reduced ? "always" : "user"}>
        {scene === "Carousel" && (
          <>
            <SelectField
              label="Carousel variant"
              value={carousel}
              onValueChange={(value) => setCarousel(value as CarouselVariant)}
              options={["subject", "showcase", "achievements", "snap"].map(
                (value) => ({ value, label: value }),
              )}
            />
            <MotionCarousel
              key={carousel}
              label="Motion sample"
              slides={slides}
              variant={carousel}
            />
          </>
        )}
        {scene === "Stack" && (
          <>
            <SelectField
              label="Stack variant"
              value={stack}
              onValueChange={(value) => setStack(value as StackVariant)}
              options={[
                "features",
                "documentation",
                "roadmap",
                "achievements",
              ].map((value) => ({ value, label: value }))}
            />
            <ScrollStack
              variant={stack}
              panels={slides.map((slide) => (
                <div key={slide.id} className="home-feature">
                  <div>
                    <h3>{slide.title}</h3>
                    <p>{slide.description}</p>
                  </div>
                </div>
              ))}
            />
          </>
        )}
        {scene === "Tabs" && (
          <LandingTabs
            title="Shared-layout tabs"
            tabs={slides.map((slide) => ({
              id: slide.id,
              label: slide.title,
              content: <p>{slide.description}</p>,
            }))}
          />
        )}
        {scene === "Spring" && (
          <LazyMotion features={domAnimation}>
            <div className="motion-demo-spring">
              <SelectField
                label="Spring"
                value={preset}
                onValueChange={(value) => setPreset(value as typeof preset)}
                options={Object.keys(rabitMotion.spring).map((value) => ({
                  value,
                  label: value,
                }))}
              />
              <label>
                Scroll progress{" "}
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={progress}
                  onChange={(event) => setProgress(event.target.valueAsNumber)}
                />
              </label>
              <div className="motion-demo-spring-track">
                <m.span
                  style={{ left: reduced ? `${progress * 0.95}%` : left }}
                />
              </div>
            </div>
          </LazyMotion>
        )}
      </MotionConfig>
    </section>
  )
}
