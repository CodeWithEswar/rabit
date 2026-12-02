import type { Database } from "@rabit/database"
import type {
  LearningMcpAdapter,
  LearningMcpProgressionSummary,
} from "@rabit/mcp-core"
import { McpPolicyError } from "@rabit/mcp-core"
import {
  calculateLearningStreak,
  computeNextRevisionSchedule,
  findRoadmapById,
  getPeriodBounds,
  type ObjectiveRecord,
  type RecallRating,
  type RevisionItemRecord,
  type RevisionReviewRecord,
  type RoadmapEnrollmentStatus,
  type XpTransactionRecord,
} from "@rabit/progression"
import { toLocalDateKey, type LearningProgressState } from "@rabit/workspace"
import type { SupabaseClient } from "@supabase/supabase-js"

type Tables = Database["public"]["Tables"]

function mapTx(row: Tables["xp_transactions"]["Row"]): XpTransactionRecord {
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
      row.metadata && typeof row.metadata === "object" && !Array.isArray(row.metadata)
        ? (row.metadata as Record<string, unknown>)
        : {},
    createdAt: row.created_at,
  }
}

function mapRevisionItem(row: Tables["revision_items"]["Row"]): RevisionItemRecord {
  return {
    id: row.id,
    userId: row.user_id,
    articleKey: row.article_key,
    subjectKey: row.subject_key,
    intervalDays: row.interval_days,
    easeStep: row.ease_step,
    repetitions: row.repetitions,
    lastRating: row.last_rating as RecallRating | null,
    dueAt: row.due_at,
    lastReviewedAt: row.last_reviewed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function mapRevisionReview(row: Tables["revision_reviews"]["Row"]): RevisionReviewRecord {
  return {
    id: row.id,
    userId: row.user_id,
    revisionItemId: row.revision_item_id,
    occurrenceKey: row.occurrence_key,
    rating: row.rating as RecallRating,
    notes: row.notes,
    previousIntervalDays: row.previous_interval_days,
    nextIntervalDays: row.next_interval_days,
    reviewedAt: row.reviewed_at,
  }
}

export function createSupabaseLearningAdapter(
  admin: SupabaseClient<Database> | null,
): LearningMcpAdapter {
  const requireAdmin = () => {
    if (!admin) {
      throw new McpPolicyError(
        "SERVICE_UNAVAILABLE",
        "Supabase service credentials are not configured.",
        503,
      )
    }
    return admin
  }

  return {
    isConfigured: () => Boolean(admin),

    async getSummary(userId: string): Promise<LearningMcpProgressionSummary> {
      const db = requireAdmin()
      const [
        progRes,
        txRes,
        progressRes,
        enrollRes,
        achRes,
        achProgRes,
        objRes,
        daysRes,
        streakRes,
        prefRes,
        intRes,
        revItemsRes,
        revReviewsRes,
      ] = await Promise.all([
        db.from("user_progression").select("*").eq("user_id", userId).maybeSingle(),
        db
          .from("xp_transactions")
          .select("*")
          .eq("user_id", userId)
          .order("created_at", { ascending: false })
          .limit(50),
        db
          .from("learning_progress")
          .select("article_key, status")
          .eq("user_id", userId),
        db.from("user_roadmap_enrollments").select("*").eq("user_id", userId),
        db
          .from("user_achievements")
          .select("*")
          .eq("user_id", userId)
          .order("unlocked_at", { ascending: false }),
        db.from("achievement_progress").select("*").eq("user_id", userId),
        db
          .from("user_objectives")
          .select("*")
          .eq("user_id", userId)
          .order("created_at", { ascending: false })
          .limit(30),
        db
          .from("learning_activity_days")
          .select("activity_date")
          .eq("user_id", userId)
          .order("activity_date", { ascending: false })
          .limit(400),
        db.from("user_streaks").select("*").eq("user_id", userId).maybeSingle(),
        db
          .from("user_preferences")
          .select("timezone, daily_study_minutes")
          .eq("user_id", userId)
          .maybeSingle(),
        db.from("user_interests").select("subject_key").eq("user_id", userId),
        db
          .from("revision_items")
          .select("*")
          .eq("user_id", userId)
          .order("due_at", { ascending: true }),
        db
          .from("revision_reviews")
          .select("*")
          .eq("user_id", userId)
          .order("reviewed_at", { ascending: false })
          .limit(40),
      ])

      const progressByArticle: Record<string, LearningProgressState> = {}
      for (const r of progressRes.data ?? []) {
        progressByArticle[r.article_key] = r.status as LearningProgressState
      }

      const row = progRes.data
      return {
        progression: {
          userId,
          totalXp: row?.total_xp ?? 0,
          currentLevel: row?.current_level ?? 1,
          currentRankKey: row?.current_rank_key ?? "curious_learner",
          progressionVersion: row?.progression_version ?? 1,
          revision: row?.revision ?? 1,
          motionPreference:
            row?.motion_preference === "reduced" || row?.motion_preference === "minimal"
              ? row.motion_preference
              : "full",
          publicProfileEnabled: row?.public_profile_enabled ?? false,
          publicShowLevel: row?.public_show_level ?? true,
          publicShowRank: row?.public_show_rank ?? true,
          publicShowStreaks: row?.public_show_streaks ?? false,
          publicShowRoadmaps: row?.public_show_roadmaps ?? false,
          updatedAt: row?.updated_at ?? new Date().toISOString(),
        },
        xpTransactions: (txRes.data ?? []).map(mapTx),
        progressByArticle,
        enrollments: (enrollRes.data ?? []).map((e) => ({
          roadmapId: e.roadmap_id,
          status: e.status as RoadmapEnrollmentStatus,
          targetDate: e.target_date,
          enrolledAt: e.enrolled_at,
          completedAt: e.completed_at,
        })),
        unlockedAchievements: (achRes.data ?? []).map((a) => ({
          achievementKey: a.achievement_key,
          rarity: a.rarity,
          unlockedAt: a.unlocked_at,
          isShowcased: a.is_showcased,
        })),
        achievementProgress: (achProgRes.data ?? []).map((p) => ({
          achievementKey: p.achievement_key,
          currentValue: p.current_value,
          targetValue: p.target_value,
        })),
        objectives: (objRes.data ?? []).map((o) => ({
          id: o.id,
          userId: o.user_id,
          objectiveKey: o.objective_key,
          period: o.period === "weekly" ? "weekly" : "daily",
          periodKey: o.period_key,
          title: o.title,
          description: o.description,
          targetCount: o.target_count,
          currentCount: o.current_count,
          xpReward: o.xp_reward,
          status: o.status as ObjectiveRecord["status"],
          href: o.href,
          expiresAt: o.expires_at,
          completedAt: o.completed_at,
          createdAt: o.created_at,
          updatedAt: o.updated_at,
        })),
        streak: {
          userId,
          currentStreak: streakRes.data?.current_streak ?? 0,
          longestStreak: streakRes.data?.longest_streak ?? 0,
          lastQualifyingDate: streakRes.data?.last_qualifying_date ?? null,
          totalActiveDays: streakRes.data?.total_active_days ?? 0,
          restDays: streakRes.data?.rest_days ?? [],
          updatedAt: streakRes.data?.updated_at ?? new Date().toISOString(),
          qualifyingDates: (daysRes.data ?? []).map((d) => d.activity_date),
        },
        timezone: prefRes.data?.timezone ?? "UTC",
        dailyStudyMinutes: prefRes.data?.daily_study_minutes ?? null,
        preferredSubjects: (intRes.data ?? []).map((i) => i.subject_key),
        revisionItems: (revItemsRes.data ?? []).map(mapRevisionItem),
        revisionReviews: (revReviewsRes.data ?? []).map(mapRevisionReview),
      }
    },

    async listXpTransactions(userId, options = {}) {
      const db = requireAdmin()
      const limit = Math.max(1, Math.min(options.limit ?? 25, 100))
      const offset = Math.max(0, options.offset ?? 0)
      let query = db
        .from("xp_transactions")
        .select("*", { count: "exact" })
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .range(offset, offset + limit - 1)
      if (options.ruleKey && options.ruleKey !== "all") {
        query = query.eq("reward_rule_key", options.ruleKey)
      }
      const { data, count } = await query
      return {
        transactions: (data ?? []).map(mapTx),
        total: count ?? 0,
      }
    },

    async mutateRoadmapEnrollment(userId, input) {
      const db = requireAdmin()
      const roadmap = findRoadmapById(input.roadmapId)
      if (!roadmap) throw new McpPolicyError("NOT_FOUND", "Roadmap not found.", 404)
      const now = new Date().toISOString()

      if (input.action === "enroll" || input.action === "restart") {
        const { data, error } = await db
          .from("user_roadmap_enrollments")
          .upsert(
            {
              user_id: userId,
              roadmap_id: roadmap.id,
              roadmap_version: roadmap.version,
              status: "active",
              target_date:
                input.targetDate === undefined ? null : input.targetDate,
              paused_at: null,
              enrolled_at: now,
            },
            { onConflict: "user_id,roadmap_id" },
          )
          .select("*")
          .single()
        if (error || !data) {
          throw new McpPolicyError("STORAGE_ERROR", "Enrollment update failed.", 500)
        }
        return {
          roadmapId: data.roadmap_id,
          status: data.status as RoadmapEnrollmentStatus,
          targetDate: data.target_date,
          enrolledAt: data.enrolled_at,
          completedAt: data.completed_at,
        }
      }

      const patch =
        input.action === "pause"
          ? { status: "paused", paused_at: now }
          : input.action === "resume"
            ? { status: "active", paused_at: null }
            : input.action === "archive"
              ? { status: "archived" }
              : { target_date: input.targetDate ?? null }

      const { data, error } = await db
        .from("user_roadmap_enrollments")
        .update(patch)
        .eq("user_id", userId)
        .eq("roadmap_id", roadmap.id)
        .select("*")
        .maybeSingle()
      if (error || !data) {
        throw new McpPolicyError("NOT_FOUND", "Enrollment record not found.", 404)
      }
      return {
        roadmapId: data.roadmap_id,
        status: data.status as RoadmapEnrollmentStatus,
        targetDate: data.target_date,
        enrolledAt: data.enrolled_at,
        completedAt: data.completed_at,
      }
    },

    async dismissObjective(userId, objectiveId) {
      const db = requireAdmin()
      const { data } = await db
        .from("user_objectives")
        .update({ status: "dismissed" })
        .eq("id", objectiveId)
        .eq("user_id", userId)
        .in("status", ["available", "in_progress"])
        .select("id")
        .maybeSingle()
      return Boolean(data)
    },

    async updateLearningTargets(userId, input) {
      const db = requireAdmin()
      if (input.dailyStudyMinutes !== undefined) {
        await db
          .from("user_preferences")
          .upsert(
            {
              user_id: userId,
              daily_study_minutes: input.dailyStudyMinutes,
            },
            { onConflict: "user_id" },
          )
      }
      if (input.restDays !== undefined) {
        const cleanDays = Array.from(new Set(input.restDays)).slice(0, 2)
        await db
          .from("user_streaks")
          .upsert(
            { user_id: userId, rest_days: cleanDays },
            { onConflict: "user_id" },
          )
      }
      const [prefRes, intRes, streakRes] = await Promise.all([
        db
          .from("user_preferences")
          .select("daily_study_minutes")
          .eq("user_id", userId)
          .maybeSingle(),
        db.from("user_interests").select("subject_key").eq("user_id", userId),
        db
          .from("user_streaks")
          .select("rest_days")
          .eq("user_id", userId)
          .maybeSingle(),
      ])
      return {
        dailyStudyMinutes: prefRes.data?.daily_study_minutes ?? null,
        preferredSubjects: (intRes.data ?? []).map((i) => i.subject_key),
        restDays: streakRes.data?.rest_days ?? [],
      }
    },

    async createRevisionItem(userId, input) {
      const db = requireAdmin()
      const { data, error } = await db
        .from("revision_items")
        .upsert(
          {
            user_id: userId,
            article_key: input.articleKey,
            subject_key: input.subjectKey ?? null,
            due_at: new Date().toISOString(),
          },
          { onConflict: "user_id,article_key" },
        )
        .select("*")
        .single()
      if (error || !data) {
        throw new McpPolicyError("STORAGE_ERROR", "Could not create revision item.", 500)
      }
      return mapRevisionItem(data)
    },

    async submitRevisionFeedback(userId, input) {
      if (!input.userConfirmedRecall) {
        throw new McpPolicyError(
          "VALIDATION_ERROR",
          "Explicit user recall confirmation is required.",
          422,
        )
      }
      const db = requireAdmin()
      const { data: item } = await db
        .from("revision_items")
        .select("*")
        .eq("id", input.revisionItemId)
        .eq("user_id", userId)
        .maybeSingle()

      if (!item) {
        throw new McpPolicyError("NOT_FOUND", "Revision item not found.", 404)
      }
      const now = new Date()
      if (Date.parse(item.due_at) > now.getTime()) {
        throw new McpPolicyError(
          "CONFLICT",
          "Revision item is not currently due for review.",
          409,
        )
      }

      const schedule = computeNextRevisionSchedule({
        currentStep: item.ease_step,
        currentRepetitions: item.repetitions,
        rating: input.rating,
        reviewedAt: now,
        previousDueAtIso: item.due_at,
      })

      const { data: reviewRow, error: revErr } = await db
        .from("revision_reviews")
        .insert({
          user_id: userId,
          revision_item_id: item.id,
          occurrence_key: schedule.occurrenceKey,
          rating: input.rating,
          notes: input.notes ?? "",
          previous_interval_days: item.interval_days,
          next_interval_days: schedule.nextIntervalDays,
          reviewed_at: now.toISOString(),
        })
        .select("*")
        .single()

      if (revErr || !reviewRow) {
        throw new McpPolicyError(
          "CONFLICT",
          "Duplicate revision feedback rejected for the same due occurrence.",
          409,
        )
      }

      const { data: updatedItem } = await db
        .from("revision_items")
        .update({
          ease_step: schedule.nextEaseStep,
          interval_days: schedule.nextIntervalDays,
          repetitions: schedule.nextRepetitions,
          last_rating: input.rating,
          due_at: schedule.nextDueAt,
          last_reviewed_at: now.toISOString(),
        })
        .eq("id", item.id)
        .eq("user_id", userId)
        .select("*")
        .single()

      const { data: rpcRes } = await db.rpc("service_record_xp_reward", {
        p_user_id: userId,
        p_rule_key: "revision.completed",
        p_source_type: "revision.reviewed",
        p_source_resource_id: item.id,
        p_amount: 25,
        p_idempotency_key: `rev:${item.id}:${schedule.occurrenceKey}:v1`,
        p_reason: `Spaced revision review: ${item.article_key}`,
        p_metadata: { articleKey: item.article_key, occurrenceKey: schedule.occurrenceKey },
        p_notif_kind: "xp_gained",
        p_notif_title: "Revision completed",
        p_notif_subtitle: item.article_key,
      })

      // Record qualifying day & objective period progress cleanly
      const prefRes = await db
        .from("user_preferences")
        .select("timezone")
        .eq("user_id", userId)
        .maybeSingle()
      const tz = prefRes.data?.timezone ?? "UTC"
      await db.from("learning_activity_days").upsert(
        {
          user_id: userId,
          activity_date: toLocalDateKey(now, tz),
          timezone: tz,
          qualifying_event_type: "revision.reviewed",
          source_resource_id: item.article_key,
        },
        { onConflict: "user_id,activity_date", ignoreDuplicates: true },
      )
      const { data: allDays } = await db
        .from("learning_activity_days")
        .select("activity_date")
        .eq("user_id", userId)
      const streak = calculateLearningStreak({
        qualifyingDateKeys: (allDays ?? []).map((d) => d.activity_date),
        timezone: tz,
        referenceNow: now,
      })
      await db.from("user_streaks").upsert(
        {
          user_id: userId,
          current_streak: streak.currentStreak,
          longest_streak: streak.longestStreak,
          last_qualifying_date: streak.lastQualifyingDate,
          total_active_days: streak.totalActiveDays,
        },
        { onConflict: "user_id" },
      )
      void getPeriodBounds("daily", now, tz)

      const applied = rpcRes?.[0]?.applied ?? false
      return {
        review: mapRevisionReview(reviewRow),
        item: mapRevisionItem(updatedItem ?? item),
        xpAwarded: applied ? 25 : 0,
      }
    },
  }
}
