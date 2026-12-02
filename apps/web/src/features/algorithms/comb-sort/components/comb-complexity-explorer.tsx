"use client"

import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
import {
  COMB_SHRINK_PRESETS,
  combSortAlgorithm,
  computeCombSortedComparisons,
  computePlannedCombGaps,
  createSeededRng,
  generateExecutionTrace,
} from "@rabit/algorithm-engine"
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  Cluster,
  InsetPanel,
  ResponsiveGrid,
  Slider,
  Stack,
  StatCard,
  Text,
} from "@rabit/ui"
import { useMemo, useState } from "react"
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import {
  ALGO_CHART_AXIS_TICK,
  ALGO_CHART_CURSOR,
  AlgorithmBarGradients,
  AlgorithmChartTooltip,
} from "../../components/algorithm-chart-tooltip"

export function CombComplexityExplorer({
  initialSize = 32,
}: {
  initialSize?: number
}) {
  const [size, setSize] = useState(() =>
    Math.max(4, Math.min(128, initialSize)),
  )
  const [shrinkFactor, setShrinkFactor] = useState(1.3)

  const plannedGaps = useMemo(
    () => computePlannedCombGaps(size, shrinkFactor),
    [size, shrinkFactor],
  )
  const sortedComparisons = useMemo(
    () => computeCombSortedComparisons(size, shrinkFactor),
    [size, shrinkFactor],
  )

  const empiricalData = useMemo(() => {
    const rng = createSeededRng(20112 + size)
    const sortedInput = Array.from({ length: size }, (_, i) => i + 1)
    const randomInput = Array.from({ length: size }, () =>
      Math.floor(rng() * (size * 2)),
    )
    const reversedInput = Array.from({ length: size }, (_, i) => size - i)

    return [
      { label: "Sorted (best)", values: sortedInput },
      { label: "Seeded random", values: randomInput },
      { label: "Reversed", values: reversedInput },
    ].map(({ label, values }) => {
      const out = generateExecutionTrace(combSortAlgorithm, {
        values,
        shrinkFactor,
      })
      return {
        label,
        comparisons: out.ok ? out.trace.finalState.metrics.comparisons : 0,
        swaps: out.ok ? out.trace.finalState.metrics.swaps : 0,
      }
    })
  }, [size, shrinkFactor])

  return (
    <Card variant="framed">
      <CardHeader>
        <AlgorithmCardHeader
          title="Planned Gap Schedule, Exact Sorted Bound & Empirical Runs"
          as="h3"
          meta="Gap Reduction & Asymptotic Explorer"
          helpTitle="Best Θ(n log n) · Upper O(n²)"
          helpDescription="For shrink factor 1.3, the shrinking gap schedule reduces typical comparisons near Θ(n log n) while worst-case distributions remain bounded by O(n²)."
        />
      </CardHeader>

      <CardContent>
        <Stack gap={16}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: "0.85rem",
              alignItems: "end",
            }}
          >
            <div>
              <Text
                variant="caption"
                as="p"
                style={{
                  margin: "0 0 0.35rem",
                  color: "var(--text-secondary)",
                }}
              >
                Array size <strong>n = {size}</strong>
              </Text>
              <Slider
                label={`Comb Sort input size n = ${size}`}
                min={4}
                max={128}
                step={2}
                value={[size]}
                onValueChange={(next) => {
                  if (next[0] !== undefined) setSize(next[0])
                }}
              />
            </div>

            <div>
              <Text
                variant="caption"
                as="p"
                style={{
                  margin: "0 0 0.35rem",
                  color: "var(--text-secondary)",
                }}
              >
                Shrink factor
              </Text>
              <Cluster gap={8} style={{ flexWrap: "wrap" }}>
                {COMB_SHRINK_PRESETS.map((preset) => (
                  <Button
                    key={preset.id}
                    type="button"
                    size="sm"
                    variant={
                      Math.abs(shrinkFactor - preset.factor) < 0.001
                        ? "primary"
                        : "outline"
                    }
                    onClick={() => setShrinkFactor(preset.factor)}
                  >
                    {preset.factor}
                  </Button>
                ))}
              </Cluster>
            </div>
          </div>

          <InsetPanel>
            <Stack gap={8}>
              <span className="rabit-algo-kicker">
                Planned reduction sequence (n = {size}, k = {shrinkFactor})
              </span>
              <div
                style={{
                  fontFamily: "var(--studio-font-code, monospace)",
                  fontSize: "0.8rem",
                }}
              >
                {size} &rarr; {plannedGaps.join(" -> ")}
              </div>
            </Stack>
          </InsetPanel>

          <ResponsiveGrid minimum={180} gap={12}>
            <StatCard
              label="Gap reductions"
              value={String(plannedGaps.length)}
              description={`floor(gap / ${shrinkFactor}) down to 1`}
            />
            <StatCard
              label="Sorted-input comparisons"
              value={String(sortedComparisons)}
              description="Exact sum(n - g) · Θ(n log n)"
            />
            <StatCard
              label="Kernel auxiliary space"
              value="O(1)"
              description="In-place scalar indices & swap ref"
            />
          </ResponsiveGrid>

          <div
            style={{
              width: "100%",
              height: 235,
              borderRadius: "var(--radius-md, 10px)",
              border: "1px solid var(--border)",
              background: "var(--surface)",
              padding: "0.75rem 0.5rem 0.35rem",
            }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={empiricalData}
                margin={{ top: 8, right: 16, left: 0, bottom: 4 }}
              >
                <AlgorithmBarGradients idPrefix="comb-emp" />
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--border)"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={ALGO_CHART_AXIS_TICK}
                  stroke="var(--border-strong)"
                />
                <YAxis
                  tick={ALGO_CHART_AXIS_TICK}
                  stroke="var(--border-strong)"
                />
                <Tooltip
                  cursor={ALGO_CHART_CURSOR}
                  content={
                    <AlgorithmChartTooltip
                      formatTitle={(label) => ({
                        title: String(label ?? ""),
                        badge: `n=${size}, k=${shrinkFactor}`,
                      })}
                    />
                  }
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar
                  dataKey="comparisons"
                  name="Observed comparisons"
                  fill="url(#comb-emp-primary)"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="swaps"
                  name="Observed swaps"
                  fill="url(#comb-emp-highlight)"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <InsetPanel>
            <Text
              variant="small"
              as="p"
              style={{ margin: 0, color: "var(--text-secondary)" }}
            >
              <strong>Empirical vs theoretical note:</strong> Sorted inputs
              follow the exact reduction sum{" "}
              <code>&Sigma;(n - g) = Θ(n log n)</code> regardless of disorder
              checks, whereas average &amp; worst behavior (<code>O(n²)</code>{" "}
              upper bound) depend on how much disorder survives into gap = 1
              passes rather than assuming reverse order is worst.
            </Text>
          </InsetPanel>
        </Stack>
      </CardContent>
    </Card>
  )
}
