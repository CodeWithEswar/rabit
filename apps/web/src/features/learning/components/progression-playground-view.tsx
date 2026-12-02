"use client"

import {
  achievementDefinitions,
  developerRanks,
  type RewardMotionPreference,
} from "@rabit/progression"
import {
  AchievementBadge,
  Button,
  LevelEmblem,
  XpCounter,
  XpProgressBar,
} from "@rabit/ui"
import { Icon, type IconName } from "@rabit/ui/icons"
import { useState } from "react"
import { useRewards } from "../rewards/reward-provider"

const MOTION_MODES: readonly RewardMotionPreference[] = [
  "full",
  "reduced",
  "minimal",
]

export function ProgressionPlaygroundView() {
  const { triggerPlaygroundPreview } = useRewards()
  const [motionMode, setMotionMode] = useState<RewardMotionPreference>("full")
  const [xpAmount, setXpAmount] = useState(50)
  const [demoTotalXp, setDemoTotalXp] = useState(180)
  const [animateEmblem, setAnimateEmblem] = useState(false)

  const triggerXpGain = (originEl: HTMLElement | null) => {
    const prev = demoTotalXp
    const next = prev + xpAmount
    setDemoTotalXp(next)
    triggerPlaygroundPreview(
      [
        {
          transactionId: `pg-xp-${Date.now()}`,
          kind: "xp_gained",
          xpAwarded: xpAmount,
          previousTotalXp: prev,
          newTotalXp: next,
          previousLevel: 2,
          newLevel: 2,
          previousRankKey: "curious_learner",
          newRankKey: "curious_learner",
          title: "Topic completed (Playground)",
          subtitle: "Non-persisted animation preview",
          createdAt: new Date().toISOString(),
        },
      ],
      { motionOverride: motionMode, origin: originEl },
    )
  }

  const triggerLevelUp = (multi: boolean, originEl: HTMLElement | null) => {
    setAnimateEmblem(true)
    setTimeout(() => setAnimateEmblem(false), 1200)
    triggerPlaygroundPreview(
      [
        {
          transactionId: `pg-lvl-${Date.now()}`,
          kind: multi ? "rank_up" : "level_up",
          xpAwarded: multi ? 500 : 150,
          previousTotalXp: multi ? 450 : 90,
          newTotalXp: multi ? 1420 : 240,
          previousLevel: multi ? 4 : 1,
          newLevel: multi ? 8 : 2,
          previousRankKey: "curious_learner",
          newRankKey: multi ? "code_explorer" : "curious_learner",
          title: multi ? "Rank promoted" : "Level unlocked",
          subtitle: "Playground preview only — no DB mutation",
          createdAt: new Date().toISOString(),
        },
      ],
      { motionOverride: motionMode, origin: originEl },
    )
  }

  const triggerAchievement = (originEl: HTMLElement | null) => {
    triggerPlaygroundPreview(
      [
        {
          transactionId: `pg-ach-${Date.now()}`,
          kind: "achievement_unlocked",
          xpAwarded: 120,
          previousTotalXp: demoTotalXp,
          newTotalXp: demoTotalXp + 120,
          previousLevel: 5,
          newLevel: 5,
          previousRankKey: "code_explorer",
          newRankKey: "code_explorer",
          title: "Algorithmist",
          subtitle: "Completed core searching and sorting milestones",
          badgeKey: "lattice_nodes",
          rarity: "rare",
          createdAt: new Date().toISOString(),
        },
      ],
      { motionOverride: motionMode, origin: originEl },
    )
  }

  return (
    <div className="rabit-app-shell" style={{ padding: "1.5rem" }}>
      <div style={{ maxWidth: "1040px", margin: "0 auto", width: "100%" }} className="rabit-ws-stack">
        <div className="rabit-ws-bevel">
          <div className="rabit-ws-bevel-inner rabit-ws-stack">
            <span className="rabit-ws-kicker">
              Development-only fixture · Zero production persistence
            </span>
            <h1 className="rabit-ws-title">
              Phase 19 Progression & Reward Animation Playground
            </h1>
            <div className="rabit-ws-pill-row" style={{ flexWrap: "wrap", gap: "0.5rem" }}>
              {MOTION_MODES.map((m) => (
                <Button
                  key={m}
                  size="sm"
                  variant={motionMode === m ? "primary" : "outline"}
                  onClick={() => setMotionMode(m)}
                >
                  Motion: {m}
                </Button>
              ))}
              {[25, 50, 150, 500].map((amt) => (
                <Button
                  key={amt}
                  size="sm"
                  variant={xpAmount === amt ? "primary" : "outline"}
                  onClick={() => setXpAmount(amt)}
                >
                  +{amt} XP
                </Button>
              ))}
            </div>

            <div className="rabit-ws-pill-row" style={{ flexWrap: "wrap", gap: "0.55rem" }}>
              <Button
                variant="primary"
                leading={<Icon name="sparkles" size={16} />}
                onClick={(e) => triggerXpGain(e.currentTarget)}
              >
                Trigger +{xpAmount} XP burst
              </Button>
              <Button
                variant="outline"
                onClick={(e) => triggerLevelUp(false, e.currentTarget)}
              >
                Single level-up
              </Button>
              <Button
                variant="outline"
                onClick={(e) => triggerLevelUp(true, e.currentTarget)}
              >
                Multi-level + Rank-up
              </Button>
              <Button
                variant="outline"
                onClick={(e) => triggerAchievement(e.currentTarget)}
              >
                Achievement unlock
              </Button>
            </div>

            <div style={{ maxWidth: "420px", marginTop: "0.35rem" }}>
              <div className="rabit-xp-popover-meter-labels" style={{ marginBottom: "0.25rem" }}>
                <XpCounter
                  value={demoTotalXp}
                  suffix=" XP (local fixture)"
                  reducedMotion={motionMode !== "full"}
                />
                <span>{demoTotalXp % 200} / 200 XP</span>
              </div>
              <XpProgressBar
                currentXpIntoLevel={demoTotalXp % 200}
                requiredXpForLevel={200}
                rewardDelta={xpAmount}
                animated={motionMode === "full"}
              />
            </div>
          </div>
        </div>

        {/* Geometric Level Emblems across Rank Tiers */}
        <div className="rabit-ws-bevel">
          <div className="rabit-ws-bevel-inner rabit-ws-stack">
            <h2 className="rabit-ws-section-title">
              Geometric SVG level emblems (Foundation → Elite)
            </h2>
            <div className="rabit-ws-pill-row" style={{ gap: "1.25rem", flexWrap: "wrap" }}>
              {developerRanks.slice(0, 6).map((r) => (
                <div
                  key={r.key}
                  style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.4rem" }}
                >
                  <LevelEmblem
                    level={r.minLevel}
                    rank={r.name}
                    variant={r.emblemVariant}
                    size={64}
                    animated={animateEmblem}
                  />
                  <small>{r.name}</small>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Achievement Rarity & Visual State Matrix */}
        <div className="rabit-ws-bevel">
          <div className="rabit-ws-bevel-inner rabit-ws-stack">
            <h2 className="rabit-ws-section-title">
              Achievement badge states & rarity tiers
            </h2>
            <div className="rabit-ach-grid">
              {achievementDefinitions.slice(0, 6).map((def, idx) => {
                const state =
                  idx === 0
                    ? "unlocked"
                    : idx === 1
                      ? "in_progress"
                      : idx === 5
                        ? "secret"
                        : "locked"
                return (
                  <div key={def.key} className="rabit-ach-card" data-unlocked={state === "unlocked" ? "true" : undefined}>
                    <AchievementBadge
                      emblemKey={def.emblemKey}
                      iconName={(def.iconKey as IconName) || "award"}
                      rarity={def.rarity}
                      state={state}
                      progressRatio={0.6}
                      size={48}
                    />
                    <div>
                      <span className="rabit-ws-pill">
                        {def.rarity} · {state}
                      </span>
                      <strong style={{ display: "block", marginTop: "0.25rem" }}>
                        {state === "secret" ? "Secret badge" : def.name}
                      </strong>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
