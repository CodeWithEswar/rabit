import type {
  LearningProgressRecord,
  LearningProgressState,
  ReadingHistoryRecord,
  StudyTaskRecord,
} from "./contracts"

export interface EligibleArticleSummary {
  articleKey: string
  subjectKey: string
  subjectTitle: string
  title: string
  href: string
  order: number
}

export interface SubjectProgressSummary {
  subjectKey: string
  subjectTitle: string
  totalEligibleTopics: number
  completedTopics: number
  inProgressTopics: number
  completionPercentage: number
}

export interface ContinueLearningSuggestion {
  articleKey: string
  title: string
  subjectKey: string
  subjectTitle: string
  href: string
  reason: "active_task" | "in_progress" | "recent_reading" | "interest_topic"
  reasonLabel: string
  progressState: LearningProgressState
  resumeHeadingKey: string | null
  lastVisitedAt: string | null
}

/** Calculate authentic per-subject progress strictly from eligible published topics. */
export function computeSubjectProgressSummaries(
  eligibleArticles: readonly EligibleArticleSummary[],
  progressRecords: readonly LearningProgressRecord[],
): SubjectProgressSummary[] {
  const byArticle = new Map(progressRecords.map((r) => [r.articleKey, r]))
  const grouped = new Map<
    string,
    {
      subjectTitle: string
      total: number
      completed: number
      inProgress: number
    }
  >()

  for (const article of eligibleArticles) {
    let bucket = grouped.get(article.subjectKey)
    if (!bucket) {
      bucket = {
        subjectTitle: article.subjectTitle,
        total: 0,
        completed: 0,
        inProgress: 0,
      }
      grouped.set(article.subjectKey, bucket)
    }
    bucket.total += 1
    const state = byArticle.get(article.articleKey)?.status ?? "not_started"
    if (state === "completed") bucket.completed += 1
    else if (state === "in_progress") bucket.inProgress += 1
  }

  return Array.from(grouped.entries()).map(([subjectKey, bucket]) => ({
    subjectKey,
    subjectTitle: bucket.subjectTitle,
    totalEligibleTopics: bucket.total,
    completedTopics: bucket.completed,
    inProgressTopics: bucket.inProgress,
    completionPercentage:
      bucket.total > 0 ? Math.round((bucket.completed / bucket.total) * 100) : 0,
  }))
}

/** Deterministic ranking using actual reading history, incomplete topics, tasks, and interests. */
export function buildContinueLearningQueue(options: {
  eligibleArticles: readonly EligibleArticleSummary[]
  progressRecords: readonly LearningProgressRecord[]
  readingHistory: readonly ReadingHistoryRecord[]
  pendingTasks: readonly StudyTaskRecord[]
  preferredSubjects: readonly string[]
  limit?: number
}): ContinueLearningSuggestion[] {
  const limit = options.limit ?? 6
  const articleMap = new Map(
    options.eligibleArticles.map((a) => [a.articleKey, a]),
  )
  const progressMap = new Map(
    options.progressRecords.map((p) => [p.articleKey, p]),
  )
  const historyMap = new Map(
    options.readingHistory.map((h) => [h.articleKey, h]),
  )

  const seen = new Set<string>()
  const queue: ContinueLearningSuggestion[] = []

  const pushIfEligible = (
    articleKey: string,
    reason: ContinueLearningSuggestion["reason"],
    reasonLabel: string,
  ) => {
    if (seen.has(articleKey) || queue.length >= limit) return
    const article = articleMap.get(articleKey)
    if (!article) return
    const prog = progressMap.get(articleKey)?.status ?? "not_started"
    if (prog === "completed") return
    const hist = historyMap.get(articleKey)
    seen.add(articleKey)
    queue.push({
      articleKey: article.articleKey,
      title: article.title,
      subjectKey: article.subjectKey,
      subjectTitle: article.subjectTitle,
      href: hist?.headingKey
        ? `${article.href}#${encodeURIComponent(hist.headingKey)}`
        : article.href,
      reason,
      reasonLabel,
      progressState: prog,
      resumeHeadingKey: hist?.headingKey ?? null,
      lastVisitedAt: hist?.lastVisitedAt ?? null,
    })
  }

  for (const task of options.pendingTasks) {
    if (task.status === "pending" && task.articleKey) {
      pushIfEligible(task.articleKey, "active_task", `Planned task: ${task.title}`)
    }
  }

  const inProgressSorted = [...options.progressRecords]
    .filter((p) => p.status === "in_progress")
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  for (const prog of inProgressSorted) {
    pushIfEligible(prog.articleKey, "in_progress", "Topic in progress")
  }

  const historySorted = [...options.readingHistory].sort((a, b) =>
    b.lastVisitedAt.localeCompare(a.lastVisitedAt),
  )
  for (const hist of historySorted) {
    pushIfEligible(hist.articleKey, "recent_reading", "Recently read")
  }

  const preferredSet = new Set(options.preferredSubjects)
  if (preferredSet.size > 0) {
    for (const article of options.eligibleArticles) {
      if (preferredSet.has(article.subjectKey)) {
        pushIfEligible(article.articleKey, "interest_topic", "Matches learning goal")
      }
    }
  }

  return queue
}
