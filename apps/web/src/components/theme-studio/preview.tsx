"use client"

import { Button, Dialog, SelectField } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react"
import { widths } from "@/lib/theme/contract"
import { exportableTheme } from "@/lib/theme/presets"
import { type RabitTheme } from "@/lib/theme/schema"

export const previewReady = "rabit-theme-preview-ready"
export const previewUpdate = "rabit-theme-preview-update"

const viewportChoices = [
  { value: "0", label: "Fit panel" },
  ...widths.map((width) => ({ value: String(width), label: width + " px" })),
]

export function PreviewFrame({
  theme,
  width,
  description,
  showParticles,
}: {
  theme: RabitTheme
  width: number
  description: string
  showParticles: boolean
}) {
  const frame = useRef<HTMLIFrameElement>(null)
  const viewport = useRef<HTMLDivElement>(null)
  const [availableWidth, setAvailableWidth] = useState(0)
  const scale =
    width && availableWidth ? Math.min(1, availableWidth / width) : 1

  useLayoutEffect(() => {
    const container = viewport.current
    if (!container || !width) return

    const measure = () => setAvailableWidth(container.clientWidth)
    const observer = new ResizeObserver(measure)
    measure()
    observer.observe(container)
    return () => observer.disconnect()
  }, [width])

  const update = useCallback(() => {
    frame.current?.contentWindow?.postMessage(
      { type: previewUpdate, theme: exportableTheme(theme), showParticles },
      location.origin,
    )
  }, [theme, showParticles])
  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (
        event.origin === location.origin &&
        event.source === frame.current?.contentWindow &&
        event.data === previewReady
      )
        update()
    }
    window.addEventListener("message", receive)
    update()
    return () => window.removeEventListener("message", receive)
  }, [update])
  return (
    <div ref={viewport} className="studio-preview-window">
      <div
        className="studio-preview-screen"
        style={{ width: width ? width * scale : "100%" }}
      >
        <iframe
          ref={frame}
          src="/settings/appearance/preview"
          title={description}
          onLoad={update}
          style={{
            width: width || "100%",
            height: `${100 / scale}%`,
            transform: scale === 1 ? undefined : `scale(${scale})`,
          }}
          className="studio-preview-frame"
        />
      </div>
    </div>
  )
}

function PreviewContent({
  draft,
  comparison,
  width,
  showParticles,
  fullscreen = false,
}: {
  draft: RabitTheme
  comparison?: RabitTheme
  width: number
  showParticles: boolean
  fullscreen?: boolean
}) {
  if (!comparison)
    return (
      <PreviewFrame
        theme={draft}
        width={width}
        showParticles={showParticles}
        description={
          fullscreen ? "Fullscreen theme preview" : "Rabit theme preview"
        }
      />
    )

  return (
    <div className="studio-compare-frames">
      <div>
        <small>Original</small>
        <PreviewFrame
          theme={comparison}
          width={width}
          showParticles={showParticles}
          description="Original theme preview"
        />
      </div>
      <div>
        <small>Draft</small>
        <PreviewFrame
          theme={draft}
          width={width}
          showParticles={showParticles}
          description="Draft theme preview"
        />
      </div>
    </div>
  )
}

export function StudioPreview({
  draft,
  comparison,
  width,
  setWidth,
  open,
  setOpen,
  showParticles,
}: {
  draft: RabitTheme
  comparison?: RabitTheme
  width: number
  setWidth: (width: number) => void
  open: boolean
  setOpen: (open: boolean) => void
  showParticles: boolean
}) {
  const viewport = (
    <SelectField
      label="Preview viewport"
      size="sm"
      options={viewportChoices}
      value={String(width)}
      valueLabel={
        viewportChoices.find((option) => Number(option.value) === width)?.label
      }
      onValueChange={(value) => setWidth(Number(value))}
    />
  )
  return (
    <aside className="studio-preview" aria-label="Application preview">
      <header className="studio-preview-header">
        <div>
          <span className="studio-live-dot" />
          <h2>Live preview</h2>
        </div>
        <div className="studio-inline-actions">
          {viewport}
          <Button
            variant="secondary"
            size="sm"
            aria-label="Fullscreen preview"
            onClick={() => setOpen(true)}
          >
            <Icon name="expand" size={16} />
          </Button>
        </div>
      </header>
      <div className="studio-preview-body">
        <PreviewContent
          draft={draft}
          comparison={comparison}
          width={width}
          showParticles={showParticles}
        />
      </div>
      {open && (
        <Dialog
          open
          onOpenChange={setOpen}
          title="Fullscreen preview"
          className="studio-preview-dialog"
        >
          <div className="studio-preview-dialog-toolbar">
            {viewport}
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setOpen(false)}
            >
              Exit preview
            </Button>
          </div>
          <PreviewContent
            draft={draft}
            comparison={comparison}
            width={width}
            showParticles={showParticles}
            fullscreen
          />
        </Dialog>
      )}
    </aside>
  )
}
