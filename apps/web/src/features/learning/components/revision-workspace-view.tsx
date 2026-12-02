"use client"

import type { ConfirmedRewardEvent, RecallRating } from "@rabit/progression"
import { Button, HelpTooltip, SelectField, Textarea, toast } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMemo, useState } from "react"
import { EmptyState } from "@/components/feedback"
import { useRewards } from "../rewards/reward-provider"
import type { LearningDashboardPayload, RevisionItemWithMeta } from "../types"
import { LearningShell } from "./learning-shell"

const RATINGS: ReadonlyArray<{
  rating: RecallRating
  label: string
  hint: string
}> = [
  { rating: "again", label: "Again", hint: "Reset to 1 day" },
  { rating: "hard", label: "Hard", hint: "Step back" },
  { rating: "good", label: "Good", hint: "Advance ladder" },
  { rating: "easy", label: "Easy", hint: "Jump 2 steps" },
]

export function RevisionWorkspaceView({
  data,
}: {
  data: LearningDashboardPayload
}) {
  const router = useRouter()
  const { triggerConfirmedRewards } = useRewards()
  const [items, setItems] = useState<RevisionItemWithMeta[]>(data.revisions.items)
  const [selectedId, setSelectedId] = useState<string>(
    data.revisions.items.find((i) => i.status !== "upcoming")?.id ??
      data.revisions.items[0]?.id ??
      "",
  )
  const [revealed, setRevealed] = useState(false)
  const [notes, setNotes] = useState("")
  const [submittingRating, setSubmittingRating] = useState<RecallRating | null>(
    null,
  )
  const [addingTopicKey, setAddingTopicKey] = useState(
    data.eligibleArticles[0]?.articleKey ?? "",
  )
  const [addingItem, setAddingItem] = useState(false)

  const dueList = useMemo(
    () => items.filter((i) => i.status === "due" || i.status === "overdue"),
    [items],
  )
  const upcomingList = useMemo(
    () => items.filter((i) => i.status === "upcoming"),
    [items],
  )
  const activeItem =
    items.find((i) => i.id === selectedId) ?? dueList[0] ?? null

  const handleAddTopic = async () => {
    if (!addingTopicKey) return
    setAddingItem(true)
    try {
      const res = await fetch("/api/learning/revision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "create",
          articleKey: addingTopicKey,
        }),
      })
      if (res.ok) {
        toast.success("Topic added to revision queue")
        router.refresh()
      } else {
        toast.error("Could not schedule topic for revision")
      }
    } finally {
      setAddingItem(false)
    }
  }

  const handleSubmitRecall = async (
    rating: RecallRating,
    originEl?: HTMLElement | null,
  ) => {
    if (!activeItem) return
    setSubmittingRating(rating)
    try {
      const res = await fetch("/api/learning/revision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "submit",
          revisionItemId: activeItem.id,
          rating,
          notes: notes.trim(),
        }),
      })
      if (res.ok) {
        const json = (await res.json()) as {
          schedule: { nextIntervalDays: number; nextDueAt: string }
          rewards?: ConfirmedRewardEvent[]
        }
        setItems((prev) =>
          prev.map((it) =>
            it.id === activeItem.id
              ? {
                  ...it,
                  intervalDays: json.schedule.nextIntervalDays,
                  dueAt: json.schedule.nextDueAt,
                  repetitions: it.repetitions + 1,
                  lastRating: rating,
                  status: "upcoming",
                }
              : it,
          ),
        )
        setRevealed(false)
        setNotes("")
        if (json.rewards && json.rewards.length > 0) {
          triggerConfirmedRewards(json.rewards, originEl)
        }
        toast.success(
          `Revision saved · Next review in ${json.schedule.nextIntervalDays} day(s)`,
        )
        router.refresh()
      } else {
        const err = (await res.json()) as { error?: { message?: string } }
        toast.error(err.error?.message ?? "Revision could not be recorded")
      }
    } finally {
      setSubmittingRating(null)
    }
  }

  return (
    <LearningShell
      title="Spaced revision"
      breadcrumb={[
        { label: "Learning", href: "/learning" },
        { label: "Revision" },
      ]}
      roadmaps={data.roadmaps}
      dueRevisionsCount={dueList.length}
    >
      <div className="rabit-ws-stack">
        {/* Queue KPIs & Schedule Trigger */}
        <div className="rabit-ws-bevel">
          <div className="rabit-ws-bevel-inner rabit-ws-stack">
            <div className="rabit-ws-hero">
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                  <span className="rabit-ws-kicker">
                    Deterministic ladder (1d → 3d → 7d → 14d → 30d → 60d)
                  </span>
                  <HelpTooltip
                    title="Recall scheduling"
                    label="Self-reported recall schedule"
                    description="Intervals adapt based on your honest self-reported recall rating (Again/Hard/Good/Easy). Rewards are granted once per due occurrence window."
                  />
                </div>
                <h1 className="rabit-ws-title">Spaced revision workspace</h1>
              </div>
              <div className="rabit-ws-pill-row">
                <SelectField
                  label="Topic to schedule"
                  value={addingTopicKey}
                  onValueChange={setAddingTopicKey}
                  options={data.eligibleArticles.map((a) => ({
                    value: a.articleKey,
                    label: a.title,
                  }))}
                />
                <Button
                  variant="primary"
                  size="sm"
                  loading={addingItem}
                  loadingText="Adding…"
                  leading={<Icon name="plus" size={16} />}
                  onClick={() => void handleAddTopic()}
                >
                  Schedule topic
                </Button>
              </div>
            </div>

            <div className="rabit-learn-kpi-grid">
              <div className="rabit-ws-row-card">
                <div className="rabit-ws-row-meta">
                  <strong>{data.revisions.dueCount}</strong>
                  <small>Due today</small>
                </div>
              </div>
              <div className="rabit-ws-row-card">
                <div className="rabit-ws-row-meta">
                  <strong>{data.revisions.overdueCount}</strong>
                  <small>Overdue</small>
                </div>
              </div>
              <div className="rabit-ws-row-card">
                <div className="rabit-ws-row-meta">
                  <strong>{upcomingList.length}</strong>
                  <small>Upcoming</small>
                </div>
              </div>
              <div className="rabit-ws-row-card">
                <div className="rabit-ws-row-meta">
                  <strong>{data.revisions.completedTodayCount}</strong>
                  <small>Completed today</small>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Active Recall Card vs Due Queue */}
        <div className="rabit-learn-split">
          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner rabit-ws-stack">
              <span className="rabit-ws-kicker">Active recall session</span>
              {!activeItem || activeItem.status === "upcoming" ? (
                <EmptyState
                  layout="compact"
                  illustration="no-progress"
                  title="No due revision selected"
                  description="Schedule a completed topic above or check upcoming reviews on the right."
                />
              ) : (
                <>
                  <div>
                    <span className="rabit-ws-pill">{activeItem.subjectTitle}</span>
                    <h2 className="rabit-ws-title" style={{ marginTop: "0.45rem" }}>
                      {activeItem.articleTitle}
                    </h2>
                    <p className="rabit-ws-subtitle">
                      Recall key definitions, invariants, and complexity bounds before revealing reference materials.
                    </p>
                  </div>

                  {!revealed ? (
                    <Button
                      variant="outline"
                      leading={<Icon name="eye" size={16} />}
                      onClick={() => setRevealed(true)}
                    >
                      Reveal reference material
                    </Button>
                  ) : (
                    <div className="rabit-ws-stack">
                      <div className="rabit-ws-row-card">
                        <div className="rabit-ws-row-meta" style={{ flex: 1 }}>
                          <strong>Official guide reference</strong>
                          <small>
                            {activeItem.noteCount} linked notes ·{" "}
                            {activeItem.highlightCount} highlights
                          </small>
                          {activeItem.recentNoteExcerpt && (
                            <p style={{ marginTop: "0.35rem", fontSize: "0.82rem" }}>
                              Note: {activeItem.recentNoteExcerpt}
                            </p>
                          )}
                          {activeItem.recentHighlightQuote && (
                            <p style={{ marginTop: "0.25rem", fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                              Highlight: &ldquo;{activeItem.recentHighlightQuote}&rdquo;
                            </p>
                          )}
                        </div>
                        <Link href={activeItem.articleHref}>
                          <Button size="sm" variant="outline">
                            Open guide
                          </Button>
                        </Link>
                      </div>

                      <Textarea
                        rows={2}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Optional recall reflection (for your review log)…"
                        aria-label="Revision recall notes"
                      />

                      <div>
                        <span className="rabit-ws-kicker" style={{ display: "block", marginBottom: "0.45rem" }}>
                          Self-reported recall feedback (+25 XP on eligible due review)
                        </span>
                        <div className="rabit-ws-pill-row">
                          {RATINGS.map((opt) => (
                            <Button
                              key={opt.rating}
                              variant={opt.rating === "good" ? "primary" : "outline"}
                              size="sm"
                              loading={submittingRating === opt.rating}
                              loadingText="Saving revision…"
                              disabled={submittingRating !== null}
                              onClick={(e) =>
                                void handleSubmitRecall(opt.rating, e.currentTarget)
                              }
                            >
                              {opt.label}
                            </Button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Due & Upcoming List */}
          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner rabit-ws-stack">
              <h2 className="rabit-ws-section-title">Revision queue</h2>
              {items.length === 0 ? (
                <p className="rabit-ws-subtitle">
                  No spaced revision items scheduled yet.
                </p>
              ) : (
                <div className="rabit-ws-list">
                  {items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className="rabit-ws-row-card"
                      style={{ width: "100%", textAlign: "left" }}
                      onClick={() => {
                        setSelectedId(item.id)
                        setRevealed(false)
                      }}
                    >
                      <div className="rabit-ws-row-meta" style={{ flex: 1 }}>
                        <strong>{item.articleTitle}</strong>
                        <small>
                          Interval {item.intervalDays}d · {item.repetitions} reviews ·
                          Due {new Date(item.dueAt).toLocaleDateString()}
                        </small>
                      </div>
                      <span className="rabit-ws-pill">{item.status}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </LearningShell>
  )
}
