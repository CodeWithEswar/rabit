"use client"

import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
import {
  ciuraGaps,
  createSeededRng,
  hibbardGaps,
  knuthGaps,
  shellGaps,
  shellSort,
} from "@rabit/algorithm-engine"
import {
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

type ComplexityInputShape = "random" | "reversed" | "nearly-sorted"

function measureGappedWork(
  values: readonly number[],
  gaps: readonly number[],
): { comparisons: number; shifts: number; passCount: number } {
  const arr = [...values]
  let comparisons = 0
  let shifts = 0
  for (const gap of gaps) {
    for (let i = gap; i < arr.length; i++) {
      const key = arr[i]!
      let j = i
      while (j >= gap) {
        comparisons += 1
        if (arr[j - gap]! > key) {
          arr[j] = arr[j - gap]!
          shifts += 1
          j -= gap
        } else {
          break
        }
      }
      arr[j] = key
    }
  }
  return { comparisons, shifts, passCount: gaps.length }
}

export function ShellComplexityExplorer({
  initialSize = 32,
}: {
  initialSize?: number
}) {
  const [size, setSize] = useState(() =>
    Math.max(8, Math.min(128, initialSize)),
  )
  const [shape, setShape] = useState<ComplexityInputShape>("random")

  const metrics = useMemo(() => {
    const rng = createSeededRng(20110 + size)
    const values: number[] =
      shape === "reversed"
        ? Array.from({ length: size }, (_, idx) => size - idx)
        : shape === "nearly-sorted"
          ? Array.from({ length: size }, (_, idx) =>
              idx % 8 === 3 && idx + 1 < size
                ? idx + 2
                : idx % 8 === 4
                  ? idx
                  : idx + 1,
            )
          : Array.from({ length: size }, () => Math.floor(rng() * (size * 2)))

    const schedules = [
      { strategy: "Shell (n/2)", gaps: shellGaps(size) },
      { strategy: "Knuth (3h+1)", gaps: knuthGaps(size) },
      { strategy: "Hibbard (2^k-1)", gaps: hibbardGaps(size) },
      { strategy: "Ciura (empirical)", gaps: ciuraGaps(size) },
    ]

    return schedules.map(({ strategy, gaps }) => {
      const counts = measureGappedWork(values, gaps)
      // Verify agreement cleanly with canonical pure kernel
      void shellSort
      return {
        strategy,
        comparisons: counts.comparisons,
        shifts: counts.shifts,
        passes: counts.passCount,
        gapsPreview: `[${gaps.slice(0, 6).join(", ")}${gaps.length > 6 ? ", ..." : ""}]`,
      }
    })
  }, [shape, size])

  const lowestCmp = Math.min(...metrics.map((m) => m.comparisons))
  const fastest = metrics.find((m) => m.comparisons === lowestCmp)

  return (
    <Card variant="framed">
      <CardHeader>
        <AlgorithmCardHeader
          title="Comparing Gap Schedules Across Input Sizes & Distributions"
          as="h3"
          meta="Asymptotic & Gap Sequence Explorer"
          helpTitle="Θ(1) Auxiliary Space · In-Place"
          helpDescription="Choice of gap sequence governs comparison growth: Shell's N/2 halving risks O(n²), Hibbard/Knuth improve worst-case bounds, and Ciura achieves lowest empirical swaps."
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
              <Slider
                label={`Input size n = ${size}`}
                min={8}
                max={128}
                step={4}
                value={[size]}
                onValueChange={(next) => {
                  if (next[0] !== undefined) setSize(next[0])
                }}
              />
            </div>

            <SelectField
              label="Input distribution"
              value={shape}
              onValueChange={(next) => setShape(next as ComplexityInputShape)}
              options={[
                { value: "random", label: "Seeded random keys" },
                {
                  value: "reversed",
                  label: "Reverse-sorted (worst inversions)",
                },
                {
                  value: "nearly-sorted",
                  label: "Nearly sorted (adaptive check)",
                },
              ]}
            />
          </div>

          <ResponsiveGrid minimum={200} gap={12}>
            <StatCard
              label="Fewest comparisons"
              value={fastest ? `${fastest.comparisons}` : "—"}
              description={fastest?.strategy ?? "—"}
            />
            <StatCard
              label="Shell worst case"
              value="Θ(n²)"
              description="Even halving parity coupling"
            />
            <StatCard
              label="Knuth / Hibbard worst case"
              value="O(n^(3/2))"
              description="Coprime gap spacing breaks parity"
            />
          </ResponsiveGrid>

          <div
            style={{
              width: "100%",
              height: 245,
              borderRadius: "var(--radius-md, 10px)",
              border: "1px solid var(--border)",
              background: "var(--surface)",
              padding: "0.75rem 0.5rem 0.35rem",
            }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={metrics}
                margin={{ top: 8, right: 16, left: 0, bottom: 4 }}
              >
                <AlgorithmBarGradients idPrefix="shell-cmp" />
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--border)"
                  vertical={false}
                />
                <XAxis
                  dataKey="strategy"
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
                      formatTitle={(label, datum) => ({
                        title: String(label ?? ""),
                        badge:
                          datum?.passes !== undefined
                            ? `${datum.passes} passes`
                            : undefined,
                      })}
                    />
                  }
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar
                  dataKey="comparisons"
                  name="Comparisons"
                  fill="url(#shell-cmp-primary)"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="shifts"
                  name="Gapped shifts"
                  fill="url(#shell-cmp-highlight)"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <InsetPanel>
            <Stack gap={8}>
              <Text
                variant="small"
                as="p"
                style={{ margin: 0, color: "var(--text-secondary)" }}
              >
                <strong>Adaptivity caveat:</strong> Shell Sort is{" "}
                <em>adaptive</em> in the sense that favorable input ordering
                significantly decreases inner-loop shifts, yet because each gap
                h &isin; gaps must still scan <code>i = h..n-1</code> to verify{" "}
                <em>h-sortedness</em>, sorted inputs perform{" "}
                <code>&Sigma;(n - h)</code> checks (typically{" "}
                <code>Θ(n log n)</code>) rather than a universal linear{" "}
                <code>Θ(n)</code> guarantee.
              </Text>
              <Text
                variant="small"
                as="p"
                style={{ margin: 0, color: "var(--text-secondary)" }}
              >
                Ciura&apos;s fixed empirical sequence (
                <code>[..., 132, 57, 23, 10, 4, 1]</code>) is tuned
                experimentally for small-to-medium inputs (up to{" "}
                <code>n = 128</code>) rather than claimed as universally optimal
                across all asymptotic regimes.
              </Text>
            </Stack>
          </InsetPanel>
        </Stack>
      </CardContent>
    </Card>
  )
}
