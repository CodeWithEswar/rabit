import type {
  ObjectiveRecord,
  RecallRating,
  RevisionItemRecord,
  RevisionReviewRecord,
  RoadmapEnrollmentStatus,
  UserProgressionRecord,
  UserStreakRecord,
  XpTransactionRecord,
} from "@rabit/progression"
import type { LearningProgressState } from "@rabit/workspace"
import { McpPolicyError, type ToolHandlerContext } from "../../contracts"

export interface LearningMcpProgressionSummary {
  progression: UserProgressionRecord
  xpTransactions: XpTransactionRecord[]
  progressByArticle: Record<string, LearningProgressState>
  enrollments: Array<{
    roadmapId: string
    status: RoadmapEnrollmentStatus
    targetDate: string | null
    enrolledAt: string
    completedAt: string | null
  }>
  unlockedAchievements: Array<{
    achievementKey: string
    rarity: string
    unlockedAt: string
    isShowcased: boolean
  }>
  achievementProgress: Array<{
    achievementKey: string
    currentValue: number
    targetValue: number
  }>
  objectives: ObjectiveRecord[]
  streak: UserStreakRecord & { qualifyingDates: string[] }
  timezone: string
  dailyStudyMinutes: number | null
  preferredSubjects: string[]
  revisionItems: RevisionItemRecord[]
  revisionReviews: RevisionReviewRecord[]
}

export interface LearningMcpAdapter {
  isConfigured: () => boolean
  getSummary: (userId: string) => Promise<LearningMcpProgressionSummary>
  listXpTransactions: (
    userId: string,
    options?: { limit?: number; offset?: number; ruleKey?: string },
  ) => Promise<{ transactions: XpTransactionRecord[]; total: number }>
  mutateRoadmapEnrollment: (
    userId: string,
    input: {
      roadmapId: string
      action: "enroll" | "pause" | "resume" | "archive" | "restart" | "set_target"
      targetDate?: string | null
    },
  ) => Promise<{
    roadmapId: string
    status: RoadmapEnrollmentStatus
    targetDate: string | null
    enrolledAt: string
    completedAt: string | null
  }>
  dismissObjective: (userId: string, objectiveId: string) => Promise<boolean>
  updateLearningTargets: (
    userId: string,
    input: {
      dailyStudyMinutes?: 0 | 15 | 30 | 60
      preferredSubjects?: string[]
      restDays?: number[]
    },
  ) => Promise<{
    dailyStudyMinutes: number | null
    preferredSubjects: string[]
    restDays: number[]
  }>
  createRevisionItem: (
    userId: string,
    input: { articleKey: string; subjectKey?: string | null },
  ) => Promise<RevisionItemRecord>
  submitRevisionFeedback: (
    userId: string,
    input: {
      revisionItemId: string
      rating: RecallRating
      notes?: string
      userConfirmedRecall: boolean
    },
  ) => Promise<{
    review: RevisionReviewRecord
    item: RevisionItemRecord
    xpAwarded: number
  }>
}

export function requireLearningActor(
  adapter: LearningMcpAdapter | undefined,
  ctx: ToolHandlerContext,
): { adapter: LearningMcpAdapter; userId: string } {
  if (!adapter || !adapter.isConfigured()) {
    throw new McpPolicyError(
      "SERVICE_UNAVAILABLE",
      "Learning progression persistence is unavailable on this transport.",
      503,
    )
  }
  const principal = ctx.request.principal
  if (!principal.authenticated || !principal.userId) {
    throw new McpPolicyError(
      "UNAUTHENTICATED",
      "Authentication required to access personal learning progression.",
      401,
    )
  }
  return { adapter, userId: principal.userId }
}

export function createDiscoveryLearningAdapter(): LearningMcpAdapter {
  const unavailable = () => {
    throw new McpPolicyError(
      "SERVICE_UNAVAILABLE",
      "Learning persistence adapter is running in discovery-only mode.",
      503,
    )
  }
  return {
    isConfigured: () => true,
    getSummary: unavailable,
    listXpTransactions: unavailable,
    mutateRoadmapEnrollment: unavailable,
    dismissObjective: unavailable,
    updateLearningTargets: unavailable,
    createRevisionItem: unavailable,
    submitRevisionFeedback: unavailable,
  }
}
