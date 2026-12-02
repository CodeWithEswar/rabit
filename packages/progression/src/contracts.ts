export const PROGRESSION_CURVE_VERSION = 1 as const
export const PROGRESSION_MAX_LEVEL = 500 as const
export const MAX_SHOWCASED_ACHIEVEMENTS = 6 as const

export const motionPreferences = ["full", "reduced", "minimal"] as const
export type RewardMotionPreference = (typeof motionPreferences)[number]

export const rankEmblemVariants = [
  "foundation",
  "explorer",
  "builder",
  "algorithmist",
  "architect",
  "elite",
] as const
export type RankEmblemVariant = (typeof rankEmblemVariants)[number]

export interface DeveloperRankDefinition {
  key: string
  name: string
  minLevel: number
  maxLevel: number | null
  description: string
  emblemVariant: RankEmblemVariant
}

export const achievementRarities = [
  "common",
  "uncommon",
  "rare",
  "epic",
  "legendary",
] as const
export type AchievementRarity = (typeof achievementRarities)[number]

export const achievementCategories = [
  "foundations",
  "documentation",
  "algorithms",
  "data-structures",
  "consistency",
  "study-discipline",
  "knowledge-management",
  "milestones",
] as const
export type AchievementCategory = (typeof achievementCategories)[number]

export type AchievementStatus = "locked" | "in_progress" | "unlocked"

export const objectivePeriods = ["daily", "weekly"] as const
export type ObjectivePeriod = (typeof objectivePeriods)[number]

export const objectiveStatuses = [
  "available",
  "in_progress",
  "completed",
  "expired",
  "dismissed",
] as const
export type ObjectiveStatus = (typeof objectiveStatuses)[number]

export const roadmapEnrollmentStatuses = [
  "active",
  "paused",
  "completed",
  "archived",
] as const
export type RoadmapEnrollmentStatus = (typeof roadmapEnrollmentStatuses)[number]

export const roadmapNodeStates = [
  "locked",
  "available",
  "in_progress",
  "completed",
  "optional",
] as const
export type RoadmapNodeState = (typeof roadmapNodeStates)[number]

export const recallRatings = ["again", "hard", "good", "easy"] as const
export type RecallRating = (typeof recallRatings)[number]

export type RewardAnimationKind =
  | "xp_gained"
  | "level_up"
  | "rank_up"
  | "achievement_unlocked"
  | "milestone_completed"
  | "roadmap_completed"
  | "quest_completed"
  | "streak_milestone"

export interface UserProgressionRecord {
  userId: string
  totalXp: number
  currentLevel: number
  currentRankKey: string
  progressionVersion: number
  revision: number
  motionPreference: RewardMotionPreference
  publicProfileEnabled: boolean
  publicShowLevel: boolean
  publicShowRank: boolean
  publicShowStreaks: boolean
  publicShowRoadmaps: boolean
  updatedAt: string
}

export interface XpTransactionRecord {
  id: string
  userId: string
  sourceEventId: string | null
  rewardRuleKey: string
  rewardRuleVersion: number
  sourceType: string
  sourceResourceId: string | null
  amount: number
  idempotencyKey: string
  reason: string
  metadata: Record<string, unknown>
  createdAt: string
}

export interface ConfirmedRewardEvent {
  transactionId: string
  kind: RewardAnimationKind
  xpAwarded: number
  previousTotalXp: number
  newTotalXp: number
  previousLevel: number
  newLevel: number
  previousRankKey: string
  newRankKey: string
  title: string
  subtitle: string
  badgeKey?: string
  rarity?: AchievementRarity
  createdAt: string
}

export interface UserStreakRecord {
  userId: string
  currentStreak: number
  longestStreak: number
  lastQualifyingDate: string | null
  totalActiveDays: number
  restDays: number[]
  updatedAt: string
}

export interface ObjectiveRecord {
  id: string
  userId: string
  objectiveKey: string
  period: ObjectivePeriod
  periodKey: string
  title: string
  description: string
  targetCount: number
  currentCount: number
  xpReward: number
  status: ObjectiveStatus
  href: string
  expiresAt: string
  completedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface RevisionItemRecord {
  id: string
  userId: string
  articleKey: string
  subjectKey: string | null
  intervalDays: number
  easeStep: number
  repetitions: number
  lastRating: RecallRating | null
  dueAt: string
  lastReviewedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface RevisionReviewRecord {
  id: string
  userId: string
  revisionItemId: string
  occurrenceKey: string
  rating: RecallRating
  notes: string
  previousIntervalDays: number
  nextIntervalDays: number
  reviewedAt: string
}

export interface PublicProgressionProfile {
  username: string
  displayName: string
  bio: string | null
  avatarPublicId: string | null
  avatarVersion: number
  level: number | null
  rankKey: string | null
  rankName: string | null
  emblemVariant: RankEmblemVariant | null
  currentStreak: number | null
  longestStreak: number | null
  showcasedAchievements: Array<{
    key: string
    name: string
    description: string
    rarity: AchievementRarity
    emblemKey: string
    iconKey: string
    unlockedAt: string
  }>
  completedRoadmaps: Array<{
    id: string
    title: string
    completedAt: string
  }>
}
