export type HeatmapRange = "12w" | "6m" | "12m"

export interface DailyLearningActivityInput {
  occurredAt: string
  studyMinutes: number
  eventCount: number
}

export interface HeatmapCell {
  date: string
  studyMinutes: number
  eventCount: number
  intensity: 0 | 1 | 2 | 3 | 4
}

export interface LearningHeatmapResult {
  range: HeatmapRange
  timezone: string
  metricDefinition: string
  days: HeatmapCell[]
  totalStudyMinutes: number
  totalEvents: number
  activeDays: number
}

const rangeDayCounts: Readonly<Record<HeatmapRange, number>> = {
  "12w": 84,
  "6m": 182,
  "12m": 364,
}

export function toLocalDateKey(
  timestamp: string | Date,
  timezone = "UTC",
): string {
  const d = typeof timestamp === "string" ? new Date(timestamp) : timestamp
  if (Number.isNaN(d.getTime())) return "1970-01-01"
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone || "UTC",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(d)
    const year = parts.find((p) => p.type === "year")?.value ?? "1970"
    const month = parts.find((p) => p.type === "month")?.value ?? "01"
    const day = parts.find((p) => p.type === "day")?.value ?? "01"
    return `${year}-${month}-${day}`
  } catch {
    return d.toISOString().slice(0, 10)
  }
}

export function buildLearningHeatmap(options: {
  range: HeatmapRange
  timezone?: string | null
  activities: readonly DailyLearningActivityInput[]
  referenceNow?: Date
}): LearningHeatmapResult {
  const timezone = options.timezone?.trim() || "UTC"
  const totalDays = rangeDayCounts[options.range]
  const ref = options.referenceNow ?? new Date()
  const buckets = new Map<string, { studyMinutes: number; eventCount: number }>()

  for (const entry of options.activities) {
    const key = toLocalDateKey(entry.occurredAt, timezone)
    const existing = buckets.get(key) ?? { studyMinutes: 0, eventCount: 0 }
    existing.studyMinutes += Math.max(0, Math.round(entry.studyMinutes))
    existing.eventCount += Math.max(0, Math.round(entry.eventCount))
    buckets.set(key, existing)
  }

  const todayKey = toLocalDateKey(ref, timezone)
  const [y, m, d] = todayKey.split("-").map(Number)
  const anchorUtc = Date.UTC(y || 1970, (m || 1) - 1, d || 1)

  const days: HeatmapCell[] = []
  let totalStudyMinutes = 0
  let totalEvents = 0
  let activeDays = 0

  for (let offset = totalDays - 1; offset >= 0; offset--) {
    const cellDate = new Date(anchorUtc - offset * 86_400_000)
      .toISOString()
      .slice(0, 10)
    const data = buckets.get(cellDate) ?? { studyMinutes: 0, eventCount: 0 }
    totalStudyMinutes += data.studyMinutes
    totalEvents += data.eventCount
    if (data.studyMinutes > 0 || data.eventCount > 0) activeDays += 1

    let intensity: 0 | 1 | 2 | 3 | 4 = 0
    if (data.studyMinutes >= 60 || data.eventCount >= 6) intensity = 4
    else if (data.studyMinutes >= 30 || data.eventCount >= 4) intensity = 3
    else if (data.studyMinutes >= 15 || data.eventCount >= 2) intensity = 2
    else if (data.studyMinutes > 0 || data.eventCount > 0) intensity = 1

    days.push({
      date: cellDate,
      studyMinutes: data.studyMinutes,
      eventCount: data.eventCount,
      intensity,
    })
  }

  return {
    range: options.range,
    timezone,
    metricDefinition:
      "Completed study minutes and recorded workspace learning events per day",
    days,
    totalStudyMinutes,
    totalEvents,
    activeDays,
  }
}
