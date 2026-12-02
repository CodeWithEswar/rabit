"use client"

import {
  PLAYBACK_SPEEDS,
  type ExecutionCheckpoint,
  type ExecutionEvent,
  type ExecutionStatus,
  type PlaybackSpeed,
} from "@rabit/algorithm-engine"
import { Button, Checkbox, IconButton, SelectField, Slider } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"

const MAJOR_MARKER_TYPES = new Set([
  "execution.early_exit",
  "execution.completed",
  "pass.completed",
  "merge.completed",
  "partition.completed",
  "pivot.finalized",
  "heap.build_completed",
  "heap.root_extracted",
  "heap.restore_completed",
  "counting.range_calculated",
  "buffer.initialized",
  "counting.prefix_started",
  "counting.prefix_completed",
  "counting.placement_started",
])

function getMarkerPriority(type: string): number {
  if (type === "execution.early_exit" || type === "execution.completed") return 3
  if (
    type === "pass.completed" ||
    type === "merge.completed" ||
    type === "partition.completed" ||
    type === "pivot.finalized" ||
    type === "heap.build_completed" ||
    type === "heap.root_extracted" ||
    type === "heap.restore_completed" ||
    type === "counting.range_calculated" ||
    type === "counting.prefix_completed" ||
    type === "counting.placement_started"
  ) {
    return 2
  }
  if (
    type === "key.inserted" ||
    type === "insertion.position_found" ||
    type === "swap.skipped" ||
    type === "selection.completed" ||
    type === "element.shift" ||
    type === "element.swap" ||
    type === "candidate.updated" ||
    type === "key.extracted" ||
    type === "recursion.entered" ||
    type === "recursion.base_case" ||
    type === "range.split" ||
    type === "merge.started" ||
    type === "buffer.exhausted" ||
    type === "recursion.returned" ||
    type === "pivot.selected" ||
    type === "pivot.relocated" ||
    type === "partition.boundary_moved" ||
    type === "heap.build_node_selected" ||
    type === "heap.candidate_changed" ||
    type === "heap.sift_completed" ||
    type === "heap.boundary_changed" ||
    type === "buffer.initialized" ||
    type === "counting.frequency_incremented" ||
    type === "counting.prefix_updated" ||
    type === "counting.output_allocated" ||
    type === "counting.element_placed" ||
    type === "counting.cursor_decremented"
  ) {
    return 1
  }
  return 0
}

/**
 * Selects high-signal, non-overlapping semantic timeline markers across the scrubber bar.
 */
function selectTimelineMarkers(
  events: readonly ExecutionEvent[],
  totalSteps: number,
) {
  if (totalSteps <= 0 || events.length === 0) return []

  const candidates = events
    .filter((evt) => {
      if (
        evt.type === "execution.started" ||
        evt.type === "pass.started" ||
        evt.type === "pass.completed" ||
        evt.type === "execution.early_exit" ||
        evt.type === "execution.completed" ||
        evt.type === "selection.completed" ||
        evt.type === "swap.skipped" ||
        evt.type === "key.extracted" ||
        evt.type === "key.inserted" ||
        evt.type === "insertion.position_found" ||
        evt.type === "merge.started" ||
        evt.type === "merge.completed" ||
        evt.type === "pivot.selected" ||
        evt.type === "pivot.finalized" ||
        evt.type === "partition.completed" ||
        evt.type === "heap.build_started" ||
        evt.type === "heap.build_completed" ||
        evt.type === "heap.root_extracted" ||
        evt.type === "heap.restore_completed" ||
        evt.type === "counting.range_calculated" ||
        evt.type === "buffer.initialized" ||
        evt.type === "counting.prefix_completed" ||
        evt.type === "counting.placement_started" ||
        evt.type === "recursion.base_case"
      ) {
        return true
      }
      if (
        totalSteps <= 95 &&
        (evt.type === "candidate.updated" ||
          evt.type === "element.shift" ||
          evt.type === "recursion.entered" ||
          evt.type === "range.split" ||
          evt.type === "buffer.exhausted" ||
          evt.type === "pivot.relocated" ||
          evt.type === "partition.boundary_moved" ||
          evt.type === "heap.build_node_selected" ||
          evt.type === "heap.candidate_changed" ||
          evt.type === "heap.boundary_changed" ||
          evt.type === "counting.frequency_incremented" ||
          evt.type === "counting.prefix_updated" ||
          evt.type === "counting.output_allocated" ||
          evt.type === "counting.element_placed" ||
          evt.type === "counting.cursor_decremented" ||
          evt.type === "recursion.returned")
      ) {
        return true
      }
      return totalSteps <= 95 && evt.type === "element.swap"
    })
    .map((evt) => ({
      event: evt,
      pct: Math.max(
        0,
        Math.min(100, (evt.stepIndex / Math.max(1, totalSteps - 1)) * 100),
      ),
      priority: getMarkerPriority(evt.type),
      tier: MAJOR_MARKER_TYPES.has(evt.type) ? ("major" as const) : ("minor" as const),
    }))

  const prioritized = [...candidates].sort(
    (a, b) => b.priority - a.priority || a.event.stepIndex - b.event.stepIndex,
  )

  const minGapPct = 2.6
  const kept: typeof candidates = []
  for (const candidate of prioritized) {
    if (kept.length >= 36) break
    const overlaps = kept.some(
      (existing) => Math.abs(existing.pct - candidate.pct) < minGapPct,
    )
    if (!overlaps) {
      kept.push(candidate)
    }
  }

  return kept.sort((a, b) => a.event.stepIndex - b.event.stepIndex)
}

export function PlaybackControls({
  status,
  currentStep,
  totalSteps,
  speed,
  pauseAtCheckpoints,
  supportsReverse,
  checkpoints,
  events = [],
  onPlayPause,
  onRestart,
  onStepBackward,
  onStepForward,
  onJumpToStart,
  onJumpToEnd,
  onJumpCheckpoint,
  onSeek,
  onChangeSpeed,
  onTogglePauseAtCheckpoints,
}: {
  status: ExecutionStatus
  currentStep: number
  totalSteps: number
  speed: PlaybackSpeed
  pauseAtCheckpoints: boolean
  supportsReverse: boolean
  checkpoints: readonly ExecutionCheckpoint[]
  events?: readonly ExecutionEvent[]
  onPlayPause: () => void
  onRestart: () => void
  onStepBackward: () => void
  onStepForward: () => void
  onJumpToStart: () => void
  onJumpToEnd: () => void
  onJumpCheckpoint: (direction: "prev" | "next") => void
  onSeek: (step: number) => void
  onChangeSpeed: (speed: PlaybackSpeed) => void
  onTogglePauseAtCheckpoints: (enabled: boolean) => void
}) {
  const hasTrace = totalSteps > 0
  const isPlaying = status === "playing"
  const displayedStep = Math.max(0, currentStep + 1)
  const maxIndex = Math.max(0, totalSteps - 1)
  const progressPct =
    totalSteps > 0
      ? Math.round((displayedStep / totalSteps) * 100)
      : 0

  const findStepByTypes = (
    types: readonly string[],
    direction: "prev" | "next",
  ): number | null => {
    if (direction === "next") {
      const match = events.find(
        (evt) => evt.stepIndex > currentStep && types.includes(evt.type),
      )
      return match ? match.stepIndex : null
    }
    for (let i = events.length - 1; i >= 0; i--) {
      const evt = events[i]!
      if (evt.stepIndex < currentStep && types.includes(evt.type)) {
        return evt.stepIndex
      }
    }
    return null
  }

  const compareTargetTypes = events.some(
    (e) => e.type === "comparison.resolved",
  )
    ? ["comparison.resolved"]
    : ["element.compare"]
  const prevCompareStep = findStepByTypes(compareTargetTypes, "prev")
  const nextCompareStep = findStepByTypes(compareTargetTypes, "next")
  const prevPassStep = findStepByTypes(["pass.completed", "pass.started"], "prev")
  const nextPassStep = findStepByTypes(["pass.completed", "pass.started"], "next")
  const hasCandidateEvents = events.some((e) => e.type === "candidate.updated")
  const prevCandidateStep = hasCandidateEvents
    ? findStepByTypes(["candidate.updated", "selection.completed"], "prev")
    : null
  const nextCandidateStep = hasCandidateEvents
    ? findStepByTypes(["candidate.updated", "selection.completed"], "next")
    : null
  const hasBucketEvents = events.some(
    (e) =>
      e.type === "bucket.range_scan_started" ||
      e.type === "bucket.element_distributed",
  )
  const hasInsertionEvents =
    !hasBucketEvents && events.some((e) => e.type === "key.extracted")
  const prevExtractStep = hasInsertionEvents
    ? findStepByTypes(["key.extracted"], "prev")
    : null
  const nextExtractStep = hasInsertionEvents
    ? findStepByTypes(["key.extracted"], "next")
    : null
  const hasShiftEvents = events.some((e) => e.type === "element.shift")
  const prevShiftStep = hasShiftEvents
    ? findStepByTypes(["element.shift"], "prev")
    : null
  const nextShiftStep = hasShiftEvents
    ? findStepByTypes(["element.shift"], "next")
    : null
  const prevInsertStep = hasInsertionEvents
    ? findStepByTypes(["key.inserted"], "prev")
    : null
  const nextInsertStep = hasInsertionEvents
    ? findStepByTypes(["key.inserted"], "next")
    : null
  const hasRecursionEvents = events.some((e) => e.type === "recursion.entered")
  const prevCallStep = hasRecursionEvents
    ? findStepByTypes(["recursion.entered"], "prev")
    : null
  const nextCallStep = hasRecursionEvents
    ? findStepByTypes(["recursion.entered"], "next")
    : null
  const nextBaseCaseStep = hasRecursionEvents
    ? findStepByTypes(["recursion.base_case"], "next")
    : null
  const hasMergeEvents = events.some(
    (e) => e.type === "merge.completed" || e.type === "merge.started",
  )
  const prevMergeStep = hasMergeEvents
    ? findStepByTypes(["merge.completed", "merge.started"], "prev")
    : null
  const nextMergeStep = hasMergeEvents
    ? findStepByTypes(["merge.completed", "merge.started"], "next")
    : null
  const nextReturnStep = hasRecursionEvents
    ? findStepByTypes(["recursion.returned"], "next")
    : null
  const hasPartitionEvents = events.some((e) => e.type === "pivot.selected")
  const prevPivotStep = hasPartitionEvents
    ? findStepByTypes(["pivot.selected"], "prev")
    : null
  const nextPivotStep = hasPartitionEvents
    ? findStepByTypes(["pivot.selected"], "next")
    : null
  const nextSwapStep = hasPartitionEvents
    ? findStepByTypes(["element.swap"], "next")
    : null
  const prevPartitionStep = hasPartitionEvents
    ? findStepByTypes(["partition.completed", "pivot.finalized"], "prev")
    : null
  const nextPartitionStep = hasPartitionEvents
    ? findStepByTypes(["partition.completed", "pivot.finalized"], "next")
    : null
  const hasHeapEvents = events.some((e) => e.type === "heap.build_started")
  const nextHeapCompareStep = hasHeapEvents
    ? findStepByTypes(["element.compare"], "next")
    : null
  const nextHeapSwapStep = hasHeapEvents
    ? findStepByTypes(["element.swap"], "next")
    : null
  const prevSiftStep = hasHeapEvents
    ? findStepByTypes(["heap.sift_started"], "prev")
    : null
  const nextSiftStep = hasHeapEvents
    ? findStepByTypes(["heap.sift_started"], "next")
    : null
  const prevHeapExtractStep = hasHeapEvents
    ? findStepByTypes(["heap.extraction_started"], "prev")
    : null
  const nextHeapExtractStep = hasHeapEvents
    ? findStepByTypes(["heap.extraction_started"], "next")
    : null
  const heapBuiltEvent = hasHeapEvents
    ? events.find((e) => e.type === "heap.build_completed")
    : undefined
  const heapBuiltStep = heapBuiltEvent ? heapBuiltEvent.stepIndex : null
  const hasCountingEvents = events.some(
    (e) => e.type === "counting.range_scan_started" || e.type === "counting.frequency_incremented",
  )
  const nextFreqStep = hasCountingEvents
    ? findStepByTypes(["counting.frequency_incremented"], "next")
    : null
  const freqCompleteEvent = hasCountingEvents
    ? events.find((e) => e.type === "counting.prefix_started")
    : undefined
  const freqCompleteStep = freqCompleteEvent ? freqCompleteEvent.stepIndex : null
  const nextPrefixStep = hasCountingEvents
    ? findStepByTypes(["counting.prefix_updated"], "next")
    : null
  const prefixCompleteEvent = hasCountingEvents
    ? events.find((e) => e.type === "counting.prefix_completed")
    : undefined
  const prefixCompleteStep = prefixCompleteEvent ? prefixCompleteEvent.stepIndex : null
  const prevPlaceStep = hasCountingEvents
    ? findStepByTypes(["counting.element_placed"], "prev")
    : null
  const nextPlaceStep = hasCountingEvents
    ? findStepByTypes(["counting.element_placed"], "next")
    : null
  const hasRadixEvents = events.some(
    (e) => e.type === "radix.digit_extracted" || e.type === "radix.pass_started",
  )
  const prevRadixPassStep = hasRadixEvents
    ? findStepByTypes(["radix.pass_completed", "radix.pass_started"], "prev")
    : null
  const nextRadixPassStep = hasRadixEvents
    ? findStepByTypes(["radix.pass_completed", "radix.pass_started"], "next")
    : null
  const nextRadixExtractStep = hasRadixEvents
    ? findStepByTypes(["radix.digit_extracted"], "next")
    : null
  const nextRadixPlaceStep = hasRadixEvents
    ? findStepByTypes(["radix.output_placed"], "next")
    : null
  const nextBucketDistStep = hasBucketEvents
    ? findStepByTypes(["bucket.element_distributed"], "next")
    : null
  const prevBucketStep = hasBucketEvents
    ? findStepByTypes(
        ["bucket.local_sort_started", "bucket.local_sort_skipped"],
        "prev",
      )
    : null
  const nextBucketStep = hasBucketEvents
    ? findStepByTypes(
        ["bucket.local_sort_started", "bucket.local_sort_skipped"],
        "next",
      )
    : null
  const nextLocalPassStep = hasBucketEvents
    ? findStepByTypes(["pass.completed"], "next")
    : null
  const nextCollectStep = hasBucketEvents
    ? findStepByTypes(["bucket.element_collected"], "next")
    : null
  const hasShellEvents = events.some((e) => e.type === "gap.pass_started")
  const prevGapStep = hasShellEvents
    ? findStepByTypes(["gap.pass_started"], "prev")
    : null
  const nextGapStep = hasShellEvents
    ? findStepByTypes(["gap.pass_started"], "next")
    : null
  const completeGapStep = hasShellEvents
    ? findStepByTypes(["gap.pass_completed"], "next")
    : null
  const hasCocktailEvents = events.some((e) => e.type === "sweep.started")
  const prevSweepStep = hasCocktailEvents
    ? findStepByTypes(["sweep.started"], "prev")
    : null
  const nextSweepStep = hasCocktailEvents
    ? findStepByTypes(["sweep.started"], "next")
    : null
  const completeSweepStep = hasCocktailEvents
    ? findStepByTypes(["sweep.completed"], "next")
    : null
  const nextDirectionStep = hasCocktailEvents
    ? findStepByTypes(["direction.changed"], "next")
    : null
  const hasCombEvents = events.some((e) => e.type === "gap.initialized")
  const prevCombPassStep = hasCombEvents
    ? findStepByTypes(["pass.started"], "prev")
    : null
  const nextCombPassStep = hasCombEvents
    ? findStepByTypes(["pass.started"], "next")
    : null
  const nextCombReductionStep = hasCombEvents
    ? findStepByTypes(["gap.changed"], "next")
    : null
  const jumpGapOneStep = hasCombEvents
    ? (events.find((e) => e.type === "convergence.started")?.stepIndex ?? null)
    : null

  // Deduplicated, non-overlapping semantic timeline markers across the scrubber track
  const semanticMarkers = hasTrace ? selectTimelineMarkers(events, totalSteps) : []

  return (
    <div className="rabit-algo-frame">
      <div className="rabit-algo-surface rabit-playback-bar">
        {/* Scrubber timeline */}
        <div className="rabit-timeline-wrap">
          <div className="rabit-algo-header-bar">
            <span
              className="rabit-algo-kicker"
              style={{ fontVariantNumeric: "tabular-nums" }}
            >
              Step {displayedStep} / {totalSteps} ({progressPct}%)
            </span>
            <span className="rabit-algo-kicker" data-testid="algo-status-badge">
              {status}
            </span>
          </div>

          <div className="rabit-timeline-track-shell">
            <Slider
              label="Execution timeline"
              aria-valuetext={`Step ${displayedStep} of ${totalSteps}`}
              min={-1}
              max={hasTrace ? Math.max(0, maxIndex) : 0}
              step={1}
              value={[hasTrace ? currentStep : -1]}
              disabled={!hasTrace}
              onValueChange={(next) => {
                if (next[0] !== undefined) onSeek(next[0])
              }}
              className="rabit-timeline-slider"
            />
          </div>

          {hasTrace && (semanticMarkers.length > 0 || checkpoints.length > 1) && (
            <div className="rabit-timeline-markers" aria-label="Semantic timeline markers">
              {semanticMarkers.map(({ event: marker, pct, tier }) => {
                const kind =
                  marker.type === "execution.early_exit"
                    ? "exit"
                    : marker.type === "pass.completed" || marker.type === "execution.completed"
                      ? "pass"
                      : "event"
                const passed = marker.stepIndex <= currentStep
                const active = marker.stepIndex === currentStep
                return (
                  <button
                    key={marker.id}
                    type="button"
                    aria-label={`Jump to ${marker.explanation.summary}`}
                    title={marker.explanation.summary}
                    onClick={() => onSeek(marker.stepIndex)}
                    className="rabit-timeline-dot"
                    data-tier={tier}
                    data-kind={kind}
                    data-passed={passed ? "true" : undefined}
                    data-active={active ? "true" : undefined}
                    style={{ left: `${pct}%` }}
                  />
                )
              })}
            </div>
          )}
        </div>

        {/* Transport & speed controls */}
        <div className="rabit-playback-controls">
          <div className="rabit-playback-transport">
            <IconButton
              label="Restart execution"
              tooltip={{ label: "Restart", shortcut: "R" }}
              disabled={!hasTrace}
              className="rabit-algo-playback-btn"
              onClick={onRestart}
            >
              <Icon name="refresh" size={16} />
            </IconButton>
            <Button
              variant="outline"
              disabled={!hasTrace || currentStep < 0}
              className="rabit-algo-playback-btn"
              onClick={onJumpToStart}
              aria-label="Jump to start"
            >
              |◁
            </Button>
            {supportsReverse && (
              <IconButton
                label="Previous step"
                tooltip={{ label: "Previous step", shortcut: "ArrowLeft" }}
                disabled={!hasTrace || currentStep < 0}
                className="rabit-algo-playback-btn"
                onClick={onStepBackward}
              >
                <Icon name="arrow-left" size={16} />
              </IconButton>
            )}

            <Button
              variant="primary"
              disabled={!hasTrace}
              className="rabit-algo-playback-btn rabit-algo-play-btn"
              leading={<Icon name={isPlaying ? "pause" : "play"} size={16} />}
              onClick={onPlayPause}
              aria-label={isPlaying ? "Pause playback" : "Play execution"}
            >
              {isPlaying ? "Pause" : "Play"}
            </Button>

            <IconButton
              label="Next step"
              tooltip={{ label: "Next step", shortcut: "ArrowRight" }}
              disabled={!hasTrace || currentStep >= totalSteps - 1}
              className="rabit-algo-playback-btn"
              onClick={onStepForward}
            >
              <Icon name="arrow" size={16} />
            </IconButton>
            <Button
              variant="outline"
              disabled={!hasTrace || currentStep >= totalSteps - 1}
              className="rabit-algo-playback-btn"
              onClick={onJumpToEnd}
              aria-label="Jump to end"
            >
              ▷|
            </Button>
          </div>

          <div className="rabit-playback-secondary">
            <div className="rabit-playback-jumps">
              {events.some(
                (e) =>
                  e.type === "element.compare" ||
                  e.type === "comparison.resolved",
              ) && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={prevCompareStep === null}
                    onClick={() =>
                      prevCompareStep !== null && onSeek(prevCompareStep)
                    }
                  >
                    Prev compare
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={nextCompareStep === null}
                    onClick={() =>
                      nextCompareStep !== null && onSeek(nextCompareStep)
                    }
                  >
                    Next compare
                  </Button>
                </>
              )}

              {hasCandidateEvents && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={prevCandidateStep === null}
                    onClick={() =>
                      prevCandidateStep !== null && onSeek(prevCandidateStep)
                    }
                  >
                    Prev candidate
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={nextCandidateStep === null}
                    onClick={() =>
                      nextCandidateStep !== null && onSeek(nextCandidateStep)
                    }
                  >
                    Next candidate
                  </Button>
                </>
              )}

              {hasInsertionEvents && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={prevExtractStep === null}
                    onClick={() =>
                      prevExtractStep !== null && onSeek(prevExtractStep)
                    }
                  >
                    Prev extract
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={nextExtractStep === null}
                    onClick={() =>
                      nextExtractStep !== null && onSeek(nextExtractStep)
                    }
                  >
                    Next extract
                  </Button>
                  {hasShiftEvents && (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={prevShiftStep === null}
                        onClick={() =>
                          prevShiftStep !== null && onSeek(prevShiftStep)
                        }
                      >
                        Prev shift
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={nextShiftStep === null}
                        onClick={() =>
                          nextShiftStep !== null && onSeek(nextShiftStep)
                        }
                      >
                        Next shift
                      </Button>
                    </>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={prevInsertStep === null}
                    onClick={() =>
                      prevInsertStep !== null && onSeek(prevInsertStep)
                    }
                  >
                    Prev insert
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={nextInsertStep === null}
                    onClick={() =>
                      nextInsertStep !== null && onSeek(nextInsertStep)
                    }
                  >
                    Next insert
                  </Button>
                </>
              )}

              {hasRecursionEvents && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={prevCallStep === null}
                    onClick={() =>
                      prevCallStep !== null && onSeek(prevCallStep)
                    }
                  >
                    Prev call
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={nextCallStep === null}
                    onClick={() =>
                      nextCallStep !== null && onSeek(nextCallStep)
                    }
                  >
                    Next call
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={nextBaseCaseStep === null}
                    onClick={() =>
                      nextBaseCaseStep !== null && onSeek(nextBaseCaseStep)
                    }
                  >
                    Next base case
                  </Button>
                  {hasMergeEvents && (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={prevMergeStep === null}
                        onClick={() =>
                          prevMergeStep !== null && onSeek(prevMergeStep)
                        }
                      >
                        Prev merge
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={nextMergeStep === null}
                        onClick={() =>
                          nextMergeStep !== null && onSeek(nextMergeStep)
                        }
                      >
                        Next merge
                      </Button>
                    </>
                  )}
                  {hasPartitionEvents && (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={prevPivotStep === null}
                        onClick={() =>
                          prevPivotStep !== null && onSeek(prevPivotStep)
                        }
                      >
                        Prev pivot
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={nextPivotStep === null}
                        onClick={() =>
                          nextPivotStep !== null && onSeek(nextPivotStep)
                        }
                      >
                        Next pivot
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={nextSwapStep === null}
                        onClick={() =>
                          nextSwapStep !== null && onSeek(nextSwapStep)
                        }
                      >
                        Next swap
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={prevPartitionStep === null}
                        onClick={() =>
                          prevPartitionStep !== null && onSeek(prevPartitionStep)
                        }
                      >
                        Prev partition
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={nextPartitionStep === null}
                        onClick={() =>
                          nextPartitionStep !== null && onSeek(nextPartitionStep)
                        }
                      >
                        Next partition
                      </Button>
                    </>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={nextReturnStep === null}
                    onClick={() =>
                      nextReturnStep !== null && onSeek(nextReturnStep)
                    }
                  >
                    Next return
                  </Button>
                </>
              )}

              {events.some((e) => e.type === "pass.completed") && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={prevPassStep === null}
                    onClick={() =>
                      prevPassStep !== null && onSeek(prevPassStep)
                    }
                  >
                    Prev pass
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={nextPassStep === null}
                    onClick={() =>
                      nextPassStep !== null && onSeek(nextPassStep)
                    }
                  >
                    Next pass
                  </Button>
                </>
              )}

              {hasHeapEvents && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={nextHeapCompareStep === null}
                    onClick={() =>
                      nextHeapCompareStep !== null && onSeek(nextHeapCompareStep)
                    }
                  >
                    Next cmp
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={nextHeapSwapStep === null}
                    onClick={() =>
                      nextHeapSwapStep !== null && onSeek(nextHeapSwapStep)
                    }
                  >
                    Next swap
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={prevSiftStep === null}
                    onClick={() =>
                      prevSiftStep !== null && onSeek(prevSiftStep)
                    }
                  >
                    Prev sift-down
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={nextSiftStep === null}
                    onClick={() =>
                      nextSiftStep !== null && onSeek(nextSiftStep)
                    }
                  >
                    Next sift-down
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={prevHeapExtractStep === null}
                    onClick={() =>
                      prevHeapExtractStep !== null && onSeek(prevHeapExtractStep)
                    }
                  >
                    Prev extraction
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={nextHeapExtractStep === null}
                    onClick={() =>
                      nextHeapExtractStep !== null && onSeek(nextHeapExtractStep)
                    }
                  >
                    Next extraction
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={heapBuiltStep === null}
                    onClick={() =>
                      heapBuiltStep !== null && onSeek(heapBuiltStep)
                    }
                  >
                    Heap built
                  </Button>
                </>
              )}

              {hasCountingEvents && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={nextFreqStep === null}
                    onClick={() =>
                      nextFreqStep !== null && onSeek(nextFreqStep)
                    }
                  >
                    Next freq
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={freqCompleteStep === null}
                    onClick={() =>
                      freqCompleteStep !== null && onSeek(freqCompleteStep)
                    }
                  >
                    Freq complete
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={nextPrefixStep === null}
                    onClick={() =>
                      nextPrefixStep !== null && onSeek(nextPrefixStep)
                    }
                  >
                    Next prefix
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={prefixCompleteStep === null}
                    onClick={() =>
                      prefixCompleteStep !== null && onSeek(prefixCompleteStep)
                    }
                  >
                    Prefix complete
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={prevPlaceStep === null}
                    onClick={() =>
                      prevPlaceStep !== null && onSeek(prevPlaceStep)
                    }
                  >
                    Prev placement
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={nextPlaceStep === null}
                    onClick={() =>
                      nextPlaceStep !== null && onSeek(nextPlaceStep)
                    }
                  >
                    Next placement
                  </Button>
                </>
              )}

              {hasRadixEvents && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={prevRadixPassStep === null}
                    onClick={() =>
                      prevRadixPassStep !== null && onSeek(prevRadixPassStep)
                    }
                  >
                    Prev pass
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={nextRadixPassStep === null}
                    onClick={() =>
                      nextRadixPassStep !== null && onSeek(nextRadixPassStep)
                    }
                  >
                    Next pass
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={nextRadixExtractStep === null}
                    onClick={() =>
                      nextRadixExtractStep !== null &&
                      onSeek(nextRadixExtractStep)
                    }
                  >
                    Next extract
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={nextRadixPlaceStep === null}
                    onClick={() =>
                      nextRadixPlaceStep !== null && onSeek(nextRadixPlaceStep)
                    }
                  >
                    Next placement
                  </Button>
                </>
              )}

              {hasBucketEvents && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={nextBucketDistStep === null}
                    onClick={() =>
                      nextBucketDistStep !== null && onSeek(nextBucketDistStep)
                    }
                  >
                    Next dist
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={prevBucketStep === null}
                    onClick={() =>
                      prevBucketStep !== null && onSeek(prevBucketStep)
                    }
                  >
                    Prev bucket
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={nextBucketStep === null}
                    onClick={() =>
                      nextBucketStep !== null && onSeek(nextBucketStep)
                    }
                  >
                    Next bucket
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={nextLocalPassStep === null}
                    onClick={() =>
                      nextLocalPassStep !== null && onSeek(nextLocalPassStep)
                    }
                  >
                    Next local pass
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={nextCollectStep === null}
                    onClick={() =>
                      nextCollectStep !== null && onSeek(nextCollectStep)
                    }
                  >
                    Next collect
                  </Button>
                </>
              )}

              {hasShellEvents && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={prevGapStep === null}
                    onClick={() =>
                      prevGapStep !== null && onSeek(prevGapStep)
                    }
                  >
                    Prev gap
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={nextGapStep === null}
                    onClick={() =>
                      nextGapStep !== null && onSeek(nextGapStep)
                    }
                  >
                    Next gap
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={completeGapStep === null}
                    onClick={() =>
                      completeGapStep !== null && onSeek(completeGapStep)
                    }
                  >
                    Complete gap
                  </Button>
                </>
              )}

              {hasCocktailEvents && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={prevSweepStep === null}
                    onClick={() =>
                      prevSweepStep !== null && onSeek(prevSweepStep)
                    }
                  >
                    Previous sweep
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={nextSweepStep === null}
                    onClick={() =>
                      nextSweepStep !== null && onSeek(nextSweepStep)
                    }
                  >
                    Next sweep
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={completeSweepStep === null}
                    onClick={() =>
                      completeSweepStep !== null && onSeek(completeSweepStep)
                    }
                  >
                    Complete current sweep
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={nextDirectionStep === null}
                    onClick={() =>
                      nextDirectionStep !== null && onSeek(nextDirectionStep)
                    }
                  >
                    Next direction change
                  </Button>
                </>
              )}

              {hasCombEvents && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={prevCombPassStep === null}
                    onClick={() =>
                      prevCombPassStep !== null && onSeek(prevCombPassStep)
                    }
                  >
                    Previous pass
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={nextCombPassStep === null}
                    onClick={() =>
                      nextCombPassStep !== null && onSeek(nextCombPassStep)
                    }
                  >
                    Next pass
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={nextCombReductionStep === null}
                    onClick={() =>
                      nextCombReductionStep !== null && onSeek(nextCombReductionStep)
                    }
                  >
                    Next gap reduction
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={jumpGapOneStep === null}
                    onClick={() =>
                      jumpGapOneStep !== null && onSeek(jumpGapOneStep)
                    }
                  >
                    Jump to gap-1 convergence
                  </Button>
                </>
              )}

              {checkpoints.length > 1 &&
                !events.some((e) => e.type === "pass.completed") && (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!hasTrace}
                      onClick={() => onJumpCheckpoint("prev")}
                    >
                      Prev checkpoint
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!hasTrace}
                      onClick={() => onJumpCheckpoint("next")}
                    >
                      Next checkpoint
                    </Button>
                  </>
                )}
            </div>

            <div className="rabit-playback-options">
              <label
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.4rem",
                  fontSize: "0.78rem",
                  color: "var(--text-secondary)",
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                <Checkbox
                  checked={pauseAtCheckpoints}
                  onCheckedChange={(checked) =>
                    onTogglePauseAtCheckpoints(checked === true)
                  }
                />
                Pause on checkpoints
              </label>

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
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
