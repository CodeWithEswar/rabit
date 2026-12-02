import "server-only"

import {
  evaluateAptitudeAnswer,
  filterTsdQuestions,
  findTsdQuestionById,
  stripQuestionSecrets,
  type AptitudeQuestion,
  type Difficulty,
  type EvaluationOutcome,
  type PublicAptitudeQuestion,
} from "@rabit/aptitude-engine"

export type PracticeMode = "learning" | "topic-practice" | "timed-assessment"

export interface PracticeSubmissionItem {
  questionId: string
  response: string | boolean
  unitOverride?: string
  subResponses?: Record<string, string>
}

export interface PracticeResultSummary {
  totalQuestions: number
  attemptedCount: number
  unansweredCount: number
  correctCount: number
  incorrectCount: number
  /** Accuracy across attempted questions (0-100); null if 0 attempted */
  attemptedAccuracyPercent: number | null
  /** Score across all questions (0-100) */
  totalScorePercent: number
  elapsedSeconds: number
  byLesson: readonly {
    lessonId: string
    total: number
    correct: number
  }[]
  byDifficulty: readonly {
    difficulty: Difficulty
    total: number
    correct: number
  }[]
  items: readonly {
    questionId: string
    lessonId: string
    difficulty: Difficulty
    statement: string
    correct: boolean
    attempted: boolean
    evaluation: EvaluationOutcome
    solutionSummary: string
    solutionSteps: AptitudeQuestion["solutionSteps"]
  }[]
}

export function buildPracticeSessionQuestions(options: {
  lessonId?: string
  difficulty?: Difficulty
  count?: number
  seed?: number
  mode: PracticeMode
  questionIds?: readonly string[]
}): PublicAptitudeQuestion[] {
  let selected: AptitudeQuestion[]
  if (options.questionIds && options.questionIds.length > 0) {
    selected = options.questionIds.flatMap((id) => {
      const found = findTsdQuestionById(id)
      return found ? [found] : []
    })
  } else {
    selected = filterTsdQuestions({
      lessonId: options.lessonId,
      difficulty: options.difficulty,
      count: options.count,
      seed: options.seed,
    })
  }
  const includeHints = options.mode !== "timed-assessment"
  return selected.map((q) => stripQuestionSecrets(q, includeHints))
}

export function checkSingleLearningQuestion(
  submission: PracticeSubmissionItem,
): {
  evaluation: EvaluationOutcome
  solutionSummary: string
  solutionSteps: AptitudeQuestion["solutionSteps"]
} | null {
  const q = findTsdQuestionById(submission.questionId)
  if (!q) return null
  return {
    evaluation: evaluateAptitudeAnswer(q, submission),
    solutionSummary: q.solutionSummary,
    solutionSteps: q.solutionSteps,
  }
}

export function gradePracticeSubmission(options: {
  questionIds: readonly string[]
  submissions: readonly PracticeSubmissionItem[]
  elapsedSeconds: number
}): PracticeResultSummary {
  const subById = new Map(options.submissions.map((s) => [s.questionId, s]))
  const byLessonMap = new Map<string, { total: number; correct: number }>()
  const byDiffMap = new Map<Difficulty, { total: number; correct: number }>()

  const items: PracticeResultSummary["items"][number][] = []
  let attemptedCount = 0
  let correctCount = 0

  for (const qid of options.questionIds) {
    const q = findTsdQuestionById(qid)
    if (!q) continue
    const sub = subById.get(qid)
    const attempted =
      sub !== undefined &&
      (typeof sub.response === "boolean" || String(sub.response).trim().length > 0)

    const evaluation: EvaluationOutcome = attempted
      ? evaluateAptitudeAnswer(q, sub!)
      : {
          questionId: q.id,
          correct: false,
          canonicalExpected: q.solutionSummary,
          feedback: "Not answered.",
        }

    if (attempted) attemptedCount += 1
    if (evaluation.correct) correctCount += 1

    const lStat = byLessonMap.get(q.lessonId) ?? { total: 0, correct: 0 }
    lStat.total += 1
    if (evaluation.correct) lStat.correct += 1
    byLessonMap.set(q.lessonId, lStat)

    const dStat = byDiffMap.get(q.difficulty) ?? { total: 0, correct: 0 }
    dStat.total += 1
    if (evaluation.correct) dStat.correct += 1
    byDiffMap.set(q.difficulty, dStat)

    items.push({
      questionId: q.id,
      lessonId: q.lessonId,
      difficulty: q.difficulty,
      statement: q.statement,
      correct: evaluation.correct,
      attempted,
      evaluation,
      solutionSummary: q.solutionSummary,
      solutionSteps: q.solutionSteps,
    })
  }

  const totalQuestions = items.length
  const unansweredCount = totalQuestions - attemptedCount
  const incorrectCount = attemptedCount - correctCount

  return {
    totalQuestions,
    attemptedCount,
    unansweredCount,
    correctCount,
    incorrectCount,
    attemptedAccuracyPercent:
      attemptedCount === 0
        ? null
        : Math.round((correctCount / attemptedCount) * 100),
    totalScorePercent:
      totalQuestions === 0
        ? 0
        : Math.round((correctCount / totalQuestions) * 100),
    elapsedSeconds: Math.max(0, Math.round(options.elapsedSeconds)),
    byLesson: [...byLessonMap.entries()].map(([lessonId, stats]) => ({
      lessonId,
      ...stats,
    })),
    byDifficulty: [...byDiffMap.entries()].map(([difficulty, stats]) => ({
      difficulty,
      ...stats,
    })),
    items,
  }
}
