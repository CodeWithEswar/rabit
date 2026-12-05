"use client"

import type { ExecutionEvent, ViewportState } from "@rabit/algorithm-engine"
import { Button, IconButton } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from "react"
import { createPortal } from "react-dom"

import type { VisualizationOptionId } from "../config/visualization-options"
import {
  VisualizationCanvasToolbarProvider,
  VisualizationViewOptions,
} from "./visualization-view-options"

export function VisualizationCanvas({
  title,
  algorithmId,
  includePlaybackOptions = true,
  hiddenOptionIds,
  rendererLabel,
  supportsPanZoom = true,
  activeEvent,
  stepLabel,
  speed,
  reducedMotion,
  viewport,
  onChangeViewport,
  onToggleFullscreen,
  textualSummary,
  fullscreenControls,
  children,
}: {
  title: string
  algorithmId?: string
  includePlaybackOptions?: boolean
  hiddenOptionIds?: readonly VisualizationOptionId[]
  rendererLabel: string
  supportsPanZoom?: boolean
  activeEvent?: ExecutionEvent
  stepLabel: string
  speed: number
  reducedMotion: boolean
  viewport: ViewportState
  onChangeViewport: (next: ViewportState) => void
  onToggleFullscreen: () => void
  textualSummary: string
  fullscreenControls?: ReactNode
  children: ReactNode
}) {
  const [showTextAlternative, setShowTextAlternative] = useState(false)
  const [isPanning, setIsPanning] = useState(false)
  const panOriginRef = useRef<{
    x: number
    y: number
    panX: number
    panY: number
  } | null>(null)

  // Lock page scrolling while full-window visualization overlay is open
  useEffect(() => {
    if (!viewport.fullscreen || typeof document === "undefined") return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [viewport.fullscreen])

  const pannable =
    supportsPanZoom &&
    !showTextAlternative &&
    (viewport.fullscreen || viewport.zoom !== 1)

  const handleStagePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!pannable || e.button !== 0) return
    if ((e.target as HTMLElement).closest("button, a, input, select")) return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    panOriginRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: viewport.panX,
      panY: viewport.panY,
    }
    setIsPanning(true)
  }

  const handleStagePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const origin = panOriginRef.current
    if (!origin) return
    onChangeViewport({
      ...viewport,
      panX: Math.round(origin.panX + (e.clientX - origin.x)),
      panY: Math.round(origin.panY + (e.clientY - origin.y)),
    })
  }

  const handleStagePointerEnd = () => {
    panOriginRef.current = null
    setIsPanning(false)
  }

  const handleZoomDelta = (delta: number) => {
    const nextZoom = Math.max(
      0.5,
      Math.min(2.2, Number((viewport.zoom + delta).toFixed(2))),
    )
    onChangeViewport({ ...viewport, zoom: nextZoom })
  }

  const handleReset = () => {
    onChangeViewport({ ...viewport, zoom: 1, panX: 0, panY: 0 })
  }

  const swapMs = reducedMotion
    ? 0
    : Math.max(65, Math.round(300 / Math.max(0.25, speed)))
  const highlightMs = reducedMotion
    ? 0
    : Math.max(40, Math.round(135 / Math.max(0.25, speed)))

  const canvasElement = (
    <section
      className="rabit-viz-canvas-shell"
      data-fullscreen={viewport.fullscreen ? "true" : undefined}
      data-reduced-motion={reducedMotion ? "true" : undefined}
      aria-label={`${title} visualization canvas`}
      role={viewport.fullscreen ? "dialog" : undefined}
      aria-modal={viewport.fullscreen ? true : undefined}
      style={
        {
          "--rabit-algo-swap-ms": `${swapMs}ms`,
          "--rabit-algo-highlight-ms": `${highlightMs}ms`,
        } as CSSProperties
      }
    >
      <div className="rabit-viz-toolbar">
        <div className="rabit-viz-toolbar-head">
          <span className="rabit-algo-kicker">
            {viewport.fullscreen ? `${title} · Canvas` : "Visualization canvas"}
          </span>
          <span className="rabit-algo-kicker rabit-viz-toolbar-meta">
            {rendererLabel} · {stepLabel}
          </span>
        </div>

        <div className="rabit-viz-toolbar-actions">
          {algorithmId && (
            <VisualizationViewOptions
              algorithmId={algorithmId}
              includePlaybackOptions={includePlaybackOptions}
              hiddenOptionIds={hiddenOptionIds}
            />
          )}

          <IconButton
            label={
              showTextAlternative
                ? "Hide accessible textual snapshot"
                : "Show accessible textual snapshot"
            }
            tooltip={{
              label: showTextAlternative
                ? "Show canvas view"
                : "Textual alternative",
              side: "bottom",
            }}
            variant={showTextAlternative ? "primary" : "ghost"}
            onClick={(e) => {
              e.currentTarget.blur()
              setShowTextAlternative((v) => !v)
            }}
          >
            <Icon name="eye" size={16} />
          </IconButton>

          {supportsPanZoom && (
            <div className="rabit-viz-zoom-group">
              <IconButton
                label="Zoom out visualization canvas"
                tooltip={{ label: "Zoom out", side: "bottom" }}
                variant="ghost"
                onClick={(e) => {
                  e.currentTarget.blur()
                  handleZoomDelta(-0.15)
                }}
              >
                <Icon name="search" size={16} />
              </IconButton>
              <span aria-label="Current zoom" className="rabit-viz-zoom-value">
                {Math.round(viewport.zoom * 100)}%
              </span>
              <IconButton
                label="Zoom in visualization canvas"
                tooltip={{ label: "Zoom in", side: "bottom" }}
                variant="ghost"
                onClick={(e) => {
                  e.currentTarget.blur()
                  handleZoomDelta(0.15)
                }}
              >
                <Icon name="plus" size={16} />
              </IconButton>
              <IconButton
                label="Reset viewport zoom and pan"
                tooltip={{ label: "Reset viewport", side: "bottom" }}
                variant="ghost"
                onClick={(e) => {
                  e.currentTarget.blur()
                  handleReset()
                }}
              >
                <Icon name="refresh" size={16} />
              </IconButton>
            </div>
          )}

          {viewport.fullscreen ? (
            <Button
              size="sm"
              variant="outline"
              aria-label="Exit visualization fullscreen"
              className="rabit-viz-fullscreen-action"
              leading={<Icon name="close" size={16} />}
              onClick={(e) => {
                e.currentTarget.blur()
                onToggleFullscreen()
              }}
            >
              Exit
            </Button>
          ) : (
            <IconButton
              label="Enter visualization fullscreen"
              className="rabit-viz-fullscreen-action"
              tooltip={{
                label: "Fullscreen",
                shortcut: "F",
                side: "bottom",
              }}
              variant="ghost"
              onClick={(e) => {
                e.currentTarget.blur()
                onToggleFullscreen()
              }}
            >
              <Icon name="expand" size={16} />
            </IconButton>
          )}
        </div>
      </div>

      <div
        className="rabit-viz-stage"
        data-pannable={pannable ? "true" : undefined}
        data-panning={isPanning ? "true" : undefined}
        onPointerDown={handleStagePointerDown}
        onPointerMove={handleStagePointerMove}
        onPointerUp={handleStagePointerEnd}
        onPointerCancel={handleStagePointerEnd}
      >
        <div className="rabit-viz-dot-grid" aria-hidden="true" />
        <div
          className="rabit-viz-viewport"
          style={{
            transform: `translate3d(${viewport.panX}px, ${viewport.panY}px, 0) scale(${viewport.zoom})`,
          }}
        >
          {showTextAlternative ? (
            <div
              className="rabit-algo-surface"
              style={{ width: "100%", maxWidth: "620px" }}
              role="region"
              aria-label="Textual state table alternative"
            >
              <p style={{ margin: 0, fontSize: "0.85rem" }}>{textualSummary}</p>
            </div>
          ) : (
            <VisualizationCanvasToolbarProvider value={Boolean(algorithmId)}>
              {children}
            </VisualizationCanvasToolbarProvider>
          )}
        </div>
      </div>

      <div className="rabit-viz-caption-strip">
        <div className="rabit-algo-row" style={{ gap: "0.45rem" }}>
          <Icon name="info" size={16} />
          <span>
            {activeEvent
              ? activeEvent.explanation.summary
              : "Initial execution state staged."}
          </span>
        </div>
        {activeEvent?.explanation.detail && (
          <span style={{ opacity: 0.78 }}>
            {activeEvent.explanation.detail}
          </span>
        )}
      </div>

      {viewport.fullscreen && fullscreenControls && (
        <div className="rabit-viz-fullscreen-dock">{fullscreenControls}</div>
      )}
    </section>
  )

  if (viewport.fullscreen && typeof document !== "undefined") {
    return createPortal(canvasElement, document.body)
  }

  return canvasElement
}
