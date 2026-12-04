import { z } from "zod"

export const categoryLabels = {
  overall: "Overall XP",
  documentation: "Documentation",
  algorithms: "Algorithms",
  aptitude: "Aptitude",
  roadmaps: "Roadmaps",
} as const

export const periodLabels = {
  weekly: "Weekly",
  monthly: "Monthly",
  "all-time": "All time",
} as const

export const boardFilters = z.object({
  period: z.enum(["weekly", "monthly", "all-time"]).default("weekly"),
  category: z
    .enum(["overall", "documentation", "algorithms", "aptitude", "roadmaps"])
    .default("overall"),
  q: z.string().trim().max(80).default(""),
  page: z.coerce.number().int().min(1).max(5000).default(1),
  version: z
    .string()
    .regex(/^[a-f0-9]{32}$/)
    .optional(),
})

export type BoardFilters = z.infer<typeof boardFilters>
export type RecurringPeriod = "weekly" | "monthly"

export function parseArchiveId(id: string, now = new Date()) {
  const period = id.startsWith("weekly-")
    ? "weekly"
    : id.startsWith("monthly-")
      ? "monthly"
      : null
  if (!period) return null
  const start = id.slice(period.length + 1)
  if (!z.iso.date().safeParse(start).success) return null
  const startTime = new Date(start)
  const lastCompleteEnd = Date.parse(completedPeriods(period, now)[0]!.end)
  const aligned =
    period === "weekly"
      ? startTime.getUTCDay() === 1
      : startTime.getUTCDate() === 1
  if (
    !aligned ||
    startTime.getTime() >= lastCompleteEnd ||
    startTime.getTime() < lastCompleteEnd - 366 * 86400000
  )
    return null
  return { id, period, start } as const
}

export function completedPeriods(period: RecurringPeriod, now = new Date()) {
  const cursor = new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      period === "weekly" ? now.getUTCDate() : 1,
    ),
  )
  if (period === "weekly")
    cursor.setUTCDate(cursor.getUTCDate() - ((cursor.getUTCDay() + 6) % 7))
  return Array.from({ length: 6 }, () => {
    const end = cursor.toISOString()
    if (period === "weekly") cursor.setUTCDate(cursor.getUTCDate() - 7)
    else cursor.setUTCMonth(cursor.getUTCMonth() - 1)
    const start = cursor.toISOString()
    return { start, end, id: period + "-" + start.slice(0, 10) }
  })
}

const timestamp = z.iso.datetime({ offset: true })
const count = z.int().nonnegative()
const rank = z.int().positive()
const xp = z.string().regex(/^\d{1,19}$/)
const entry = z.object({
  id: z.uuid(),
  name: z.string(),
  username: z.string().nullable(),
  level: rank.nullable(),
  rankKey: z.string().nullable(),
  rank,
  xp,
  change: z.int().nullable(),
  isViewer: z.boolean(),
})

export const snapshotSchema = z.object({
  start: timestamp.nullable(),
  end: timestamp.nullable(),
  asOf: timestamp,
  version: z.string().regex(/^[a-f0-9]{32}$/),
  page: rank.max(5000),
  matched: count,
  total: count,
  joined: z.boolean(),
  rows: z.array(entry).max(20),
  podium: z.array(entry).max(3),
  me: entry.nullable(),
  myPage: rank.nullable(),
  nearby: z.array(entry).max(5),
  nextXp: xp.nullable(),
  previousRank: rank.nullable(),
})

export const historySchema = z
  .array(z.object({ start: timestamp, rank, xp }))
  .max(6)

export type BoardEntry = z.infer<typeof entry>
export type BoardSnapshot = z.infer<typeof snapshotSchema>
export type BoardHistoryEntry = z.infer<typeof historySchema>[number]
