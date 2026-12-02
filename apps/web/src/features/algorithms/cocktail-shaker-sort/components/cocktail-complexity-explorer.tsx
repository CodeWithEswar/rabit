"use client"

import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
import { computeTheoreticalCocktailMetrics } from "@rabit/algorithm-engine"
import {
  Card,
  CardContent,
  CardHeader,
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

export function CocktailComplexityExplorer({
  initialSize = 16,
}: {
  initialSize?: number
}) {
  const [size, setSize] = useState(() =>
    Math.max(0, Math.min(128, initialSize)),
  )
  const stats = useMemo(() => computeTheoreticalCocktailMetrics(size), [size])

  const chartData = useMemo(() => {
    const sampleSizes = Array.from(
      new Set([4, 8, 12, 16, 24, 32, size].filter((s) => s > 0)),
    ).sort((a, b) => a - b)

    return sampleSizes.map((len) => {
      const m = computeTheoreticalCocktailMetrics(len)
      return {
        label: `n=${len}`,
        bestComparisons: m.bestComparisons,
        worstComparisons: m.worstComparisons,
        worstWrites: m.worstWrites,
      }
    })
  }, [size])

  return (
    <Card variant="framed">
      <CardHeader>
        <AlgorithmCardHeader
          title="Exact Best & Worst-Case Complexity Calculator"
          as="h3"
          meta="Operation Growth & Inversion Bounds"
          helpTitle="Stable · Θ(1) kernel space"
          helpDescription="Pre-sorted arrays terminate in one forward sweep Θ(n); reverse-sorted inputs still resolve n(n - 1)/2 adjacent inversions in place."
        />
      </CardHeader>

      <CardContent>
        <Stack gap={16}>
          <div>
            <Text
              variant="caption"
              as="p"
              style={{ margin: "0 0 0.35rem", color: "var(--text-secondary)" }}
            >
              Input size <strong>n = {size}</strong>
            </Text>
            <Slider
              label={`Cocktail Shaker input size n = ${size}`}
              min={0}
              max={128}
              step={1}
              value={[size]}
              onValueChange={(next) => {
                if (next[0] !== undefined) setSize(next[0])
              }}
            />
          </div>

          <ResponsiveGrid minimum={165} gap={12}>
            <StatCard
              label="Best-case comparisons"
              value={String(stats.bestComparisons)}
              description="Θ(n) · 1 fwd sweep, 0 swaps"
            />
            <StatCard
              label="Worst-case comparisons"
              value={String(stats.worstComparisons)}
              description="Θ(n²) · n(n - 1) / 2"
            />
            <StatCard
              label="Worst-case swaps"
              value={String(stats.worstSwaps)}
              description="Equals initial inversion count"
            />
            <StatCard
              label="Worst-case writes"
              value={String(stats.worstWrites)}
              description="2 writes per adjacent swap"
            />
            <StatCard
              label="Max possible sweeps"
              value={String(stats.maxPossibleSweeps)}
              description={size === 0 ? "0 for empty array" : "n - 1 sweeps"}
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
                data={chartData}
                margin={{ top: 8, right: 16, left: 0, bottom: 4 }}
              >
                <AlgorithmBarGradients idPrefix="cocktail-cmp" />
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
                        title: `Size ${String(label ?? "")}`,
                        badge: "Exact formula",
                      })}
                    />
                  }
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar
                  dataKey="bestComparisons"
                  name="Best-case cmp (n - 1)"
                  fill="url(#cocktail-cmp-secondary)"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="worstComparisons"
                  name="Worst-case cmp n(n-1)/2"
                  fill="url(#cocktail-cmp-primary)"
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
              Every adjacent out-of-order swap removes strictly{" "}
              <strong>1 inversion</strong>, so{" "}
              <code>totalSwaps = inversions(input)</code> identically for both
              Bubble Sort and Cocktail Shaker Sort; only comparison count varies
              via bidirectional sweeps.
            </Text>
          </InsetPanel>
        </Stack>
      </CardContent>
    </Card>
  )
}
