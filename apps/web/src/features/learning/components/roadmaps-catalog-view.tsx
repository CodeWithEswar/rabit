"use client"

import { Button, HelpTooltip, XpProgressBar, toast } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import type { EnrichedRoadmapCard } from "../types"
import { LearningShell } from "./learning-shell"

export function RoadmapsCatalogView({
  roadmaps,
  dueRevisionsCount,
}: {
  roadmaps: readonly EnrichedRoadmapCard[]
  dueRevisionsCount: number
}) {
  const router = useRouter()
  const [busyId, setBusyId] = useState<string | null>(null)
  const [items, setItems] = useState<EnrichedRoadmapCard[]>([...roadmaps])

  const handleEnroll = async (roadmapId: string) => {
    setBusyId(roadmapId)
    try {
      const res = await fetch("/api/learning/roadmaps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roadmapId, action: "enroll" }),
      })
      if (res.ok) {
        const json = (await res.json()) as {
          enrollment: NonNullable<EnrichedRoadmapCard["enrollment"]>
        }
        setItems((prev) =>
          prev.map((item) =>
            item.roadmap.id === roadmapId
              ? { ...item, enrollment: json.enrollment }
              : item,
          ),
        )
        toast.success("Enrolled in roadmap")
        router.refresh()
      } else {
        toast.error("Could not update roadmap enrollment")
      }
    } finally {
      setBusyId(null)
    }
  }

  return (
    <LearningShell
      title="Roadmaps"
      breadcrumb={[
        { label: "Learning", href: "/learning" },
        { label: "Roadmaps" },
      ]}
      roadmaps={items}
      dueRevisionsCount={dueRevisionsCount}
    >
      <div className="rabit-ws-stack">
        <div className="rabit-ws-bevel">
          <div className="rabit-ws-bevel-inner rabit-ws-hero">
            <div>
              <div className="rabit-learn-hero-kicker">
                <span className="rabit-ws-kicker">Curated computer science tracks</span>
                <HelpTooltip
                  title="Progress denominator"
                  label="How roadmap progress is calculated"
                  description="Calculated from completed required topics divided by total required topics. Optional enrichment nodes are tracked separately."
                />
              </div>
              <h1 className="rabit-ws-title">Learning roadmaps</h1>
              <p className="rabit-ws-subtitle">
                Every node links directly to published Knowledge Library guides.
                Public documentation remains accessible even when prerequisites are locked.
              </p>
            </div>
          </div>
        </div>

        <div className="rabit-learn-split">
          {items.map((item) => {
            const { roadmap, evaluation, enrollment } = item
            return (
              <div key={roadmap.id} className="rabit-ws-bevel">
                <div className="rabit-ws-bevel-inner rabit-ws-stack">
                  <div className="rabit-ws-section-head">
                    <div>
                      <span className="rabit-ws-kicker">
                        {roadmap.subject} · {roadmap.difficulty}
                      </span>
                      <h2 className="rabit-ws-section-title">{roadmap.title}</h2>
                    </div>
                    {enrollment && (
                      <span className="rabit-ws-pill">{enrollment.status}</span>
                    )}
                  </div>

                  <p className="rabit-ws-subtitle">{roadmap.description}</p>

                  <div className="rabit-ws-pill-row">
                    <span className="rabit-ws-pill">
                      {evaluation.requiredCount} required topics
                    </span>
                    <span className="rabit-ws-pill">
                      {roadmap.milestones.length} milestones
                    </span>
                    <span className="rabit-ws-pill">
                      ~{roadmap.estimatedHours}h curated
                    </span>
                  </div>

                  <div>
                    <div
                      className="rabit-xp-popover-meter-labels"
                      style={{ marginBottom: "0.3rem" }}
                    >
                      <span>
                        {evaluation.completedRequiredCount} /{" "}
                        {evaluation.requiredCount} required topics
                      </span>
                      <span>{evaluation.completionPercentage}%</span>
                    </div>
                    <XpProgressBar
                      size="sm"
                      currentXpIntoLevel={evaluation.completedRequiredCount}
                      requiredXpForLevel={Math.max(1, evaluation.requiredCount)}
                      animated={false}
                      label={`${roadmap.title} progress`}
                    />
                  </div>

                  <div className="rabit-ws-hero-actions">
                    <Link href={`/learning/roadmaps/${roadmap.id}`}>
                      <Button
                        variant={enrollment ? "primary" : "outline"}
                        trailing={<Icon name="arrow" size={16} />}
                      >
                        {enrollment ? "Open roadmap" : "Explore graph"}
                      </Button>
                    </Link>
                    {!enrollment && (
                      <Button
                        variant="primary"
                        loading={busyId === roadmap.id}
                        loadingText="Updating learning plan…"
                        leading={<Icon name="plus" size={16} />}
                        onClick={() => void handleEnroll(roadmap.id)}
                      >
                        Enroll
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </LearningShell>
  )
}
