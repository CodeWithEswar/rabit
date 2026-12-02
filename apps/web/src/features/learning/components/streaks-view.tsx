"use client"

import {
  STREAK_MILESTONE_THRESHOLDS,
  streakMilestoneRewards,
} from "@rabit/progression"
import { Button, HelpTooltip, toast } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { buildLearningHeatmap } from "@rabit/workspace"
import { useState } from "react"
import { LearningHeatmap } from "@/features/workspace/components/learning-heatmap"
import type { LearningDashboardPayload } from "../types"
import { LearningShell } from "./learning-shell"

const WEEKDAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const

export function StreaksView({ data }: { data: LearningDashboardPayload }) {
  const [restDays, setRestDays] = useState<number[]>(data.streak.restDays)
  const [savingRest, setSavingRest] = useState(false)

  const heatmap = buildLearningHeatmap({
    range: "12m",
    timezone: data.timezone,
    activities: data.streak.qualifyingDates.map((d) => ({
      occurredAt: `${d}T12:00:00.000Z`,
      studyMinutes: 15,
      eventCount: 1,
    })),
  })

  const toggleRestDay = async (dow: number) => {
    const next = restDays.includes(dow)
      ? restDays.filter((d) => d !== dow)
      : restDays.length < 2
        ? [...restDays, dow]
        : null
    if (!next) {
      toast.error("Up to 2 planned weekly rest days may be configured")
      return
    }
    setSavingRest(true)
    try {
      const res = await fetch("/api/learning/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ restDays: next }),
      })
      if (res.ok) {
        setRestDays(next)
        toast.success("Planned rest days updated")
      }
    } finally {
      setSavingRest(false)
    }
  }

  return (
    <LearningShell
      title="Streaks"
      breadcrumb={[
        { label: "Learning", href: "/learning" },
        { label: "Streaks" },
      ]}
      roadmaps={data.roadmaps}
      dueRevisionsCount={data.revisions.dueCount + data.revisions.overdueCount}
    >
      <div className="rabit-ws-stack">
        <div className="rabit-ws-bevel">
          <div className="rabit-ws-bevel-inner rabit-ws-hero">
            <div>
              <div className="rabit-learn-hero-kicker">
                <span className="rabit-ws-kicker">
                  Timezone {data.timezone} · Qualifying learning days only
                </span>
                <HelpTooltip
                  title="Qualifying learning days"
                  label="Streak rules"
                  description="Only completed topics, due spaced revisions, or verified >=15m focus sessions qualify. Logins and refreshes never increment streaks."
                />
              </div>
              <h1 className="rabit-ws-title">Learning consistency</h1>
              <p className="rabit-ws-subtitle">
                Rest days preserve continuity on planned off days without adding
                synthetic active learning days to your total count.
              </p>
            </div>
            <div className="rabit-ws-pill-row">
              <span className="rabit-ws-pill">
                <Icon name="flame" size={16} /> Current: {data.streak.currentStreak}d
              </span>
              <span className="rabit-ws-pill">
                Longest: {data.streak.longestStreak}d
              </span>
              <span className="rabit-ws-pill">
                Total active: {data.streak.totalActiveDays}d
              </span>
            </div>
          </div>
        </div>

        {/* 7-day activity strip & Planned Rest Days */}
        <div className="rabit-learn-split">
          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner rabit-ws-stack">
              <h2 className="rabit-ws-section-title">Last 7 days</h2>
              <div className="rabit-ws-pill-row">
                {data.streak.sevenDayWindow.map((day) => (
                  <div
                    key={day.dateKey}
                    className="rabit-ws-row-card"
                    style={{
                      flex: "1 1 70px",
                      flexDirection: "column",
                      alignItems: "center",
                      textAlign: "center",
                      padding: "0.6rem 0.4rem",
                    }}
                  >
                    <small>{day.dateKey.slice(5)}</small>
                    <strong>
                      {day.active ? "Active" : day.isRestDay ? "Rest" : "—"}
                    </strong>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner rabit-ws-stack">
              <div>
                <h2 className="rabit-ws-section-title">Planned weekly rest days</h2>
                <p className="rabit-ws-subtitle">
                  Optional up to 2 days/week. Preserves continuity without earning XP.
                </p>
              </div>
              <div className="rabit-ws-pill-row">
                {WEEKDAY_NAMES.map((name, idx) => (
                  <Button
                    key={name}
                    size="sm"
                    variant={restDays.includes(idx) ? "primary" : "outline"}
                    disabled={savingRest}
                    onClick={() => void toggleRestDay(idx)}
                  >
                    {name}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <LearningHeatmap heatmap={heatmap} />

        <div className="rabit-ws-bevel">
          <div className="rabit-ws-bevel-inner rabit-ws-stack">
            <h2 className="rabit-ws-section-title">Consistency milestones</h2>
            <div className="rabit-ws-list">
              {STREAK_MILESTONE_THRESHOLDS.map((days) => {
                const reached = data.streak.longestStreak >= days
                const reward = streakMilestoneRewards[days] ?? 75
                return (
                  <div key={days} className="rabit-ws-row-card">
                    <div className="rabit-ws-row-meta" style={{ flex: 1 }}>
                      <strong>{days}-day streak milestone</strong>
                      <small>One-time milestone bonus: +{reward} XP</small>
                    </div>
                    <span className="rabit-ws-pill">
                      {reached ? "Reached" : `${days}d`}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </LearningShell>
  )
}
