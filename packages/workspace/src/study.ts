import {
  WORKSPACE_ABANDONED_SESSION_SECONDS,
  type StudySessionRecord,
  type StudySessionStatus,
} from "./contracts"

const validTransitions: Readonly<
  Record<StudySessionStatus, readonly StudySessionStatus[]>
> = {
  active: ["paused", "completed", "cancelled"],
  paused: ["active", "completed", "cancelled"],
  completed: [],
  cancelled: [],
}

export function canTransitionStudySession(
  from: StudySessionStatus,
  to: StudySessionStatus,
): boolean {
  return validTransitions[from].includes(to)
}

/**
 * Compute live active study seconds from server timestamps + accumulated active intervals.
 * Paused duration is never counted.
 */
export function computeLiveStudyElapsedSeconds(
  session: Pick<
    StudySessionRecord,
    "status" | "activeDurationSeconds" | "lastResumedAt" | "startedAt"
  >,
  nowMs: number = Date.now(),
): number {
  const base = Math.max(0, session.activeDurationSeconds)
  if (session.status !== "active") return base
  const anchorIso = session.lastResumedAt ?? session.startedAt
  const anchorMs = Date.parse(anchorIso)
  if (!Number.isFinite(anchorMs)) return base
  const deltaSeconds = Math.max(0, Math.floor((nowMs - anchorMs) / 1000))
  return base + deltaSeconds
}

export function isStudySessionPotentiallyAbandoned(
  session: Pick<
    StudySessionRecord,
    "status" | "activeDurationSeconds" | "lastResumedAt" | "startedAt"
  >,
  nowMs: number = Date.now(),
): boolean {
  if (session.status !== "active") return false
  const anchorIso = session.lastResumedAt ?? session.startedAt
  const anchorMs = Date.parse(anchorIso)
  if (!Number.isFinite(anchorMs)) return false
  return (nowMs - anchorMs) / 1000 >= WORKSPACE_ABANDONED_SESSION_SECONDS
}

export function computeRemainingCountdownSeconds(
  session: Pick<
    StudySessionRecord,
    "sessionType" | "presetMinutes" | "status" | "activeDurationSeconds" | "lastResumedAt" | "startedAt"
  >,
  nowMs: number = Date.now(),
): number | null {
  if (session.sessionType === "stopwatch" || !session.presetMinutes) return null
  const target = session.presetMinutes * 60
  const elapsed = computeLiveStudyElapsedSeconds(session, nowMs)
  return Math.max(0, target - elapsed)
}

export function formatStudyDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds))
  const hours = Math.floor(s / 3600)
  const mins = Math.floor((s % 3600) / 60)
  const secs = s % 60
  if (hours > 0) {
    return `${hours}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
}

export function formatStudyHoursLabel(totalSeconds: number): string {
  const hours = totalSeconds / 3600
  if (hours >= 10) return `${Math.round(hours)}h`
  if (hours >= 1) return `${hours.toFixed(1)}h`
  const mins = Math.round(totalSeconds / 60)
  return `${mins}m`
}
