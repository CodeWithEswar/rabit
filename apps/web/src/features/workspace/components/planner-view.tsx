"use client"

import {
  AlertDialog,
  Button,
  Checkbox,
  DatePickerField,
  Dialog,
  IconButton,
  Input,
  SelectField,
  Textarea,
  Tooltip,
  toast,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import type {
  NotebookRecord,
  StudyTaskPriority,
  StudyTaskRecord,
} from "@rabit/workspace"
import { useMemo, useState } from "react"
import { EmptyState } from "@/components/feedback"
import { WorkspaceShell } from "./workspace-shell"

type TaskFilterView = "today" | "upcoming" | "completed" | "all"
type LayoutMode = "grid" | "row"

const PRIORITY_LABELS: Record<StudyTaskPriority, string> = {
  low: "Low priority",
  medium: "Medium priority",
  high: "High priority",
}

const DURATION_CHIPS = [15, 25, 30, 45, 60] as const

function PlannerTaskDialog({
  open,
  mode,
  initialTask,
  defaultDateKey,
  submitting,
  onOpenChange,
  onSubmit,
}: {
  open: boolean
  mode: "create" | "edit"
  initialTask?: StudyTaskRecord | null
  defaultDateKey: string
  submitting: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (payload: {
    title: string
    description: string
    plannedDate: string
    priority: StudyTaskPriority
    estimatedMinutes: number
  }) => void
}) {
  const [title, setTitle] = useState(initialTask?.title ?? "")
  const [description, setDescription] = useState(initialTask?.description ?? "")
  const [plannedDate, setPlannedDate] = useState(
    initialTask?.plannedDate ?? defaultDateKey,
  )
  const [priority, setPriority] = useState<StudyTaskPriority>(
    initialTask?.priority ?? "medium",
  )
  const [estimatedMinutes, setEstimatedMinutes] = useState(
    initialTask?.estimatedMinutes ?? 30,
  )

  const handleConfirm = () => {
    const clean = title.trim()
    if (!clean || submitting) return
    onSubmit({
      title: clean,
      description: description.trim(),
      plannedDate,
      priority,
      estimatedMinutes: Math.max(5, Math.min(480, estimatedMinutes || 30)),
    })
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!submitting) onOpenChange(next)
      }}
      title={mode === "create" ? "Add study task" : "Edit study task"}
      description="Schedule a focused study block on your workspace planner."
      responsiveSheet
    >
      <div className="rabit-ws-dialog-stack">
        <div className="rabit-ws-study-field">
          <label
            htmlFor="planner-dialog-title"
            className="rabit-ws-study-field-label"
          >
            Title
          </label>
          <Input
            id="planner-dialog-title"
            placeholder="e.g. Trace Selection Sort invariants"
            disabled={submitting}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && title.trim()) {
                e.preventDefault()
                handleConfirm()
              }
            }}
          />
        </div>

        <div className="rabit-ws-dialog-row">
          <div className="rabit-ws-study-field">
            <span className="rabit-ws-study-field-label">Planned date</span>
            <DatePickerField
              label="Planned date"
              disabled={submitting}
              value={plannedDate}
              onValueChange={setPlannedDate}
            />
          </div>

          <div className="rabit-ws-study-field">
            <span className="rabit-ws-study-field-label">Priority</span>
            <SelectField
              label="Task priority"
              value={priority}
              valueLabel={PRIORITY_LABELS[priority]}
              disabled={submitting}
              onValueChange={(v) => setPriority(v as StudyTaskPriority)}
              options={[
                { value: "low", label: "Low priority" },
                { value: "medium", label: "Medium priority" },
                { value: "high", label: "High priority" },
              ]}
            />
          </div>
        </div>

        <div className="rabit-ws-study-field">
          <span className="rabit-ws-study-field-label">
            Estimate (minutes)
          </span>
          <div className="rabit-ws-pill-row" style={{ flexWrap: "wrap" }}>
            {DURATION_CHIPS.map((mins) => (
              <Button
                key={mins}
                size="sm"
                variant={estimatedMinutes === mins ? "primary" : "outline"}
                disabled={submitting}
                onClick={() => setEstimatedMinutes(mins)}
              >
                {mins}m
              </Button>
            ))}
            <Input
              type="number"
              min={5}
              max={480}
              step={5}
              style={{ width: "86px" }}
              aria-label="Estimated minutes"
              disabled={submitting}
              value={estimatedMinutes}
              onChange={(e) => setEstimatedMinutes(Number(e.target.value) || 30)}
            />
          </div>
        </div>

        <div className="rabit-ws-study-field">
          <label
            htmlFor="planner-dialog-notes"
            className="rabit-ws-study-field-label"
          >
            Notes (optional)
          </label>
          <Textarea
            id="planner-dialog-notes"
            rows={2}
            disabled={submitting}
            placeholder="Key concepts or exercises to cover…"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="rabit-ws-dialog-footer">
          <Button
            variant="outline"
            disabled={submitting}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={!title.trim() || submitting}
            loading={submitting}
            loadingText={mode === "create" ? "Adding…" : "Saving…"}
            leading={<Icon name={mode === "create" ? "plus" : "check"} size={16} />}
            onClick={handleConfirm}
          >
            {mode === "create" ? "Add task" : "Save"}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}

export function PlannerView({
  initialTasks,
  notebooks,
  todayDateKey,
  readOnlyFixture = false,
}: {
  initialTasks: StudyTaskRecord[]
  notebooks: NotebookRecord[]
  todayDateKey: string
  readOnlyFixture?: boolean
}) {
  const [tasks, setTasks] = useState(initialTasks)
  const [search, setSearch] = useState("")
  const [view, setView] = useState<TaskFilterView>("upcoming")
  const [priorityFilter, setPriorityFilter] = useState<string>("all")
  const [layoutMode, setLayoutMode] = useState<LayoutMode>("row")

  const [createOpen, setCreateOpen] = useState(false)
  const [editTask, setEditTask] = useState<StudyTaskRecord | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<StudyTaskRecord | null>(null)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return tasks.filter((t) => {
      if (t.status === "cancelled") return false
      if (view === "today" && !(t.status === "pending" && t.plannedDate <= todayDateKey)) {
        return false
      }
      if (view === "upcoming" && t.status !== "pending") return false
      if (view === "completed" && t.status !== "completed") return false
      if (priorityFilter !== "all" && t.priority !== priorityFilter) {
        return false
      }
      if (q) {
        return (
          t.title.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [priorityFilter, search, tasks, todayDateKey, view])

  const pendingCount = useMemo(
    () => tasks.filter((t) => t.status === "pending").length,
    [tasks],
  )
  const completedCount = useMemo(
    () => tasks.filter((t) => t.status === "completed").length,
    [tasks],
  )

  const handleCreateTask = async (payload: {
    title: string
    description: string
    plannedDate: string
    priority: StudyTaskPriority
    estimatedMinutes: number
  }) => {
    if (readOnlyFixture) {
      const now = new Date().toISOString()
      setTasks((prev) => [
        {
          id: `fixture-task-${Date.now()}`,
          userId: "dev-user",
          title: payload.title,
          description: payload.description,
          subjectKey: null,
          articleKey: null,
          noteId: null,
          plannedDate: payload.plannedDate,
          scheduledAt: null,
          estimatedMinutes: payload.estimatedMinutes,
          priority: payload.priority,
          status: "pending",
          completedAt: null,
          createdAt: now,
          updatedAt: now,
        },
        ...prev,
      ])
      setCreateOpen(false)
      toast.success("Study task added (preview)")
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch("/api/workspace/planner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      if (res.ok) {
        const json = (await res.json()) as { task: StudyTaskRecord }
        setTasks((prev) => [json.task, ...prev])
        setCreateOpen(false)
        toast.success("Study task added")
      } else {
        toast.error("Could not add study task")
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleEditTask = async (payload: {
    title: string
    description: string
    plannedDate: string
    priority: StudyTaskPriority
    estimatedMinutes: number
  }) => {
    if (!editTask) return
    if (readOnlyFixture) {
      setTasks((prev) =>
        prev.map((item) =>
          item.id === editTask.id ? { ...item, ...payload } : item,
        ),
      )
      setEditTask(null)
      toast.success("Study task updated")
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch(`/api/workspace/planner/${editTask.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      if (res.ok) {
        const json = (await res.json()) as { task: StudyTaskRecord }
        setTasks((prev) =>
          prev.map((item) => (item.id === editTask.id ? json.task : item)),
        )
        setEditTask(null)
        toast.success("Study task updated")
      } else {
        toast.error("Could not update study task")
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleToggleComplete = async (task: StudyTaskRecord) => {
    const nextStatus = task.status === "completed" ? "pending" : "completed"
    if (readOnlyFixture) {
      setTasks((prev) =>
        prev.map((item) =>
          item.id === task.id
            ? {
                ...item,
                status: nextStatus,
                completedAt:
                  nextStatus === "completed" ? new Date().toISOString() : null,
              }
            : item,
        ),
      )
      return
    }
    const res = await fetch(`/api/workspace/planner/${task.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    })
    if (res.ok) {
      const json = (await res.json()) as { task: StudyTaskRecord }
      setTasks((prev) =>
        prev.map((item) => (item.id === task.id ? json.task : item)),
      )
    }
  }

  const handleConfirmDelete = async () => {
    const target = deleteTarget
    if (!target) return
    setDeleteTarget(null)

    if (readOnlyFixture) {
      setTasks((prev) => prev.filter((item) => item.id !== target.id))
      toast.success("Study task deleted (preview)")
      return
    }
    const res = await fetch(`/api/workspace/planner/${target.id}`, {
      method: "DELETE",
    })
    if (res.ok) {
      setTasks((prev) => prev.filter((item) => item.id !== target.id))
      toast.success("Study task deleted")
    } else {
      toast.error("Could not delete study task")
    }
  }

  return (
    <WorkspaceShell
      title="Study planner"
      breadcrumb={[
        { label: "Workspace", href: "/workspace" },
        { label: "Study planner" },
      ]}
      notebooks={notebooks}
      actions={
        <div className="rabit-ws-header-actions">
          <Button
            size="sm"
            variant="primary"
            leading={<Icon name="plus" size={16} />}
            onClick={() => setCreateOpen(true)}
          >
            New task
          </Button>
        </div>
      }
    >
      <div className="rabit-ws-stack">
        {/* Header & Search / Filter / Grid-Row Controls */}
        <div className="rabit-ws-bevel">
          <div className="rabit-ws-bevel-inner rabit-ws-stack">
            <div className="rabit-ws-hero">
              <div>
                <span className="rabit-ws-kicker">
                  {pendingCount} pending · {completedCount} completed
                </span>
                <h1 className="rabit-ws-title">Study planner</h1>
                <p className="rabit-ws-subtitle">
                  Schedule CS reading, algorithm drills, and review sessions by
                  target date.
                </p>
              </div>
              <Button
                variant="primary"
                leading={<Icon name="plus" size={16} />}
                onClick={() => setCreateOpen(true)}
              >
                New task
              </Button>
            </div>

            <div className="rabit-ws-controls-bar">
              <div className="rabit-ws-search-field">
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search study tasks…"
                  aria-label="Search study tasks"
                />
              </div>

              <div className="rabit-ws-filter-group">
                <div
                  className="rabit-ws-pill-row"
                  role="group"
                  aria-label="Filter study task status"
                >
                  {(
                    [
                      { key: "today", label: "Today" },
                      { key: "upcoming", label: "Upcoming" },
                      { key: "completed", label: "Completed" },
                      { key: "all", label: "All" },
                    ] as const
                  ).map((item) => (
                    <Button
                      key={item.key}
                      size="sm"
                      variant={view === item.key ? "primary" : "outline"}
                      onClick={() => setView(item.key)}
                    >
                      {item.label}
                    </Button>
                  ))}
                </div>

                <SelectField
                  label="Priority filter"
                  value={priorityFilter}
                  onValueChange={setPriorityFilter}
                  options={[
                    { value: "all", label: "All priorities" },
                    { value: "high", label: "High priority" },
                    { value: "medium", label: "Medium priority" },
                    { value: "low", label: "Low priority" },
                  ]}
                />

                <div
                  className="rabit-ws-view-switch"
                  role="group"
                  aria-label="Layout view switch"
                >
                  <Tooltip label="Grid view">
                    <button
                      type="button"
                      className="rabit-ws-view-switch-btn"
                      data-active={layoutMode === "grid" ? "true" : undefined}
                      aria-pressed={layoutMode === "grid"}
                      aria-label="Grid view"
                      onClick={() => setLayoutMode("grid")}
                    >
                      <Icon name="grid" size={16} />
                    </button>
                  </Tooltip>
                  <Tooltip label="Row view">
                    <button
                      type="button"
                      className="rabit-ws-view-switch-btn"
                      data-active={layoutMode === "row" ? "true" : undefined}
                      aria-pressed={layoutMode === "row"}
                      aria-label="Row view"
                      onClick={() => setLayoutMode("row")}
                    >
                      <Icon name="list" size={16} />
                    </button>
                  </Tooltip>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tasks Grid or Row View */}
        {filtered.length === 0 ? (
          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner">
              <EmptyState
                layout="compact"
                illustration="nothing-here"
                title="No tasks in this view"
                description="Use New task to schedule a study block or adjust your search and filter."
              />
            </div>
          </div>
        ) : (
          <div
            className={
              layoutMode === "grid"
                ? "rabit-ws-card-grid"
                : "rabit-ws-card-rows"
            }
          >
            {filtered.map((task) => (
              <div key={task.id} className="rabit-ws-bevel">
                <div className="rabit-ws-bevel-inner">
                  <div className="rabit-ws-item-header">
                    <div
                      className="rabit-ws-pill-row"
                      style={{ flex: 1, alignItems: "flex-start" }}
                    >
                      <Checkbox
                        checked={task.status === "completed"}
                        onCheckedChange={() => void handleToggleComplete(task)}
                        aria-label={`Mark ${task.title} complete`}
                      />
                      <div className="rabit-ws-row-meta" style={{ flex: 1 }}>
                        <strong
                          style={{
                            textDecoration:
                              task.status === "completed"
                                ? "line-through"
                                : undefined,
                          }}
                        >
                          {task.title}
                        </strong>
                        {task.description && (
                          <small>{task.description}</small>
                        )}
                      </div>
                    </div>

                    <div className="rabit-ws-pill-row" style={{ flexShrink: 0 }}>
                      <IconButton
                        label={`Edit ${task.title}`}
                        tooltip={{ label: "Edit task" }}
                        variant="ghost"
                        onClick={() => setEditTask(task)}
                      >
                        <Icon name="edit" size={16} />
                      </IconButton>
                      <IconButton
                        label={`Delete ${task.title}`}
                        tooltip={{ label: "Delete task" }}
                        variant="ghost"
                        className="rabit-ws-icon-action"
                        data-destructive="true"
                        onClick={() => setDeleteTarget(task)}
                      >
                        <Icon name="trash" size={16} />
                      </IconButton>
                    </div>
                  </div>

                  <div className="rabit-ws-card-footer">
                    <div className="rabit-ws-pill-row">
                      <span className="rabit-ws-pill">{task.plannedDate}</span>
                      <span className="rabit-ws-pill">
                        {task.priority} priority
                      </span>
                      <span className="rabit-ws-pill">
                        {task.estimatedMinutes ?? 30}m
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <PlannerTaskDialog
          open={createOpen}
          mode="create"
          defaultDateKey={todayDateKey}
          submitting={submitting}
          onOpenChange={setCreateOpen}
          onSubmit={(payload) => void handleCreateTask(payload)}
        />

        {editTask && (
          <PlannerTaskDialog
            key={editTask.id}
            open={Boolean(editTask)}
            mode="edit"
            initialTask={editTask}
            defaultDateKey={todayDateKey}
            submitting={submitting}
            onOpenChange={(open) => {
              if (!open) setEditTask(null)
            }}
            onSubmit={(payload) => void handleEditTask(payload)}
          />
        )}

        <AlertDialog
          open={Boolean(deleteTarget)}
          onOpenChange={(open) => {
            if (!open) setDeleteTarget(null)
          }}
          title="Delete study task?"
          description={
            deleteTarget
              ? `Permanently delete "${deleteTarget.title}" from your study planner?`
              : ""
          }
          destructive
          confirmLabel="Delete task"
          onConfirm={() => void handleConfirmDelete()}
        />
      </div>
    </WorkspaceShell>
  )
}
