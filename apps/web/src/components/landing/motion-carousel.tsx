"use client"

import { BevelFrame, Button, IconButton } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import {
  animate,
  LazyMotion,
  domMax,
  useInView,
  useMotionValue,
  useTransform,
  type AnimationPlaybackControls,
} from "motion/react"
import * as m from "motion/react-m"
import Link from "next/link"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { rabitMotion } from "@/lib/landing/motion"
import { useRabitReducedMotion } from "@/lib/landing/reduced-motion"

export type CarouselSlide = {
  id: string
  title: string
  description?: string
  art?: ReactNode
  href?: string
  note?: string
}
export type CarouselVariant = "subject" | "showcase" | "achievements" | "snap"

function nearestAnchor(anchors: readonly number[], offset: number) {
  return anchors.reduce(
    (best, value, index) =>
      Math.abs(value - offset) < Math.abs(anchors[best]! - offset)
        ? index
        : best,
    0,
  )
}

export function MotionCarousel({
  slides,
  label,
  header,
  variant = "subject",
}: {
  slides: readonly CarouselSlide[]
  label: string
  header?: ReactNode
  variant?: CarouselVariant
}) {
  const viewport = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const anchors = useRef([0])
  const cards = useRef<{ start: number; end: number }[]>([])
  const playback = useRef<AnimationPlaybackControls>(null)
  const current = useRef(0)
  const dragged = useRef(false)
  const native = variant === "snap"
  const x = useMotionValue(0)
  const travel = useMotionValue(0)
  const progress = useTransform(() => {
    const length = travel.get()
    return length > 0 ? Math.max(0, Math.min(1, -x.get() / length)) : 0
  })
  const reduced = useRabitReducedMotion()
  const inView = useInView(viewport, { amount: 0.3 })
  const [index, setIndex] = useState(0)
  const [navigation, setNavigation] = useState({ stops: 1, extent: 0 })
  const [visible, setVisible] = useState([true])

  function updateVisibility(offset: number, width: number) {
    setVisible(
      cards.current.map(({ start, end }) => {
        const overlap = Math.min(end, offset + width) - Math.max(start, offset)
        return overlap >= (end - start) * 0.75
      }),
    )
  }

  useEffect(() => {
    const region = viewport.current
    const row = track.current
    if (!region || !row) return
    let frame = 0
    const measure = () => {
      const width = region.clientWidth
      const extent = Math.max(0, row.scrollWidth - width)
      cards.current = Array.from(row.children, (child) => {
        const card = child as HTMLElement
        return {
          start: card.offsetLeft,
          end: card.offsetLeft + card.offsetWidth,
        }
      })
      anchors.current = [
        ...new Set([
          0,
          ...cards.current.map(({ start }) => Math.min(start, extent)),
          extent,
        ]),
      ]
      current.current = Math.min(current.current, anchors.current.length - 1)
      setNavigation({ extent, stops: anchors.current.length })
      setIndex(current.current)
      travel.set(extent)
      playback.current?.stop()
      const offset = anchors.current[current.current] ?? 0
      if (native) region.scrollLeft = offset
      x.set(-offset)
      updateVisibility(offset, width)
    }
    const readScroll = () => {
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        const offset = region.scrollLeft
        x.set(-offset)
        const active = nearestAnchor(anchors.current, offset)
        if (current.current !== active) {
          current.current = active
          setIndex(active)
          updateVisibility(anchors.current[active] ?? 0, region.clientWidth)
        }
      })
    }
    const observer = new ResizeObserver(measure)
    observer.observe(region)
    observer.observe(row)
    if (native) region.addEventListener("scroll", readScroll, { passive: true })
    measure()
    return () => {
      observer.disconnect()
      region.removeEventListener("scroll", readScroll)
      cancelAnimationFrame(frame)
      playback.current?.stop()
    }
  }, [slides.length, native, travel, x])

  function select(next: number) {
    const target = Math.max(0, Math.min(anchors.current.length - 1, next))
    const offset = anchors.current[target] ?? 0
    current.current = target
    setIndex(target)
    updateVisibility(offset, viewport.current?.clientWidth ?? 0)
    playback.current?.stop()
    if (native)
      viewport.current?.scrollTo({
        left: offset,
        behavior: reduced ? "instant" : "smooth",
      })
    else if (reduced) x.set(-offset)
    else playback.current = animate(x, -offset, rabitMotion.spring.carousel)
  }

  if (!slides.length) return null

  return (
    <LazyMotion features={domMax}>
      <section
        aria-label={label}
        aria-roledescription="carousel"
        className="motion-carousel"
        data-variant={variant}
        data-count={slides.length}
        data-carousel-visible={inView || undefined}
      >
        <div className="motion-carousel-heading">{header}</div>
        <div
          ref={viewport}
          className="motion-carousel-viewport"
          tabIndex={0}
          aria-label={label + " slides"}
          onKeyDown={(event) => {
            const key = event.key
            if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(key))
              return
            event.preventDefault()
            if (key === "Home") select(0)
            else if (key === "End") select(navigation.stops - 1)
            else select(index + (key === "ArrowLeft" ? -1 : 1))
          }}
        >
          <m.div
            ref={track}
            className="motion-carousel-track"
            style={native ? undefined : { x }}
            drag={!native && navigation.extent > 0 ? "x" : false}
            dragConstraints={{ left: -navigation.extent, right: 0 }}
            dragElastic={reduced ? 0 : 0.035}
            dragMomentum={false}
            onPointerDown={() => {
              dragged.current = false
            }}
            onDragStart={() => {
              dragged.current = true
              playback.current?.stop()
            }}
            onDragEnd={(_, info) => {
              const projected =
                -x.get() - Math.max(-320, Math.min(320, info.velocity.x * 0.16))
              const nearest = nearestAnchor(anchors.current, projected)
              select(
                nearest === index && Math.abs(info.offset.x) > 36
                  ? index + (info.offset.x < 0 ? 1 : -1)
                  : nearest,
              )
            }}
            onClickCapture={(event) => {
              if (!dragged.current) return
              if (event.detail > 0) {
                event.preventDefault()
                event.stopPropagation()
              }
              dragged.current = false
            }}
          >
            {slides.map((slide, position) => (
              <BevelFrame
                as="article"
                key={slide.id}
                className="motion-carousel-slide"
                role="group"
                aria-roledescription="slide"
                aria-label={
                  position + 1 + " of " + slides.length + ": " + slide.title
                }
                aria-hidden={!visible[position]}
                data-active={index === position}
                data-landing-spotlight={variant === "subject" ? "" : undefined}
              >
                {slide.art && (
                  <div className="motion-carousel-art" aria-hidden="true">
                    {slide.art}
                  </div>
                )}
                <div className="motion-carousel-copy">
                  {slide.note && <p className="home-kicker">{slide.note}</p>}
                  <h3>{slide.title}</h3>
                  {slide.description && <p>{slide.description}</p>}
                </div>
                {slide.href && (
                  <Button
                    asChild
                    size="sm"
                    variant="secondary"
                    className="motion-carousel-link"
                  >
                    <Link
                      href={slide.href}
                      aria-label={"Explore " + slide.title}
                      tabIndex={visible[position] ? 0 : -1}
                      draggable={false}
                    >
                      Explore <Icon name="arrow" size={16} />
                    </Link>
                  </Button>
                )}
              </BevelFrame>
            ))}
          </m.div>
        </div>
        <div className="motion-carousel-controls">
          <div
            className="motion-carousel-progress"
            role="progressbar"
            aria-label="Carousel progress"
            aria-valuemin={1}
            aria-valuemax={navigation.stops}
            aria-valuenow={index + 1}
          >
            <m.span style={{ scaleX: progress }} />
          </div>
          <output className="motion-carousel-count" aria-live="polite">
            {String(index + 1).padStart(2, "0")} /{" "}
            {String(navigation.stops).padStart(2, "0")}
          </output>
          <div className="motion-carousel-arrows">
            <IconButton
              label="Previous slide"
              variant="secondary"
              disabled={index === 0}
              onClick={() => select(index - 1)}
              data-magnetic=""
            >
              <Icon name="arrow" size={16} className="home-arrow-back" />
            </IconButton>
            <IconButton
              label="Next slide"
              variant="secondary"
              disabled={index === navigation.stops - 1}
              onClick={() => select(index + 1)}
              data-magnetic=""
            >
              <Icon name="arrow" size={16} />
            </IconButton>
          </div>
        </div>
      </section>
    </LazyMotion>
  )
}
