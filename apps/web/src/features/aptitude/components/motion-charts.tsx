"use client"

import {
  buildMotionChartSeries,
  type MotionChartMode,
} from "@rabit/aptitude-engine"
import { InsetPanel, SelectField, Stack, Text } from "@rabit/ui"
import { useId, useMemo, useState } from "react"
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

const CHART_MODES: { value: MotionChartMode; label: string }[] = [
  { value: "distance-time", label: "Distance vs. Time (slope = speed)" },
  { value: "position-time", label: "Position vs. Time (signed velocity)" },
  { value: "speed-time", label: "Speed vs. Time (area = distance)" },
  {
    value: "speed-vs-duration",
    label: "Speed vs. Travel Time (fixed distance)",
  },
  { value: "separation-time", label: "Relative Separation vs. Time" },
  { value: "average-comparison", label: "Harmonic vs. Arithmetic Mean" },
]

const PRIMARY_COLOR = "var(--viz-state-active, #3b82f6)"
const SECONDARY_COLOR = "var(--viz-state-compare, #eab308)"

interface ChartPoint {
  x: number
  label: string
  yPrimary: number
  ySecondary?: number
}

interface TooltipPayloadEntry {
  name?: string
  value?: number
  color?: string
  dataKey?: string
  payload?: ChartPoint
}

function extractUnitSuffix(yLabel: string): string {
  const match = /\(([^)]+)\)/.exec(yLabel)
  return match?.[1] ? ` ${match[1]}` : ""
}

function MotionChartTooltip({
  active,
  payload,
  mode,
  xLabel,
  yLabel,
}: {
  active?: boolean
  payload?: readonly TooltipPayloadEntry[]
  mode: MotionChartMode
  xLabel: string
  yLabel: string
}) {
  if (!active || !payload || payload.length === 0) return null

  const point = payload[0]?.payload
  const unitSuffix = extractUnitSuffix(yLabel)

  let derivedNote: string | null = null
  if (point) {
    if (mode === "distance-time" && point.x > 0) {
      derivedNote = `v = ${(point.yPrimary / point.x).toFixed(1)} km/h`
    } else if (
      mode === "position-time" &&
      typeof point.ySecondary === "number"
    ) {
      derivedNote = `Δpos = ${Math.abs(point.yPrimary - point.ySecondary).toFixed(1)} km`
    } else if (mode === "speed-time") {
      derivedNote = `area = ${(point.yPrimary * point.x).toFixed(1)} km`
    } else if (
      mode === "average-comparison" &&
      typeof point.ySecondary === "number"
    ) {
      derivedNote = `AM − HM = ${(point.ySecondary - point.yPrimary).toFixed(2)} km/h`
    }
  }

  return (
    <div className="rabit-apt-chart-tooltip" role="status">
      <div className="rabit-apt-chart-tooltip-head">
        <span style={{ color: "var(--text-secondary)", fontSize: "0.72rem" }}>
          {xLabel}
        </span>
        <span className="rabit-apt-chart-tooltip-x">
          {point?.label ?? String(point?.x ?? "")}
        </span>
      </div>
      <div className="rabit-apt-chart-tooltip-rows">
        {payload.map((entry, idx) => (
          <div
            key={`${entry.dataKey ?? idx}`}
            className="rabit-apt-chart-tooltip-row"
          >
            <span className="rabit-apt-chart-tooltip-label">
              <span
                className="rabit-apt-chart-swatch"
                style={{
                  background:
                    entry.color ??
                    (entry.dataKey === "ySecondary"
                      ? SECONDARY_COLOR
                      : PRIMARY_COLOR),
                }}
              />
              <span>{entry.name}</span>
            </span>
            <span className="rabit-apt-chart-tooltip-val">
              {typeof entry.value === "number"
                ? `${entry.value}${unitSuffix}`
                : "—"}
            </span>
          </div>
        ))}
      </div>
      {derivedNote && (
        <div className="rabit-apt-chart-tooltip-note">{derivedNote}</div>
      )}
    </div>
  )
}

export function MotionChartsExplorer({
  initialMode = "distance-time",
  speedKmph = 60,
  speedBKmph = 40,
  durationHours = 4,
  distanceKm = 120,
  separationKm = 180,
}: {
  initialMode?: MotionChartMode
  speedKmph?: number
  speedBKmph?: number
  durationHours?: number
  distanceKm?: number
  separationKm?: number
}) {
  const [mode, setMode] = useState<MotionChartMode>(initialMode)
  const gradientId = useId().replace(/:/g, "")

  const series = useMemo(
    () =>
      buildMotionChartSeries(mode, {
        speedKmph,
        speedBKmph,
        durationHours,
        distanceKm,
        separationKm,
      }),
    [mode, speedKmph, speedBKmph, durationHours, distanceKm, separationKm],
  )

  const primaryName =
    mode === "position-time"
      ? "Vehicle A position (km)"
      : mode === "average-comparison"
        ? "Harmonic mean 2ab/(a+b)"
        : series.yLabel

  const secondaryName =
    mode === "position-time"
      ? "Vehicle B position (km)"
      : mode === "average-comparison"
        ? "Arithmetic mean (a+b)/2"
        : null

  const explanationText =
    mode === "distance-time"
      ? "The slope of the distance-time curve equals instantaneous speed where differentiable; steeper slope indicates higher speed."
      : mode === "position-time"
        ? "Signed velocity equals the slope of position vs. time; opposing directions cross at the exact meeting time."
        : mode === "speed-time"
          ? "The area bounded beneath the speed-time curve equals total distance covered (and signed area under velocity-time equals displacement)."
          : mode === "speed-vs-duration"
            ? "For a fixed positive distance, travel time decreases hyperbolically as speed rises (strictly avoiding division by zero at v = 0)."
            : mode === "separation-time"
              ? "Relative separation shrinks linearly at closing relative speed until intersection at zero separation."
              : "For two equal-distance segments, harmonic mean 2ab/(a+b) never exceeds the arithmetic mean (a+b)/2."

  const sharedAxisProps = {
    xAxis: (
      <XAxis
        dataKey="label"
        stroke="var(--text-secondary)"
        tick={{
          fill: "var(--text-secondary)",
          fontSize: 11,
          fontFamily: "var(--font-mono)",
        }}
        axisLine={{ stroke: "var(--border-strong, var(--border))" }}
        tickLine={false}
        tickMargin={8}
        minTickGap={18}
      />
    ),
    yAxis: (
      <YAxis
        domain={[0, "auto"]}
        width={48}
        stroke="var(--text-secondary)"
        tick={{
          fill: "var(--text-secondary)",
          fontSize: 11,
          fontFamily: "var(--font-mono)",
        }}
        axisLine={{ stroke: "var(--border-strong, var(--border))" }}
        tickLine={false}
        tickMargin={6}
      />
    ),
    tooltip: (
      <Tooltip
        cursor={{
          stroke: "var(--border-strong, var(--text-secondary))",
          strokeWidth: 1.5,
          strokeDasharray: "4 4",
        }}
        content={
          <MotionChartTooltip
            mode={mode}
            xLabel={series.xLabel}
            yLabel={series.yLabel}
          />
        }
      />
    ),
  }

  return (
    <div
      className="rabit-apt-frame rabit-apt-wide-embed"
      data-testid="apt-motion-charts"
    >
      <InsetPanel className="rabit-apt-panel">
        <Stack gap={12}>
          <div className="rabit-apt-panel-head">
            <Stack gap={4}>
              <span className="rabit-algo-kicker">Kinematic Relationships</span>
              <Text variant="small" style={{ fontWeight: 600, margin: 0 }}>
                {series.title}
              </Text>
            </Stack>
            <div style={{ minWidth: 0, maxWidth: "100%" }}>
              <SelectField
                label="Graph view"
                value={mode}
                onValueChange={(v) => setMode(v as MotionChartMode)}
                options={CHART_MODES}
              />
            </div>
          </div>

          <div className="rabit-apt-canvas" data-grid="true">
            <Stack gap={8}>
              <div className="rabit-apt-chart-legend">
                <div className="rabit-apt-chart-legend-items">
                  <span className="rabit-apt-chart-legend-item">
                    <span
                      className="rabit-apt-chart-swatch"
                      style={{ background: PRIMARY_COLOR }}
                    />
                    <span>{primaryName}</span>
                  </span>
                  {secondaryName && (
                    <span className="rabit-apt-chart-legend-item">
                      <span
                        className="rabit-apt-chart-swatch"
                        style={{ background: SECONDARY_COLOR }}
                      />
                      <span>{secondaryName}</span>
                    </span>
                  )}
                </div>
                <span
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "0.72rem",
                  }}
                >
                  X: {series.xLabel} · Y: {series.yLabel}
                </span>
              </div>

              <div style={{ width: "100%", height: 260, minWidth: 0 }}>
                <ResponsiveContainer width="100%" height="100%">
                  {mode === "speed-time" ? (
                    <AreaChart
                      data={[...series.points]}
                      margin={{ top: 10, right: 24, left: 2, bottom: 2 }}
                    >
                      <defs>
                        <linearGradient
                          id={`${gradientId}-area`}
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="5%"
                            stopColor={PRIMARY_COLOR}
                            stopOpacity={0.34}
                          />
                          <stop
                            offset="95%"
                            stopColor={PRIMARY_COLOR}
                            stopOpacity={0.04}
                          />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        strokeDasharray="3 4"
                        vertical={false}
                        stroke="var(--border)"
                        strokeOpacity={0.75}
                      />
                      {sharedAxisProps.xAxis}
                      {sharedAxisProps.yAxis}
                      {sharedAxisProps.tooltip}
                      <Area
                        type="monotone"
                        dataKey="yPrimary"
                        name={primaryName}
                        stroke={PRIMARY_COLOR}
                        strokeWidth={2.25}
                        fill={`url(#${gradientId}-area)`}
                        dot={{
                          r: 3.5,
                          fill: "var(--surface)",
                          stroke: PRIMARY_COLOR,
                          strokeWidth: 2,
                        }}
                        activeDot={{
                          r: 5.5,
                          fill: PRIMARY_COLOR,
                          stroke: "var(--surface)",
                          strokeWidth: 2,
                        }}
                      />
                    </AreaChart>
                  ) : (
                    <LineChart
                      data={[...series.points]}
                      margin={{ top: 10, right: 24, left: 2, bottom: 2 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 4"
                        vertical={false}
                        stroke="var(--border)"
                        strokeOpacity={0.75}
                      />
                      {sharedAxisProps.xAxis}
                      {sharedAxisProps.yAxis}
                      {sharedAxisProps.tooltip}
                      <Line
                        type="monotone"
                        dataKey="yPrimary"
                        name={primaryName}
                        stroke={PRIMARY_COLOR}
                        strokeWidth={2.25}
                        dot={{
                          r: 3.5,
                          fill: "var(--surface)",
                          stroke: PRIMARY_COLOR,
                          strokeWidth: 2,
                        }}
                        activeDot={{
                          r: 5.5,
                          fill: PRIMARY_COLOR,
                          stroke: "var(--surface)",
                          strokeWidth: 2,
                        }}
                      />
                      {secondaryName && (
                        <Line
                          type="monotone"
                          dataKey="ySecondary"
                          name={secondaryName}
                          stroke={SECONDARY_COLOR}
                          strokeWidth={2.25}
                          dot={{
                            r: 3.5,
                            fill: "var(--surface)",
                            stroke: SECONDARY_COLOR,
                            strokeWidth: 2,
                          }}
                          activeDot={{
                            r: 5.5,
                            fill: SECONDARY_COLOR,
                            stroke: "var(--surface)",
                            strokeWidth: 2,
                          }}
                        />
                      )}
                    </LineChart>
                  )}
                </ResponsiveContainer>
              </div>
            </Stack>
          </div>

          <Text
            variant="small"
            style={{ color: "var(--text-secondary)", margin: 0 }}
          >
            {explanationText}
          </Text>
        </Stack>
      </InsetPanel>
    </div>
  )
}
