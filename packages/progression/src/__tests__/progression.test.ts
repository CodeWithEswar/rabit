import { describe, expect, it } from "vitest"
import {
  aggregateXpByCategory,
  buildSkillGapAndRecommendations,
  buildXpHistorySeries,
  calculateLearningStreak,
  computeLevelFromXp,
  computeNextRevisionSchedule,
  curatedRoadmaps,
  evaluateAchievements,
  evaluateRoadmapProgress,
  findRewardRule,
  getActiveRewardRules,
  resolveRankForLevel,
  totalXpForLevel,
  validateRoadmapDag,
  xpRequiredForLevel,
} from "../index"

describe("@rabit/progression core engine", () => {
  it("computes deterministic level thresholds and multi-level jumps", () => {
    expect(xpRequiredForLevel(1)).toBe(100)
    expect(xpRequiredForLevel(2)).toBe(130)
    expect(xpRequiredForLevel(3)).toBe(170)
    expect(xpRequiredForLevel(4)).toBe(220)
    expect(xpRequiredForLevel(5)).toBe(280)

    expect(totalXpForLevel(1)).toBe(0)
    expect(totalXpForLevel(2)).toBe(100)
    expect(totalXpForLevel(3)).toBe(230)
    expect(totalXpForLevel(5)).toBe(620)

    const atZero = computeLevelFromXp(0)
    expect(atZero.level).toBe(1)
    expect(atZero.xpIntoLevel).toBe(0)
    expect(atZero.xpToNextLevel).toBe(100)

    // Single award bridging from 0 XP to 250 XP advances directly to level 3
    const jump = computeLevelFromXp(250)
    expect(jump.level).toBe(3)
    expect(jump.xpIntoLevel).toBe(20)
    expect(jump.xpToNextLevel).toBe(150)
  })

  it("maps developer ranks accurately across boundaries", () => {
    expect(resolveRankForLevel(1).name).toBe("Curious Learner")
    expect(resolveRankForLevel(5).name).toBe("Code Explorer")
    expect(resolveRankForLevel(10).name).toBe("Logic Builder")
    expect(resolveRankForLevel(20).name).toBe("Algorithmist")
    expect(resolveRankForLevel(50).name).toBe("Knowledge Architect")
    expect(resolveRankForLevel(105).name).toBe("Rabit Elite")
  })

  it("validates curated roadmaps without cycles and evaluates prerequisite locks", () => {
    for (const roadmap of curatedRoadmaps) {
      const check = validateRoadmapDag(roadmap)
      expect(check.valid).toBe(true)
      expect(check.errors).toEqual([])
    }

    // Cycle detection rejects invalid cyclic graphs
    const bad = validateRoadmapDag({
      ...curatedRoadmaps[0]!,
      edges: [
        { id: "c1", fromNodeId: "csf-reading", toNodeId: "csf-asymptotic", required: true },
        { id: "c2", fromNodeId: "csf-asymptotic", toNodeId: "csf-reading", required: true },
      ],
    })
    expect(bad.valid).toBe(false)

    // Evaluating prerequisites unlocks dependent nodes cleanly
    const map = new Map<string, "not_started" | "in_progress" | "completed">([
      ["docs.getting-started.reading", "completed"],
    ])
    const evaluated = evaluateRoadmapProgress(curatedRoadmaps[0]!, map)
    const asym = evaluated.nodes.find((n) => n.id === "csf-asymptotic")!
    const arrays = evaluated.nodes.find((n) => n.id === "csf-arrays")!
    expect(asym.state).toBe("available")
    expect(arrays.state).toBe("locked")
  })

  it("evaluates achievements, timezone streaks, spaced revisions, and skill gaps", () => {
    const ach = evaluateAchievements({
      completedTopicsCount: 1,
      notesCount: 0,
      completedStudySessions900s: 1,
      longestStreakDays: 3,
      completedRoadmapsCount: 0,
      completedRevisionsCount: 0,
      currentLevel: 2,
      algorithmTopicsCompleted: 0,
      dataStructureTopicsCompleted: 0,
      completedObjectivesCount: 0,
    })
    expect(ach.find((a) => a.definition.key === "first_steps")?.qualified).toBe(true)
    expect(ach.find((a) => a.definition.key === "deep_focus")?.qualified).toBe(true)
    expect(ach.find((a) => a.definition.key === "knowledge_keeper")?.qualified).toBe(false)

    const streak = calculateLearningStreak({
      qualifyingDateKeys: ["2026-11-29", "2026-11-30", "2026-12-01"],
      timezone: "UTC",
      referenceNow: new Date("2026-12-01T12:00:00Z"),
    })
    expect(streak.currentStreak).toBe(3)
    expect(streak.longestStreak).toBe(3)
    expect(streak.totalActiveDays).toBe(3)

    const nextRev = computeNextRevisionSchedule({
      currentStep: 1,
      currentRepetitions: 2,
      rating: "good",
      reviewedAt: new Date("2026-12-01T12:00:00Z"),
      previousDueAtIso: "2026-12-01T00:00:00Z",
    })
    expect(nextRev.nextIntervalDays).toBe(7)
    expect(nextRev.nextRepetitions).toBe(3)

    const gap = buildSkillGapAndRecommendations({
      progressByArticle: new Map([["docs.getting-started.reading", "completed"]]),
      enrolledRoadmapIds: ["cs-foundations"],
      preferredSubjects: ["algorithms"],
      revisions: [],
    })
    expect(gap.recommendations[0]?.articleKey).toBe(
      "cs.algorithms.complexity.asymptotic-notation",
    )
  })

  it("filters active vs Phase-21 rules, preserves rest-day streak continuity, and aggregates XP history", () => {
    const active = getActiveRewardRules()
    expect(active.some((r) => r.key === "topic.first_completion")).toBe(true)
    expect(findRewardRule("practice.first_completion")).toBeNull()
    expect(findRewardRule("assessment.completed")).toBeNull()

    // Planned rest day on Sunday (0) keeps streak alive without inflating totalActiveDays
    const streak = calculateLearningStreak({
      qualifyingDateKeys: ["2026-11-28", "2026-11-30"], // Sat Nov 28, Mon Nov 30 (Sun Nov 29 rested)
      restDays: [0],
      timezone: "UTC",
      referenceNow: new Date("2026-12-01T10:00:00Z"),
    })
    expect(streak.totalActiveDays).toBe(2)
    expect(streak.currentStreak).toBe(2)

    const txs = [
      {
        id: "1",
        userId: "u1",
        sourceEventId: null,
        rewardRuleKey: "topic.first_completion",
        rewardRuleVersion: 1,
        sourceType: "article.completed",
        sourceResourceId: "a1",
        amount: 50,
        idempotencyKey: "k1",
        reason: "Completed topic",
        metadata: {},
        createdAt: "2026-11-30T10:00:00.000Z",
      },
      {
        id: "2",
        userId: "u1",
        sourceEventId: null,
        rewardRuleKey: "admin.adjustment",
        rewardRuleVersion: 1,
        sourceType: "admin_adjustment",
        sourceResourceId: null,
        amount: -10,
        idempotencyKey: "k2",
        reason: "Correction",
        metadata: {},
        createdAt: "2026-12-01T10:00:00.000Z",
      },
    ]
    const series = buildXpHistorySeries({
      transactions: txs,
      range: "7d",
      timezone: "UTC",
      referenceNow: new Date("2026-12-01T12:00:00.000Z"),
    })
    expect(series).toHaveLength(7)
    expect(series[series.length - 1]?.cumulativeXp).toBe(40)
    expect(series[series.length - 1]?.adjustmentXp).toBe(-10)

    const cats = aggregateXpByCategory(txs)
    expect(cats.find((c) => c.ruleKey === "topic.first_completion")?.totalXp).toBe(50)
    expect(cats.find((c) => c.isAdjustment)?.totalXp).toBe(-10)
  })
})
