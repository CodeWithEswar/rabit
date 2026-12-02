import { toLocalDateKey } from "@rabit/workspace"
import type { XpTransactionRecord } from "./contracts"

export type AnalyticsRange = "7d" | "30d" | "90d" | "all"

export interface XpHistoryPoint {
  dateKey: string
  earnedXp: number
  adjustmentXp: number
  netXp: number
  cumulativeXp: number
  txCount: number
}

export interface XpCategoryBreakdown {
  ruleKey: string
  label: string
  totalXp: number
  count: number
  isAdjustment: boolean
}

const RULE_LABELS: Record<string, string> = {
  "topic.first_completion": "Topic completions",
  "roadmap.milestone_completed": "Roadmap milestones",
  "roadmap.completed": "Roadmap completions",
  "revision.completed": "Spaced revisions",
  "study_session.milestone": "Focus sessions",
  "objective.daily_completed": "Daily objectives",
  "objective.weekly_completed": "Weekly objectives",
  "streak.milestone_reached": "Streak milestones",
  "admin.adjustment": "Administrative adjustments",
}

export function resolveRuleLabel(ruleKey: string): string {
  if (ruleKey.startsWith("achievement.")) return "Achievement unlocks"
  return RULE_LABELS[ruleKey] ?? ruleKey
}

/**
 * Pure ledger-derived XP time series aggregated by day in the user's timezone.
 * Never fabricates historical days with missing transactions when range is `all`.
 */
export function buildXpHistorySeries(options: {
  transactions: readonly XpTransactionRecord[]
  range: AnalyticsRange
  timezone?: string | null
  referenceNow?: Date
}): XpHistoryPoint[] {
  const tz = options.timezone?.trim() || "UTC"
  const now = options.referenceNow ?? new Date()
  const sorted = [...options.transactions].sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt),
  )

  const byDay = new Map<
    string,
    { earnedXp: number; adjustmentXp: number; netXp: number; txCount: number }
  >()
  for (const tx of sorted) {
    const key = toLocalDateKey(new Date(tx.createdAt), tz)
    const cur = byDay.get(key) ?? {
      earnedXp: 0,
      adjustmentXp: 0,
      netXp: 0,
      txCount: 0,
    }
    const isAdj =
      tx.sourceType === "admin_adjustment" || tx.amount < 0
    if (isAdj) {
      cur.adjustmentXp += tx.amount
    } else {
      cur.earnedXp += tx.amount
    }
    cur.netXp += tx.amount
    cur.txCount += 1
    byDay.set(key, cur)
  }

  if (options.range === "all") {
    let running = 0
    return Array.from(byDay.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([dateKey, agg]) => {
        running = Math.max(0, running + agg.netXp)
        return {
          dateKey,
          earnedXp: agg.earnedXp,
          adjustmentXp: agg.adjustmentXp,
          netXp: agg.netXp,
          cumulativeXp: running,
          txCount: agg.txCount,
        }
      })
  }

  const days = options.range === "7d" ? 7 : options.range === "30d" ? 30 : 90
  const todayKey = toLocalDateKey(now, tz)
  const [y, m, d] = todayKey.split("-").map(Number)
  const todayUtc = Date.UTC(y ?? 2026, (m ?? 1) - 1, d ?? 1)
  const windowKeys: string[] = []
  for (let i = days - 1; i >= 0; i -= 1) {
    windowKeys.push(new Date(todayUtc - i * 86_400_000).toISOString().slice(0, 10))
  }
  const startKey = windowKeys[0]!

  // Carry baseline XP earned strictly prior to window start
  let running = 0
  for (const [dateKey, agg] of Array.from(byDay.entries()).sort(([a], [b]) =>
    a.localeCompare(b),
  )) {
    if (dateKey < startKey) {
      running = Math.max(0, running + agg.netXp)
    }
  }

  return windowKeys.map((dateKey) => {
    const agg = byDay.get(dateKey) ?? {
      earnedXp: 0,
      adjustmentXp: 0,
      netXp: 0,
      txCount: 0,
    }
    running = Math.max(0, running + agg.netXp)
    return {
      dateKey,
      earnedXp: agg.earnedXp,
      adjustmentXp: agg.adjustmentXp,
      netXp: agg.netXp,
      cumulativeXp: running,
      txCount: agg.txCount,
    }
  })
}

export function aggregateXpByCategory(
  transactions: readonly XpTransactionRecord[],
): XpCategoryBreakdown[] {
  const buckets = new Map<
    string,
    { label: string; totalXp: number; count: number; isAdjustment: boolean }
  >()

  for (const tx of transactions) {
    const isAdjustment = tx.sourceType === "admin_adjustment" || tx.amount < 0
    const bucketKey = tx.rewardRuleKey.startsWith("achievement.")
      ? "achievement"
      : tx.rewardRuleKey
    const cur = buckets.get(bucketKey) ?? {
      label: resolveRuleLabel(tx.rewardRuleKey),
      totalXp: 0,
      count: 0,
      isAdjustment,
    }
    cur.totalXp += tx.amount
    cur.count += 1
    buckets.set(bucketKey, cur)
  }

  return Array.from(buckets.entries())
    .map(([ruleKey, val]) => ({ ruleKey, ...val }))
    .sort((a, b) => Math.abs(b.totalXp) - Math.abs(a.totalXp))
}
