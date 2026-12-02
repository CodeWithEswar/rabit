import {
  achievementDefinitions,
  buildSkillGapAndRecommendations,
  curatedRoadmaps,
  developerRanks,
  evaluateRoadmapProgress,
} from "@rabit/progression"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { features } from "@/config/features"
import { LearningOverviewView } from "@/features/learning/components/learning-overview-view"
import { ProgressionDetailView } from "@/features/learning/components/progression-detail-view"
import { ProgressionPlaygroundView } from "@/features/learning/components/progression-playground-view"
import { RoadmapDetailView } from "@/features/learning/components/roadmap-detail-view"
import type { LearningDashboardPayload } from "@/features/learning/types"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Progression Dev Playground",
  robots: { index: false, follow: false },
}

export default async function DevProgressionPlaygroundPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>
}) {
  if (!features.designPlaygrounds) {
    notFound()
  }

  const view = (await searchParams).view
  if (view === "roadmap") {
    const r0 = curatedRoadmaps[0]!
    const card = {
      roadmap: r0,
      evaluation: evaluateRoadmapProgress(r0, new Map()),
      enrollment: {
        status: "active" as const,
        targetDate: null,
        enrolledAt: "2026-12-01T12:00:00.000Z",
        completedAt: null,
      },
    }
    return (
      <RoadmapDetailView
        card={card}
        allRoadmaps={[card]}
        dueRevisionsCount={0}
      />
    )
  }

  if (view === "overview" || view === "detail") {
    const now = "2026-12-01T12:00:00.000Z"
    const r0 = curatedRoadmaps[0]!
    const firstRank = developerRanks[0]!
    const nextRank = developerRanks[1]!
    const isDetail = view === "detail"
    const skillGap = buildSkillGapAndRecommendations({
      progressByArticle: new Map(),
      enrolledRoadmapIds: [],
      preferredSubjects: [],
      revisions: [],
    })
    const payload: LearningDashboardPayload = {
      progression: {
        userId: "dev-user",
        totalXp: isDetail ? 115 : 0,
        currentLevel: isDetail ? 2 : 1,
        currentRankKey: firstRank.key,
        progressionVersion: 1,
        revision: 1,
        motionPreference: "full",
        publicProfileEnabled: false,
        publicShowLevel: true,
        publicShowRank: true,
        publicShowStreaks: true,
        publicShowRoadmaps: true,
        updatedAt: now,
      },
      levelBreakdown: {
        curveVersion: 1,
        level: isDetail ? 2 : 1,
        totalXp: isDetail ? 115 : 0,
        xpIntoLevel: isDetail ? 15 : 0,
        xpRequiredForCurrentLevel: isDetail ? 130 : 100,
        xpToNextLevel: isDetail ? 115 : 100,
        progressRatio: isDetail ? 15 / 130 : 0,
      },
      rank: {
        key: firstRank.key,
        name: firstRank.name,
        minLevel: firstRank.minLevel,
        maxLevel: firstRank.maxLevel,
        description: firstRank.description,
        emblemVariant: firstRank.emblemVariant,
        nextRankName: nextRank.name,
        nextRankMinLevel: nextRank.minLevel,
      },
      streak: {
        userId: "dev-user",
        currentStreak: 0,
        longestStreak: 0,
        lastQualifyingDate: null,
        restDays: [0],
        totalActiveDays: 0,
        updatedAt: now,
        sevenDayWindow: [],
        qualifyingDates: [],
      },
      timezone: "UTC",
      dailyStudyMinutes: 30,
      roadmaps: [
        {
          roadmap: r0,
          evaluation: evaluateRoadmapProgress(r0, new Map()),
          enrollment: null,
        },
      ],
      skills: [],
      skillGap,
      recommendations: skillGap.recommendations,
      achievements: achievementDefinitions.slice(0, 6).map((a) => ({
        key: a.key,
        name: a.name,
        description: a.description,
        category: a.category,
        rarity: a.rarity,
        iconKey: a.iconKey,
        emblemKey: a.emblemKey,
        xpBonus: a.xpBonus,
        isSecret: a.isSecret ?? false,
        status: "locked",
        currentValue: 0,
        targetValue: a.targetValue,
        unlockedAt: null,
        isShowcased: false,
        showcaseOrder: null,
      })),
      unlockedAchievementsCount: 0,
      objectives: [],
      recentTransactions: isDetail
        ? [
            {
              id: "tx-1",
              userId: "dev-user",
              sourceEventId: null,
              rewardRuleKey: "achievement.first_steps",
              rewardRuleVersion: 1,
              sourceType: "achievement",
              sourceResourceId: "first_steps",
              amount: 25,
              idempotencyKey: "dev-tx-1",
              reason: "Achievement unlocked: First Steps",
              metadata: {},
              createdAt: now,
            },
            {
              id: "tx-2",
              userId: "dev-user",
              sourceEventId: null,
              rewardRuleKey: "objective.daily_completed",
              rewardRuleVersion: 1,
              sourceType: "objective",
              sourceResourceId: "daily-1",
              amount: 40,
              idempotencyKey: "dev-tx-2",
              reason: "Completed objective: Complete today's study goal",
              metadata: {},
              createdAt: now,
            },
            {
              id: "tx-3",
              userId: "dev-user",
              sourceEventId: null,
              rewardRuleKey: "topic.first_completion",
              rewardRuleVersion: 1,
              sourceType: "topic",
              sourceResourceId: "reading-prerequisites",
              amount: 50,
              idempotencyKey: "dev-tx-3",
              reason: "Completed topic: Reading prerequisite documentation",
              metadata: {},
              createdAt: now,
            },
          ]
        : [],
      analytics: {
        range: "30d",
        series: [],
        byCategory: [],
        totalStudySeconds: 0,
        completedTopicsCount: 0,
        totalEligibleTopicsCount: 14,
        completedRevisionsCount: 0,
      },
      revisions: {
        items: [],
        dueCount: 0,
        overdueCount: 0,
        completedTodayCount: 0,
        recentReviews: [],
      },
      unseenRewards: [],
      eligibleArticles: [],
    }
    if (isDetail) {
      return <ProgressionDetailView data={payload} username="eswar" />
    }
    return (
      <LearningOverviewView
        data={payload}
        displayName="Eswar Chinthakayala"
      />
    )
  }

  return <ProgressionPlaygroundView />
}
