import type { ConfirmedRewardEvent, RewardAnimationKind } from "@rabit/progression"

const KIND_PRIORITY: Record<RewardAnimationKind, number> = {
  rank_up: 700,
  level_up: 600,
  roadmap_completed: 500,
  achievement_unlocked: 400,
  milestone_completed: 300,
  quest_completed: 250,
  streak_milestone: 200,
  xp_gained: 100,
}

export interface AggregatedRewardPresentation {
  primaryCelebration: ConfirmedRewardEvent | null
  toastRewards: ConfirmedRewardEvent[]
  totalXpAwarded: number
  latestTotalXp: number
  latestLevel: number
  latestRankKey: string
  seenIds: string[]
}

/**
 * Pure priority & deduplication selector for simultaneous reward events.
 * Prevents stacked dialogs while preserving total confirmed XP & primary celebration.
 */
export function aggregateRewardQueue(
  events: readonly ConfirmedRewardEvent[],
  alreadyPresentedIds: ReadonlySet<string>,
): AggregatedRewardPresentation | null {
  const fresh = events.filter((e) => !alreadyPresentedIds.has(e.transactionId))
  if (fresh.length === 0) return null

  const sorted = [...fresh].sort(
    (a, b) => (KIND_PRIORITY[b.kind] ?? 0) - (KIND_PRIORITY[a.kind] ?? 0),
  )

  const highest = sorted[0]!
  const isMajorOverlay =
    highest.kind === "rank_up" || highest.kind === "level_up"

  const primaryCelebration = isMajorOverlay ? highest : null
  const toastRewards = fresh.filter(
    (e) =>
      e.transactionId !== primaryCelebration?.transactionId &&
      (e.kind === "achievement_unlocked" ||
        e.kind === "roadmap_completed" ||
        e.kind === "milestone_completed" ||
        e.kind === "quest_completed" ||
        e.kind === "streak_milestone"),
  )

  const latestByTime = [...fresh].sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt),
  )[fresh.length - 1]!

  return {
    primaryCelebration,
    toastRewards: toastRewards.slice(0, 3),
    totalXpAwarded: fresh.reduce((sum, e) => sum + Math.max(0, e.xpAwarded), 0),
    latestTotalXp: latestByTime.newTotalXp,
    latestLevel: latestByTime.newLevel,
    latestRankKey: latestByTime.newRankKey,
    seenIds: fresh.map((e) => e.transactionId),
  }
}
