"use client"

import {
  AchievementBadge,
  Button,
  HelpTooltip,
  LevelEmblem,
  XpCounter,
  XpProgressBar,
} from "@rabit/ui"
import { Icon, type IconName } from "@rabit/ui/icons"
import { buildLearningHeatmap } from "@rabit/workspace"
import Link from "next/link"
import { EmptyState } from "@/components/feedback"
import { LearningHeatmap } from "@/features/workspace/components/learning-heatmap"
import type { LearningDashboardPayload } from "../types"
import { LearningShell } from "./learning-shell"

export function LearningOverviewView({
  data,
  displayName,
}: {
  data: LearningDashboardPayload
  displayName: string
}) {
  const { progression, levelBreakdown, rank, streak, roadmaps, achievements, objectives } = data
  const nextRecommendation = data.recommendations[0] ?? null
  const recentUnlocked = achievements
    .filter((a) => a.status === "unlocked")
    .slice(0, 4)

  const heatmap = buildLearningHeatmap({
    range: "12m",
    timezone: data.timezone,
    activities: streak.qualifyingDates.map((d) => ({
      occurredAt: `${d}T12:00:00.000Z`,
      studyMinutes: 15,
      eventCount: 1,
    })),
  })

  const activeObjectives = objectives.filter((o) => o.status !== "dismissed")
  const dailyObjs = activeObjectives.filter((o) => o.period === "daily")

  return (
    <LearningShell
      title="Overview"
      breadcrumb={[
        { label: "Learning", href: "/learning" },
        { label: "Progression" },
      ]}
      roadmaps={roadmaps}
      dueRevisionsCount={data.revisions.dueCount + data.revisions.overdueCount}
      continueHref={nextRecommendation?.href ?? "/learning/roadmaps"}
      actions={
        <div className="rabit-ws-header-actions">
          <Link href="/learning/roadmaps">
            <Button
              size="sm"
              variant="outline"
              leading={<Icon name="roadmap" size={16} />}
            >
              Roadmaps
            </Button>
          </Link>
          <Link href="/learning/revision">
            <Button
              size="sm"
              variant="primary"
              leading={<Icon name="refresh" size={16} />}
            >
              Revision
            </Button>
          </Link>
        </div>
      }
    >
      <div className="rabit-ws-stack">
        {/* Developer Rank & Level Hero Card */}
        <div className="rabit-ws-bevel">
          <div className="rabit-ws-bevel-inner rabit-learn-hero">
            <LevelEmblem
              level={levelBreakdown.level}
              rank={rank.name}
              variant={rank.emblemVariant}
              size={96}
            />
            <div className="rabit-learn-hero-body">
              <div className="rabit-learn-hero-kicker">
                <span className="rabit-ws-kicker">
                  Progression · {displayName}
                </span>
                <HelpTooltip
                  title="Developer rank"
                  label="How ranks and XP work"
                  description="Developer ranks are motivational milestones unlocked via completed topics, scheduled revisions, milestones, and verified focus sessions."
                />
              </div>
              <h1 className="rabit-ws-title">
                Level {levelBreakdown.level} · {rank.name}
              </h1>
              <p className="rabit-ws-subtitle">
                {rank.nextRankName
                  ? `Next rank: ${rank.nextRankName} (Level ${rank.nextRankMinLevel})`
                  : "Maximum developer progression rank reached."}
              </p>
              <div className="rabit-learn-hero-meter">
                <div className="rabit-xp-popover-meter-labels" style={{ marginBottom: "0.3rem" }}>
                  <span>Level progress</span>
                  <span>
                    {levelBreakdown.xpIntoLevel} / {levelBreakdown.xpRequiredForCurrentLevel} XP
                  </span>
                </div>
                <XpProgressBar
                  currentXpIntoLevel={levelBreakdown.xpIntoLevel}
                  requiredXpForLevel={levelBreakdown.xpRequiredForCurrentLevel}
                  animated={progression.motionPreference === "full"}
                />
              </div>
            </div>
            <div className="rabit-ws-hero-actions">
              {nextRecommendation && (
                <Link href={nextRecommendation.href}>
                  <Button
                    variant="primary"
                    leading={<Icon name="play" size={16} />}
                  >
                    Continue learning
                  </Button>
                </Link>
              )}
              <Link href="/learning/progression">
                <Button variant="outline">Progression details</Button>
              </Link>
            </div>
          </div>
        </div>

        {/* Core Progression Metrics */}
        <div className="rabit-learn-kpi-grid">
          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner">
              <span className="rabit-ws-kicker">Total XP</span>
              <div className="rabit-ws-kpi-value">
                <XpCounter
                  value={levelBreakdown.totalXp}
                  reducedMotion={progression.motionPreference !== "full"}
                />
              </div>
              <div className="rabit-ws-kpi-label">
                {levelBreakdown.xpToNextLevel} XP to Level {levelBreakdown.level + 1}
              </div>
            </div>
          </div>

          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner">
              <span className="rabit-ws-kicker">Study streak</span>
              <div className="rabit-ws-kpi-value">{streak.currentStreak}</div>
              <div className="rabit-ws-kpi-label">
                Best {streak.longestStreak}d · {streak.totalActiveDays} active days
              </div>
            </div>
          </div>

          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner">
              <span className="rabit-ws-kicker">Achievements</span>
              <div className="rabit-ws-kpi-value">
                {data.unlockedAchievementsCount}
              </div>
              <div className="rabit-ws-kpi-label">
                of {achievements.length} geometric badges
              </div>
            </div>
          </div>

          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner">
              <span className="rabit-ws-kicker">Due revisions</span>
              <div className="rabit-ws-kpi-value">
                {data.revisions.dueCount + data.revisions.overdueCount}
              </div>
              <div className="rabit-ws-kpi-label">
                {data.revisions.completedTodayCount} reviewed today
              </div>
            </div>
          </div>
        </div>

        <div className="rabit-learn-split">
          {/* Active & Curated Roadmaps */}
          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner rabit-ws-stack">
              <div className="rabit-ws-section-head">
                <div>
                  <h2 className="rabit-ws-section-title">Learning roadmaps</h2>
                  <p className="rabit-ws-section-desc">
                    Structured paths backed directly by Knowledge Library topics.
                  </p>
                </div>
                <Link href="/learning/roadmaps">
                  <Button size="sm" variant="ghost">
                    View all
                  </Button>
                </Link>
              </div>

              <div className="rabit-ws-list">
                {roadmaps.map((item) => (
                  <Link
                    key={item.roadmap.id}
                    href={`/learning/roadmaps/${item.roadmap.id}`}
                    className="rabit-ws-row-card"
                  >
                    <div className="rabit-ws-row-meta" style={{ flex: 1 }}>
                      <strong>{item.roadmap.title}</strong>
                      <small>
                        {item.evaluation.completedRequiredCount} /{" "}
                        {item.evaluation.requiredCount} required topics ·{" "}
                        {item.roadmap.difficulty}
                        {item.enrollment ? ` · ${item.enrollment.status}` : ""}
                      </small>
                    </div>
                    <span className="rabit-ws-pill">
                      {item.evaluation.completionPercentage}%
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* Daily Objectives */}
          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner rabit-ws-stack">
              <div className="rabit-ws-section-head">
                <div>
                  <h2 className="rabit-ws-section-title">Daily objectives</h2>
                  <p className="rabit-ws-section-desc">
                    Optional goals earned automatically from real activity.
                  </p>
                </div>
                <Link href="/learning/quests">
                  <Button size="sm" variant="ghost">
                    All goals
                  </Button>
                </Link>
              </div>

              {dailyObjs.length === 0 ? (
                <EmptyState
                  layout="compact"
                  illustration="no-progress"
                  title="No active daily objectives"
                  description="Check the Objectives hub to inspect weekly targets."
                />
              ) : (
                <div className="rabit-ws-list">
                  {dailyObjs.map((obj) => (
                    <Link
                      key={obj.id}
                      href={obj.href}
                      className="rabit-ws-row-card"
                    >
                      <div className="rabit-ws-row-meta" style={{ flex: 1 }}>
                        <strong>{obj.title}</strong>
                        <small>
                          {obj.currentCount} / {obj.targetCount} ·{" "}
                          {obj.status === "completed" ? "Completed" : `+${obj.xpReward} XP`}
                        </small>
                      </div>
                      <span className="rabit-ws-pill">
                        {obj.status === "completed" ? (
                          <Icon name="check" size={12} />
                        ) : (
                          `+${obj.xpReward}`
                        )}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="rabit-learn-split">
          {/* Recommended Next Topic */}
          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner rabit-ws-stack">
              <div className="rabit-ws-section-head">
                <div>
                  <h2 className="rabit-ws-section-title">Recommended next</h2>
                  <p className="rabit-ws-section-desc">
                    {data.skillGap.analysisLabel}
                  </p>
                </div>
                <Link href="/learning/skills">
                  <Button size="sm" variant="ghost">
                    Skill tree
                  </Button>
                </Link>
              </div>

              {data.recommendations.length === 0 ? (
                <EmptyState
                  layout="compact"
                  illustration="no-progress"
                  title="All current roadmap prerequisites completed"
                  description="Explore the Knowledge Library or add spaced revision topics."
                  action={{ label: "Open library", href: "/docs" }}
                />
              ) : (
                <div className="rabit-ws-list">
                  {data.recommendations.slice(0, 3).map((rec) => (
                    <Link
                      key={rec.articleKey}
                      href={rec.href}
                      className="rabit-ws-row-card"
                    >
                      <div className="rabit-ws-row-meta" style={{ flex: 1 }}>
                        <strong>{rec.title}</strong>
                        <small>{rec.reason}</small>
                      </div>
                      <Icon name="arrow" size={16} />
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Recent Achievements */}
          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner rabit-ws-stack">
              <div className="rabit-ws-section-head">
                <div>
                  <h2 className="rabit-ws-section-title">Recent achievements</h2>
                  <p className="rabit-ws-section-desc">
                    Original engraved geometric milestones.
                  </p>
                </div>
                <Link href="/learning/achievements">
                  <Button size="sm" variant="ghost">
                    View all
                  </Button>
                </Link>
              </div>

              {recentUnlocked.length === 0 ? (
                <EmptyState
                  layout="compact"
                  illustration="no-progress"
                  title="No badges unlocked yet"
                  description="Complete your first CS topic or 15-minute focus session to unlock First Steps or Deep Focus."
                  action={{ label: "Browse badges", href: "/learning/achievements" }}
                />
              ) : (
                <div className="rabit-ws-list">
                  {recentUnlocked.map((ach) => (
                    <Link
                      key={ach.key}
                      href="/learning/achievements"
                      className="rabit-ws-row-card"
                    >
                      <AchievementBadge
                        emblemKey={ach.emblemKey}
                        iconName={(ach.iconKey as IconName) || "award"}
                        rarity={ach.rarity}
                        state="unlocked"
                        size={32}
                      />
                      <div className="rabit-ws-row-meta" style={{ flex: 1 }}>
                        <strong>{ach.name}</strong>
                        <small>{ach.description}</small>
                      </div>
                      <span className="rabit-ws-pill">{ach.rarity}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Qualifying Activity Heatmap */}
        <LearningHeatmap heatmap={heatmap} />
      </div>
    </LearningShell>
  )
}
