import type { RecallRating } from "./contracts"

export const REVISION_SCHEDULER_VERSION = 1 as const
export const REVISION_INTERVAL_LADDER_DAYS = [1, 3, 7, 14, 30, 60] as const

export interface NextRevisionScheduleResult {
  schedulerVersion: number
  nextEaseStep: number
  nextIntervalDays: number
  nextDueAt: string
  nextRepetitions: number
  occurrenceKey: string
}

/**
 * Deterministic bounded interval scheduler (`1d -> 3d -> 7d -> 14d -> 30d -> 60d`)
 * based on self-reported recall feedback (`Again | Hard | Good | Easy`).
 * Explicitly not an automated objective examination engine or FSRS claim.
 */
export function computeNextRevisionSchedule(options: {
  currentStep: number
  currentRepetitions: number
  rating: RecallRating
  reviewedAt?: Date
  previousDueAtIso: string
}): NextRevisionScheduleResult {
  const maxStep = REVISION_INTERVAL_LADDER_DAYS.length - 1
  const safeStep = Math.max(0, Math.min(Math.floor(options.currentStep), maxStep))

  let nextEaseStep = safeStep
  switch (options.rating) {
    case "again":
      nextEaseStep = 0
      break
    case "hard":
      nextEaseStep = Math.max(0, safeStep - 1)
      break
    case "good":
      nextEaseStep = Math.min(maxStep, safeStep + 1)
      break
    case "easy":
      nextEaseStep = Math.min(maxStep, safeStep + 2)
      break
  }

  const nextIntervalDays = REVISION_INTERVAL_LADDER_DAYS[nextEaseStep] ?? 1
  const now = options.reviewedAt ?? new Date()
  const nextDueMs = now.getTime() + nextIntervalDays * 86_400_000

  return {
    schedulerVersion: REVISION_SCHEDULER_VERSION,
    nextEaseStep,
    nextIntervalDays,
    nextDueAt: new Date(nextDueMs).toISOString(),
    nextRepetitions: Math.max(0, options.currentRepetitions) + 1,
    occurrenceKey: options.previousDueAtIso,
  }
}
