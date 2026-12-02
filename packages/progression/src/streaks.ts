import { toLocalDateKey } from "@rabit/workspace"

export const STREAK_MILESTONE_THRESHOLDS = [3, 7, 14, 30, 60, 100, 365] as const

export const streakMilestoneRewards: Readonly<Record<number, number>> = {
  3: 30,
  7: 75,
  14: 150,
  30: 300,
  60: 500,
  100: 800,
  365: 2000,
}

function parseDateKeyToDayNumber(dateKey: string): number {
  const [y, m, d] = dateKey.split("-").map(Number)
  return Math.floor(Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1) / 86_400_000)
}

function dayNumberToDateKey(dayNum: number): string {
  return new Date(dayNum * 86_400_000).toISOString().slice(0, 10)
}

export interface StreakCalculationResult {
  currentStreak: number
  longestStreak: number
  lastQualifyingDate: string | null
  totalActiveDays: number
  sevenDayWindow: Array<{ dateKey: string; active: boolean; isRestDay: boolean }>
}

/**
 * Pure timezone-safe consecutive qualifying-day streak calculator.
 * Never awards XP or fabricates qualifying days for login/page refresh.
 * Optional configured rest days (0=Sun..6=Sat) preserve streak continuity when explicitly set,
 * without adding to `totalActiveDays`.
 */
export function calculateLearningStreak(options: {
  qualifyingDateKeys: readonly string[]
  timezone?: string | null
  restDays?: readonly number[]
  referenceNow?: Date
}): StreakCalculationResult {
  const tz = options.timezone?.trim() || "UTC"
  const todayKey = toLocalDateKey(options.referenceNow ?? new Date(), tz)
  const todayNum = parseDateKeyToDayNumber(todayKey)
  const activeSet = new Set(options.qualifyingDateKeys)
  const restSet = new Set((options.restDays ?? []).filter((d) => d >= 0 && d <= 6))

  const sortedDays = Array.from(activeSet)
    .map(parseDateKeyToDayNumber)
    .sort((a, b) => a - b)

  let longestStreak = 0
  let run = 0
  let prevDay: number | null = null

  for (const dayNum of sortedDays) {
    if (prevDay === null) {
      run = 1
    } else if (dayNum === prevDay + 1) {
      run += 1
    } else {
      // Check if every intervening gap day is a configured rest day
      let bridged = dayNum > prevDay + 1 && dayNum - prevDay <= 4
      if (bridged) {
        for (let gap = prevDay + 1; gap < dayNum; gap += 1) {
          const dow = new Date(gap * 86_400_000).getUTCDay()
          if (!restSet.has(dow)) {
            bridged = false
            break
          }
        }
      }
      run = bridged ? run + 1 : 1
    }
    if (run > longestStreak) longestStreak = run
    prevDay = dayNum
  }

  // Current streak walks backwards from today (or yesterday / bridged rest day if today not yet completed)
  let currentStreak = 0
  let cursor = todayNum
  if (!activeSet.has(dayNumberToDateKey(cursor))) {
    // Allow yesterday (grace while today is still open) or rest days in between
    cursor -= 1
    while (
      cursor >= todayNum - 3 &&
      !activeSet.has(dayNumberToDateKey(cursor)) &&
      restSet.has(new Date(cursor * 86_400_000).getUTCDay())
    ) {
      cursor -= 1
    }
  }

  if (activeSet.has(dayNumberToDateKey(cursor))) {
    while (cursor >= todayNum - 4000) {
      const k = dayNumberToDateKey(cursor)
      if (activeSet.has(k)) {
        currentStreak += 1
        cursor -= 1
      } else if (restSet.has(new Date(cursor * 86_400_000).getUTCDay())) {
        cursor -= 1
      } else {
        break
      }
    }
  }

  const lastQualifyingDate =
    sortedDays.length > 0 ? dayNumberToDateKey(sortedDays[sortedDays.length - 1]!) : null

  const sevenDayWindow: Array<{
    dateKey: string
    active: boolean
    isRestDay: boolean
  }> = []
  for (let i = 6; i >= 0; i -= 1) {
    const dNum = todayNum - i
    const dateKey = dayNumberToDateKey(dNum)
    const dow = new Date(dNum * 86_400_000).getUTCDay()
    sevenDayWindow.push({
      dateKey,
      active: activeSet.has(dateKey),
      isRestDay: !activeSet.has(dateKey) && restSet.has(dow),
    })
  }

  return {
    currentStreak,
    longestStreak: Math.max(longestStreak, currentStreak),
    lastQualifyingDate,
    totalActiveDays: activeSet.size,
    sevenDayWindow,
  }
}
