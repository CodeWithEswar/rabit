"use client"

import { Button, toast } from "@rabit/ui"
import type {
  LearningProgressRecord,
  NotebookRecord,
  ReadingHistoryRecord,
  SubjectProgressSummary,
  WorkspacePreferencesRecord,
} from "@rabit/workspace"
import Link from "next/link"
import { useState } from "react"
import { EmptyState } from "@/components/feedback"
import { WorkspaceShell } from "./workspace-shell"

export function ReadingHistoryView({
  initialHistory,
  initialPreferences,
  articleTitles,
  notebooks,
}: {
  initialHistory: ReadingHistoryRecord[]
  initialPreferences: WorkspacePreferencesRecord
  articleTitles: Record<string, { title: string; href: string; subjectKey: string }>
  notebooks: NotebookRecord[]
}) {
  const [history, setHistory] = useState(initialHistory)
  const [paused, setPaused] = useState(initialPreferences.pauseReadingHistory)

  return (
    <WorkspaceShell
      title="Reading history"
      breadcrumb={[
        { label: "Workspace", href: "/workspace" },
        { label: "Reading history" },
      ]}
      notebooks={notebooks}
      actions={
        <div className="rabit-ws-pill-row">
          <Button
            size="sm"
            variant="outline"
            onClick={async () => {
              const res = await fetch("/api/workspace/preferences", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ pauseReadingHistory: !paused }),
              })
              if (res.ok) {
                setPaused((v) => !v)
                toast.success(
                  !paused ? "Reading history paused" : "Reading history resumed",
                )
              }
            }}
          >
            {paused ? "Resume tracking" : "Pause history"}
          </Button>
          {history.length > 0 && (
            <Button
              size="sm"
              variant="ghost"
              onClick={async () => {
                const res = await fetch("/api/workspace/history", {
                  method: "DELETE",
                })
                if (res.ok) {
                  setHistory([])
                  toast.success("Reading history cleared")
                }
              }}
            >
              Clear history
            </Button>
          )}
        </div>
      }
    >
      <div className="rabit-ws-bevel">
        <div className="rabit-ws-bevel-inner rabit-ws-stack">
          <h1 className="rabit-ws-title">
            Reading history {paused ? "(Tracking paused)" : ""}
          </h1>
          {history.length === 0 ? (
            <EmptyState
              layout="compact"
              illustration="no-progress"
              title="No reading history yet"
              description="No recently read documentation articles recorded."
              action={{ label: "Browse library", href: "/docs" }}
            />
          ) : (
            <div className="rabit-ws-list">
              {history.map((entry) => {
                const art = articleTitles[entry.articleKey]
                const href = art
                  ? entry.headingKey
                    ? `${art.href}#${entry.headingKey}`
                    : art.href
                  : "/docs"
                return (
                  <div key={entry.id} className="rabit-ws-row-card">
                    <Link
                      href={href}
                      className="rabit-ws-row-meta"
                      style={{ flex: 1, textDecoration: "none", color: "inherit" }}
                    >
                      <strong>{art?.title ?? entry.articleKey}</strong>
                      <small>
                        Visits: {entry.visitCount} · Last read{" "}
                        {new Date(entry.lastVisitedAt).toLocaleString()}
                        {entry.headingKey ? ` · #${entry.headingKey}` : ""}
                      </small>
                    </Link>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={async () => {
                        const res = await fetch(
                          `/api/workspace/history?articleKey=${encodeURIComponent(entry.articleKey)}`,
                          { method: "DELETE" },
                        )
                        if (res.ok) {
                          setHistory((prev) =>
                            prev.filter((h) => h.id !== entry.id),
                          )
                        }
                      }}
                    >
                      Remove
                    </Button>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </WorkspaceShell>
  )
}

export function LearningProgressView({
  subjectProgress,
  progressRecords,
  articleTitles,
  notebooks,
}: {
  subjectProgress: SubjectProgressSummary[]
  progressRecords: LearningProgressRecord[]
  articleTitles: Record<string, { title: string; href: string; subjectKey: string }>
  notebooks: NotebookRecord[]
}) {
  const totalEligible = subjectProgress.reduce(
    (s, p) => s + p.totalEligibleTopics,
    0,
  )
  const totalCompleted = subjectProgress.reduce(
    (s, p) => s + p.completedTopics,
    0,
  )

  return (
    <WorkspaceShell
      title="Learning progress"
      breadcrumb={[
        { label: "Workspace", href: "/workspace" },
        { label: "Learning progress" },
      ]}
      notebooks={notebooks}
    >
      <div className="rabit-ws-stack">
        <div className="rabit-ws-bevel">
          <div className="rabit-ws-bevel-inner rabit-ws-hero">
            <div>
              <span className="rabit-ws-kicker">Published topic completion</span>
              <h1 className="rabit-ws-title">
                {totalCompleted} of {totalEligible} eligible topics completed
              </h1>
              <p className="rabit-ws-subtitle">
                Calculated strictly from explicit completed states across
                published Knowledge Library topics. Draft and overview landing
                pages are excluded.
              </p>
            </div>
            <div className="rabit-ws-hero-actions">
              <Link href="/learning">
                <Button variant="primary" size="sm">
                  Learning & XP Hub
                </Button>
              </Link>
              <Link href="/learning/roadmaps">
                <Button variant="outline" size="sm">
                  Roadmaps
                </Button>
              </Link>
              <Link href="/learning/revision">
                <Button variant="outline" size="sm">
                  Spaced revision
                </Button>
              </Link>
            </div>
          </div>
        </div>

        <div className="rabit-ws-grid">
          {subjectProgress.map((sub) => (
            <div key={sub.subjectKey} className="rabit-ws-bevel">
              <div className="rabit-ws-bevel-inner">
                <strong>{sub.subjectTitle}</strong>
                <div className="rabit-ws-kpi-value">
                  {sub.completionPercentage}%
                </div>
                <div className="rabit-ws-kpi-label">
                  {sub.completedTopics} completed · {sub.inProgressTopics} in
                  progress · {sub.totalEligibleTopics} total topics
                </div>
              </div>
            </div>
          ))}
        </div>

        {progressRecords.length > 0 && (
          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner">
              <h2 className="rabit-ws-section-title">Tracked topics</h2>
              <div className="rabit-ws-list" style={{ marginTop: "0.75rem" }}>
                {progressRecords.map((rec) => {
                  const meta = articleTitles[rec.articleKey]
                  return (
                    <Link
                      key={rec.articleKey}
                      href={meta?.href ?? "/docs"}
                      className="rabit-ws-row-card"
                    >
                      <div className="rabit-ws-row-meta">
                        <strong>{meta?.title ?? rec.articleKey}</strong>
                        <small>{rec.subjectKey ?? "general"}</small>
                      </div>
                      <span className="rabit-ws-pill">{rec.status}</span>
                    </Link>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </WorkspaceShell>
  )
}
