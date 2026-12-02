// @vitest-environment jsdom
import { curatedRoadmaps, evaluateRoadmapProgress, type ConfirmedRewardEvent } from "@rabit/progression"
import { AchievementBadge, LevelEmblem, XpProgressBar } from "@rabit/ui"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest"
import { RoadmapDetailView } from "@/features/learning/components/roadmap-detail-view"
import { ProgressionCurveChart } from "@/features/learning/components/progression-curve-chart"
import { aggregateRewardQueue } from "@/features/learning/rewards/reward-queue"
import { ProgressionPlaygroundView } from "@/features/learning/components/progression-playground-view"
import { RewardPresentationProvider } from "@/features/learning/rewards/reward-provider"

vi.mock("next/navigation", () => ({
  usePathname: () => "/dev/progression",
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}))

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === "undefined") {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  }
})

describe("Phase 19 Progression UI, Geometric SVG Emblems & Reward Engine", () => {
  beforeEach(() => {
    cleanup()
  })

  it("renders deterministic LevelEmblem and AchievementBadge SVG variants across states", () => {
    const { container } = render(
      <div>
        <LevelEmblem level={12} rank="Logic Builder" variant="builder" size={64} animated />
        <AchievementBadge
          emblemKey="hex_double"
          rarity="rare"
          state="in_progress"
          progressRatio={0.5}
          size={48}
          label="Algorithmist"
        />
        <AchievementBadge
          emblemKey="elite_cut"
          rarity="legendary"
          state="secret"
          size={48}
          label="Secret milestone"
        />
        <XpProgressBar currentXpIntoLevel={75} requiredXpForLevel={150} label="Level progress bar" />
      </div>,
    )

    expect(screen.getByRole("img", { name: "Level 12 · Logic Builder" })).toBeTruthy()
    expect(screen.getByRole("img", { name: "Algorithmist" })).toBeTruthy()
    expect(screen.getByRole("img", { name: "Secret milestone" })).toBeTruthy()
    expect(
      screen.getByRole("progressbar", { name: "Level progress bar" }).getAttribute("aria-valuenow"),
    ).toBe("75")
    expect(container.querySelectorAll("svg").length).toBeGreaterThanOrEqual(3)
  })

  it("orders simultaneous reward events by priority and deduplicates presented transactionIds", () => {
    const events: ConfirmedRewardEvent[] = [
      {
        transactionId: "tx-1",
        kind: "xp_gained",
        xpAwarded: 50,
        previousTotalXp: 80,
        newTotalXp: 130,
        previousLevel: 1,
        newLevel: 2,
        previousRankKey: "curious_learner",
        newRankKey: "curious_learner",
        title: "Topic completed",
        subtitle: "Binary Search",
        createdAt: "2026-12-01T10:00:00.000Z",
      },
      {
        transactionId: "tx-2",
        kind: "rank_up",
        xpAwarded: 150,
        previousTotalXp: 130,
        newTotalXp: 280,
        previousLevel: 2,
        newLevel: 5,
        previousRankKey: "curious_learner",
        newRankKey: "code_explorer",
        title: "Rank promoted",
        subtitle: "Code Explorer",
        createdAt: "2026-12-01T10:00:01.000Z",
      },
      {
        transactionId: "tx-3",
        kind: "achievement_unlocked",
        xpAwarded: 25,
        previousTotalXp: 280,
        newTotalXp: 305,
        previousLevel: 5,
        newLevel: 5,
        previousRankKey: "code_explorer",
        newRankKey: "code_explorer",
        title: "First Steps",
        subtitle: "First topic complete",
        createdAt: "2026-12-01T10:00:02.000Z",
      },
    ]

    const seen = new Set<string>(["tx-old"])
    const batch = aggregateRewardQueue(events, seen)
    expect(batch).not.toBeNull()
    expect(batch?.primaryCelebration?.transactionId).toBe("tx-2")
    expect(batch?.totalXpAwarded).toBe(225)
    expect(batch?.latestTotalXp).toBe(305)
    expect(batch?.toastRewards.map((t) => t.transactionId)).toEqual(["tx-3"])

    // Re-evaluating with presented ids suppresses duplicate celebrations
    expect(aggregateRewardQueue(events, new Set(batch?.seenIds))).toBeNull()
  })

  it("supports reduced-motion preview cleanly without throwing or mutating persistence", () => {
    render(
      <RewardPresentationProvider>
        <ProgressionPlaygroundView />
      </RewardPresentationProvider>,
    )

    fireEvent.click(screen.getByRole("button", { name: "Motion: reduced" }))
    fireEvent.click(screen.getByRole("button", { name: /Trigger \+50 XP burst/i }))

    expect(screen.getByText(/230\s+XP \(local fixture\)/i)).toBeTruthy()
    expect(screen.getByRole("status").textContent).toContain("+50 XP")
  })

  it("renders React Flow roadmap canvas, three-dots dropdown menu trigger, and mobile bottom Drawer", () => {
    const r0 = curatedRoadmaps[0]!
    const card = {
      roadmap: r0,
      evaluation: evaluateRoadmapProgress(r0, new Map()),
      enrollment: {
        status: "active" as const,
        targetDate: null,
        enrolledAt: "2026-12-01T12:00:00.000Z",
        completedAt: null,
      },
    }

    render(
      <RoadmapDetailView
        card={card}
        allRoadmaps={[card]}
        dueRevisionsCount={0}
      />,
    )

    expect(
      screen.getByRole("region", { name: `${r0.title} dependency graph` }),
    ).toBeTruthy()
    expect(
      screen.getByRole("button", { name: "Open view and phase options" }),
    ).toBeTruthy()

    fireEvent.click(screen.getByRole("button", { name: "Read topic" }))
    const dialog = screen.getByRole("dialog")
    expect(dialog.getAttribute("data-position")).toBe("drawer")
    expect(dialog.textContent).toContain("Reading Technical Docs Effectively")
  })

  it("renders interactive Recharts ProgressionCurveChart with metric and level range controls", () => {
    const onSelectTarget = vi.fn()
    render(
      <ProgressionCurveChart
        currentLevel={2}
        targetLevel={90}
        onSelectTargetLevel={onSelectTarget}
      />,
    )

    // With targetLevel=90, range automatically shows L1-100
    expect(
      screen.getByRole("img", {
        name: /Interactive per-level step XP progression chart from level 1 to 100/i,
      }),
    ).toBeTruthy()
    expect(screen.getByText("Now: L2")).toBeTruthy()
    expect(screen.getByText("Target: L90")).toBeTruthy()

    fireEvent.click(screen.getByRole("button", { name: "Cumulative" }))
    expect(
      screen.getByRole("img", {
        name: /Interactive cumulative XP progression chart from level 1 to 100/i,
      }),
    ).toBeTruthy()

    fireEvent.click(screen.getByRole("button", { name: "L1–25" }))
    expect(
      screen.getByRole("img", {
        name: /Interactive cumulative XP progression chart from level 1 to 25/i,
      }),
    ).toBeTruthy()
  })
})
