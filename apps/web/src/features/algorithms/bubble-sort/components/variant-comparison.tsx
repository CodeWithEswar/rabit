"use client"

import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
import {
  applyUniversalEvent,
  bubbleSortAlgorithm,
  generateExecutionTrace,
  reconstructStateAtStep,
} from "@rabit/algorithm-engine"
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  InsetPanel,
  ResponsiveGrid,
  Stack,
  Text,
} from "@rabit/ui"
import { useEffect, useMemo, useRef, useState } from "react"
import { AlgorithmPlaybackToolbar } from "../../components/algorithm-playback-toolbar"
import { ArrayCellRenderer } from "../../components/renderers/array-cell-renderer"
import { useAlgorithmSessionStore } from "../../stores/algorithm-session-store"

export function BubbleSortVariantComparison({
  values,
}: {
  values: readonly number[]
}) {
  const safeValues = useMemo(
    () => (values.length > 0 ? [...values] : [5, 1, 4, 2, 8]),
    [values],
  )

  const traces = useMemo(() => {
    const stdOut = generateExecutionTrace(
      bubbleSortAlgorithm,
      { values: safeValues },
      { variant: "standard" },
    )
    const optOut = generateExecutionTrace(
      bubbleSortAlgorithm,
      { values: safeValues },
      { variant: "optimized" },
    )
    return {
      standard: stdOut.ok ? stdOut.trace : null,
      optimized: optOut.ok ? optOut.trace : null,
    }
  }, [safeValues])

  const maxStep = Math.max(
    (traces.standard?.events.length ?? 0) - 1,
    (traces.optimized?.events.length ?? 0) - 1,
  )

  const [step, setStep] = useState(-1)
  const [playing, setPlaying] = useState(false)
  const speed = useAlgorithmSessionStore((s) => s.speed)
  const setSpeed = useAlgorithmSessionStore((s) => s.setSpeed)
  const cardRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(
      () => {
        setStep((prev) => {
          if (prev >= maxStep) {
            setPlaying(false)
            return prev
          }
          return prev + 1
        })
      },
      Math.max(40, Math.round(320 / speed)),
    )
    return () => window.clearInterval(timer)
  }, [playing, maxStep, speed])

  const stdState = useMemo(() => {
    if (!traces.standard) return null
    return reconstructStateAtStep(traces.standard, applyUniversalEvent, step)
      .state
  }, [traces.standard, step])

  const optState = useMemo(() => {
    if (!traces.optimized) return null
    return reconstructStateAtStep(traces.optimized, applyUniversalEvent, step)
      .state
  }, [traces.optimized, step])

  const cmpSaved =
    traces.standard && traces.optimized
      ? Math.max(
          0,
          traces.standard.finalMetrics.comparisons -
            traces.optimized.finalMetrics.comparisons,
        )
      : 0

  const totalSteps = maxStep + 1
  const status = playing
    ? "playing"
    : step >= maxStep && maxStep >= 0
      ? "completed"
      : step >= 0
        ? "paused"
        : "ready"

  return (
    <Card ref={cardRef} tabIndex={-1} variant="framed">
      <CardHeader>
        <AlgorithmCardHeader
          title={`Standard vs Optimized on [${safeValues.join(", ")}]`}
          as="h2"
          badge={
            traces.standard && traces.optimized ? (
              <Badge tone="note">{cmpSaved} cmp saved</Badge>
            ) : undefined
          }
          helpTitle="Side-by-side variant comparison"
          helpDescription="Standard Bubble Sort always executes all passes; Optimized stops early as soon as a pass performs zero swaps."
        />
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <AlgorithmPlaybackToolbar
            status={status}
            currentStep={step}
            totalSteps={totalSteps}
            speed={speed}
            hasTrace={totalSteps > 0}
            supportsReverse
            scopeRef={cardRef}
            onPlayPause={() => {
              if (playing) {
                setPlaying(false)
                return
              }
              if (step >= maxStep) setStep(-1)
              setPlaying(true)
            }}
            onRestart={() => {
              setPlaying(false)
              setStep(-1)
            }}
            onStepBackward={() => {
              setPlaying(false)
              setStep((s) => Math.max(-1, s - 1))
            }}
            onStepForward={() => {
              setPlaying(false)
              setStep((s) => Math.min(maxStep, s + 1))
            }}
            onSeek={(nextStep) => {
              setPlaying(false)
              setStep(Math.max(-1, Math.min(maxStep, nextStep)))
            }}
            onJumpToStart={() => {
              setPlaying(false)
              setStep(-1)
            }}
            onJumpToEnd={() => {
              setPlaying(false)
              setStep(maxStep)
            }}
            onChangeSpeed={setSpeed}
          />

          {traces.standard && traces.optimized && (
            <Text
              variant="small"
              as="p"
              style={{ margin: 0, color: "var(--text-secondary)" }}
            >
              Final optimized savings on this input: <strong>{cmpSaved}</strong>{" "}
              fewer comparison(s) ({traces.optimized.finalMetrics.comparisons}{" "}
              vs {traces.standard.finalMetrics.comparisons}).
            </Text>
          )}

          <ResponsiveGrid minimum={280} gap={16}>
            {stdState && (
              <InsetPanel
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.5rem",
                }}
              >
                <div className="rabit-algo-header-bar">
                  <strong>Standard Bubble Sort</strong>
                  <span
                    style={{
                      fontSize: "0.75rem",
                      color: "var(--text-secondary)",
                    }}
                  >
                    Cmp: {stdState.metrics.comparisons} · Swaps:{" "}
                    {stdState.metrics.swaps} · Passes:{" "}
                    {stdState.completedPasses}
                  </span>
                </div>
                <ArrayCellRenderer state={stdState} />
              </InsetPanel>
            )}

            {optState && (
              <InsetPanel
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.5rem",
                }}
              >
                <div className="rabit-algo-header-bar">
                  <strong>Optimized Bubble Sort</strong>
                  <span
                    style={{
                      fontSize: "0.75rem",
                      color: "var(--text-secondary)",
                    }}
                  >
                    Cmp: {optState.metrics.comparisons} · Swaps:{" "}
                    {optState.metrics.swaps} · Passes:{" "}
                    {optState.completedPasses}
                    {optState.earlyExited ? " · Early exit" : ""}
                  </span>
                </div>
                <ArrayCellRenderer state={optState} />
              </InsetPanel>
            )}
          </ResponsiveGrid>
        </Stack>
      </CardContent>
    </Card>
  )
}
