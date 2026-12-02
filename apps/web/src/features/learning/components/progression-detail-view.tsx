"use client"

import {
  developerRanks,
  getActiveRewardRules,
  totalXpForLevel,
  xpRequiredForLevel,
  type RewardMotionPreference,
} from "@rabit/progression"
import {
  Button,
  HelpTooltip,
  LevelEmblem,
  SelectField,
  Switch,
  XpCounter,
  XpProgressBar,
  toast,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import Link from "next/link"
import { useMemo, useState } from "react"
import { useRewards } from "../rewards/reward-provider"
import type { LearningDashboardPayload } from "../types"
import { LearningShell } from "./learning-shell"
import { ProgressionCurveChart } from "./progression-curve-chart"

export function ProgressionDetailView({
  data,
  username,
}: {
  data: LearningDashboardPayload
  username: string | null
}) {
  const { setLocalMotionPreference } = useRewards()
  const [motionPref, setMotionPref] = useState<RewardMotionPreference>(
    data.progression.motionPreference,
  )
  const [publicEnabled, setPublicEnabled] = useState(
    data.progression.publicProfileEnabled,
  )
  const [showLevel, setShowLevel] = useState(data.progression.publicShowLevel)
  const [showRank, setShowRank] = useState(data.progression.publicShowRank)
  const [showStreaks, setShowStreaks] = useState(
    data.progression.publicShowStreaks,
  )
  const [showRoadmaps, setShowRoadmaps] = useState(
    data.progression.publicShowRoadmaps,
  )
  const [savingPrefs, setSavingPrefs] = useState(false)
  const [reconciling, setReconciling] = useState(false)
  const [targetLevel, setTargetLevel] = useState(
    Math.max(10, data.levelBreakdown.level + 2),
  )
  const [ruleFilter, setRuleFilter] = useState("all")

  const activeRules = useMemo(() => getActiveRewardRules(), [])
  const targetCumulative = totalXpForLevel(targetLevel)

  const filteredTx = useMemo(() => {
    if (ruleFilter === "all") return data.recentTransactions
    if (ruleFilter === "achievement") {
      return data.recentTransactions.filter((t) =>
        t.rewardRuleKey.startsWith("achievement."),
      )
    }
    return data.recentTransactions.filter((t) => t.rewardRuleKey === ruleFilter)
  }, [data.recentTransactions, ruleFilter])

  const savePreferences = async (patch: {
    motionPreference?: RewardMotionPreference
    publicProfileEnabled?: boolean
    publicShowLevel?: boolean
    publicShowRank?: boolean
    publicShowStreaks?: boolean
    publicShowRoadmaps?: boolean
  }) => {
    setSavingPrefs(true)
    try {
      const res = await fetch("/api/learning/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      })
      if (res.ok) {
        if (patch.motionPreference) {
          setLocalMotionPreference(patch.motionPreference)
        }
        toast.success("Progression preferences updated")
      } else {
        toast.error("Could not save progression preferences")
      }
    } finally {
      setSavingPrefs(false)
    }
  }

  const handleReconcile = async () => {
    setReconciling(true)
    try {
      const res = await fetch("/api/learning/xp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reconcile" }),
      })
      if (res.ok) {
        const json = (await res.json()) as {
          repaired: boolean
          ledgerTotalXp: number
          projectedLevel: number
        }
        toast.success(
          json.repaired
            ? `Projection synchronized to ledger (${json.ledgerTotalXp} XP, Level ${json.projectedLevel})`
            : `Ledger verified cleanly (${json.ledgerTotalXp} XP · zero drift)`,
        )
      }
    } finally {
      setReconciling(false)
    }
  }

  return (
    <LearningShell
      title="Progression"
      breadcrumb={[
        { label: "Learning", href: "/learning" },
        { label: "Progression" },
      ]}
      roadmaps={data.roadmaps}
      dueRevisionsCount={data.revisions.dueCount + data.revisions.overdueCount}
    >
      <div className="rabit-ws-stack">
        {/* Authoritative Progression Projection Header */}
        <div className="rabit-ws-bevel">
          <div className="rabit-ws-bevel-inner rabit-learn-hero">
            <LevelEmblem
              level={data.levelBreakdown.level}
              rank={data.rank.name}
              variant={data.rank.emblemVariant}
              size={96}
            />
            <div className="rabit-learn-hero-body">
              <span className="rabit-ws-kicker">
                Curve v{data.levelBreakdown.curveVersion} · Authoritative ledger projection
              </span>
              <h1 className="rabit-ws-title">
                Level {data.levelBreakdown.level} · {data.rank.name}
              </h1>
              <p className="rabit-ws-subtitle">{data.rank.description}</p>
              <div className="rabit-learn-hero-meter">
                <div className="rabit-xp-popover-meter-labels" style={{ marginBottom: "0.3rem" }}>
                  <span>
                    <XpCounter
                      value={data.levelBreakdown.totalXp}
                      suffix=" total XP"
                      reducedMotion={motionPref !== "full"}
                    />
                  </span>
                  <span>
                    {data.levelBreakdown.xpIntoLevel} /{" "}
                    {data.levelBreakdown.xpRequiredForCurrentLevel} XP
                  </span>
                </div>
                <XpProgressBar
                  currentXpIntoLevel={data.levelBreakdown.xpIntoLevel}
                  requiredXpForLevel={data.levelBreakdown.xpRequiredForCurrentLevel}
                  animated={motionPref === "full"}
                />
              </div>
            </div>
            <div className="rabit-ws-hero-actions">
              <Button
                variant="outline"
                size="sm"
                loading={reconciling}
                loadingText="Checking ledger…"
                leading={<Icon name="refresh" size={16} />}
                onClick={() => void handleReconcile()}
              >
                Reconcile ledger
              </Button>
            </div>
          </div>
        </div>

        <div className="rabit-learn-split">
          {/* Interactive Level Curve Explorer */}
          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner rabit-ws-stack">
              <div className="rabit-ws-section-head rabit-prog-head-inline">
                <div>
                  <span className="rabit-ws-kicker">
                    Formula: 100 + 25×(L−1) + 5×(L−1)²
                  </span>
                  <h2 className="rabit-ws-section-title">XP progression curve</h2>
                </div>
                <HelpTooltip
                  title="Level curve policy"
                  label="Curve policy"
                  description="Curve changes are versioned and never silently erase earned XP or ranks."
                />
              </div>

              <ProgressionCurveChart
                currentLevel={data.levelBreakdown.level}
                targetLevel={targetLevel}
                reducedMotion={motionPref !== "full"}
                onSelectTargetLevel={(lvl) => setTargetLevel(lvl)}
              />

              <div className="rabit-ws-row-card" style={{ flexWrap: "wrap", gap: "0.75rem" }}>
                <div className="rabit-ws-row-meta" style={{ flex: "1 1 210px" }}>
                  <strong>Target level {targetLevel} calculator</strong>
                  <small>
                    Cumulative required: {targetCumulative.toLocaleString()} XP ·{" "}
                    Step cost: {xpRequiredForLevel(targetLevel)} XP · ~
                    {Math.ceil(targetCumulative / 50).toLocaleString()} topic completions
                  </small>
                </div>
                <div className="rabit-ws-pill-row">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setTargetLevel((v) => Math.max(2, v - 5))}
                  >
                    −5
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setTargetLevel((v) => Math.min(100, v + 5))}
                  >
                    +5
                  </Button>
                </div>
              </div>
            </div>
          </div>

          {/* Motion & Public Profile Preferences */}
          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner rabit-ws-stack">
              <div>
                <span className="rabit-ws-kicker">Reward presentation & privacy</span>
                <h2 className="rabit-ws-section-title">Preferences</h2>
              </div>

              <div className="rabit-ws-study-field">
                <span className="rabit-ws-study-field-label">Reward motion mode</span>
                <div className="rabit-prog-motion-group">
                  {(
                    [
                      { key: "full", label: "Full motion" },
                      { key: "reduced", label: "Reduced motion" },
                      { key: "minimal", label: "Minimal rewards" },
                    ] as const
                  ).map((opt) => (
                    <Button
                      key={opt.key}
                      size="sm"
                      variant={motionPref === opt.key ? "primary" : "outline"}
                      disabled={savingPrefs}
                      onClick={() => {
                        setMotionPref(opt.key)
                        void savePreferences({ motionPreference: opt.key })
                      }}
                    >
                      {opt.label}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="rabit-ws-row-card" style={{ flexWrap: "wrap", gap: "0.75rem" }}>
                <div className="rabit-ws-row-meta" style={{ flex: "1 1 200px" }}>
                  <strong>Public progression profile</strong>
                  <small>
                    Opt-in only. Private notes, reading history, and study
                    sessions are never shared.
                  </small>
                </div>
                <Switch
                  checked={publicEnabled}
                  disabled={savingPrefs}
                  aria-label="Enable public progression profile"
                  onCheckedChange={(checked) => {
                    setPublicEnabled(checked)
                    void savePreferences({ publicProfileEnabled: checked })
                  }}
                />
              </div>

              {publicEnabled && (
                <div className="rabit-ws-list">
                  {[
                    {
                      label: "Show current level",
                      val: showLevel,
                      set: setShowLevel,
                      key: "publicShowLevel",
                    },
                    {
                      label: "Show developer rank",
                      val: showRank,
                      set: setShowRank,
                      key: "publicShowRank",
                    },
                    {
                      label: "Show study streak summary",
                      val: showStreaks,
                      set: setShowStreaks,
                      key: "publicShowStreaks",
                    },
                    {
                      label: "Show completed roadmaps",
                      val: showRoadmaps,
                      set: setShowRoadmaps,
                      key: "publicShowRoadmaps",
                    },
                  ].map((item) => (
                    <div key={item.key} className="rabit-ws-row-card">
                      <span style={{ flex: 1, fontSize: "0.85rem" }}>
                        {item.label}
                      </span>
                      <Switch
                        checked={item.val}
                        disabled={savingPrefs}
                        aria-label={item.label}
                        onCheckedChange={(checked) => {
                          item.set(checked)
                          void savePreferences({ [item.key]: checked })
                        }}
                      />
                    </div>
                  ))}
                  {username && (
                    <Link href={`/u/${username}`}>
                      <Button size="sm" variant="outline">
                        Preview public profile (/u/{username})
                      </Button>
                    </Link>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Developer Rank Ladder & Active Reward Rules */}
        <div className="rabit-learn-split">
          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner rabit-ws-stack">
              <div>
                <span className="rabit-ws-kicker">Motivational learning tiers (non-accredited)</span>
                <h2 className="rabit-ws-section-title">Developer ranks</h2>
              </div>
              <div className="rabit-ws-list">
                {developerRanks.map((r) => {
                  const unlocked = data.levelBreakdown.level >= r.minLevel
                  const current = data.rank.key === r.key
                  return (
                    <div key={r.key} className="rabit-ws-row-card">
                      <LevelEmblem
                        level={r.minLevel}
                        variant={r.emblemVariant}
                        size={32}
                      />
                      <div className="rabit-ws-row-meta" style={{ flex: 1 }}>
                        <strong>
                          {r.name} {current ? "· Current" : ""}
                        </strong>
                        <small>
                          Levels {r.minLevel}
                          {r.maxLevel ? `–${r.maxLevel}` : "+"} · {r.description}
                        </small>
                      </div>
                      <span className="rabit-ws-pill">
                        {unlocked ? "Reached" : `L${r.minLevel}`}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner rabit-ws-stack">
              <div>
                <span className="rabit-ws-kicker">Server-enforced reward registry</span>
                <h2 className="rabit-ws-section-title">Active XP rules</h2>
              </div>
              <div className="rabit-ws-list">
                {activeRules.map((rule) => (
                  <div key={rule.key} className="rabit-ws-row-card">
                    <div className="rabit-ws-row-meta" style={{ flex: 1 }}>
                      <strong>{rule.name}</strong>
                      <small>{rule.deduplicationPolicy}</small>
                    </div>
                    <span className="rabit-ws-pill">+{rule.xpAmount} XP</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Append-only XP Transaction Ledger */}
        <div className="rabit-ws-bevel">
          <div className="rabit-ws-bevel-inner rabit-ws-stack">
            <div className="rabit-ws-section-head">
              <div>
                <span className="rabit-ws-kicker">Append-only audit trail</span>
                <h2 className="rabit-ws-section-title">XP transaction history</h2>
              </div>
              <SelectField
                label="Filter reward source"
                value={ruleFilter}
                valueLabel={
                  [
                    { value: "all", label: "All sources" },
                    { value: "topic.first_completion", label: "Topic completions" },
                    { value: "revision.completed", label: "Spaced revisions" },
                    { value: "study_session.milestone", label: "Focus sessions" },
                    { value: "roadmap.milestone_completed", label: "Milestones" },
                    { value: "roadmap.completed", label: "Roadmaps" },
                    { value: "objective.daily_completed", label: "Daily objectives" },
                    { value: "objective.weekly_completed", label: "Weekly objectives" },
                    { value: "achievement", label: "Achievements" },
                  ].find((o) => o.value === ruleFilter)?.label ?? "All sources"
                }
                onValueChange={setRuleFilter}
                options={[
                  { value: "all", label: "All sources" },
                  { value: "topic.first_completion", label: "Topic completions" },
                  { value: "revision.completed", label: "Spaced revisions" },
                  { value: "study_session.milestone", label: "Focus sessions" },
                  { value: "roadmap.milestone_completed", label: "Milestones" },
                  { value: "roadmap.completed", label: "Roadmaps" },
                  { value: "objective.daily_completed", label: "Daily objectives" },
                  { value: "objective.weekly_completed", label: "Weekly objectives" },
                  { value: "achievement", label: "Achievements" },
                ]}
              />
            </div>

            {filteredTx.length === 0 ? (
              <p className="rabit-ws-subtitle">
                No matching XP ledger transactions recorded yet.
              </p>
            ) : (
              <div className="rabit-ws-list">
                {filteredTx.slice(0, 40).map((tx) => (
                  <div key={tx.id} className="rabit-ws-row-card">
                    <div className="rabit-ws-row-meta" style={{ flex: 1 }}>
                      <strong>{tx.reason}</strong>
                      <small>
                        {tx.rewardRuleKey} (v{tx.rewardRuleVersion}) ·{" "}
                        {new Date(tx.createdAt).toLocaleString()}
                      </small>
                    </div>
                    <span className="rabit-ws-pill">
                      {tx.amount > 0 ? `+${tx.amount}` : tx.amount} XP
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </LearningShell>
  )
}
