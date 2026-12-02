"use client"

import { InsetPanel, Stack, Text } from "@rabit/ui"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { AlgorithmPlaybackToolbar } from "@/features/algorithms/components/algorithm-playback-toolbar"
import type { MotionPlaybackHandle } from "../../hooks/use-motion-playback"
import {
  AptitudeViewOptions,
  useAptitudeViewStore,
  type AptitudeViewOptionId,
} from "../aptitude-view-options"

export function MotionPlaybackFrame({
  kicker,
  title,
  testId,
  playback,
  supportedOptions,
  elapsedDisplay,
  totalDisplay,
  announcement,
  controls,
  canvas,
  metrics,
  footer,
}: {
  kicker: string
  title: string
  testId: string
  playback: MotionPlaybackHandle
  supportedOptions: readonly AptitudeViewOptionId[]
  elapsedDisplay: string
  totalDisplay: string
  announcement?: string
  controls?: ReactNode
  canvas: ReactNode
  metrics?: ReactNode
  footer?: ReactNode
}) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const options = useAptitudeViewStore((s) => s.options)

  useEffect(() => {
    const onFs = () =>
      setIsFullscreen(document.fullscreenElement === containerRef.current)
    document.addEventListener("fullscreenchange", onFs)
    return () => document.removeEventListener("fullscreenchange", onFs)
  }, [])

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement === containerRef.current) {
        await document.exitFullscreen()
      } else if (containerRef.current?.requestFullscreen) {
        await containerRef.current.requestFullscreen()
      }
    } catch {
      // Fullscreen unavailable in headless environments; toggle local class cleanly
      setIsFullscreen((p) => !p)
    }
  }

  return (
    <div
      ref={containerRef}
      className="rabit-apt-frame rabit-apt-wide-embed"
      data-testid={testId}
      data-fullscreen={isFullscreen ? "true" : undefined}
      style={
        isFullscreen
          ? { padding: "1rem", background: "var(--layout)" }
          : undefined
      }
    >
      <InsetPanel className="rabit-apt-panel">
        <Stack gap={12}>
          <div className="rabit-apt-panel-head">
            <Stack gap={4}>
              <span className="rabit-algo-kicker">{kicker}</span>
              <Text variant="small" style={{ fontWeight: 600, margin: 0 }}>
                {title}
              </Text>
            </Stack>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                flexWrap: "wrap",
              }}
            >
              {options.showElapsedTime && (
                <span className="rabit-apt-meta" data-testid={`${testId}-clock`}>
                  {elapsedDisplay} / {totalDisplay}
                </span>
              )}
              <AptitudeViewOptions supportedIds={supportedOptions} />
            </div>
          </div>

          {controls}

          <div
            className="rabit-apt-canvas"
            data-grid={options.showGrid ? "true" : "false"}
          >
            {canvas}
          </div>

          <AlgorithmPlaybackToolbar
            status={playback.status === "running" ? "playing" : playback.status}
            currentStep={playback.currentStep}
            totalSteps={playback.totalSteps}
            speed={playback.speed}
            hasTrace
            supportsReverse
            fullscreen={isFullscreen}
            scopeRef={containerRef}
            onPlayPause={playback.togglePlayPause}
            onRestart={playback.restart}
            onStepBackward={playback.stepBackward}
            onStepForward={playback.stepForward}
            onSeek={playback.seekStep}
            onJumpToStart={() => playback.seekTime(0)}
            onJumpToEnd={() => playback.seekTime(playback.duration)}
            onChangeSpeed={playback.setSpeed}
            onToggleFullscreen={() => void toggleFullscreen()}
            onExitFullscreen={() => {
              if (document.fullscreenElement) {
                void document.exitFullscreen()
              } else {
                setIsFullscreen(false)
              }
            }}
          />

          {metrics && <dl className="rabit-apt-metrics">{metrics}</dl>}
          {footer}

          {announcement && (
            <span className="sr-only" aria-live="polite">
              {announcement}
            </span>
          )}
        </Stack>
      </InsetPanel>
    </div>
  )
}
