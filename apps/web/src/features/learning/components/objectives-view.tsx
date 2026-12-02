"use client"

import { Button, XpProgressBar, toast } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import Link from "next/link"
import { useState } from "react"
import { EmptyState } from "@/components/feedback"
import type { LearningDashboardPayload } from "../types"
import { LearningShell } from "./learning-shell"

export function ObjectivesView({ data }: { data: LearningDashboardPayload }) {
  const [objectives, setObjectives] = useState(
    data.objectives.filter((o) => o.status !== "dismissed"),
  )
  const [busyId, setBusyId] = useState<string | null>(null)

  const daily = objectives.filter((o) => o.period === "daily")
  const weekly = objectives.filter((o) => o.period === "weekly")

  const handleDismiss = async (objectiveId: string) => {
    setBusyId(objectiveId)
    try {
      const res = await fetch("/api/learning/objectives", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ objectiveId, action: "dismiss" }),
      })
      if (res.ok) {
        setObjectives((prev) => prev.filter((o) => o.id !== objectiveId))
        toast.success("Objective dismissed")
      }
    } finally {
      setBusyId(null)
    }
  }

  const renderGroup = (
    heading: string,
    sub: string,
    items: typeof objectives,
  ) => (
    <div className="rabit-ws-bevel">
      <div className="rabit-ws-bevel-inner rabit-ws-stack">
        <div>
          <span className="rabit-ws-kicker">{sub}</span>
          <h2 className="rabit-ws-section-title">{heading}</h2>
        </div>
        {items.length === 0 ? (
          <EmptyState
            layout="compact"
            illustration="no-progress"
            title={`No active ${heading.toLowerCase()}`}
            description="Objectives refresh cleanly for each daily or weekly period without penalties."
          />
        ) : (
          <div className="rabit-ws-list">
            {items.map((obj) => (
              <div key={obj.id} className="rabit-ws-row-card" style={{ alignItems: "center" }}>
                <div className="rabit-ws-row-meta" style={{ flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                    <strong>{obj.title}</strong>
                    <span className="rabit-ws-pill">+{obj.xpReward} XP</span>
                    {obj.status === "completed" && (
                      <span className="rabit-ws-pill">Completed</span>
                    )}
                  </div>
                  <small>
                    {obj.description} · {obj.currentCount} / {obj.targetCount} ·
                    Ends {new Date(obj.expiresAt).toLocaleDateString()}
                  </small>
                  <div style={{ maxWidth: "280px", marginTop: "0.35rem" }}>
                    <XpProgressBar
                      size="xs"
                      currentXpIntoLevel={obj.currentCount}
                      requiredXpForLevel={Math.max(1, obj.targetCount)}
                      animated={false}
                    />
                  </div>
                </div>
                <div className="rabit-ws-pill-row">
                  <Link href={obj.href}>
                    <Button size="sm" variant="outline" leading={<Icon name="arrow" size={16} />}>
                      Go
                    </Button>
                  </Link>
                  {obj.status !== "completed" && (
                    <Button
                      size="sm"
                      variant="ghost"
                      loading={busyId === obj.id}
                      onClick={() => void handleDismiss(obj.id)}
                    >
                      Dismiss
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )

  return (
    <LearningShell
      title="Objectives"
      breadcrumb={[
        { label: "Learning", href: "/learning" },
        { label: "Objectives" },
      ]}
      roadmaps={data.roadmaps}
      dueRevisionsCount={data.revisions.dueCount + data.revisions.overdueCount}
    >
      <div className="rabit-ws-stack">
        <div className="rabit-ws-bevel">
          <div className="rabit-ws-bevel-inner">
            <span className="rabit-ws-kicker">Optional goal guidance</span>
            <h1 className="rabit-ws-title">Daily & weekly learning objectives</h1>
            <p className="rabit-ws-subtitle">
              Progress updates automatically when qualifying learning activities complete on the server. Missed objectives carry zero penalties.
            </p>
          </div>
        </div>
        {renderGroup("Daily objectives", "Current local day", daily)}
        {renderGroup("Weekly objectives", "Current ISO week", weekly)}
      </div>
    </LearningShell>
  )
}
