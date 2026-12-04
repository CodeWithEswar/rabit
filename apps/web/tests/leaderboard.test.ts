import { describe, expect, it } from "vitest"
import {
  boardFilters,
  completedPeriods,
  parseArchiveId,
} from "@/features/leaderboard/filters"

describe("leaderboard filters", () => {
  const now = new Date("2026-12-03T16:00:00.000Z")

  it("uses UTC Monday and month boundaries for completed periods", () => {
    expect(completedPeriods("weekly", now)[0]).toEqual({
      id: "weekly-2026-11-23",
      start: "2026-11-23T00:00:00.000Z",
      end: "2026-11-30T00:00:00.000Z",
    })
    expect(completedPeriods("monthly", now)[0]?.end).toBe(
      "2026-12-01T00:00:00.000Z",
    )
    expect(
      completedPeriods("monthly", new Date("2027-01-01T00:00:00Z"))[0]?.id,
    ).toBe("monthly-2026-12-01")
  })

  it("accepts only completed, aligned, retained periods", () => {
    expect(parseArchiveId("weekly-2026-11-23", now)?.period).toBe("weekly")
    expect(parseArchiveId("monthly-2026-11-01", now)?.period).toBe("monthly")
    for (const id of [
      "weekly-2026-11-24",
      "weekly-2026-11-30",
      "weekly-2025-11-24",
      "monthly-2026-12-01",
      "monthly-2026-02-30",
      "all-time-2026-11-23",
    ]) {
      expect(parseArchiveId(id, now)).toBeNull()
    }
  })

  it("validates filters and bounds resource use", () => {
    expect(boardFilters.parse({ q: " Alice ", page: "2" })).toMatchObject({
      period: "weekly",
      category: "overall",
      q: "Alice",
      page: 2,
    })
    for (const filters of [
      { category: "practice" },
      { page: "-1" },
      { page: "5001" },
      { q: "a".repeat(81) },
      { version: "invalid" },
    ]) {
      expect(boardFilters.safeParse(filters).success).toBe(false)
    }
  })
})
