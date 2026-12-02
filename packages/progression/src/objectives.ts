import { toLocalDateKey } from "@rabit/workspace"
import type { ObjectivePeriod } from "./contracts"

export interface ObjectiveTemplate {
  key: string
  period: ObjectivePeriod
  title: string
  description: string
  targetCount: number
  xpReward: number
  href: string
}

export const dailyObjectiveTemplates: readonly ObjectiveTemplate[] = [
  {
    key: "daily_complete_topic",
    period: "daily",
    title: "Complete one eligible topic",
    description: "Finish reading and mark one Knowledge Library topic completed.",
    targetCount: 1,
    xpReward: 40,
    href: "/learning/roadmaps",
  },
  {
    key: "daily_revision_review",
    period: "daily",
    title: "Complete a scheduled revision",
    description: "Submit honest recall feedback on one due spaced revision topic.",
    targetCount: 1,
    xpReward: 40,
    href: "/learning/revision",
  },
  {
    key: "daily_focus_session",
    period: "daily",
    title: "Log a 15-minute focus session",
    description: "Complete an authoritative study session of at least 15 minutes.",
    targetCount: 1,
    xpReward: 40,
    href: "/workspace/study",
  },
] as const

export const weeklyObjectiveTemplates: readonly ObjectiveTemplate[] = [
  {
    key: "weekly_three_topics",
    period: "weekly",
    title: "Complete three learning topics",
    description: "Finish 3 distinct eligible Knowledge Library topics this week.",
    targetCount: 3,
    xpReward: 150,
    href: "/learning/roadmaps",
  },
  {
    key: "weekly_five_revisions",
    period: "weekly",
    title: "Complete five spaced revisions",
    description: "Review 5 scheduled concepts cleanly this week.",
    targetCount: 5,
    xpReward: 150,
    href: "/learning/revision",
  },
] as const

export function getDailyPeriodKey(date: Date, timezone = "UTC"): string {
  return toLocalDateKey(date, timezone)
}

/** ISO week key e.g. 2026-W49 in the user's configured timezone. */
export function getWeeklyPeriodKey(date: Date, timezone = "UTC"): string {
  const localDateStr = toLocalDateKey(date, timezone)
  const [y, m, d] = localDateStr.split("-").map(Number)
  const utc = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, d ?? 1))
  const dayNum = utc.getUTCDay() || 7
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1))
  const weekNo = Math.ceil(
    ((utc.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7,
  )
  return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`
}

export function getPeriodBounds(
  period: ObjectivePeriod,
  referenceNow: Date = new Date(),
  timezone = "UTC",
): { periodKey: string; expiresAt: string } {
  const localKey = toLocalDateKey(referenceNow, timezone)
  const [y, m, d] = localKey.split("-").map(Number)
  if (period === "daily") {
    const end = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, (d ?? 1) + 1, 0, 0, 0))
    return {
      periodKey: localKey,
      expiresAt: end.toISOString(),
    }
  }
  const base = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, d ?? 1))
  const day = base.getUTCDay() || 7
  const sundayEnd = new Date(base.getTime() + (8 - day) * 86_400_000)
  return {
    periodKey: getWeeklyPeriodKey(referenceNow, timezone),
    expiresAt: sundayEnd.toISOString(),
  }
}
