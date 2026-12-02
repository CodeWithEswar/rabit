"use client"

import {
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type ComponentType,
  type CSSProperties,
  type ReactNode,
} from "react"
import {
  clampScroll,
  scrollFromThumb,
  scrollbarMetrics,
  scrollbarProgress,
} from "../lib/scrollbar"
import { cn } from "../lib/utils"

export type ScrollbarVariant =
  | "signature"
  | "obsidian"
  | "cinematic"
  | "compact"
  | "code"
  | "table"
  | "diagram"
type Landmark = {
  id: string
  label: string
  offset: number
  position: number
  minor: boolean
}

export interface RabitScrollbarProps {
  className?: string
  variant?: ScrollbarVariant
  orientation?: "vertical" | "horizontal"
  visibility?: "always" | "auto" | "hover"
  targetId?: string
  label?: string
  trackAction?: "page" | "jump"
  showProgress?: boolean
  showMascot?: boolean
  mascot?: ReactNode
  showMarkers?: boolean
  markerSelector?: string
  markerLabel?: string
  markerLink?: "a" | ComponentType<ComponentProps<"a"> & { href: string }>
  reduceMotion?: boolean
}

const ready = "data-rabit-scroll-ready"
const controls = "rabit-document"

export function RabitScrollbar({
  className,
  variant = "signature",
  orientation = "vertical",
  visibility = "auto",
  targetId,
  label = "Page scroll position",
  trackAction = "page",
  showProgress = true,
  showMascot = false,
  mascot,
  showMarkers = false,
  markerSelector,
  markerLabel = "Scroll markers",
  markerLink: MarkerLink = "a",
  reduceMotion = false,
}: RabitScrollbarProps) {
  const shell = useRef<HTMLDivElement>(null)
  const control = useRef<HTMLDivElement>(null)
  const thumb = useRef<HTMLSpanElement>(null)
  const readout = useRef<HTMLSpanElement>(null)
  const linkMap = useRef(new Map<string, HTMLAnchorElement>())
  const activeMarker = useRef<string | undefined>(undefined)
  const [markers, setMarkers] = useState<Landmark[]>([])
  const horizontal = orientation === "horizontal"

  useEffect(() => {
    const element = targetId
      ? document.getElementById(targetId)
      : document.scrollingElement
    const wrapper = shell.current
    const handle = control.current
    if (
      !(element instanceof HTMLElement) ||
      !wrapper ||
      !handle ||
      !window.ResizeObserver ||
      !window.PointerEvent ||
      !window.CSS
    )
      return
    if (
      !CSS.supports("scrollbar-width", "none") &&
      !CSS.supports("selector(::-webkit-scrollbar)")
    )
      return
    const documentScroll = !targetId
    const target = element
    const bar = wrapper
    const viewport = handle
    const scrollSource = documentScroll ? window : target
    const assignId = documentScroll && !target.id
    if (assignId) target.id = controls
    viewport.setAttribute("aria-controls", target.id)
    const content = documentScroll ? document.body : target
    const media = matchMedia(
      documentScroll
        ? "(min-width: 760px) and (pointer: fine) and (forced-colors: none)"
        : "(pointer: fine) and (forced-colors: none)",
    )
    let frame = 0
    let idle = 0
    let dirty = true
    let enabled = false
    let rtl = false
    let visibleSize = 0
    let lastOffset = 0
    let lastPercent = -1
    let reachedEnd = false
    let drag: { id: number; pointer: number; position: number } | undefined
    let landmarks: Landmark[] = []
    let metrics = scrollbarMetrics(0, 0, 0)

    const rawOffset = () =>
      horizontal
        ? rtl
          ? -target.scrollLeft
          : target.scrollLeft
        : target.scrollTop

    function schedule(measurement = false) {
      dirty ||= measurement
      if (!frame) frame = requestAnimationFrame(update)
    }

    function restore() {
      if (drag) finishDrag()
      if (!enabled) return
      enabled = false
      target.removeAttribute(ready)
      if (documentScroll) target.style.removeProperty("--rabit-scroll-gutter")
      bar.hidden = true
      bar.removeAttribute("data-active")
    }

    function measure() {
      if (!media.matches) {
        restore()
        return false
      }
      visibleSize = horizontal ? target.clientWidth : target.clientHeight
      const fullSize = horizontal ? target.scrollWidth : target.scrollHeight
      const crossRange = horizontal
        ? target.scrollHeight - target.clientHeight
        : target.scrollWidth - target.clientWidth
      // Keep the native controls on nested regions that need two axes.
      if (fullSize <= visibleSize + 1 || (!documentScroll && crossRange > 1)) {
        restore()
        return false
      }
      rtl = horizontal && getComputedStyle(target).direction === "rtl"
      bar.hidden = false
      const length = horizontal ? bar.clientWidth : bar.clientHeight
      if (length < 40) {
        restore()
        bar.hidden = true
        return false
      }
      metrics = scrollbarMetrics(visibleSize, fullSize, length)
      if (showMarkers && markerSelector && !horizontal) measureMarkers(length)
      if (!enabled) {
        if (documentScroll)
          target.style.setProperty(
            "--rabit-scroll-gutter",
            `${Math.max(0, window.innerWidth - target.clientWidth)}px`,
          )
        target.setAttribute(ready, "true")
        enabled = true
        requestMeasure()
      }
      bar.dataset.rtl = String(rtl)
      bar.style.setProperty("--rabit-thumb-size", `${metrics.size}px`)
      return true
    }

    function measureMarkers(length: number) {
      if (!markerSelector) return
      const base = documentScroll
        ? 0
        : target.getBoundingClientRect().top + target.clientTop
      const offset = rawOffset()
      const selected: Landmark[] = []
      const anchorNodes = content.querySelectorAll<HTMLElement>(markerSelector)
      for (const anchor of anchorNodes) {
        if (!anchor.id || !anchor.getClientRects().length) continue
        const title = anchor.dataset.scrollLabel ?? anchor.textContent?.trim()
        if (!title) continue
        const margin =
          parseFloat(getComputedStyle(anchor).scrollMarginBlockStart) || 0
        const stop = clampScroll(
          anchor.getBoundingClientRect().top - base + offset - margin,
          metrics.range,
        )
        const position =
          10 + scrollbarProgress(stop, metrics.range) * (length - 20)
        const marker = {
          id: anchor.id,
          label: title,
          offset: stop,
          position,
          minor: anchor.tagName === "H3",
        }
        const previous = selected.at(-1)
        if (previous && position - previous.position < 21) {
          if (previous.minor && !marker.minor)
            selected[selected.length - 1] = marker
          continue
        }
        selected.push(marker)
      }
      if (
        selected.length === landmarks.length &&
        selected.every((item, index) => {
          const old = landmarks[index]!
          return (
            item.id === old.id &&
            item.label === old.label &&
            Math.abs(item.offset - old.offset) < 0.5 &&
            Math.abs(item.position - old.position) < 0.5
          )
        })
      )
        return
      landmarks = selected
      setMarkers(selected)
    }

    function reveal(direction: string) {
      bar.dataset.active = "true"
      bar.dataset.direction = direction
      window.clearTimeout(idle)
      idle = window.setTimeout(() => {
        bar.removeAttribute("data-active")
        bar.removeAttribute("data-direction")
      }, 1200)
    }

    function update() {
      frame = 0
      if (dirty) {
        dirty = false
        try {
          if (!measure()) return
        } catch {
          restore()
          bar.hidden = true
          return
        }
      }
      if (!enabled) return
      const offset = clampScroll(rawOffset(), metrics.range)
      const progress = scrollbarProgress(offset, metrics.range)
      const percent = Math.round(progress * 100)
      const position = (rtl ? 1 - progress : progress) * metrics.travel
      bar.style.setProperty("--rabit-thumb-position", `${position}px`)
      bar.style.setProperty(
        "--rabit-thumb-middle",
        `${position + metrics.size / 2}px`,
      )
      bar.style.setProperty("--rabit-scroll-progress", String(progress))
      if (lastPercent !== percent) {
        viewport.setAttribute("aria-valuenow", String(percent))
        if (readout.current)
          readout.current.textContent = `${percent}% scrolled`
        lastPercent = percent
      }
      if (Math.abs(offset - lastOffset) > 0.5)
        reveal(offset > lastOffset ? "forward" : "backward")
      lastOffset = offset
      if (progress < 0.92) {
        reachedEnd = false
        bar.removeAttribute("data-celebrate")
      } else if (progress >= 0.997 && !reachedEnd) {
        reachedEnd = true
        if (showMascot) bar.setAttribute("data-celebrate", "true")
      }
      let marker: string | undefined
      for (const item of landmarks) {
        if (item.offset > offset + 3) break
        marker = item.id
      }
      if (marker !== activeMarker.current) {
        if (activeMarker.current)
          linkMap.current
            .get(activeMarker.current)
            ?.removeAttribute("aria-current")
        activeMarker.current = marker
        if (marker)
          linkMap.current.get(marker)?.setAttribute("aria-current", "location")
      }
    }

    function scrollToOffset(offset: number) {
      const next = clampScroll(offset, metrics.range)
      const options: ScrollToOptions = horizontal
        ? { left: rtl ? -next : next, behavior: "instant" }
        : { top: next, behavior: "instant" }
      scrollSource.scrollTo(options)
      schedule()
    }

    const coordinate = (event: PointerEvent) =>
      horizontal ? event.clientX : event.clientY

    function onPointerDown(event: PointerEvent) {
      if (
        !enabled ||
        event.button !== 0 ||
        !event.isPrimary ||
        event.pointerType === "touch"
      )
        return
      event.preventDefault()
      viewport.focus({ preventScroll: true })
      const progress = scrollbarProgress(rawOffset(), metrics.range)
      const position = (rtl ? 1 - progress : progress) * metrics.travel
      if (
        event.target instanceof Node &&
        thumb.current?.contains(event.target)
      ) {
        drag = { id: event.pointerId, pointer: coordinate(event), position }
        viewport.setPointerCapture(event.pointerId)
        bar.dataset.dragging = "true"
        return
      }
      const bounds = viewport.getBoundingClientRect()
      const distance =
        coordinate(event) - (horizontal ? bounds.left : bounds.top)
      if (trackAction === "jump")
        scrollToOffset(
          scrollFromThumb(
            distance - metrics.size / 2,
            metrics.travel,
            metrics.range,
            rtl,
          ),
        )
      else
        scrollToOffset(
          rawOffset() +
            (distance < position ? -1 : 1) * (rtl ? -1 : 1) * visibleSize * 0.9,
        )
    }

    function onPointerMove(event: PointerEvent) {
      if (!drag || drag.id !== event.pointerId) return
      scrollToOffset(
        scrollFromThumb(
          drag.position + coordinate(event) - drag.pointer,
          metrics.travel,
          metrics.range,
          rtl,
        ),
      )
    }

    function finishDrag(event?: PointerEvent) {
      if (!drag || (event && drag.id !== event.pointerId)) return
      const id = drag.id
      drag = undefined
      bar.removeAttribute("data-dragging")
      if (viewport.hasPointerCapture(id)) viewport.releasePointerCapture(id)
    }

    function onKey(event: KeyboardEvent) {
      if (!enabled || event.altKey || event.ctrlKey || event.metaKey) return
      const position = rawOffset()
      const step = rtl ? -40 : 40
      let next: number
      switch (event.key) {
        case "Home":
          next = 0
          break
        case "End":
          next = metrics.range
          break
        case "PageUp":
          next = position - visibleSize * 0.9
          break
        case "PageDown":
          next = position + visibleSize * 0.9
          break
        case "ArrowLeft":
          if (!horizontal) return
          next = position - step
          break
        case "ArrowRight":
          if (!horizontal) return
          next = position + step
          break
        case "ArrowUp":
          if (horizontal) return
          next = position - 40
          break
        case "ArrowDown":
          if (horizontal) return
          next = position + 40
          break
        default:
          return
      }
      event.preventDefault()
      scrollToOffset(next)
    }

    function requestMeasure() {
      schedule(true)
    }
    const onScroll = () => schedule()
    const resize = new ResizeObserver(requestMeasure)
    resize.observe(target)
    resize.observe(bar)
    if (documentScroll) resize.observe(content)
    const observer = new MutationObserver((changes) => {
      if (changes.some(({ target }) => !bar.contains(target))) requestMeasure()
    })
    observer.observe(content, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: [
        "hidden",
        "open",
        "dir",
        "data-reading",
        "data-wrapped",
      ],
    })
    content.addEventListener("load", requestMeasure, true)
    document.fonts?.addEventListener("loadingdone", requestMeasure)
    window.addEventListener("resize", requestMeasure)
    window.addEventListener("pageshow", requestMeasure)
    scrollSource.addEventListener("scroll", onScroll, { passive: true })
    media.addEventListener("change", requestMeasure)
    viewport.addEventListener("pointerdown", onPointerDown)
    viewport.addEventListener("pointermove", onPointerMove)
    viewport.addEventListener("pointerup", finishDrag)
    viewport.addEventListener("pointercancel", finishDrag)
    viewport.addEventListener("lostpointercapture", finishDrag)
    viewport.addEventListener("keydown", onKey)
    requestMeasure()

    return () => {
      restore()
      if (assignId && target.id === controls) target.removeAttribute("id")
      cancelAnimationFrame(frame)
      window.clearTimeout(idle)
      resize.disconnect()
      observer.disconnect()
      content.removeEventListener("load", requestMeasure, true)
      document.fonts?.removeEventListener("loadingdone", requestMeasure)
      window.removeEventListener("resize", requestMeasure)
      window.removeEventListener("pageshow", requestMeasure)
      scrollSource.removeEventListener("scroll", onScroll)
      media.removeEventListener("change", requestMeasure)
      viewport.removeEventListener("pointerdown", onPointerDown)
      viewport.removeEventListener("pointermove", onPointerMove)
      viewport.removeEventListener("pointerup", finishDrag)
      viewport.removeEventListener("pointercancel", finishDrag)
      viewport.removeEventListener("lostpointercapture", finishDrag)
      viewport.removeEventListener("keydown", onKey)
    }
  }, [
    horizontal,
    markerSelector,
    showMarkers,
    showMascot,
    targetId,
    trackAction,
  ])

  return (
    <div
      ref={shell}
      className={cn("ui-rabit-scroll", className)}
      hidden
      data-variant={variant}
      data-orientation={orientation}
      data-visibility={visibility}
      data-region={targetId ? "true" : undefined}
      data-reduced={reduceMotion ? "true" : undefined}
    >
      <div
        ref={control}
        className="ui-rabit-scroll-control"
        role="scrollbar"
        aria-label={label}
        aria-controls={targetId ?? controls}
        aria-orientation={orientation}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={0}
        tabIndex={0}
      >
        <span className="ui-rabit-scroll-track" aria-hidden="true">
          {showProgress && <span />}
        </span>
        <span
          className="ui-rabit-scroll-thumb"
          ref={thumb}
          aria-hidden="true"
        />
        {showMascot && mascot && (
          <span className="ui-rabit-scroll-mascot" aria-hidden="true">
            {mascot}
          </span>
        )}
        {showProgress && (
          <span
            className="ui-rabit-scroll-readout"
            ref={readout}
            aria-hidden="true"
          />
        )}
      </div>
      {showMarkers && markers.length > 0 && (
        <nav aria-label={markerLabel} className="ui-rabit-scroll-markers">
          {markers.map(({ id, label, position }) => (
            <MarkerLink
              key={id}
              href={`#${encodeURIComponent(id)}`}
              aria-label={label}
              style={
                { "--rabit-marker-position": `${position}px` } as CSSProperties
              }
              ref={(node) => {
                if (!node) {
                  linkMap.current.delete(id)
                  return
                }
                linkMap.current.set(id, node)
                if (activeMarker.current === id)
                  node.setAttribute("aria-current", "location")
              }}
            >
              <span>{label}</span>
            </MarkerLink>
          ))}
        </nav>
      )}
    </div>
  )
}
