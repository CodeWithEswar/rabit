"use client"

import {
  applyUniversalEvent,
  computeDistributionStatistics,
  generateExecutionTrace,
  generateInterpolationDistribution,
  interpolationSearchAlgorithm,
  type InterpolationDistributionKind,
  type InterpolationSearchMode,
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
import { useMemo, useState } from "react"
import { InterpolationDistributionGraph } from "./interpolation-distribution-graph"

const DISTRIBUTION_OPTIONS: readonly {
  value: InterpolationDistributionKind
  label: string
}[] = [
  { value: "uniform-arithmetic", label: "Uniform arithmetic progression" },
  { value: "seeded-uniform", label: "Seeded approximately uniform" },
  { value: "skewed-tail", label: "Strongly skewed outlier tail" },
  { value: "quadratic-growth", label: "Quadratic growth (i²)" },
  { value: "exponential-growth", label: "Exponential growth (2^i)" },
  { value: "clustered-values", label: "Clustered values" },
  { value: "large-gaps", label: "Large gaps" },
  { value: "duplicate-heavy", label: "Duplicate-heavy values" },
  { value: "all-equal", label: "All equal (equal-boundary guard)" },
]

export function InterpolationSearchComplexityExplorer() {
  const [distribution, setDistribution] =
    useState<InterpolationDistributionKind>("uniform-arithmetic")
  const [size, setSize] = useState(12)
  const [mode, setMode] = useState<InterpolationSearchMode>("any-match")
  const [targetRatio, setTargetRatio] = useState(65)

  const generated = useMemo(
    () =>
      generateInterpolationDistribution(distribution, {
        size,
        seed: 20204,
      }),
    [distribution, size],
  )

  const selectedTarget = useMemo(() => {
    if (generated.length === 0) return 0
    const idx = Math.max(
      0,
      Math.min(
        generated.length - 1,
        Math.round(((generated.length - 1) * targetRatio) / 100),
      ),
    )
    return generated[idx]!
  }, [generated, targetRatio])

  const execution = useMemo(() => {
    const outcome = generateExecutionTrace(
      interpolationSearchAlgorithm,
      {
        values: generated,
        target: selectedTarget,
        mode,
      },
      { variant: mode },
    )
    if (!outcome.ok) return null
    let state = outcome.trace.initialState
    for (const evt of outcome.trace.events) {
      state = applyUniversalEvent(state, evt)
    }
    return {
      trace: outcome.trace,
      state,
    }
  }, [generated, mode, selectedTarget])

  const stats = useMemo(
    () => computeDistributionStatistics(generated),
    [generated],
  )

  const interpState = execution?.state.interpolationSearchState
  const chartData = useMemo<ComplexityChartPoint[]>(() => {
    const sizes = [16, 64, 256, 1024]
    return sizes.map((n) => ({
      label: `n=${n}`,
      comparisons: Math.max(1, Math.round(Math.log2(n))),
      writesOrSwaps: Math.max(1, Math.round(Math.log2(Math.log2(n)))),
    }))
  }, [])

  return (
    <Card variant="framed" data-testid="interpolation-complexity-explorer">
      <CardHeader>
        <AlgorithmCardHeader
          title="Distribution & Complexity Explorer"
          meta="Compare probe sequences and operation counts across actual value distributions"
          helpTitle="Distribution-dependent complexity"
          helpDescription="Interpolation Search reaches Θ(1) on exact progressions and O(log log n) expected time under uniform-distribution assumptions in any-match mode, but degrades toward Θ(n) on skewed tails."
        />
      </CardHeader>
      <CardContent>
        <Stack gap={16}>
          <ResponsiveGrid minimum={190} gap={12}>
            <SelectField
              label="Distribution preset"
              value={distribution}
              onValueChange={(val) =>
                setDistribution(val as InterpolationDistributionKind)
              }
              options={DISTRIBUTION_OPTIONS.map((item) => ({
                value: item.value,
                label: item.label,
              }))}
            />
            <SelectField
              label="Search mode"
              value={mode}
              onValueChange={(val) => setMode(val as InterpolationSearchMode)}
              options={[
                { value: "any-match", label: "Any match" },
                { value: "first-occurrence", label: "First occurrence" },
              ]}
            />
            <Stack gap={4}>
              <Text variant="caption">Array size: {size}</Text>
              <Slider
                label="Explorer array size"
                min={4}
                max={32}
                step={1}
                value={[size]}
                onValueChange={(v) => setSize(v[0] ?? 12)}
              />
            </Stack>
            <Stack gap={4}>
              <Text variant="caption">
                Target ({targetRatio}%): <strong>{selectedTarget}</strong>
              </Text>
              <Slider
                label="Explorer target position"
                min={0}
                max={100}
                step={5}
                value={[targetRatio]}
                onValueChange={(v) => setTargetRatio(v[0] ?? 65)}
              />
            </Stack>
          </ResponsiveGrid>

          {interpState && (
            <InterpolationDistributionGraph
              values={generated}
              state={interpState}
              height={180}
            />
          )}

          {execution && interpState && (
            <>
              <ResponsiveGrid minimum={130} gap={8}>
                <StatCard
                  label="Iterations"
                  value={String(execution.trace.finalMetrics.iterations)}
                />
                <StatCard
                  label="Position probes"
                  value={String(execution.trace.finalMetrics.probes)}
                />
                <StatCard
                  label="Boundary reads"
                  value={String(execution.trace.finalMetrics.boundaryReads)}
                />
                <StatCard
                  label="Total reads"
                  value={String(execution.trace.finalMetrics.reads)}
                />
                <StatCard
                  label="Comparisons"
                  value={String(execution.trace.finalMetrics.comparisons)}
                />
                <StatCard
                  label="Result index"
                  value={String(interpState.result?.index ?? -1)}
                />
              </ResponsiveGrid>

              <InsetPanel>
                <Stack gap={8}>
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "0.4rem",
                    }}
                  >
                    <Text variant="caption">
                      <strong>Actual probe sequence</strong> (mean gap{" "}
                      {stats.meanGap !== null
                        ? stats.meanGap.toFixed(1)
                        : "n/a"}
                      )
                    </Text>
                    <Badge tone="note">{mode}</Badge>
                  </div>
                  <div className="rabit-interp-probe-chips">
                    {interpState.probedIndices.length === 0 ? (
                      <Text
                        variant="caption"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        Resolved via boundary check (0 position probes
                        required).
                      </Text>
                    ) : (
                      interpState.probedIndices.map((idx) => (
                        <span
                          key={`probe-${idx}`}
                          className="rabit-interp-probe-chip"
                        >
                          <code>[{idx}]</code> ={" "}
                          <strong>{generated[idx]}</strong>
                        </span>
                      ))
                    )}
                  </div>
                </Stack>
              </InsetPanel>
            </>
          )}

          <ComplexityChart
            data={chartData}
            idPrefix="interp-growth"
            secondaryLabel="log₂(log₂ n) expected uniform probes vs Binary log₂ n"
          />
        </Stack>
      </CardContent>
    </Card>
  )
}
