"use client"

import type { AnalyticsRange } from "@rabit/progression"
import { Button } from "@rabit/ui"
import { formatStudyDuration } from "@rabit/workspace"
import { useState } from "react"
import type { LearningDashboardPayload } from "../types"
import { LearningShell } from "./learning-shell"

const RANGES: readonly { value: AnalyticsRange; label: string }[] = [
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "90d", label: "90 days" },
  { value: "all", label: "All time" },
]

export function ProgressionAnalyticsView({
  initialData,
}: {
  initialData: LearningDashboardPayload
}) {
  const [range, setRange] = useState<AnalyticsRange>(initialData.analytics.range)
  const [series, setSeries] = useState(initialData.analytics.series)
  const [byCategory, setByCategory] = useState(initialData.analytics.byCategory)
  const [showTable, setShowTable] = useState(false)
  const [loadingRange, setLoadingRange] = useState(false)

  const handleRangeChange = async (next: AnalyticsRange) => {
    setRange(next)
    setLoadingRange(true)
    try {
      const res = await fetch(`/api/learning/summary?range=${next}`, {
        cache: "no-store",
      })
      if (res.ok) {
        const json = (await res.json()) as LearningDashboardPayload
        setSeries(json.analytics.series)
        setByCategory(json.analytics.byCategory)
      }
    } finally {
      setLoadingRange(false)
    }
  }

  const maxEarned = Math.max(
    1,
    ...series.map((pt) => Math.max(0, pt.earnedXp)),
  )

  return (
    <LearningShell
      title="Analytics"
      breadcrumb={[
        { label: "Learning", href: "/learning" },
        { label: "Analytics" },
      ]}
      roadmaps={initialData.roadmaps}
      dueRevisionsCount={
        initialData.revisions.dueCount + initialData.revisions.overdueCount
      }
    >
      <div className="rabit-ws-stack">
        <div className="rabit-learn-kpi-grid">
          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner">
              <span className="rabit-ws-kicker">Ledger Total XP</span>
              <div className="rabit-ws-kpi-value">
                {initialData.levelBreakdown.totalXp.toLocaleString()}
              </div>
              <div className="rabit-ws-kpi-label">
                Level {initialData.levelBreakdown.level} · {initialData.rank.name}
              </div>
            </div>
          </div>

          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner">
              <span className="rabit-ws-kicker">Topics completed</span>
              <div className="rabit-ws-kpi-value">
                {initialData.analytics.completedTopicsCount} /{" "}
                {initialData.analytics.totalEligibleTopicsCount}
              </div>
              <div className="rabit-ws-kpi-label">Published Knowledge Library</div>
            </div>
          </div>

          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner">
              <span className="rabit-ws-kicker">Study duration</span>
              <div className="rabit-ws-kpi-value">
                {formatStudyDuration(initialData.analytics.totalStudySeconds)}
              </div>
              <div className="rabit-ws-kpi-label">Verified focus sessions</div>
            </div>
          </div>

          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner">
              <span className="rabit-ws-kicker">Revision reviews</span>
              <div className="rabit-ws-kpi-value">
                {initialData.analytics.completedRevisionsCount}
              </div>
              <div className="rabit-ws-kpi-label">Recorded spaced reviews</div>
            </div>
          </div>
        </div>

        {/* Ledger-Derived XP History */}
        <div className="rabit-ws-bevel">
          <div className="rabit-ws-bevel-inner rabit-ws-stack">
            <div className="rabit-ws-section-head">
              <div>
                <span className="rabit-ws-kicker">
                  Derived directly from xp_transactions ({initialData.timezone})
                </span>
                <h1 className="rabit-ws-section-title">XP activity chart</h1>
              </div>
              <div className="rabit-ws-pill-row">
                {RANGES.map((opt) => (
                  <Button
                    key={opt.value}
                    size="sm"
                    variant={range === opt.value ? "primary" : "outline"}
                    disabled={loadingRange}
                    onClick={() => void handleRangeChange(opt.value)}
                  >
                    {opt.label}
                  </Button>
                ))}
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setShowTable((v) => !v)}
                >
                  {showTable ? "Chart view" : "Table view"}
                </Button>
              </div>
            </div>

            {series.length === 0 ? (
              <p className="rabit-ws-subtitle">
                No ledger XP transactions recorded in this window yet.
              </p>
            ) : showTable ? (
              <div className="rabit-ws-list">
                {series.map((pt) => (
                  <div key={pt.dateKey} className="rabit-ws-row-card">
                    <div className="rabit-ws-row-meta" style={{ flex: 1 }}>
                      <strong>{pt.dateKey}</strong>
                      <small>
                        Earned: +{pt.earnedXp} XP
                        {pt.adjustmentXp !== 0
                          ? ` · Adjustment: ${pt.adjustmentXp} XP`
                          : ""}
                      </small>
                    </div>
                    <span className="rabit-ws-pill">
                      Total {pt.cumulativeXp} XP
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div
                className="rabit-chart-bars"
                role="img"
                aria-label="Ledger-derived XP earned per day"
              >
                {series.map((pt) => {
                  const pct =
                    pt.earnedXp > 0
                      ? Math.max(8, Math.round((pt.earnedXp / maxEarned) * 100))
                      : 3
                  return (
                    <div
                      key={pt.dateKey}
                      className="rabit-chart-bar"
                      style={{
                        height: `${pct}%`,
                        opacity: pt.earnedXp > 0 ? 0.92 : 0.2,
                      }}
                      title={`${pt.dateKey}: +${pt.earnedXp} XP earned (Cumulative ${pt.cumulativeXp} XP)`}
                    />
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* Category Breakdown */}
        <div className="rabit-ws-bevel">
          <div className="rabit-ws-bevel-inner rabit-ws-stack">
            <h2 className="rabit-ws-section-title">XP by reward category</h2>
            {byCategory.length === 0 ? (
              <p className="rabit-ws-subtitle">No reward transactions recorded yet.</p>
            ) : (
              <div className="rabit-ws-list">
                {byCategory.map((cat) => (
                  <div key={cat.ruleKey} className="rabit-ws-row-card">
                    <div className="rabit-ws-row-meta" style={{ flex: 1 }}>
                      <strong>
                        {cat.label} {cat.isAdjustment ? "(Adjustment)" : ""}
                      </strong>
                      <small>{cat.count} ledger entry(ies)</small>
                    </div>
                    <span className="rabit-ws-pill">
                      {cat.totalXp > 0 ? `+${cat.totalXp}` : cat.totalXp} XP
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
