"use client"

import {
  applyUniversalEvent,
  bubbleSortAlgorithm,
  generateExecutionTrace,
  reconstructStateAtStep,
} from "@rabit/algorithm-engine"
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  Cluster,
  InsetPanel,
  ResponsiveGrid,
  Slider,
  Stack,
  Text,
} from "@rabit/ui"
import { useEffect, useMemo, useState } from "react"
import { ArrayCellRenderer } from "../../components/renderers/array-cell-renderer"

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

  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(() => {
      setStep((prev) => {
        if (prev >= maxStep) {
          setPlaying(false)
          return prev
        }
        return prev + 1
      })
    }, 320)
    return () => window.clearInterval(timer)
  }, [playing, maxStep])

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

  return (
    <Card variant="framed">
      <CardHeader>
        <Stack gap={8}>
          <Cluster gap={8} style={{ justifyContent: "space-between", alignItems: "center" }}>
            <Badge tone="information">Side-by-side variant comparison</Badge>
            {traces.standard && traces.optimized && (
              <Badge tone="note">{cmpSaved} cmp saved</Badge>
            )}
          </Cluster>
          <Text variant="section" as="h2">
            Standard vs Optimized on [{safeValues.join(", ")}]
          </Text>
        </Stack>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <Cluster gap={8} style={{ alignItems: "center" }}>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setPlaying(false)
                setStep((s) => Math.max(-1, s - 1))
              }}
            >
              Prev step
            </Button>
            <Button
              size="sm"
              variant="primary"
              onClick={() => setPlaying((p) => !p)}
            >
              {playing ? "Pause" : "Play comparison"}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setPlaying(false)
                setStep((s) => Math.min(maxStep, s + 1))
              }}
            >
              Next step
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setPlaying(false)
                setStep(maxStep)
              }}
            >
              Jump to end
            </Button>
          </Cluster>

          <Slider
            label="Synchronized comparison step"
            min={-1}
            max={Math.max(0, maxStep)}
            step={1}
            disabled={maxStep < 0}
            value={[Math.min(step, maxStep)]}
            onValueChange={(next) => {
              if (next[0] !== undefined) {
                setPlaying(false)
                setStep(next[0])
              }
            }}
          />

          {traces.standard && traces.optimized && (
            <Text variant="small" as="p" style={{ margin: 0, color: "var(--text-secondary)" }}>
              Final optimized savings on this input:{" "}
              <strong>{cmpSaved}</strong> fewer comparison(s) (
              {traces.optimized.finalMetrics.comparisons} vs{" "}
              {traces.standard.finalMetrics.comparisons}).
            </Text>
          )}

          <ResponsiveGrid minimum={280} gap={16}>
            {stdState && (
              <InsetPanel style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                <div className="rabit-algo-header-bar">
                  <strong>Standard Bubble Sort</strong>
                  <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                    Cmp: {stdState.metrics.comparisons} · Swaps:{" "}
                    {stdState.metrics.swaps} · Passes: {stdState.completedPasses}
                  </span>
                </div>
                <ArrayCellRenderer state={stdState} />
              </InsetPanel>
            )}

            {optState && (
              <InsetPanel style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                <div className="rabit-algo-header-bar">
                  <strong>Optimized Bubble Sort</strong>
                  <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                    Cmp: {optState.metrics.comparisons} · Swaps:{" "}
                    {optState.metrics.swaps} · Passes: {optState.completedPasses}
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
