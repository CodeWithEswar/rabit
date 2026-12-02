"use client"

import { Button, toast } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import {
  formatStudyDuration,
  type BookmarkRecord,
  type CollectionRecord,
  type HeatmapRange,
  type LearningHeatmapResult,
  type NotebookRecord,
  type NoteSummaryRecord,
  type StudySessionRecord,
  type StudyTaskRecord,
  type WorkspaceMutationProposalRecord,
  type ContinueLearningSuggestion,
  type SubjectProgressSummary,
} from "@rabit/workspace"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { EmptyState } from "@/components/feedback"
import { LearningHeatmap } from "./learning-heatmap"
import {
  WorkspaceQuickCreateDialog,
  type WorkspaceQuickCreateMode,
} from "./workspace-quick-create-dialog"
import { WorkspaceShell } from "./workspace-shell"

export interface WorkspaceSummaryPayload {
  counts: {
    notebooks: number
    notes: number
    bookmarks: number
    collections: number
    highlights: number
    completedTopics: number
    totalEligibleTopics: number
    totalStudySeconds: number
    pendingTasks: number
  }
  studyGoal: {
    dailyStudyMinutes: number | null
    timezone: string
    preferredSubjects: string[]
  }
  activeSession: StudySessionRecord | null
  notebooks: NotebookRecord[]
  recentNotes: NoteSummaryRecord[]
  recentBookmarks: BookmarkRecord[]
  pinnedCollections: CollectionRecord[]
  allCollections: CollectionRecord[]
  continueLearning: ContinueLearningSuggestion[]
  subjectProgress: SubjectProgressSummary[]
  upcomingTasks: StudyTaskRecord[]
  heatmap: LearningHeatmapResult
  pendingProposals: WorkspaceMutationProposalRecord[]
}

export function WorkspaceDashboard({
  displayName,
  initialSummary,
  readOnlyFixture = false,
}: {
  displayName: string
  initialSummary: WorkspaceSummaryPayload
  readOnlyFixture?: boolean
}) {
  const router = useRouter()
  const [summary, setSummary] = useState(initialSummary)
  const [heatmapLoading, setHeatmapLoading] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [dialogMode, setDialogMode] = useState<WorkspaceQuickCreateMode>("note")

  const studyHours = (summary.counts.totalStudySeconds / 3600).toFixed(1)

  const openCreateDialog = (mode: WorkspaceQuickCreateMode) => {
    setDialogMode(mode)
    setDialogOpen(true)
  }

  const handleRangeChange = async (range: HeatmapRange) => {
    if (readOnlyFixture) return
    setHeatmapLoading(true)
    try {
      const res = await fetch(`/api/workspace/summary?range=${range}`, {
        cache: "no-store",
      })
      if (res.ok) {
        const json = (await res.json()) as { summary: WorkspaceSummaryPayload }
        setSummary(json.summary)
      }
    } finally {
      setHeatmapLoading(false)
    }
  }

  const handleProposalDecision = async (
    proposalId: string,
    decision: "approve" | "reject",
  ) => {
    if (readOnlyFixture) return
    const res = await fetch(`/api/workspace/proposals/${proposalId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision }),
    })
    if (res.ok) {
      setSummary((prev) => ({
        ...prev,
        pendingProposals: prev.pendingProposals.filter(
          (p) => p.id !== proposalId,
        ),
      }))
      toast.success(
        decision === "approve" ? "MCP change applied" : "Proposal rejected",
      )
    }
  }

  return (
    <WorkspaceShell
      title="Learning workspace"
      breadcrumb={[
        { label: "Workspace", href: "/workspace" },
        { label: "Overview" },
      ]}
      notebooks={summary.notebooks}
      pinnedCollections={summary.pinnedCollections}
      readOnlyFixture={readOnlyFixture}
      actions={
        <div className="rabit-ws-header-actions">
          <Button
            size="sm"
            variant="outline"
            aria-label="New notebook"
            leading={<Icon name="notebook" size={16} />}
            onClick={() => openCreateDialog("notebook")}
          >
            Notebook
          </Button>
          <Button
            size="sm"
            variant="outline"
            aria-label={summary.activeSession ? "Active timer" : "Start session"}
            leading={<Icon name="clock" size={16} />}
            onClick={() => router.push("/workspace/study")}
          >
            {summary.activeSession ? "Active timer" : "Focus"}
          </Button>
        </div>
      }
    >
      <div className="rabit-ws-stack">
        {/* Personalized hero card */}
        <div className="rabit-ws-bevel">
          <div className="rabit-ws-bevel-inner rabit-ws-hero">
            <div style={{ minWidth: 0 }}>
              <span className="rabit-ws-kicker">Your personal space</span>
              <h1 className="rabit-ws-title">Welcome back, {displayName}</h1>
              <p className="rabit-ws-subtitle">
                {summary.studyGoal.dailyStudyMinutes
                  ? `Current daily target: ${summary.studyGoal.dailyStudyMinutes} minutes · Timezone ${summary.studyGoal.timezone}`
                  : "Organize CS notes, highlights, collections, and focused study sessions."}
              </p>
            </div>
            <div className="rabit-ws-hero-actions">
              <Button
                variant="primary"
                leading={<Icon name="plus" size={16} />}
                onClick={() => openCreateDialog("note")}
              >
                New note
              </Button>
              <Button
                variant="outline"
                aria-label="New collection"
                leading={<Icon name="collections" size={16} />}
                onClick={() => openCreateDialog("collection")}
              >
                Collection
              </Button>
              <Button
                variant="outline"
                leading={<Icon name="calendar" size={16} />}
                onClick={() => openCreateDialog("task")}
              >
                Add task
              </Button>
            </div>
          </div>
        </div>

        <WorkspaceQuickCreateDialog
          open={dialogOpen}
          mode={dialogMode}
          notebooks={summary.notebooks}
          readOnlyFixture={readOnlyFixture}
          onOpenChange={setDialogOpen}
          onChangeMode={setDialogMode}
        />

        {/* Active study session banner if running or paused */}
        {summary.activeSession && (
          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner rabit-ws-hero">
              <div>
                <span className="rabit-ws-kicker">
                  {summary.activeSession.status === "paused"
                    ? "Study session paused"
                    : "Study session running"}
                </span>
                <div className="rabit-ws-kpi-label">
                  {summary.activeSession.sessionType.toUpperCase()} ·{" "}
                  {formatStudyDuration(
                    summary.activeSession.activeDurationSeconds,
                  )}{" "}
                  logged
                </div>
              </div>
              <Link href="/workspace/study">
                <Button size="sm" variant="primary">
                  Open timer
                </Button>
              </Link>
            </div>
          </div>
        )}

        {/* Pending MCP proposals */}
        {summary.pendingProposals.length > 0 && (
          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner">
              <div className="rabit-ws-section-head">
                <h2 className="rabit-ws-section-title">
                  <Icon name="shield" size={16} />
                  <span>
                    Pending MCP workspace approvals (
                    {summary.pendingProposals.length})
                  </span>
                </h2>
              </div>
              <div className="rabit-ws-list">
                {summary.pendingProposals.map((prop) => (
                  <div key={prop.id} className="rabit-ws-row-card">
                    <div className="rabit-ws-row-meta">
                      <strong>{prop.summary}</strong>
                      <small>
                        Requested by {prop.clientName} · {prop.operation}
                      </small>
                    </div>
                    <div className="rabit-ws-pill-row">
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() =>
                          void handleProposalDecision(prop.id, "approve")
                        }
                      >
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          void handleProposalDecision(prop.id, "reject")
                        }
                      >
                        Reject
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Authentic KPI Strip */}
        <div className="rabit-ws-grid">
          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner">
              <span className="rabit-ws-kicker">Learning</span>
              <div className="rabit-ws-kpi-value">
                {summary.counts.completedTopics} /{" "}
                {summary.counts.totalEligibleTopics}
              </div>
              <div className="rabit-ws-kpi-label">Topics completed</div>
            </div>
          </div>
          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner">
              <span className="rabit-ws-kicker">Knowledge</span>
              <div className="rabit-ws-kpi-value">{summary.counts.notes}</div>
              <div className="rabit-ws-kpi-label">
                Personal notes ({summary.counts.notebooks} notebooks)
              </div>
            </div>
          </div>
          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner">
              <span className="rabit-ws-kicker">Focus</span>
              <div className="rabit-ws-kpi-value">{studyHours}h</div>
              <div className="rabit-ws-kpi-label">
                Recorded study time ({summary.counts.pendingTasks} open tasks)
              </div>
            </div>
          </div>
          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner">
              <span className="rabit-ws-kicker">Saved library</span>
              <div className="rabit-ws-kpi-value">
                {summary.counts.bookmarks}
              </div>
              <div className="rabit-ws-kpi-label">
                Bookmarks · {summary.counts.highlights} highlights
              </div>
            </div>
          </div>
        </div>

        {/* Learning activity heatmap */}
        <LearningHeatmap
          heatmap={summary.heatmap}
          loading={heatmapLoading}
          onChangeRange={(range) => void handleRangeChange(range)}
        />

        {/* Two-column workspace sections */}
        <div className="rabit-ws-two-col">
          <div className="rabit-ws-stack">
            <div className="rabit-ws-bevel">
              <div className="rabit-ws-bevel-inner">
                <div className="rabit-ws-section-head">
                  <h2 className="rabit-ws-section-title">
                    <Icon name="book" size={16} />
                    <span>Continue learning</span>
                  </h2>
                  <Button asChild size="sm" variant="outline">
                    <Link href="/workspace/progress">View progress</Link>
                  </Button>
                </div>
                {summary.continueLearning.length === 0 ? (
                  <EmptyState
                    layout="compact"
                    illustration="no-progress"
                    title="No active reading queue"
                    description="Start reading an article in the Knowledge Library to build your resume queue."
                    action={{ label: "Browse docs", href: "/docs" }}
                  />
                ) : (
                  <div className="rabit-ws-list">
                    {summary.continueLearning.map((item) => (
                      <Link
                        key={item.articleKey}
                        href={
                          item.resumeHeadingKey
                            ? `${item.href}#${item.resumeHeadingKey}`
                            : item.href
                        }
                        className="rabit-ws-row-card"
                      >
                        <div className="rabit-ws-row-meta">
                          <strong>{item.title}</strong>
                          <small>
                            {item.subjectTitle} · {item.reasonLabel}
                          </small>
                        </div>
                        <Icon name="arrow" size={16} />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="rabit-ws-bevel">
              <div className="rabit-ws-bevel-inner">
                <div className="rabit-ws-section-head">
                  <h2 className="rabit-ws-section-title">
                    <Icon name="note" size={16} />
                    <span>Recent notes</span>
                  </h2>
                  <Button asChild size="sm" variant="outline">
                    <Link href="/workspace/notebooks">All notebooks</Link>
                  </Button>
                </div>
                {summary.recentNotes.length === 0 ? (
                  <EmptyState
                    layout="compact"
                    illustration="no-notes"
                    title="No personal notes yet"
                    description="Capture Markdown notes, math equations, and code snippets."
                  />
                ) : (
                  <div className="rabit-ws-list">
                    {summary.recentNotes.map((note) => (
                      <Link
                        key={note.id}
                        href={`/workspace/notes/${note.id}`}
                        className="rabit-ws-row-card"
                      >
                        <div className="rabit-ws-row-meta">
                          <strong>{note.title}</strong>
                          <small>
                            {note.excerpt || "Empty Markdown note"} · Rev{" "}
                            {note.revision}
                          </small>
                        </div>
                        <Icon name="arrow" size={16} />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="rabit-ws-stack">
            <div className="rabit-ws-bevel">
              <div className="rabit-ws-bevel-inner">
                <div className="rabit-ws-section-head">
                  <h2 className="rabit-ws-section-title">
                    <Icon name="calendar" size={16} />
                    <span>Upcoming study tasks</span>
                  </h2>
                  <Button asChild size="sm" variant="outline">
                    <Link href="/workspace/planner">Planner</Link>
                  </Button>
                </div>
                {summary.upcomingTasks.length === 0 ? (
                  <EmptyState
                    layout="compact"
                    illustration="nothing-here"
                    title="No upcoming tasks"
                    description="Schedule a focused study block for today or later this week."
                  />
                ) : (
                  <div className="rabit-ws-list">
                    {summary.upcomingTasks.map((task) => (
                      <Link
                        key={task.id}
                        href="/workspace/planner"
                        className="rabit-ws-row-card"
                      >
                        <div className="rabit-ws-row-meta">
                          <strong>{task.title}</strong>
                          <small>
                            {task.plannedDate} · {task.priority} priority
                          </small>
                        </div>
                        <span className="rabit-ws-pill">
                          {task.estimatedMinutes ?? 30}m
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="rabit-ws-bevel">
              <div className="rabit-ws-bevel-inner">
                <div className="rabit-ws-section-head">
                  <h2 className="rabit-ws-section-title">
                    <Icon name="bookmark" size={16} />
                    <span>Recent bookmarks</span>
                  </h2>
                  <Button asChild size="sm" variant="outline">
                    <Link href="/workspace/bookmarks">View all</Link>
                  </Button>
                </div>
                {summary.recentBookmarks.length === 0 ? (
                  <EmptyState
                    layout="compact"
                    illustration="no-bookmarks"
                    title="No bookmarks yet"
                    description="Bookmark documentation articles, notes, or discussions for quick access."
                  />
                ) : (
                  <div className="rabit-ws-list">
                    {summary.recentBookmarks.map((bm) => (
                      <Link
                        key={bm.id}
                        href={bm.href}
                        className="rabit-ws-row-card"
                      >
                        <div className="rabit-ws-row-meta">
                          <strong>{bm.title}</strong>
                          <small>
                            {bm.targetType} · {bm.subtitle || bm.targetKey}
                          </small>
                        </div>
                        <Icon name="arrow" size={16} />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </WorkspaceShell>
  )
}
