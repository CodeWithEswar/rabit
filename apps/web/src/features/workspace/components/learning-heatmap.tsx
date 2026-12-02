"use client"

import { Button, Tooltip } from "@rabit/ui"
import type { HeatmapCell, HeatmapRange, LearningHeatmapResult } from "@rabit/workspace"
import { useMemo, type CSSProperties } from "react"

const RANGE_OPTIONS: readonly { id: HeatmapRange; label: string }[] = [
  { id: "12w", label: "Last 12 weeks" },
  { id: "6m", label: "Last 6 months" },
  { id: "12m", label: "Last 12 months" },
]

const WEEKDAY_LETTERS = [
  { letter: "S", full: "Sunday" },
  { letter: "M", full: "Monday" },
  { letter: "T", full: "Tuesday" },
  { letter: "W", full: "Wednesday" },
  { letter: "T", full: "Thursday" },
  { letter: "F", full: "Friday" },
  { letter: "S", full: "Saturday" },
] as const

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const

function parseUtcIso(dateStr: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr)
  if (!match) return null
  return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
}

export function LearningHeatmap({
  heatmap,
  onChangeRange,
  loading = false,
}: {
  heatmap: LearningHeatmapResult
  onChangeRange?: (range: HeatmapRange) => void
  loading?: boolean
}) {
  const { weeks, monthLabels } = useMemo(() => {
    const days = heatmap.days
    if (days.length === 0) {
      return { weeks: [] as (HeatmapCell | null)[][], monthLabels: [] as string[] }
    }
    const firstDate = parseUtcIso(days[0]!.date)
    const leadingNulls = firstDate ? firstDate.getUTCDay() : 0
    const padded: (HeatmapCell | null)[] = [
      ...Array.from({ length: leadingNulls }, () => null),
      ...days,
    ]
    const weekCols: (HeatmapCell | null)[][] = []
    for (let i = 0; i < padded.length; i += 7) {
      const slice = padded.slice(i, i + 7)
      while (slice.length < 7) slice.push(null)
      weekCols.push(slice)
    }

    let lastMonth = -1
    const months = weekCols.map((col, idx) => {
      const firstReal = col.find((c): c is HeatmapCell => c !== null)
      if (!firstReal) return ""
      const monthIdx = Number(firstReal.date.slice(5, 7)) - 1
      if (monthIdx !== lastMonth) {
        lastMonth = monthIdx
        if (idx === 0 && weekCols.length > 1) {
          const secondColReal = weekCols[1]?.find((c): c is HeatmapCell => c !== null)
          if (secondColReal && Number(secondColReal.date.slice(5, 7)) - 1 !== monthIdx) {
            return ""
          }
        }
        return SHORT_MONTHS[monthIdx] ?? ""
      }
      return ""
    })

    return { weeks: weekCols, monthLabels: months }
  }, [heatmap.days])

  const canvasMaxWidth =
    heatmap.range === "12w"
      ? `${Math.max(1, weeks.length) * 26 + 26}px`
      : heatmap.range === "6m"
        ? `${Math.max(1, weeks.length) * 23 + 26}px`
        : "100%"

  const canvasVars = {
    "--hm-cols": Math.max(1, weeks.length),
    "--hm-max-w": canvasMaxWidth,
  } as CSSProperties

  return (
    <div className="rabit-ws-bevel">
      <div className="rabit-ws-bevel-inner">
        <div className="rabit-ws-section-head">
          <div>
            <h2 className="rabit-ws-section-title">Learning activity</h2>
            <p className="rabit-ws-subtitle">
              {heatmap.totalStudyMinutes}m recorded study · {heatmap.activeDays}{" "}
              active day{heatmap.activeDays === 1 ? "" : "s"} ({heatmap.timezone})
            </p>
          </div>
          {onChangeRange && (
            <div
              className="rabit-ws-heatmap-range-group"
              role="group"
              aria-label="Activity range"
            >
              {RANGE_OPTIONS.map((opt) => (
                <Button
                  key={opt.id}
                  size="sm"
                  variant={heatmap.range === opt.id ? "primary" : "outline"}
                  aria-pressed={heatmap.range === opt.id}
                  disabled={loading}
                  onClick={() => onChangeRange(opt.id)}
                >
                  {opt.label}
                </Button>
              ))}
            </div>
          )}
        </div>

        <div
          className="rabit-ws-heatmap-scroll"
          role="region"
          aria-label={`Learning activity heatmap (${heatmap.range}): ${heatmap.metricDefinition}`}
        >
          <div className="rabit-ws-heatmap-canvas" style={canvasVars}>
            <span aria-hidden="true" />
            <div className="rabit-ws-heatmap-months" aria-hidden="true">
              {monthLabels.map((label, idx) => (
                <span key={idx} className="rabit-ws-heatmap-month-label">
                  {label}
                </span>
              ))}
            </div>

            <div className="rabit-ws-heatmap-days-axis" aria-hidden="true">
              {WEEKDAY_LETTERS.map((d, idx) => (
                <span
                  key={idx}
                  className="rabit-ws-heatmap-day-letter"
                  title={d.full}
                >
                  {d.letter}
                </span>
              ))}
            </div>

            <div className="rabit-ws-heatmap-weeks">
              {weeks.map((week, wIdx) => (
                <div key={wIdx} className="rabit-ws-heatmap-week-col">
                  {week.map((day, dIdx) => {
                    if (!day) {
                      return (
                        <span
                          key={`pad-${wIdx}-${dIdx}`}
                          className="rabit-ws-heatmap-spacer"
                          aria-hidden="true"
                        />
                      )
                    }
                    const summary = `${day.date}: ${day.studyMinutes} study min, ${day.eventCount} learning event${day.eventCount === 1 ? "" : "s"}`
                    return (
                      <Tooltip key={day.date} label={day.date} description={summary}>
                        <button
                          type="button"
                          className="rabit-ws-heatmap-cell"
                          data-level={day.intensity}
                          aria-label={summary}
                        />
                      </Tooltip>
                    )
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="rabit-ws-heatmap-footer">
          <small style={{ opacity: 0.65 }}>{heatmap.metricDefinition}</small>
          <div className="rabit-ws-pill-row" aria-hidden="true">
            <small style={{ opacity: 0.65 }}>Less</small>
            {[0, 1, 2, 3, 4].map((lvl) => (
              <span
                key={lvl}
                className="rabit-ws-heatmap-legend-cell"
                data-level={lvl}
              />
            ))}
            <small style={{ opacity: 0.65 }}>More</small>
          </div>
        </div>
      </div>
    </div>
  )
}
