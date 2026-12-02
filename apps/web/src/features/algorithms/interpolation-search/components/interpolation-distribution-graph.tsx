"use client"

import type { InterpolationSearchVisualizationState } from "@rabit/algorithm-engine"
import { InsetPanel, Text } from "@rabit/ui"
import { useMemo } from "react"

interface InterpolationDistributionGraphProps {
  values: readonly number[]
  state: Pick<
    InterpolationSearchVisualizationState,
    | "low"
    | "high"
    | "lowValue"
    | "highValue"
    | "position"
    | "continuousPosition"
    | "probeValue"
    | "target"
    | "eliminatedIndices"
    | "bestMatchIndex"
    | "result"
  >
  showEstimationLines?: boolean
  showEliminated?: boolean
  height?: number
}

export function InterpolationDistributionGraph({
  values,
  state,
  showEstimationLines = true,
  showEliminated = true,
  height = 220,
}: InterpolationDistributionGraphProps) {
  const n = values.length

  const geometry = useMemo(() => {
    if (n === 0) return null
    const padLeft = 48
    const padRight = 20
    const padTop = 20
    const padBottom = 34
    const viewWidth = 640
    const viewHeight = height
    const plotWidth = viewWidth - padLeft - padRight
    const plotHeight = viewHeight - padTop - padBottom

    const minArr = values[0]!
    const maxArr = values[n - 1]!
    const rawMinY = Math.min(minArr, state.target)
    const rawMaxY = Math.max(maxArr, state.target)
    const spanY = rawMaxY - rawMinY
    // Visual-only axis padding when all values + target collapse to a constant horizontal line
    const yMin = spanY === 0 ? rawMinY - 2 : rawMinY - spanY * 0.08
    const yMax = spanY === 0 ? rawMaxY + 2 : rawMaxY + spanY * 0.08
    const safeYSpan = Math.max(1e-6, yMax - yMin)

    const mapX = (indexFloat: number) => {
      if (n <= 1) return padLeft + plotWidth / 2
      return padLeft + (indexFloat / (n - 1)) * plotWidth
    }

    const mapY = (val: number) =>
      padTop + (1 - (val - yMin) / safeYSpan) * plotHeight

    const points = values.map((val, idx) => ({
      index: idx,
      value: val,
      cx: mapX(idx),
      cy: mapY(val),
    }))

    return {
      viewWidth,
      viewHeight,
      padLeft,
      padRight,
      padTop,
      padBottom,
      plotWidth,
      plotHeight,
      minArr,
      maxArr,
      yMin,
      yMax,
      mapX,
      mapY,
      points,
    }
  }, [height, n, state.target, values])

  if (!geometry || n === 0) {
    return (
      <InsetPanel data-testid="interp-distribution-graph-empty">
        <Text variant="small" style={{ color: "var(--text-secondary)" }}>
          Distribution graph unavailable for an empty array (n = 0).
        </Text>
      </InsetPanel>
    )
  }

  const eliminatedSet = new Set(state.eliminatedIndices)
  const low = state.low
  const high = state.high
  const lowVal =
    low !== null && low >= 0 && low < n ? values[low]! : state.lowValue
  const highVal =
    high !== null && high >= 0 && high < n ? values[high]! : state.highValue

  const targetY = geometry.mapY(state.target)
  const hasSecant =
    showEstimationLines &&
    low !== null &&
    high !== null &&
    low >= 0 &&
    high < n &&
    low <= high &&
    lowVal !== null &&
    highVal !== null

  const lowX = low !== null && low >= 0 && low < n ? geometry.mapX(low) : null
  const highX =
    high !== null && high >= 0 && high < n ? geometry.mapX(high) : null
  const lowY = lowVal !== null ? geometry.mapY(lowVal) : null
  const highY = highVal !== null ? geometry.mapY(highVal) : null

  const continuousX =
    showEstimationLines && state.continuousPosition !== null
      ? geometry.mapX(state.continuousPosition)
      : null
  const posIdx = state.position
  const posX =
    posIdx !== null && posIdx >= 0 && posIdx < n ? geometry.mapX(posIdx) : null
  const posY =
    posIdx !== null && posIdx >= 0 && posIdx < n
      ? geometry.mapY(values[posIdx]!)
      : null

  const labelStep = n > 24 ? Math.ceil(n / 12) : n > 12 ? 2 : 1
  const textAltSummary = `Distribution graph of ${n} sorted values spanning [${geometry.minArr}, ${geometry.maxArr}] with target line at ${state.target}${low !== null && high !== null ? `, active interval [${low}, ${high}]` : ""}${state.continuousPosition !== null ? `, continuous estimate ${state.continuousPosition.toFixed(2)}` : ""}${posIdx !== null ? `, floored probe index ${posIdx} (value ${values[posIdx]})` : ""}.`

  return (
    <figure
      className="rabit-interp-graph-wrap"
      data-testid="interp-distribution-graph"
    >
      <svg
        className="rabit-interp-graph-svg"
        viewBox={`0 0 ${geometry.viewWidth} ${geometry.viewHeight}`}
        role="img"
        aria-label={textAltSummary}
        preserveAspectRatio="xMidYMid meet"
      >
        {/* Subtle horizontal reference gridlines */}
        {[0, 0.5, 1].map((fraction) => {
          const val = geometry.yMin + fraction * (geometry.yMax - geometry.yMin)
          const y = geometry.mapY(val)
          return (
            <g key={`ygrid-${fraction}`}>
              <line
                x1={geometry.padLeft}
                x2={geometry.viewWidth - geometry.padRight}
                y1={y}
                y2={y}
                stroke="var(--border)"
                strokeWidth={1}
                strokeDasharray="3 4"
                opacity={0.55}
              />
              <text
                x={geometry.padLeft - 6}
                y={y + 3}
                textAnchor="end"
                fontSize={10}
                fill="var(--text-secondary)"
                fontFamily="var(--font-mono)"
              >
                {Math.round(val)}
              </text>
            </g>
          )
        })}

        {/* Active interval shaded region */}
        {lowX !== null && highX !== null && (
          <rect
            x={Math.min(lowX, highX)}
            y={geometry.padTop}
            width={Math.max(4, Math.abs(highX - lowX))}
            height={geometry.plotHeight}
            fill="color-mix(in srgb, var(--viz-state-active, #3b82f6) 8%, transparent)"
            rx={4}
          />
        )}

        {/* Horizontal Target Line */}
        {showEstimationLines && (
          <g>
            <line
              x1={geometry.padLeft}
              x2={geometry.viewWidth - geometry.padRight}
              y1={targetY}
              y2={targetY}
              stroke="var(--viz-state-compare, #d97706)"
              strokeWidth={1.5}
              strokeDasharray="6 4"
            />
            <text
              x={geometry.viewWidth - geometry.padRight}
              y={Math.max(geometry.padTop + 10, targetY - 5)}
              textAnchor="end"
              fontSize={10}
              fontWeight={600}
              fill="var(--viz-state-compare, #d97706)"
              fontFamily="var(--font-mono)"
            >
              target={state.target}
            </text>
          </g>
        )}

        {/* Piecewise input polyline */}
        {n > 1 && (
          <polyline
            fill="none"
            stroke="var(--border-strong, var(--text-muted))"
            strokeWidth={1.5}
            opacity={0.7}
            points={geometry.points.map((p) => `${p.cx},${p.cy}`).join(" ")}
          />
        )}

        {/* Secant line connecting active boundary points */}
        {hasSecant &&
          lowX !== null &&
          highX !== null &&
          lowY !== null &&
          highY !== null && (
            <line
              data-testid="interp-secant-line"
              x1={lowX}
              y1={lowY}
              x2={highX}
              y2={highY}
              stroke="var(--viz-state-active, #3b82f6)"
              strokeWidth={2.25}
            />
          )}

        {/* Continuous intersection + vertical projection to X axis */}
        {continuousX !== null && (
          <g data-testid="interp-continuous-marker">
            <line
              x1={continuousX}
              x2={continuousX}
              y1={targetY}
              y2={geometry.padTop + geometry.plotHeight}
              stroke="var(--viz-state-compare, #d97706)"
              strokeWidth={1.25}
              strokeDasharray="3 3"
            />
            <circle
              cx={continuousX}
              cy={targetY}
              r={4.5}
              fill="var(--surface)"
              stroke="var(--viz-state-compare, #d97706)"
              strokeWidth={2}
            />
          </g>
        )}

        {/* Floored integer probe projection + point highlight */}
        {posX !== null && posY !== null && (
          <g data-testid="interp-probe-projection">
            <line
              x1={posX}
              x2={posX}
              y1={posY}
              y2={geometry.padTop + geometry.plotHeight}
              stroke="var(--viz-state-pivot, #8b5cf6)"
              strokeWidth={1.8}
            />
            <circle
              cx={posX}
              cy={posY}
              r={6.5}
              fill="none"
              stroke="var(--viz-state-pivot, #8b5cf6)"
              strokeWidth={2}
            />
          </g>
        )}

        {/* Actual array points */}
        {geometry.points.map((pt) => {
          const isEliminated = eliminatedSet.has(pt.index)
          if (isEliminated && !showEliminated) {
            return null
          }
          const isBoundary = pt.index === low || pt.index === high
          const isProbe = pt.index === posIdx
          const isFinalMatch =
            state.result?.found && state.result.index === pt.index
          const isProvisional =
            state.bestMatchIndex === pt.index && !isFinalMatch

          let fill = "var(--text-secondary)"
          let r = 3.5
          if (isEliminated) {
            fill = "var(--text-muted)"
            r = 2.6
          } else if (isFinalMatch) {
            fill = "var(--viz-state-completed, #10b981)"
            r = 5.5
          } else if (isProvisional) {
            fill = "var(--viz-state-writing, #06b6d4)"
            r = 5
          } else if (isProbe) {
            fill = "var(--viz-state-pivot, #8b5cf6)"
            r = 5
          } else if (isBoundary) {
            fill = "var(--viz-state-active, #3b82f6)"
            r = 4.8
          }

          return (
            <g key={`pt-${pt.index}`}>
              <circle
                cx={pt.cx}
                cy={pt.cy}
                r={r}
                fill={fill}
                opacity={isEliminated ? 0.35 : 1}
              />
              {pt.index % labelStep === 0 && (
                <text
                  x={pt.cx}
                  y={geometry.viewHeight - 10}
                  textAnchor="middle"
                  fontSize={10}
                  fill="var(--text-secondary)"
                  fontFamily="var(--font-mono)"
                >
                  {pt.index}
                </text>
              )}
            </g>
          )
        })}

        {/* Axis baseline */}
        <line
          x1={geometry.padLeft}
          x2={geometry.viewWidth - geometry.padRight}
          y1={geometry.padTop + geometry.plotHeight}
          y2={geometry.padTop + geometry.plotHeight}
          stroke="var(--border)"
          strokeWidth={1.2}
        />
        <line
          x1={geometry.padLeft}
          x2={geometry.padLeft}
          y1={geometry.padTop}
          y2={geometry.padTop + geometry.plotHeight}
          stroke="var(--border)"
          strokeWidth={1.2}
        />
      </svg>
      <figcaption className="rabit-interp-graph-caption">
        {textAltSummary}
      </figcaption>
    </figure>
  )
}
