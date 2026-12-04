import "server-only"

import type { Database, Json } from "@rabit/database"
import {
  achievementDefinitions,
  aggregateXpByCategory,
  buildSkillGapAndRecommendations,
  buildXpHistorySeries,
  calculateLearningStreak,
  computeLevelFromXp,
  computeSkillProgress,
  curatedRoadmaps,
  dailyObjectiveTemplates,
  evaluateAchievements,
  evaluateRoadmapProgress,
  findRankByKey,
  getPeriodBounds,
  resolveNextRank,
  resolveRankForLevel,
  STREAK_MILESTONE_THRESHOLDS,
  streakMilestoneRewards,
  weeklyObjectiveTemplates,
  type AchievementProgressSnapshot,
  type AnalyticsRange,
  type ConfirmedRewardEvent,
  type ObjectiveRecord,
  type PublicProgressionProfile,
  type RevisionItemRecord,
  type RevisionReviewRecord,
  type RewardAnimationKind,
  type UserProgressionRecord,
  type XpTransactionRecord,
} from "@rabit/progression"
import { toLocalDateKey, type LearningProgressState } from "@rabit/workspace"
import { recordSecurityEvent } from "@/features/identity/identity.server"
import {
  getEligibleArticlesCatalog,
  resolveArticleMetaMap,
} from "@/features/workspace/services/workspace.server"
import {
  createSupabaseAdminClient,
  hasSupabaseAdminConfig,
} from "@/lib/supabase/admin"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import type {
  EnrichedAchievementItem,
  EnrichedRoadmapCard,
  LearningDashboardPayload,
  RevisionItemWithMeta,
} from "../types"

type Tables = Database["public"]["Tables"]

const ALGORITHM_KEYS = new Set([
  "cs.algorithms.complexity.asymptotic-notation",
  "cs.algorithms.searching.index",
  "cs.algorithms.searching.fundamentals",
  "cs.algorithms.searching.complexity-analysis",
  "cs.algorithms.searching.linear-search",
  "cs.algorithms.searching.binary-search",
  "cs.algorithms.searching.jump-search",
  "cs.algorithms.searching.interpolation-search",
  "cs.algorithms.searching.exponential-search",
  "cs.algorithms.searching.fibonacci-search",
  "cs.algorithms.searching.ternary-search",
  "cs.algorithms.searching.hash-based-search",
  "cs.algorithms.arrays.index",
  "cs.algorithms.arrays.fundamentals",
  "cs.algorithms.arrays.array-traversal",
  "cs.algorithms.arrays.array-insertion",
  "cs.algorithms.arrays.array-deletion",
  "cs.algorithms.arrays.array-reversal",
  "cs.algorithms.arrays.array-rotation",
  "cs.algorithms.arrays.prefix-sum",
  "cs.algorithms.arrays.suffix-sum",
  "cs.algorithms.arrays.difference-array",
  "cs.algorithms.arrays.two-pointers",
  "cs.algorithms.arrays.sliding-window",
  "cs.algorithms.arrays.kadane",
  "cs.algorithms.arrays.dutch-national-flag",
  "cs.algorithms.arrays.mathematical-foundations",
  "cs.algorithms.arrays.complexity",
  "cs.algorithms.arrays.comparison",
  "cs.algorithms.arrays.choosing",
  "cs.algorithms.arrays.interview-preparation",
  "cs.algorithms.arrays.practice",
  "cs.algorithms.searching.comparison-guide",
  "cs.algorithms.searching.choosing-an-algorithm",
  "cs.algorithms.searching.interview-questions",
  "cs.algorithms.searching.practice",
  "cs.algorithms.sorting.fundamentals",
])

const DATA_STRUCTURE_KEYS = new Set([
  "cs.data-structures.arrays.introduction",
  "cs.data-structures.stacks.introduction",
  "cs.data-structures.trees.introduction",
  "cs.data-structures.graphs.introduction",
])

function mapProgressionRow(
  row: Tables["user_progression"]["Row"],
): UserProgressionRecord {
  const motion =
    row.motion_preference === "reduced" || row.motion_preference === "minimal"
      ? row.motion_preference
      : "full"
  return {
    userId: row.user_id,
    totalXp: row.total_xp,
    currentLevel: row.current_level,
    currentRankKey: row.current_rank_key,
    progressionVersion: row.progression_version,
    revision: row.revision,
    motionPreference: motion,
    publicProfileEnabled: row.public_profile_enabled,
    publicShowLevel: row.public_show_level,
    publicShowRank: row.public_show_rank,
    publicShowStreaks: row.public_show_streaks,
    publicShowRoadmaps: row.public_show_roadmaps,
    updatedAt: row.updated_at,
  }
}

function mapTransactionRow(
  row: Tables["xp_transactions"]["Row"],
): XpTransactionRecord {
  return {
    id: row.id,
    userId: row.user_id,
    sourceEventId: row.source_event_id,
    rewardRuleKey: row.reward_rule_key,
    rewardRuleVersion: row.reward_rule_version,
    sourceType: row.source_type,
    sourceResourceId: row.source_resource_id,
    amount: row.amount,
    idempotencyKey: row.idempotency_key,
    reason: row.reason,
    metadata:
      row.metadata &&
      typeof row.metadata === "object" &&
      !Array.isArray(row.metadata)
        ? (row.metadata as Record<string, unknown>)
        : {},
    createdAt: row.created_at,
  }
}

function mapObjectiveRow(
  row: Tables["user_objectives"]["Row"],
): ObjectiveRecord {
  return {
    id: row.id,
    userId: row.user_id,
    objectiveKey: row.objective_key,
    period: row.period === "weekly" ? "weekly" : "daily",
    periodKey: row.period_key,
    title: row.title,
    description: row.description,
    targetCount: row.target_count,
    currentCount: row.current_count,
    xpReward: row.xp_reward,
    status: row.status as ObjectiveRecord["status"],
    href: row.href,
    expiresAt: row.expires_at,
    completedAt: row.completed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function mapRevisionItemRow(
  row: Tables["revision_items"]["Row"],
): RevisionItemRecord {
  return {
    id: row.id,
    userId: row.user_id,
    articleKey: row.article_key,
    subjectKey: row.subject_key,
    intervalDays: row.interval_days,
    easeStep: row.ease_step,
    repetitions: row.repetitions,
    lastRating: row.last_rating as RevisionItemRecord["lastRating"],
    dueAt: row.due_at,
    lastReviewedAt: row.last_reviewed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function mapRewardNotificationRow(
  row: Tables["reward_notifications"]["Row"],
): ConfirmedRewardEvent {
  const payload =
    row.payload &&
    typeof row.payload === "object" &&
    !Array.isArray(row.payload)
      ? (row.payload as Record<string, unknown>)
      : {}
  return {
    transactionId: row.id,
    kind:
      (payload.kind as RewardAnimationKind) ??
      (row.event_type as RewardAnimationKind),
    xpAwarded: Number(payload.xpAwarded ?? 0),
    previousTotalXp: Number(payload.previousTotalXp ?? 0),
    newTotalXp: Number(payload.newTotalXp ?? 0),
    previousLevel: Number(payload.previousLevel ?? 1),
    newLevel: Number(payload.newLevel ?? 1),
    previousRankKey: String(payload.previousRankKey ?? "curious_learner"),
    newRankKey: String(payload.newRankKey ?? "curious_learner"),
    title: String(payload.title ?? "Reward earned"),
    subtitle: String(payload.subtitle ?? ""),
    badgeKey:
      typeof payload.badgeKey === "string" ? payload.badgeKey : undefined,
    rarity:
      typeof payload.rarity === "string"
        ? (payload.rarity as ConfirmedRewardEvent["rarity"])
        : undefined,
    createdAt: row.delivered_at,
  }
}

async function grantXpReward(params: {
  userId: string
  ruleKey: string
  sourceType: string
  sourceResourceId: string | null
  amount: number
  idempotencyKey: string
  reason: string
  metadata?: Record<string, Json | undefined>
  notifKind: RewardAnimationKind
  notifTitle: string
  notifSubtitle: string
  badgeKey?: string | null
  rarity?: string | null
}): Promise<string | null> {
  if (!hasSupabaseAdminConfig()) return null
  const admin = createSupabaseAdminClient()

  const { data, error } = await admin.rpc("service_record_xp_reward", {
    p_user_id: params.userId,
    p_rule_key: params.ruleKey,
    p_source_type: params.sourceType,
    p_source_resource_id: params.sourceResourceId ?? "",
    p_amount: params.amount,
    p_idempotency_key: params.idempotencyKey,
    p_reason: params.reason,
    p_metadata: (params.metadata ?? {}) as Json,
    p_notif_kind: params.notifKind,
    p_notif_title: params.notifTitle,
    p_notif_subtitle: params.notifSubtitle,
    p_badge_key: params.badgeKey ?? undefined,
    p_rarity: params.rarity ?? undefined,
  })

  if (error || !data || data.length === 0) return null
  const row = data[0]!
  if (!row.applied || !row.transaction_id) return null

  await recordSecurityEvent({
    userId: params.userId,
    eventType: "xp.earned",
    outcome: "success",
    metadata: {
      ruleKey: params.ruleKey,
      xpAwarded: params.amount,
      newLevel: row.new_level,
      newTotalXp: row.new_total_xp,
    },
  })

  if (row.new_level > row.previous_level) {
    await recordSecurityEvent({
      userId: params.userId,
      eventType: "level.advanced",
      outcome: "success",
      metadata: {
        previousLevel: row.previous_level,
        newLevel: row.new_level,
      },
    })
  }
  if (row.new_rank_key !== row.previous_rank_key) {
    await recordSecurityEvent({
      userId: params.userId,
      eventType: "rank.advanced",
      outcome: "success",
      metadata: {
        previousRankKey: row.previous_rank_key,
        newRankKey: row.new_rank_key,
      },
    })
  }

  return row.transaction_id
}

export async function ensureActiveObjectivesForUser(
  userId: string,
  timezone: string,
): Promise<void> {
  if (!hasSupabaseAdminConfig()) return
  const admin = createSupabaseAdminClient()
  const now = new Date()
  const dailyBounds = getPeriodBounds("daily", now, timezone)
  const weeklyBounds = getPeriodBounds("weekly", now, timezone)

  // Expire any stale objectives that passed their window
  await admin
    .from("user_objectives")
    .update({ status: "expired" })
    .eq("user_id", userId)
    .in("status", ["available", "in_progress"])
    .lt("expires_at", now.toISOString())

  const { data: existing } = await admin
    .from("user_objectives")
    .select("objective_key, period_key")
    .eq("user_id", userId)
    .in("period_key", [dailyBounds.periodKey, weeklyBounds.periodKey])

  const existingKeys = new Set(
    (existing ?? []).map((r) => `${r.objective_key}:${r.period_key}`),
  )

  const toInsert = [
    ...dailyObjectiveTemplates.map((t) => ({
      user_id: userId,
      objective_key: t.key,
      period: t.period,
      period_key: dailyBounds.periodKey,
      title: t.title,
      description: t.description,
      target_count: t.targetCount,
      current_count: 0,
      xp_reward: t.xpReward,
      status: "available" as const,
      href: t.href,
      expires_at: dailyBounds.expiresAt,
    })),
    ...weeklyObjectiveTemplates.map((t) => ({
      user_id: userId,
      objective_key: t.key,
      period: t.period,
      period_key: weeklyBounds.periodKey,
      title: t.title,
      description: t.description,
      target_count: t.targetCount,
      current_count: 0,
      xp_reward: t.xpReward,
      status: "available" as const,
      href: t.href,
      expires_at: weeklyBounds.expiresAt,
    })),
  ].filter((row) => !existingKeys.has(`${row.objective_key}:${row.period_key}`))

  if (toInsert.length > 0) {
    await admin.from("user_objectives").upsert(toInsert, {
      onConflict: "user_id,objective_key,period_key",
      ignoreDuplicates: true,
    })
  }
}

async function advanceMatchingObjectives(
  userId: string,
  activityKind: "topic" | "revision" | "study_session",
  timezone: string,
  txIds: string[],
): Promise<void> {
  if (!hasSupabaseAdminConfig()) return
  const admin = createSupabaseAdminClient()
  await ensureActiveObjectivesForUser(userId, timezone)

  const dailyKey = getPeriodBounds("daily", new Date(), timezone).periodKey
  const weeklyKey = getPeriodBounds("weekly", new Date(), timezone).periodKey
  const targetKeys =
    activityKind === "topic"
      ? ["daily_complete_topic", "weekly_three_topics"]
      : activityKind === "revision"
        ? ["daily_revision_review", "weekly_five_revisions"]
        : ["daily_focus_session"]

  const { data: rows } = await admin
    .from("user_objectives")
    .select("*")
    .eq("user_id", userId)
    .in("objective_key", targetKeys)
    .in("period_key", [dailyKey, weeklyKey])
    .in("status", ["available", "in_progress"])

  for (const row of rows ?? []) {
    const nextCount = Math.min(row.target_count, row.current_count + 1)
    const completed = nextCount >= row.target_count
    const { data: updated } = await admin
      .from("user_objectives")
      .update({
        current_count: nextCount,
        status: completed ? "completed" : "in_progress",
        completed_at: completed ? new Date().toISOString() : null,
      })
      .eq("id", row.id)
      .eq("user_id", userId)
      .in("status", ["available", "in_progress"])
      .select("id")
      .maybeSingle()

    if (updated && completed) {
      const ruleKey =
        row.period === "weekly"
          ? "objective.weekly_completed"
          : "objective.daily_completed"
      const txId = await grantXpReward({
        userId,
        ruleKey,
        sourceType: "objective.completed",
        sourceResourceId: row.id,
        amount: row.xp_reward,
        idempotencyKey: `obj:${row.period}:${row.objective_key}:${row.period_key}:v1`,
        reason: `Completed objective: ${row.title}`,
        metadata: {
          objectiveKey: row.objective_key,
          periodKey: row.period_key,
        },
        notifKind: "quest_completed",
        notifTitle: "Objective completed",
        notifSubtitle: row.title,
      })
      if (txId) txIds.push(txId)
      await recordSecurityEvent({
        userId,
        eventType: "objective.completed",
        outcome: "success",
        metadata: {
          objectiveKey: row.objective_key,
          periodKey: row.period_key,
        },
      })
    }
  }
}

async function syncQualifyingLearningDay(
  userId: string,
  qualifyingEventType: string,
  sourceResourceId: string | null,
  timezone: string,
  txIds: string[],
): Promise<number> {
  if (!hasSupabaseAdminConfig()) return 0
  const admin = createSupabaseAdminClient()
  const now = new Date()
  const localDate = toLocalDateKey(now, timezone)

  await admin.from("learning_activity_days").upsert(
    {
      user_id: userId,
      activity_date: localDate,
      timezone,
      qualifying_event_type: qualifyingEventType,
      source_resource_id: sourceResourceId,
    },
    { onConflict: "user_id,activity_date", ignoreDuplicates: true },
  )

  const [daysRes, streakRes] = await Promise.all([
    admin
      .from("learning_activity_days")
      .select("activity_date")
      .eq("user_id", userId)
      .order("activity_date", { ascending: false })
      .limit(800),
    admin
      .from("user_streaks")
      .select("rest_days")
      .eq("user_id", userId)
      .maybeSingle(),
  ])

  const qualifyingKeys = (daysRes.data ?? []).map((r) => r.activity_date)
  const restDays = streakRes.data?.rest_days ?? []
  const calc = calculateLearningStreak({
    qualifyingDateKeys: qualifyingKeys,
    timezone,
    restDays,
    referenceNow: now,
  })

  await admin.from("user_streaks").upsert(
    {
      user_id: userId,
      current_streak: calc.currentStreak,
      longest_streak: calc.longestStreak,
      last_qualifying_date: calc.lastQualifyingDate,
      total_active_days: calc.totalActiveDays,
      rest_days: restDays,
    },
    { onConflict: "user_id" },
  )

  for (const threshold of STREAK_MILESTONE_THRESHOLDS) {
    if (calc.currentStreak >= threshold) {
      const reward = streakMilestoneRewards[threshold] ?? 75
      const txId = await grantXpReward({
        userId,
        ruleKey: "streak.milestone_reached",
        sourceType: "streak.milestone_reached",
        sourceResourceId: String(threshold),
        amount: reward,
        idempotencyKey: `streak:${threshold}:v1`,
        reason: `${threshold}-day qualifying learning streak`,
        metadata: { thresholdDays: threshold },
        notifKind: "streak_milestone",
        notifTitle: `${threshold}-day study streak`,
        notifSubtitle: "Consistent qualifying learning days",
      })
      if (txId) {
        txIds.push(txId)
        await recordSecurityEvent({
          userId,
          eventType: "streak.milestone_reached",
          outcome: "success",
          metadata: { thresholdDays: threshold, xpAwarded: reward },
        })
      }
    }
  }

  return calc.longestStreak
}

async function syncMilestonesAndRoadmaps(
  userId: string,
  progressByArticle: ReadonlyMap<string, LearningProgressState>,
  txIds: string[],
): Promise<number> {
  if (!hasSupabaseAdminConfig()) return 0
  const admin = createSupabaseAdminClient()

  const { data: enrollments } = await admin
    .from("user_roadmap_enrollments")
    .select("*")
    .eq("user_id", userId)

  let completedRoadmapsCount = 0

  for (const roadmap of curatedRoadmaps) {
    const evalRes = evaluateRoadmapProgress(roadmap, progressByArticle)
    if (evalRes.isCompleted) {
      completedRoadmapsCount += 1
    }

    const enrollment = (enrollments ?? []).find(
      (e) => e.roadmap_id === roadmap.id,
    )
    if (
      !enrollment ||
      (enrollment.status !== "active" && enrollment.status !== "completed")
    ) {
      continue
    }

    for (const mKey of evalRes.completedMilestoneKeys) {
      const milestone = roadmap.milestones.find((m) => m.key === mKey)
      if (!milestone) continue
      const { data: insertedMilestone } = await admin
        .from("user_milestone_completions")
        .upsert(
          {
            user_id: userId,
            roadmap_id: roadmap.id,
            milestone_key: milestone.key,
          },
          {
            onConflict: "user_id,roadmap_id,milestone_key",
            ignoreDuplicates: true,
          },
        )
        .select("id")
        .maybeSingle()

      if (insertedMilestone) {
        const txId = await grantXpReward({
          userId,
          ruleKey: "roadmap.milestone_completed",
          sourceType: "roadmap.milestone_completed",
          sourceResourceId: `${roadmap.id}:${milestone.key}`,
          amount: milestone.xpReward,
          idempotencyKey: `milestone:${roadmap.id}:${milestone.key}:v1`,
          reason: `Milestone completed: ${milestone.title}`,
          metadata: { roadmapId: roadmap.id, milestoneKey: milestone.key },
          notifKind: "milestone_completed",
          notifTitle: "Milestone completed",
          notifSubtitle: milestone.title,
        })
        if (txId) txIds.push(txId)
        await recordSecurityEvent({
          userId,
          eventType: "roadmap.milestone_completed",
          outcome: "success",
          metadata: { roadmapId: roadmap.id, milestoneKey: milestone.key },
        })
      }
    }

    if (evalRes.isCompleted) {
      if (enrollment.status !== "completed") {
        await admin
          .from("user_roadmap_enrollments")
          .update({
            status: "completed",
            completed_at: new Date().toISOString(),
          })
          .eq("user_id", userId)
          .eq("roadmap_id", roadmap.id)
      }

      const txId = await grantXpReward({
        userId,
        ruleKey: "roadmap.completed",
        sourceType: "roadmap.completed",
        sourceResourceId: roadmap.id,
        amount: 500,
        idempotencyKey: `roadmap:${roadmap.id}:completed:v1`,
        reason: `Completed roadmap: ${roadmap.title}`,
        metadata: { roadmapId: roadmap.id, version: roadmap.version },
        notifKind: "roadmap_completed",
        notifTitle: "Roadmap completed",
        notifSubtitle: roadmap.title,
      })
      if (txId) {
        txIds.push(txId)
        await recordSecurityEvent({
          userId,
          eventType: "roadmap.completed",
          outcome: "success",
          metadata: { roadmapId: roadmap.id },
        })
      }
    }
  }

  return completedRoadmapsCount
}

async function syncAchievementsFromSnapshot(
  userId: string,
  txIds: string[],
): Promise<void> {
  if (!hasSupabaseAdminConfig()) return
  const admin = createSupabaseAdminClient()

  const [
    progRes,
    notesRes,
    sessRes,
    streakRes,
    revRes,
    objRes,
    xpProjRes,
    roadmapsRes,
  ] = await Promise.all([
    admin
      .from("learning_progress")
      .select("article_key, status")
      .eq("user_id", userId),
    admin
      .from("notes")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .is("deleted_at", null),
    admin
      .from("study_sessions")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("status", "completed")
      .eq("is_manual_override", false)
      .gte("active_duration_seconds", 900),
    admin
      .from("user_streaks")
      .select("longest_streak")
      .eq("user_id", userId)
      .maybeSingle(),
    admin
      .from("revision_reviews")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId),
    admin
      .from("user_objectives")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("status", "completed"),
    admin
      .from("user_progression")
      .select("current_level")
      .eq("user_id", userId)
      .maybeSingle(),
    admin
      .from("user_roadmap_enrollments")
      .select("roadmap_id, status")
      .eq("user_id", userId)
      .eq("status", "completed"),
  ])

  const completedArticles = (progRes.data ?? []).filter(
    (p) => p.status === "completed",
  )
  const completedKeys = new Set(completedArticles.map((p) => p.article_key))

  const snapshot: AchievementProgressSnapshot = {
    completedTopicsCount: completedArticles.length,
    notesCount: notesRes.count ?? 0,
    completedStudySessions900s: sessRes.count ?? 0,
    longestStreakDays: streakRes.data?.longest_streak ?? 0,
    completedRoadmapsCount: roadmapsRes.data?.length ?? 0,
    completedRevisionsCount: revRes.count ?? 0,
    currentLevel: xpProjRes.data?.current_level ?? 1,
    algorithmTopicsCompleted: Array.from(ALGORITHM_KEYS).filter((k) =>
      completedKeys.has(k),
    ).length,
    dataStructureTopicsCompleted: Array.from(DATA_STRUCTURE_KEYS).filter((k) =>
      completedKeys.has(k),
    ).length,
    completedObjectivesCount: objRes.count ?? 0,
  }

  const evaluations = evaluateAchievements(snapshot)
  await admin.from("achievement_progress").upsert(
    evaluations.map((ev) => ({
      user_id: userId,
      achievement_key: ev.definition.key,
      current_value: ev.currentValue,
      target_value: ev.targetValue,
    })),
    { onConflict: "user_id,achievement_key" },
  )

  for (const ev of evaluations) {
    if (!ev.qualified) continue
    const { data: inserted } = await admin
      .from("user_achievements")
      .upsert(
        {
          user_id: userId,
          achievement_key: ev.definition.key,
          achievement_version: ev.definition.version,
          rarity: ev.definition.rarity,
        },
        { onConflict: "user_id,achievement_key", ignoreDuplicates: true },
      )
      .select("id")
      .maybeSingle()

    if (inserted) {
      const txId = await grantXpReward({
        userId,
        ruleKey: `achievement.${ev.definition.key}`,
        sourceType: "achievement.unlocked",
        sourceResourceId: ev.definition.key,
        amount: ev.definition.xpBonus,
        idempotencyKey: `ach:${ev.definition.key}:v1`,
        reason: `Achievement unlocked: ${ev.definition.name}`,
        metadata: {
          achievementKey: ev.definition.key,
          rarity: ev.definition.rarity,
        },
        notifKind: "achievement_unlocked",
        notifTitle: ev.definition.name,
        notifSubtitle: ev.definition.description,
        badgeKey: ev.definition.emblemKey,
        rarity: ev.definition.rarity,
      })
      if (txId) txIds.push(txId)
      await recordSecurityEvent({
        userId,
        eventType: "achievement.unlocked",
        outcome: "success",
        metadata: {
          achievementKey: ev.definition.key,
          rarity: ev.definition.rarity,
        },
      })
    }
  }
}

export type LearningActivityTrigger =
  | {
      type: "article.completed"
      articleKey: string
      title?: string
    }
  | {
      type: "study_session.completed"
      sessionId: string
      activeDurationSeconds: number
      isManualOverride: boolean
    }
  | {
      type: "revision.reviewed"
      revisionItemId: string
      articleKey: string
      occurrenceKey: string
      title?: string
    }
  | {
      type: "note.created"
      noteId: string
      bodyLength: number
    }

/**
 * Authoritative server-only learning reward processor.
 * Enforces anti-farming rules, updates streaks/objectives/milestones/achievements,
 * and returns persisted ConfirmedRewardEvent objects for immediate UI confirmation.
 */
export async function processLearningActivityEvent(
  userId: string,
  event: LearningActivityTrigger,
): Promise<ConfirmedRewardEvent[]> {
  if (!hasSupabaseAdminConfig()) return []
  const admin = createSupabaseAdminClient()

  const [prefRes, progRowsRes] = await Promise.all([
    admin
      .from("user_preferences")
      .select("timezone")
      .eq("user_id", userId)
      .maybeSingle(),
    admin
      .from("learning_progress")
      .select("article_key, status")
      .eq("user_id", userId),
  ])

  const timezone = prefRes.data?.timezone ?? "UTC"
  const progressMap = new Map<string, LearningProgressState>()
  for (const r of progRowsRes.data ?? []) {
    progressMap.set(r.article_key, r.status as LearningProgressState)
  }

  const txIds: string[] = []

  if (event.type === "article.completed") {
    const eligibleSet = new Set(
      getEligibleArticlesCatalog().map((a) => a.articleKey),
    )
    const meta = resolveArticleMetaMap()[event.articleKey]
    if (eligibleSet.has(event.articleKey)) {
      const title = event.title ?? meta?.title ?? event.articleKey
      const txId = await grantXpReward({
        userId,
        ruleKey: "topic.first_completion",
        sourceType: "article.completed",
        sourceResourceId: event.articleKey,
        amount: 50,
        idempotencyKey: `topic:${event.articleKey}:v1`,
        reason: `Completed topic: ${title}`,
        metadata: { articleKey: event.articleKey },
        notifKind: "xp_gained",
        notifTitle: "Topic completed",
        notifSubtitle: title,
      })
      if (txId) txIds.push(txId)

      await syncQualifyingLearningDay(
        userId,
        "article.completed",
        event.articleKey,
        timezone,
        txIds,
      )
      await advanceMatchingObjectives(userId, "topic", timezone, txIds)
      await syncMilestonesAndRoadmaps(userId, progressMap, txIds)
    }
  } else if (event.type === "study_session.completed") {
    // Reject manual overrides and under-15m durations from earning XP/streak credit
    if (!event.isManualOverride && event.activeDurationSeconds >= 900) {
      const minutes = Math.round(event.activeDurationSeconds / 60)
      const txId = await grantXpReward({
        userId,
        ruleKey: "study_session.milestone",
        sourceType: "study_session.completed",
        sourceResourceId: event.sessionId,
        amount: 30,
        idempotencyKey: `session:${event.sessionId}:v1`,
        reason: `Completed ${minutes}-minute verified focus session`,
        metadata: {
          sessionId: event.sessionId,
          durationSeconds: event.activeDurationSeconds,
        },
        notifKind: "xp_gained",
        notifTitle: "Focus session completed",
        notifSubtitle: `${minutes} minutes recorded`,
      })
      if (txId) txIds.push(txId)

      await syncQualifyingLearningDay(
        userId,
        "study_session.completed",
        event.sessionId,
        timezone,
        txIds,
      )
      await advanceMatchingObjectives(userId, "study_session", timezone, txIds)
    }
  } else if (event.type === "revision.reviewed") {
    const title =
      event.title ??
      resolveArticleMetaMap()[event.articleKey]?.title ??
      event.articleKey
    const txId = await grantXpReward({
      userId,
      ruleKey: "revision.completed",
      sourceType: "revision.reviewed",
      sourceResourceId: event.revisionItemId,
      amount: 25,
      idempotencyKey: `rev:${event.revisionItemId}:${event.occurrenceKey}:v1`,
      reason: `Spaced revision review: ${title}`,
      metadata: {
        revisionItemId: event.revisionItemId,
        articleKey: event.articleKey,
        occurrenceKey: event.occurrenceKey,
      },
      notifKind: "xp_gained",
      notifTitle: "Revision completed",
      notifSubtitle: title,
    })
    if (txId) txIds.push(txId)

    await syncQualifyingLearningDay(
      userId,
      "revision.reviewed",
      event.articleKey,
      timezone,
      txIds,
    )
    await advanceMatchingObjectives(userId, "revision", timezone, txIds)
  } else if (event.type === "note.created") {
    // Non-XP event: evaluate Knowledge Keeper milestone only if non-trivial note body (>= 20 chars)
    if (event.bodyLength < 20) {
      return []
    }
  }

  await syncAchievementsFromSnapshot(userId, txIds)

  if (txIds.length === 0) return []
  const { data: notifRows } = await admin
    .from("reward_notifications")
    .select("*")
    .eq("user_id", userId)
    .in("transaction_id", txIds)
    .order("delivered_at", { ascending: true })

  return (notifRows ?? []).map(mapRewardNotificationRow)
}

export async function getLearningProgressionSummary(
  userId: string,
  options: { analyticsRange?: AnalyticsRange } = {},
): Promise<LearningDashboardPayload> {
  const analyticsRange = options.analyticsRange ?? "30d"
  const supabase = await createSupabaseServerClient()
  const admin = hasSupabaseAdminConfig() ? createSupabaseAdminClient() : null

  if (admin) {
    await admin
      .from("user_progression")
      .upsert(
        { user_id: userId },
        { onConflict: "user_id", ignoreDuplicates: true },
      )
    await admin
      .from("user_streaks")
      .upsert(
        { user_id: userId },
        { onConflict: "user_id", ignoreDuplicates: true },
      )
  }

  const prefRes = await supabase
    .from("user_preferences")
    .select("timezone, daily_study_minutes")
    .eq("user_id", userId)
    .maybeSingle()

  const timezone = prefRes.data?.timezone ?? "UTC"
  await ensureActiveObjectivesForUser(userId, timezone)

  const [
    progressionRes,
    txRes,
    achRes,
    achProgRes,
    enrollRes,
    progRes,
    objRes,
    daysRes,
    streakRes,
    revItemsRes,
    revReviewsRes,
    interestsRes,
    sessionsRes,
    notesRes,
    highlightsRes,
    unseenRes,
  ] = await Promise.all([
    supabase
      .from("user_progression")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle(),
    supabase
      .from("xp_transactions")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(500),
    supabase
      .from("user_achievements")
      .select("*")
      .eq("user_id", userId)
      .order("unlocked_at", { ascending: false }),
    supabase.from("achievement_progress").select("*").eq("user_id", userId),
    supabase.from("user_roadmap_enrollments").select("*").eq("user_id", userId),
    supabase
      .from("learning_progress")
      .select("article_key, status")
      .eq("user_id", userId),
    supabase
      .from("user_objectives")
      .select("*")
      .eq("user_id", userId)
      .order("period", { ascending: true })
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("learning_activity_days")
      .select("activity_date")
      .eq("user_id", userId)
      .order("activity_date", { ascending: false })
      .limit(400),
    supabase
      .from("user_streaks")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle(),
    supabase
      .from("revision_items")
      .select("*")
      .eq("user_id", userId)
      .order("due_at", { ascending: true })
      .limit(100),
    supabase
      .from("revision_reviews")
      .select("*")
      .eq("user_id", userId)
      .order("reviewed_at", { ascending: false })
      .limit(50),
    supabase.from("user_interests").select("subject_key").eq("user_id", userId),
    supabase
      .from("study_sessions")
      .select("active_duration_seconds, status")
      .eq("user_id", userId)
      .eq("status", "completed"),
    supabase
      .from("notes")
      .select("id, title, body_markdown")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .limit(100),
    supabase
      .from("article_highlights")
      .select("article_key, selected_text")
      .eq("user_id", userId)
      .limit(200),
    supabase
      .from("reward_notifications")
      .select("*")
      .eq("user_id", userId)
      .is("presented_at", null)
      .order("delivered_at", { ascending: true })
      .limit(10),
  ])

  const progression: UserProgressionRecord = progressionRes.data
    ? mapProgressionRow(progressionRes.data)
    : {
        userId,
        totalXp: 0,
        currentLevel: 1,
        currentRankKey: "curious_learner",
        progressionVersion: 1,
        revision: 1,
        motionPreference: "full",
        publicProfileEnabled: false,
        publicShowLevel: true,
        publicShowRank: true,
        publicShowStreaks: false,
        publicShowRoadmaps: false,
        updatedAt: new Date().toISOString(),
      }

  const levelBreakdown = computeLevelFromXp(progression.totalXp)
  const rankDef =
    findRankByKey(progression.currentRankKey) ??
    resolveRankForLevel(levelBreakdown.level)
  const nextRank = resolveNextRank(rankDef.key)

  const progressMap = new Map<string, LearningProgressState>()
  for (const row of progRes.data ?? []) {
    progressMap.set(row.article_key, row.status as LearningProgressState)
  }

  const enrollmentsById = new Map(
    (enrollRes.data ?? []).map((e) => [e.roadmap_id, e]),
  )
  const roadmaps: EnrichedRoadmapCard[] = curatedRoadmaps.map((roadmap) => {
    const evaluation = evaluateRoadmapProgress(roadmap, progressMap)
    const e = enrollmentsById.get(roadmap.id)
    return {
      roadmap,
      evaluation,
      enrollment: e
        ? {
            status: e.status as EnrichedRoadmapCard["enrollment"] extends null
              ? never
              : NonNullable<EnrichedRoadmapCard["enrollment"]>["status"],
            targetDate: e.target_date,
            enrolledAt: e.enrolled_at,
            completedAt: e.completed_at,
          }
        : null,
    }
  })

  const revisionItems = (revItemsRes.data ?? []).map(mapRevisionItemRow)
  const articleMeta = resolveArticleMetaMap()
  const eligibleCatalog = getEligibleArticlesCatalog()
  const eligibleTitleMap = new Map(
    eligibleCatalog.map((a) => [a.articleKey, a]),
  )

  const nowMs = Date.now()
  const highlightsByArticle = new Map<string, string[]>()
  for (const hl of highlightsRes.data ?? []) {
    const arr = highlightsByArticle.get(hl.article_key) ?? []
    arr.push(hl.selected_text)
    highlightsByArticle.set(hl.article_key, arr)
  }

  const noteMatchesByArticle = new Map<string, string[]>()
  for (const n of notesRes.data ?? []) {
    for (const art of eligibleCatalog) {
      if (n.body_markdown.includes(art.articleKey)) {
        const arr = noteMatchesByArticle.get(art.articleKey) ?? []
        arr.push(`${n.title}: ${n.body_markdown.slice(0, 140)}`)
        noteMatchesByArticle.set(art.articleKey, arr)
      }
    }
  }

  const enrichedRevisions: RevisionItemWithMeta[] = revisionItems.map(
    (item) => {
      const cat = eligibleTitleMap.get(item.articleKey)
      const fallbackMeta = articleMeta[item.articleKey]
      const dueMs = Date.parse(item.dueAt)
      const status =
        dueMs <= nowMs - 86_400_000
          ? "overdue"
          : dueMs <= nowMs
            ? "due"
            : "upcoming"
      const matchingNotes = noteMatchesByArticle.get(item.articleKey) ?? []
      const matchingHighlights = highlightsByArticle.get(item.articleKey) ?? []
      return {
        ...item,
        articleTitle: cat?.title ?? fallbackMeta?.title ?? item.articleKey,
        articleHref: cat?.href ?? fallbackMeta?.href ?? "/docs",
        subjectTitle:
          cat?.subjectTitle ?? item.subjectKey ?? "Computer Science",
        status,
        noteCount: matchingNotes.length,
        highlightCount: matchingHighlights.length,
        recentNoteExcerpt: matchingNotes[0] ?? null,
        recentHighlightQuote: matchingHighlights[0] ?? null,
      }
    },
  )

  const dueRevisionMeta = new Map(
    enrichedRevisions.map((r) => [
      r.articleKey,
      {
        title: r.articleTitle,
        href: r.articleHref,
        subjectKey: r.subjectKey ?? "general",
      },
    ]),
  )

  const skills = computeSkillProgress({
    progressByArticle: progressMap,
    revisions: revisionItems,
    nowMs,
  })

  const enrolledIds = (enrollRes.data ?? [])
    .filter((e) => e.status === "active")
    .map((e) => e.roadmap_id)
  const preferredSubjects = (interestsRes.data ?? []).map((i) => i.subject_key)

  const skillGap = buildSkillGapAndRecommendations({
    progressByArticle: progressMap,
    enrolledRoadmapIds: enrolledIds,
    preferredSubjects,
    revisions: revisionItems,
    dueRevisionMeta,
    nowMs,
  })

  const unlockedMap = new Map(
    (achRes.data ?? []).map((a) => [a.achievement_key, a]),
  )
  const progressValueMap = new Map(
    (achProgRes.data ?? []).map((p) => [p.achievement_key, p.current_value]),
  )

  const achievements: EnrichedAchievementItem[] = achievementDefinitions
    .filter((d) => d.isActive)
    .map((def) => {
      const unlocked = unlockedMap.get(def.key)
      const current = progressValueMap.get(def.key) ?? 0
      const status = unlocked
        ? "unlocked"
        : current > 0
          ? "in_progress"
          : "locked"
      const isHidden = def.isSecret && !unlocked
      return {
        key: def.key,
        name: isHidden ? "Secret achievement" : def.name,
        description: isHidden
          ? "Complete a hidden milestone to reveal this badge."
          : def.description,
        category: def.category,
        rarity: def.rarity,
        iconKey: def.iconKey,
        emblemKey: def.emblemKey,
        xpBonus: def.xpBonus,
        isSecret: def.isSecret,
        status,
        currentValue: Math.min(
          def.targetValue,
          unlocked ? def.targetValue : current,
        ),
        targetValue: def.targetValue,
        unlockedAt: unlocked?.unlocked_at ?? null,
        isShowcased: unlocked?.is_showcased ?? false,
        showcaseOrder: unlocked?.showcase_order ?? null,
      }
    })

  const qualifyingDates = (daysRes.data ?? []).map((d) => d.activity_date)
  const restDays = streakRes.data?.rest_days ?? []
  const calcStreak = calculateLearningStreak({
    qualifyingDateKeys: qualifyingDates,
    timezone,
    restDays,
  })

  const streak: LearningDashboardPayload["streak"] = {
    userId,
    currentStreak: calcStreak.currentStreak,
    longestStreak: Math.max(
      calcStreak.longestStreak,
      streakRes.data?.longest_streak ?? 0,
    ),
    lastQualifyingDate: calcStreak.lastQualifyingDate,
    totalActiveDays: calcStreak.totalActiveDays,
    restDays,
    updatedAt: streakRes.data?.updated_at ?? progression.updatedAt,
    sevenDayWindow: calcStreak.sevenDayWindow,
    qualifyingDates,
  }

  const transactions = (txRes.data ?? []).map(mapTransactionRow)
  const series = buildXpHistorySeries({
    transactions,
    range: analyticsRange,
    timezone,
  })
  const byCategory = aggregateXpByCategory(transactions)

  const todayKey = toLocalDateKey(new Date(), timezone)
  const recentReviews: RevisionReviewRecord[] = (revReviewsRes.data ?? []).map(
    (r) => ({
      id: r.id,
      userId: r.user_id,
      revisionItemId: r.revision_item_id,
      occurrenceKey: r.occurrence_key,
      rating: r.rating as RevisionReviewRecord["rating"],
      notes: r.notes,
      previousIntervalDays: r.previous_interval_days,
      nextIntervalDays: r.next_interval_days,
      reviewedAt: r.reviewed_at,
    }),
  )

  const completedTodayCount = recentReviews.filter(
    (r) => toLocalDateKey(new Date(r.reviewedAt), timezone) === todayKey,
  ).length

  return {
    progression,
    levelBreakdown,
    rank: {
      key: rankDef.key,
      name: rankDef.name,
      minLevel: rankDef.minLevel,
      maxLevel: rankDef.maxLevel,
      description: rankDef.description,
      emblemVariant: rankDef.emblemVariant,
      nextRankName: nextRank?.name ?? null,
      nextRankMinLevel: nextRank?.minLevel ?? null,
    },
    streak,
    timezone,
    dailyStudyMinutes: prefRes.data?.daily_study_minutes ?? null,
    roadmaps,
    skills,
    skillGap,
    recommendations: skillGap.recommendations,
    achievements,
    unlockedAchievementsCount: unlockedMap.size,
    objectives: (objRes.data ?? [])
      .map(mapObjectiveRow)
      .filter((o) => o.status !== "expired"),
    recentTransactions: transactions,
    analytics: {
      range: analyticsRange,
      series,
      byCategory,
      totalStudySeconds: (sessionsRes.data ?? []).reduce(
        (acc, s) => acc + s.active_duration_seconds,
        0,
      ),
      completedTopicsCount: Array.from(progressMap.values()).filter(
        (s) => s === "completed",
      ).length,
      totalEligibleTopicsCount: eligibleCatalog.length,
      completedRevisionsCount: recentReviews.length,
    },
    revisions: {
      items: enrichedRevisions,
      dueCount: enrichedRevisions.filter((r) => r.status === "due").length,
      overdueCount: enrichedRevisions.filter((r) => r.status === "overdue")
        .length,
      completedTodayCount,
      recentReviews,
    },
    unseenRewards: (unseenRes.data ?? []).map(mapRewardNotificationRow),
    eligibleArticles: eligibleCatalog.map((a) => ({
      articleKey: a.articleKey,
      title: a.title,
      href: a.href,
      subjectKey: a.subjectKey,
      subjectTitle: a.subjectTitle,
    })),
  }
}

/**
 * Privacy-gated public developer progression profile projection.
 * Strictly checks `publicProfileEnabled === true` and never exposes private notes, history, or sessions.
 */
export async function getPublicProgressionProfileByUsername(
  rawUsername: string,
): Promise<PublicProgressionProfile | null> {
  if (!hasSupabaseAdminConfig()) return null
  const username = rawUsername.trim().toLowerCase()
  if (!username) return null
  const admin = createSupabaseAdminClient()

  const { data: profile } = await admin
    .from("profiles")
    .select("id, username, display_name, bio, avatar_public_id, avatar_version")
    .eq("username", username)
    .maybeSingle()

  if (!profile || !profile.username) return null

  const { data: prog } = await admin
    .from("user_progression")
    .select("*")
    .eq("user_id", profile.id)
    .maybeSingle()

  if (!prog || !prog.public_profile_enabled) return null

  const [streakRes, achRes, roadmapsRes] = await Promise.all([
    prog.public_show_streaks
      ? admin
          .from("user_streaks")
          .select("current_streak, longest_streak")
          .eq("user_id", profile.id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    admin
      .from("user_achievements")
      .select("achievement_key, rarity, unlocked_at, showcase_order")
      .eq("user_id", profile.id)
      .eq("is_showcased", true)
      .order("showcase_order", { ascending: true })
      .limit(6),
    prog.public_show_roadmaps
      ? admin
          .from("user_roadmap_enrollments")
          .select("roadmap_id, completed_at")
          .eq("user_id", profile.id)
          .eq("status", "completed")
      : Promise.resolve({ data: [] }),
  ])

  const rankDef = findRankByKey(prog.current_rank_key)
  const defByKey = new Map(achievementDefinitions.map((d) => [d.key, d]))
  const showcasedAchievements = (achRes.data ?? [])
    .map((row) => {
      const def = defByKey.get(row.achievement_key)
      if (!def) return null
      return {
        key: def.key,
        name: def.name,
        description: def.description,
        rarity: def.rarity,
        emblemKey: def.emblemKey,
        iconKey: def.iconKey,
        unlockedAt: row.unlocked_at,
      }
    })
    .filter((v): v is NonNullable<typeof v> => Boolean(v))

  const completedRoadmaps = (roadmapsRes.data ?? [])
    .map((row) => {
      const rm = curatedRoadmaps.find((r) => r.id === row.roadmap_id)
      if (!rm || !row.completed_at) return null
      return {
        id: rm.id,
        title: rm.title,
        completedAt: row.completed_at,
      }
    })
    .filter((v): v is NonNullable<typeof v> => Boolean(v))

  return {
    username: profile.username,
    displayName: profile.display_name || profile.username,
    bio: profile.bio,
    avatarPublicId: profile.avatar_public_id,
    avatarVersion: profile.avatar_version ?? 1,
    level: prog.public_show_level ? prog.current_level : null,
    rankKey: prog.public_show_rank ? prog.current_rank_key : null,
    rankName: prog.public_show_rank ? rankDef.name : null,
    emblemVariant: prog.public_show_rank ? rankDef.emblemVariant : null,
    currentStreak: prog.public_show_streaks
      ? (streakRes.data?.current_streak ?? 0)
      : null,
    longestStreak: prog.public_show_streaks
      ? (streakRes.data?.longest_streak ?? 0)
      : null,
    showcasedAchievements,
    completedRoadmaps,
  }
}
