"use client"

import {
  ALGO_CHART_AXIS_TICK,
  ALGO_CHART_CURSOR,
  AlgorithmBarGradients,
  AlgorithmChartTooltip,
} from "@/features/algorithms/components/algorithm-chart-tooltip"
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

export interface ComplexityChartPoint {
  label: string
  comparisons: number
  writesOrSwaps: number
}

export function ComplexityChart({
  data,
  idPrefix = "mdx-complexity",
  secondaryLabel = "Swaps / Writes",
}: {
  data: readonly ComplexityChartPoint[]
  idPrefix?: string
  secondaryLabel?: string
}) {
  return (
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
        <BarChart data={[...data]} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
          <AlgorithmBarGradients idPrefix={idPrefix} />
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis dataKey="label" tick={ALGO_CHART_AXIS_TICK} stroke="var(--border-strong)" />
          <YAxis tick={ALGO_CHART_AXIS_TICK} stroke="var(--border-strong)" />
          <Tooltip
            cursor={ALGO_CHART_CURSOR}
            content={
              <AlgorithmChartTooltip
                formatTitle={(label) => ({
                  title: String(label ?? ""),
                  badge: "Canonical trace metrics",
                })}
              />
            }
          />
          <Legend wrapperStyle={{ fontSize: "12px" }} />
          <Bar
            dataKey="comparisons"
            name="Comparisons"
            fill={`url(#${idPrefix}-primary)`}
            radius={[6, 6, 0, 0]}
          />
          <Bar
            dataKey="writesOrSwaps"
            name={secondaryLabel}
            fill={`url(#${idPrefix}-highlight)`}
            radius={[6, 6, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
