"use client"

import { buildLevelCurveSeries } from "@rabit/progression"
import { Button } from "@rabit/ui"
import { useMemo, useState } from "react"
import {
  Area,
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

type ChartMetricMode = "step" | "cumulative"
type ChartLevelCap = 25 | 50 | 100

interface CurveDatum {
  level: number
  label: string
  stepXp: number
  cumulativeXp: number
  isReached: boolean
  isCurrent: boolean
  isTarget: boolean
}

function formatCompactXp(value: number): string {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`
  }
  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(value >= 10_000 ? 0 : 1).replace(/\.0$/, "")}k`
  }
  return String(value)
}

function CurveTooltip({
  active,
  payload,
  mode,
}: {
  active?: boolean
  payload?: readonly { payload?: CurveDatum }[]
  mode: ChartMetricMode
}) {
  const datum = payload?.[0]?.payload
  if (!active || !datum) return null

  const badge = datum.isCurrent
    ? "Current level"
    : datum.isTarget
      ? "Target milestone"
      : datum.isReached
        ? "Unlocked"
        : "Upcoming"

  return (
    <div className="rabit-recharts-tooltip">
      <div className="rabit-recharts-tooltip-head">
        <strong>
          Level {datum.level} → {datum.level + 1}
        </strong>
        <span className="rabit-recharts-tooltip-badge">{badge}</span>
      </div>
      <div className="rabit-recharts-tooltip-rows">
        <div data-active={mode === "step" ? "true" : undefined}>
          <span>Step cost</span>
          <strong>{datum.stepXp.toLocaleString()} XP</strong>
        </div>
        <div data-active={mode === "cumulative" ? "true" : undefined}>
          <span>Cumulative total</span>
          <strong>{datum.cumulativeXp.toLocaleString()} XP</strong>
        </div>
        <div>
          <span>Est. topic completions</span>
          <strong>~{Math.ceil(datum.cumulativeXp / 50).toLocaleString()}</strong>
        </div>
      </div>
    </div>
  )
}

export function ProgressionCurveChart({
  currentLevel,
  targetLevel,
  reducedMotion = false,
  onSelectTargetLevel,
}: {
  currentLevel: number
  targetLevel: number
  reducedMotion?: boolean
  onSelectTargetLevel?: (level: number) => void
}) {
  const [mode, setMode] = useState<ChartMetricMode>("step")
  const [capOverride, setCapOverride] = useState<ChartLevelCap | null>(null)
  const effectiveCap: ChartLevelCap =
    capOverride ?? (targetLevel > 50 ? 100 : 50)

  const chartData = useMemo<CurveDatum[]>(() => {
    const raw = buildLevelCurveSeries(effectiveCap)
    return raw.map((pt) => ({
      level: pt.level,
      label: `L${pt.level}`,
      stepXp: pt.stepXp,
      cumulativeXp: pt.cumulativeXp,
      isReached: pt.level <= currentLevel,
      isCurrent: pt.level === currentLevel,
      isTarget: pt.level === targetLevel,
    }))
  }, [effectiveCap, currentLevel, targetLevel])

  const yDomainMax = useMemo(() => {
    const last = chartData[chartData.length - 1]
    if (!last) return 100
    const rawMax = mode === "step" ? last.stepXp : last.cumulativeXp
    return Math.ceil(rawMax * 1.08)
  }, [chartData, mode])

  const maxStepInView = chartData[chartData.length - 1]?.stepXp ?? 0
  const maxTotalInView = chartData[chartData.length - 1]?.cumulativeXp ?? 0

  return (
    <div className="rabit-prog-chart-shell">
      <div className="rabit-prog-chart-toolbar">
        <div
          className="rabit-prog-segmented"
          data-cols="2"
          role="group"
          aria-label="XP chart metric"
        >
          <Button
            size="sm"
            variant={mode === "step" ? "primary" : "ghost"}
            onClick={() => setMode("step")}
          >
            Step XP
          </Button>
          <Button
            size="sm"
            variant={mode === "cumulative" ? "primary" : "ghost"}
            onClick={() => setMode("cumulative")}
          >
            Cumulative
          </Button>
        </div>

        <div
          className="rabit-prog-segmented"
          data-cols="3"
          role="group"
          aria-label="Chart level range"
        >
          {([25, 50, 100] as const).map((cap) => (
            <Button
              key={cap}
              size="sm"
              variant={effectiveCap === cap ? "secondary" : "ghost"}
              onClick={() => setCapOverride(cap)}
            >
              L1–{cap}
            </Button>
          ))}
        </div>
      </div>

      <div
        className="rabit-prog-chart-canvas"
        role="img"
        aria-label={`Interactive ${mode === "step" ? "per-level step XP" : "cumulative XP"} progression chart from level 1 to ${effectiveCap}`}
      >
        <ResponsiveContainer
          width="100%"
          height="100%"
          minWidth={0}
          initialDimension={{ width: 520, height: 228 }}
        >
          <ComposedChart
            data={chartData}
            margin={{ top: 14, right: 10, left: -12, bottom: 2 }}
            onClick={(state) => {
              const idx =
                typeof state?.activeTooltipIndex === "number"
                  ? state.activeTooltipIndex
                  : -1
              const clicked = idx >= 0 ? chartData[idx] : undefined
              if (clicked && onSelectTargetLevel) {
                onSelectTargetLevel(Math.max(2, clicked.level))
              }
            }}
          >
            <defs>
              <linearGradient id="rabitXpAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0%"
                  stopColor="var(--primary, var(--foreground))"
                  stopOpacity={0.34}
                />
                <stop
                  offset="95%"
                  stopColor="var(--primary, var(--foreground))"
                  stopOpacity={0.02}
                />
              </linearGradient>
              <linearGradient id="rabitXpStepTrendGrad" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0%"
                  stopColor="var(--chart-series, var(--foreground))"
                  stopOpacity={0.18}
                />
                <stop
                  offset="100%"
                  stopColor="var(--chart-series, var(--foreground))"
                  stopOpacity={0.01}
                />
              </linearGradient>
            </defs>

            <CartesianGrid
              strokeDasharray="3 4"
              vertical={false}
              stroke="var(--border)"
              strokeOpacity={0.65}
            />

            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              minTickGap={22}
              tick={{ fill: "var(--text-secondary)", fontSize: 11 }}
              dy={4}
            />

            <YAxis
              domain={[0, yDomainMax]}
              axisLine={false}
              tickLine={false}
              width={48}
              tickFormatter={(v: number) => formatCompactXp(v)}
              tick={{ fill: "var(--text-secondary)", fontSize: 11 }}
            />

            <Tooltip
              cursor={{
                fill: "color-mix(in srgb, var(--foreground) 7%, transparent)",
                stroke: "var(--border-strong, var(--border))",
                strokeWidth: 1,
              }}
              content={<CurveTooltip mode={mode} />}
            />

            {currentLevel >= 1 && currentLevel <= effectiveCap && (
              <ReferenceLine
                x={`L${currentLevel}`}
                stroke="var(--viz-state-done, #22c55e)"
                strokeDasharray="3 3"
                strokeWidth={1.5}
              />
            )}

            {targetLevel >= 2 &&
              targetLevel <= effectiveCap &&
              targetLevel !== currentLevel && (
                <ReferenceLine
                  x={`L${targetLevel}`}
                  stroke="var(--primary, var(--foreground))"
                  strokeDasharray="4 4"
                  strokeWidth={1.5}
                />
              )}

            {mode === "step" ? (
              <>
                <Area
                  type="monotone"
                  dataKey="stepXp"
                  stroke="none"
                  fill="url(#rabitXpStepTrendGrad)"
                  isAnimationActive={!reducedMotion}
                />
                <Bar
                  dataKey="stepXp"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={14}
                  isAnimationActive={!reducedMotion}
                  style={{ cursor: onSelectTargetLevel ? "pointer" : "default" }}
                >
                  {chartData.map((entry) => (
                    <Cell
                      key={entry.level}
                      fill={
                        entry.isTarget
                          ? "var(--primary, #9e3f27)"
                          : entry.isCurrent
                            ? "var(--viz-state-done, #22c55e)"
                            : entry.isReached
                              ? "var(--foreground)"
                              : "color-mix(in srgb, var(--foreground) 32%, transparent)"
                      }
                      fillOpacity={
                        entry.isTarget || entry.isCurrent
                          ? 0.96
                          : entry.isReached
                            ? 0.88
                            : 0.72
                      }
                    />
                  ))}
                </Bar>
              </>
            ) : (
              <Area
                type="monotone"
                dataKey="cumulativeXp"
                stroke="var(--primary, var(--foreground))"
                strokeWidth={2.25}
                fill="url(#rabitXpAreaGrad)"
                activeDot={{
                  r: 5,
                  fill: "var(--primary, var(--foreground))",
                  stroke: "var(--surface)",
                  strokeWidth: 2,
                }}
                isAnimationActive={!reducedMotion}
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <div className="rabit-prog-chart-legend">
        <div className="rabit-prog-legend-items">
          <span className="rabit-prog-legend-dot" data-tone="current">
            Now: L{currentLevel}
          </span>
          <span className="rabit-prog-legend-dot" data-tone="target">
            Target: L{targetLevel}
          </span>
          <span className="rabit-prog-legend-dot" data-tone="upcoming">
            L{effectiveCap}: {maxStepInView.toLocaleString()} step /{" "}
            {formatCompactXp(maxTotalInView)} total
          </span>
        </div>
        <span className="rabit-prog-chart-hint">
          {onSelectTargetLevel ? "Click any level to preview target" : ""}
        </span>
      </div>
    </div>
  )
}
