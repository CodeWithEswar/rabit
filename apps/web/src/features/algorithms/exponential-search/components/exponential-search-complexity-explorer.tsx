"use client"

import {
  applyUniversalEvent,
  binarySearchAlgorithm,
  exponentialSearchAlgorithm,
  generateExecutionTrace,
  linearSearchAlgorithm,
  type ExponentialSearchMode,
} from "@rabit/algorithm-engine"
import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
import {
  ComplexityChart,
  type ComplexityChartPoint,
} from "@/components/mdx/algorithms/complexity-chart"
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  InsetPanel,
  ResponsiveGrid,
  SelectField,
  Slider,
  Stack,
  StatCard,
  Text,
} from "@rabit/ui"
import katex from "katex"
import "katex/dist/katex.min.css"
import { useMemo, useState } from "react"

function renderMath(tex: string): string {
  return katex.renderToString(tex, {
    displayMode: true,
    throwOnError: false,
    strict: false,
  })
}

export function ExponentialSearchComplexityExplorer({
  initialSize = 32,
}: {
  initialSize?: number
}) {
  const [size, setSize] = useState(Math.max(4, Math.min(64, initialSize)))
  const [targetRatio, setTargetRatio] = useState(50)
  const [mode, setMode] = useState<ExponentialSearchMode>("any-match")

  const values = useMemo(
    () => Array.from({ length: size }, (_, i) => (i + 1) * 10),
    [size],
  )
  const targetIndex = Math.max(
    0,
    Math.min(size - 1, Math.round(((size - 1) * targetRatio) / 100)),
  )
  const target = values[targetIndex] ?? 10

  const analysis = useMemo(() => {
    const expRes = generateExecutionTrace(
      exponentialSearchAlgorithm,
      { values, target, mode },
      { variant: mode },
    )
    const binRes = generateExecutionTrace(binarySearchAlgorithm, {
      values,
      target,
      mode: mode === "first-occurrence" ? "first" : "standard",
      implementation: "iterative",
    })
    const linRes = generateExecutionTrace(linearSearchAlgorithm, {
      values,
      target,
      mode: "first",
    })
    if (!expRes.ok || !binRes.ok || !linRes.ok) return null

    let expState = expRes.trace.initialState
    for (const evt of expRes.trace.events) {
      expState = applyUniversalEvent(expState, evt)
    }

    return {
      expTrace: expRes.trace,
      expState: expState.exponentialSearchState,
      binTrace: binRes.trace,
      linTrace: linRes.trace,
    }
  }, [mode, target, values])

  const exp = analysis?.expState
  const stoppingBound = exp?.stoppingBound ?? 1
  const candidateLow = exp?.candidateRange?.[0] ?? 0
  const candidateHigh = exp?.candidateRange?.[1] ?? 0

  const formulaHtml = useMemo(
    () =>
      exp && exp.candidateRange
        ? renderMath(
            String.raw`\text{low} = \left\lfloor \frac{${stoppingBound}}{2} \right\rfloor + 1 = ${candidateLow}, \quad \text{high} = \min(${stoppingBound}, ${size - 1}) = ${candidateHigh}`,
          )
        : renderMath(
            String.raw`a[0] = ${values[0] ?? 0} = \text{target} \implies \text{resolved in 1 initial read}`,
          ),
    [candidateHigh, candidateLow, exp, size, stoppingBound, values],
  )

  const chartData = useMemo<ComplexityChartPoint[]>(() => {
    const samplePositions = [2, 8, 24, 64]
    return samplePositions.map((pos) => ({
      label: `p=${pos}`,
      comparisons: Math.max(1, Math.round(Math.log2(size))),
      writesOrSwaps: Math.max(1, Math.round(Math.log2(pos + 2))),
    }))
  }, [size])

  return (
    <Card variant="framed" data-testid="exponential-complexity-explorer">
      <CardHeader>
        <AlgorithmCardHeader
          title="Range Discovery & Position-Sensitive Complexity Explorer"
          meta={`Inspect how target index p = ${targetIndex} affects doubling count and candidate width`}
          helpTitle="Position-sensitive O(log(p + 2)) complexity"
          helpDescription="Exponential Search spends O(log p) expansion probes to bracket an interval of width O(p), then O(log p) binary probes. Near the front it beats direct Θ(log n) Binary Search; near the end expansion adds overhead."
        />
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <ResponsiveGrid minimum={170} gap={12}>
            <Stack gap={4}>
              <Text variant="caption">Array length: {size}</Text>
              <Slider
                label="Exponential explorer array size"
                min={4}
                max={64}
                step={2}
                value={[size]}
                onValueChange={(v) => setSize(v[0] ?? 32)}
              />
            </Stack>
            <Stack gap={4}>
              <Text variant="caption">
                Target position: Index {targetIndex} (val {target})
              </Text>
              <Slider
                label="Target position ratio"
                min={0}
                max={100}
                step={5}
                value={[targetRatio]}
                onValueChange={(v) => setTargetRatio(v[0] ?? 50)}
              />
            </Stack>
            <SelectField
              label="Search mode"
              value={mode}
              onValueChange={(val) => setMode(val as ExponentialSearchMode)}
              options={[
                { value: "any-match", label: "Any match" },
                { value: "first-occurrence", label: "First occurrence" },
              ]}
            />
          </ResponsiveGrid>

          {analysis && exp && (
            <>
              <InsetPanel>
                <div className="rabit-interp-formula-scroll">
                  <div dangerouslySetInnerHTML={{ __html: formulaHtml }} />
                </div>
              </InsetPanel>

              <InsetPanel>
                <Stack gap={8}>
                  <Text variant="caption">
                    <strong>Actual expansion indices inspected</strong>
                  </Text>
                  <div className="rabit-interp-probe-chips">
                    <span className="rabit-interp-probe-chip">
                      <strong>0</strong> (a[0]={values[0]})
                    </span>
                    {exp.expansionIndices.map((idx) => (
                      <span
                        key={`exp-chip-${idx}`}
                        className="rabit-interp-probe-chip"
                      >
                        <strong>{idx}</strong> (a[{idx}]={values[idx]})
                      </span>
                    ))}
                    {exp.outOfBoundsStop && exp.stoppingBound !== null && (
                      <Badge tone="warning">
                        stop bound {exp.stoppingBound} ≥ {size}
                      </Badge>
                    )}
                  </div>
                </Stack>
              </InsetPanel>

              <ResponsiveGrid minimum={125} gap={8}>
                <StatCard
                  label="Expansion probes"
                  value={String(analysis.expTrace.finalMetrics.expansionProbes)}
                />
                <StatCard
                  label="Binary probes"
                  value={String(analysis.expTrace.finalMetrics.binaryProbes)}
                />
                <StatCard
                  label="Candidate size"
                  value={String(exp.candidateSize)}
                />
                <StatCard
                  label="Exp total reads"
                  value={String(analysis.expTrace.finalMetrics.reads)}
                />
                <StatCard
                  label="Direct Binary reads"
                  value={String(analysis.binTrace.finalMetrics.reads)}
                />
                <StatCard
                  label="Linear reads"
                  value={String(analysis.linTrace.finalMetrics.visitedElements)}
                />
              </ResponsiveGrid>
            </>
          )}

          <ComplexityChart
            data={chartData}
            idPrefix="exp-growth"
            secondaryLabel="log₂(p + 2) Exponential vs log₂(n) Binary"
          />
        </Stack>
      </CardContent>
    </Card>
  )
}

export function CandidateRangeExplorer() {
  return <ExponentialSearchComplexityExplorer initialSize={16} />
}
