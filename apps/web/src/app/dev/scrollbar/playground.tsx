"use client"

import { PlaygroundSelect } from "../playground-select"

import {
  Button,
  RabitScrollbar,
  ScrollArea,
  Switch,
  type ScrollbarVariant,
} from "@rabit/ui"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { RabitHead } from "@/components/landing/mascot"

const variants: { value: ScrollbarVariant; label: string }[] = [
  { value: "signature", label: "Signature" },
  { value: "obsidian", label: "Obsidian" },
  { value: "cinematic", label: "Cinematic" },
  { value: "compact", label: "Compact" },
  { value: "code", label: "Code" },
  { value: "table", label: "Table" },
  { value: "diagram", label: "Diagram" },
]

export function ScrollbarPlayground({
  article,
  code,
}: {
  article: ReactNode
  code: ReactNode
}) {
  const [variant, setVariant] = useState<ScrollbarVariant>("signature")
  const [orientation, setOrientation] = useState<"vertical" | "horizontal">(
    "vertical",
  )
  const [visibility, setVisibility] = useState<"always" | "auto" | "hover">(
    "always",
  )
  const [rtl, setRtl] = useState(false)
  const [reduced, setReduced] = useState(false)
  const [native, setNative] = useState(false)
  const [mascot, setMascot] = useState(true)
  const [more, setMore] = useState(0)
  const [metrics, setMetrics] = useState({ offset: 0, viewport: 0, content: 0 })
  const region = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const element = region.current
    if (!element) return
    let frame = 0
    function measure() {
      frame = 0
      if (!element) return
      const horizontal = orientation === "horizontal"
      setMetrics({
        offset: horizontal
          ? Math.abs(Math.round(element.scrollLeft))
          : Math.round(element.scrollTop),
        viewport: horizontal ? element.clientWidth : element.clientHeight,
        content: horizontal ? element.scrollWidth : element.scrollHeight,
      })
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(measure)
    }
    const observer = new ResizeObserver(schedule)
    observer.observe(element)
    if (element.firstElementChild) observer.observe(element.firstElementChild)
    element.addEventListener("scroll", schedule, { passive: true })
    schedule()
    return () => {
      observer.disconnect()
      element.removeEventListener("scroll", schedule)
      cancelAnimationFrame(frame)
    }
  }, [orientation, native, more])

  return (
    <div className="scroll-demo dev-workspace">
      <div className="scroll-demo-controls dev-control-panel">
        <div className="scroll-demo-fields">
          <PlaygroundSelect
            label="Variant"
            options={variants}
            value={variant}
            onValueChange={(value) => setVariant(value as ScrollbarVariant)}
          />
          <PlaygroundSelect
            label="Orientation"
            value={orientation}
            options={[
              { value: "vertical", label: "Vertical" },
              { value: "horizontal", label: "Horizontal" },
            ]}
            onValueChange={(value) =>
              setOrientation(value as typeof orientation)
            }
          />
          <PlaygroundSelect
            label="Visibility"
            value={visibility}
            options={[
              { value: "always", label: "Always" },
              { value: "auto", label: "Auto" },
              { value: "hover", label: "Hover" },
            ]}
            onValueChange={(value) => setVisibility(value as typeof visibility)}
          />
        </div>
        <div className="scroll-demo-options">
          <label>
            <Switch checked={rtl} onCheckedChange={setRtl} /> Right to left
          </label>
          <label>
            <Switch checked={mascot} onCheckedChange={setMascot} /> Mascot
          </label>
          <label>
            <Switch checked={reduced} onCheckedChange={setReduced} /> Reduced
            motion
          </label>
          <label>
            <Switch checked={native} onCheckedChange={setNative} /> Native
            scrollbar
          </label>
          <Button size="sm" onClick={() => setMore((count) => count + 1)}>
            Add content
          </Button>
          <Button size="sm" variant="outline" onClick={() => setMore(0)}>
            Reset content
          </Button>
        </div>
      </div>
      <div className="scroll-demo-stage">
        <ScrollArea
          ref={region}
          id="scroll-demo-target"
          label="Scrollable preview"
          className="scroll-demo-viewport"
          dir={rtl ? "rtl" : "ltr"}
          data-orientation={orientation}
        >
          {orientation === "vertical" ? (
            <div>
              {article}
              {Array.from({ length: more }, (_, index) => (
                <p key={index}>
                  Additional content increases the native scroll range and
                  reduces the proportional thumb size.
                </p>
              ))}
            </div>
          ) : (
            <div className="scroll-demo-horizontal">
              {Array.from({ length: 9 + more }, (_, index) => (
                <span key={index}>Column {index + 1}</span>
              ))}
            </div>
          )}
        </ScrollArea>
        {!native && (
          <RabitScrollbar
            key={orientation}
            targetId="scroll-demo-target"
            variant={variant}
            orientation={orientation}
            visibility={visibility}
            label="Preview scroll position"
            showMascot={
              mascot &&
              orientation === "vertical" &&
              ["signature", "cinematic"].includes(variant)
            }
            mascot={<RabitHead size={22} />}
            showMarkers={orientation === "vertical"}
            markerSelector="h2[id]"
            reduceMotion={reduced}
          />
        )}
      </div>
      <dl className="scroll-demo-metrics">
        <div>
          <dt>Offset</dt>
          <dd>{metrics.offset}px</dd>
        </div>
        <div>
          <dt>Viewport</dt>
          <dd>{metrics.viewport}px</dd>
        </div>
        <div>
          <dt>Content</dt>
          <dd>{metrics.content}px</dd>
        </div>
        <div>
          <dt>Range</dt>
          <dd>{Math.max(0, metrics.content - metrics.viewport)}px</dd>
        </div>
      </dl>
      <section aria-labelledby="scroll-native-code">
        <h2 id="scroll-native-code">Nested native code scrolling</h2>
        {code}
      </section>
    </div>
  )
}
