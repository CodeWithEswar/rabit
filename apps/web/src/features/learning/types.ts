import type {
  AchievementCategory,
  AchievementRarity,
  AchievementStatus,
  AnalyticsRange,
  ConfirmedRewardEvent,
  EvaluatedRoadmapResult,
  LearningRecommendation,
  ObjectiveRecord,
  PublicProgressionProfile,
  RevisionItemRecord,
  RevisionReviewRecord,
  RoadmapDefinition,
  RoadmapEnrollmentStatus,
  SkillEvidenceSummary,
  SkillGapReport,
  UserProgressionRecord,
  UserStreakRecord,
  XpCategoryBreakdown,
  XpHistoryPoint,
  XpTransactionRecord,
} from "@rabit/progression"

export interface EnrichedAchievementItem {
  key: string
  name: string
  description: string
  category: AchievementCategory
  rarity: AchievementRarity
  iconKey: string
  emblemKey: string
  xpBonus: number
  isSecret: boolean
  status: AchievementStatus
  currentValue: number
  targetValue: number
  unlockedAt: string | null
  isShowcased: boolean
  showcaseOrder: number | null
}

export interface EnrichedRoadmapCard {
  roadmap: RoadmapDefinition
  evaluation: EvaluatedRoadmapResult
  enrollment: {
    status: RoadmapEnrollmentStatus
    targetDate: string | null
    enrolledAt: string
    completedAt: string | null
  } | null
}

export interface RevisionItemWithMeta extends RevisionItemRecord {
  articleTitle: string
  articleHref: string
  subjectTitle: string
  status: "overdue" | "due" | "upcoming"
  noteCount: number
  highlightCount: number
  recentNoteExcerpt: string | null
  recentHighlightQuote: string | null
}

export interface LearningDashboardPayload {
  progression: UserProgressionRecord
  levelBreakdown: {
    curveVersion: number
    level: number
    totalXp: number
    xpIntoLevel: number
    xpRequiredForCurrentLevel: number
    xpToNextLevel: number
    progressRatio: number
  }
  rank: {
    key: string
    name: string
    minLevel: number
    maxLevel: number | null
    description: string
    emblemVariant:
      | "foundation"
      | "explorer"
      | "builder"
      | "algorithmist"
      | "architect"
      | "elite"
    nextRankName: string | null
    nextRankMinLevel: number | null
  }
  streak: UserStreakRecord & {
    sevenDayWindow: Array<{ dateKey: string; active: boolean; isRestDay: boolean }>
    qualifyingDates: string[]
  }
  timezone: string
  dailyStudyMinutes: number | null
  roadmaps: EnrichedRoadmapCard[]
  skills: SkillEvidenceSummary[]
  skillGap: SkillGapReport
  recommendations: LearningRecommendation[]
  achievements: EnrichedAchievementItem[]
  unlockedAchievementsCount: number
  objectives: ObjectiveRecord[]
  recentTransactions: XpTransactionRecord[]
  analytics: {
    range: AnalyticsRange
    series: XpHistoryPoint[]
    byCategory: XpCategoryBreakdown[]
    totalStudySeconds: number
    completedTopicsCount: number
    totalEligibleTopicsCount: number
    completedRevisionsCount: number
  }
  revisions: {
    items: RevisionItemWithMeta[]
    dueCount: number
    overdueCount: number
    completedTodayCount: number
    recentReviews: RevisionReviewRecord[]
  }
  unseenRewards: ConfirmedRewardEvent[]
  eligibleArticles: Array<{
    articleKey: string
    title: string
    href: string
    subjectKey: string
    subjectTitle: string
  }>
}

export type { PublicProgressionProfile }
