"use client"

import {
  PLAYBACK_SPEEDS,
  type ExecutionStatus,
  type PlaybackSpeed,
} from "@rabit/algorithm-engine"
import { IconButton, SelectField, Separator, Slider } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { useEffect, useRef, type ReactNode, type RefObject } from "react"

export interface AlgorithmPlaybackToolbarProps {
  status: ExecutionStatus
  currentStep: number
  totalSteps: number
  speed: PlaybackSpeed
  hasTrace: boolean
  canLazyStart?: boolean
  supportsReverse?: boolean
  fullscreen?: boolean
  scopeRef?: RefObject<HTMLElement | null>
  enableGlobalShortcuts?: boolean
  onPlayPause: () => void
  onRestart: () => void
  onStepBackward: () => void
  onStepForward: () => void
  onSeek: (stepIndex: number) => void
  onChangeSpeed: (speed: PlaybackSpeed) => void
  onJumpToStart?: () => void
  onJumpToEnd?: () => void
  onToggleFullscreen?: () => void
  onExitFullscreen?: () => void
  timelineOverlay?: ReactNode
  extraActions?: ReactNode
  className?: string
}

function shouldIgnoreShortcutTarget(
  target: EventTarget | null,
  key: string,
): boolean {
  if (!(target instanceof HTMLElement)) return false
  if (
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT" ||
    target.isContentEditable
  ) {
    return true
  }
  if (
    target.closest(
      '[role="slider"], [role="combobox"], [role="listbox"], [role="menu"]',
    )
  ) {
    return true
  }
  if (
    key === " " &&
    target.closest('button, a, [role="button"], [role="menuitem"]')
  ) {
    return true
  }
  return false
}

export function AlgorithmPlaybackToolbar({
  status,
  currentStep,
  totalSteps,
  speed,
  hasTrace,
  canLazyStart = false,
  supportsReverse = true,
  fullscreen = false,
  scopeRef,
  enableGlobalShortcuts = false,
  onPlayPause,
  onRestart,
  onStepBackward,
  onStepForward,
  onSeek,
  onChangeSpeed,
  onJumpToStart,
  onJumpToEnd,
  onToggleFullscreen,
  onExitFullscreen,
  timelineOverlay,
  extraActions,
  className,
}: AlgorithmPlaybackToolbarProps) {
  const toolbarRef = useRef<HTMLDivElement | null>(null)

  const clampedStep =
    hasTrace && totalSteps > 0
      ? Math.max(-1, Math.min(totalSteps - 1, currentStep))
      : -1
  const displayedStep = Math.max(0, clampedStep + 1)
  const safeTotal = hasTrace ? Math.max(0, totalSteps) : 0
  const maxIndex = Math.max(0, safeTotal - 1)
  const isPlaying = status === "playing"
  const isAtStart = !hasTrace || clampedStep < 0
  const isAtEnd = hasTrace && safeTotal > 0 && clampedStep >= safeTotal - 1

  const restartDisabled = !hasTrace || (isAtStart && !isPlaying)
  const prevDisabled = !hasTrace || !supportsReverse || clampedStep < 0
  const playDisabled =
    canLazyStart && !hasTrace ? false : !hasTrace || safeTotal === 0
  const nextDisabled = canLazyStart && !hasTrace ? false : !hasTrace || isAtEnd

  const playLabel = isPlaying ? "Pause" : isAtEnd ? "Replay" : "Play"

  const restartReason = !hasTrace
    ? "Execution trace unavailable"
    : isAtStart && !isPlaying
      ? "Already at initial step"
      : undefined
  const prevReason = !hasTrace
    ? "Execution trace unavailable"
    : !supportsReverse
      ? "Reverse stepping unsupported for this algorithm"
      : clampedStep < 0
        ? "Already at initial step"
        : undefined
  const playReason = playDisabled ? "Execution trace unavailable" : undefined
  const nextReason =
    !hasTrace && !canLazyStart
      ? "Execution trace unavailable"
      : isAtEnd
        ? "Already at final step"
        : undefined

  useEffect(() => {
    const scopeEl = enableGlobalShortcuts
      ? window
      : (scopeRef?.current ??
        toolbarRef.current?.closest("section, article, .ui-card") ??
        toolbarRef.current)
    if (!scopeEl) return

    const handleKeyDown = (event: Event) => {
      const e = event as KeyboardEvent
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return
      if (shouldIgnoreShortcutTarget(e.target, e.key)) return

      switch (e.key) {
        case " ":
          if (playDisabled) return
          e.preventDefault()
          onPlayPause()
          break
        case "ArrowLeft":
          if (prevDisabled) return
          e.preventDefault()
          onStepBackward()
          break
        case "ArrowRight":
          if (nextDisabled) return
          e.preventDefault()
          onStepForward()
          break
        case "Home":
          if (!hasTrace || clampedStep < 0) return
          e.preventDefault()
          if (onJumpToStart) onJumpToStart()
          else onSeek(-1)
          break
        case "End":
          if (!hasTrace || safeTotal === 0 || isAtEnd) return
          e.preventDefault()
          if (onJumpToEnd) onJumpToEnd()
          else onSeek(safeTotal - 1)
          break
        case "r":
        case "R":
          if (restartDisabled) return
          e.preventDefault()
          onRestart()
          break
        case "f":
        case "F":
          if (!onToggleFullscreen) return
          e.preventDefault()
          onToggleFullscreen()
          break
        case "Escape":
          if (fullscreen && onExitFullscreen) {
            e.preventDefault()
            onExitFullscreen()
          }
          break
      }
    }

    scopeEl.addEventListener("keydown", handleKeyDown)
    return () => scopeEl.removeEventListener("keydown", handleKeyDown)
  }, [
    clampedStep,
    enableGlobalShortcuts,
    fullscreen,
    hasTrace,
    isAtEnd,
    nextDisabled,
    onExitFullscreen,
    onJumpToEnd,
    onJumpToStart,
    onPlayPause,
    onRestart,
    onSeek,
    onStepBackward,
    onStepForward,
    onToggleFullscreen,
    playDisabled,
    prevDisabled,
    restartDisabled,
    safeTotal,
    scopeRef,
  ])

  return (
    <div
      ref={toolbarRef}
      className={className ? `rabit-pt-root ${className}` : "rabit-pt-root"}
      role="toolbar"
      aria-label="Execution playback controls"
      data-status={status}
    >
      <div className="rabit-pt-bar">
        <div className="rabit-pt-transport">
          <IconButton
            label="Restart execution"
            tooltip={{ label: "Restart", shortcut: "R" }}
            disabledReason={restartReason}
            variant="ghost"
            disabled={restartDisabled}
            className="rabit-pt-btn"
            onClick={onRestart}
          >
            <Icon name="refresh" size={18} />
          </IconButton>

          {supportsReverse && (
            <IconButton
              label="Previous step"
              tooltip={{ label: "Previous step", shortcut: "ArrowLeft" }}
              disabledReason={prevReason}
              variant="ghost"
              disabled={prevDisabled}
              className="rabit-pt-btn"
              onClick={onStepBackward}
            >
              <Icon name="arrow-left" size={18} />
            </IconButton>
          )}

          <IconButton
            label={playLabel}
            tooltip={{ label: playLabel, shortcut: "Space" }}
            disabledReason={playReason}
            variant="primary"
            disabled={playDisabled}
            className="rabit-pt-btn"
            onClick={onPlayPause}
          >
            <Icon
              name={isPlaying ? "pause" : isAtEnd ? "refresh" : "play"}
              size={18}
            />
          </IconButton>

          <IconButton
            label="Next step"
            tooltip={{ label: "Next step", shortcut: "ArrowRight" }}
            disabledReason={nextReason}
            variant="ghost"
            disabled={nextDisabled}
            className="rabit-pt-btn"
            onClick={onStepForward}
          >
            <Icon name="arrow" size={18} />
          </IconButton>
        </div>

        <Separator orientation="vertical" decorative className="rabit-pt-sep" />

        <div className="rabit-pt-progress">
          <div className="rabit-pt-slider-shell">
            <Slider
              label="Execution timeline"
              aria-valuetext={`Step ${displayedStep} of ${safeTotal}`}
              min={-1}
              max={hasTrace ? maxIndex : 0}
              step={1}
              value={[hasTrace ? clampedStep : -1]}
              disabled={!hasTrace}
              onValueChange={(next) => {
                if (next[0] !== undefined) {
                  const clamped = Math.max(-1, Math.min(maxIndex, next[0]))
                  onSeek(clamped)
                }
              }}
              className="rabit-pt-slider"
            />
            {timelineOverlay}
          </div>
          <span
            className="rabit-pt-step-counter"
            data-testid="playback-step-counter"
          >
            {displayedStep}/{safeTotal}
          </span>
        </div>

        <div className="rabit-pt-trailing">
          <SelectField
            size="sm"
            label="Playback speed"
            value={String(speed)}
            valueLabel={`${speed}×`}
            onValueChange={(value) =>
              onChangeSpeed(Number(value) as PlaybackSpeed)
            }
            options={PLAYBACK_SPEEDS.map((s) => ({
              value: String(s),
              label: `${s}×`,
            }))}
            className="rabit-pt-speed"
          />

          {onToggleFullscreen && (
            <IconButton
              label={fullscreen ? "Exit fullscreen" : "Fullscreen"}
              tooltip={{
                label: fullscreen ? "Exit fullscreen" : "Fullscreen",
                shortcut: fullscreen ? "Escape" : "F",
              }}
              variant="ghost"
              className="rabit-pt-btn"
              onClick={onToggleFullscreen}
            >
              <Icon name={fullscreen ? "close" : "expand"} size={18} />
            </IconButton>
          )}

          {extraActions}
        </div>
      </div>
    </div>
  )
}
