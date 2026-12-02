"use client"

import {
  Button,
  DatePickerField,
  Dialog,
  Input,
  SelectField,
  Textarea,
  toast,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import {
  noteTemplates,
  type CollectionRecord,
  type NotebookRecord,
  type StudyTaskPriority,
  type WorkspaceColorKey,
  type WorkspaceIconKey,
} from "@rabit/workspace"
import { useRouter } from "next/navigation"
import { useState } from "react"
import {
  getWorkspaceIconOption,
  WORKSPACE_COLOR_OPTIONS,
  WORKSPACE_ICON_OPTIONS,
} from "../lib/workspace-icons"
import { WorkspaceEmojiPicker } from "./workspace-emoji-picker"

export type WorkspaceQuickCreateMode =
  | "note"
  | "notebook"
  | "collection"
  | "task"

const MODE_META: Record<
  WorkspaceQuickCreateMode,
  { title: string; subtitle: string; placeholder: string; cta: string; loadingCta: string }
> = {
  note: {
    title: "Create note",
    subtitle: "Draft a Markdown note with math, diagrams, and live code blocks.",
    placeholder: "e.g. Selection Sort invariants",
    cta: "Create",
    loadingCta: "Creating…",
  },
  notebook: {
    title: "Create notebook",
    subtitle: "Organize related notes under a custom icon and color accent.",
    placeholder: "e.g. Algorithms & Complexity",
    cta: "Create",
    loadingCta: "Creating…",
  },
  collection: {
    title: "Create collection",
    subtitle: "Curate articles, notes, and highlights into a study deck.",
    placeholder: "e.g. Sorting Interview Prep",
    cta: "Create",
    loadingCta: "Creating…",
  },
  task: {
    title: "Add study task",
    subtitle: "Schedule a focused study block on your workspace planner.",
    placeholder: "e.g. Trace Selection Sort passes",
    cta: "Add task",
    loadingCta: "Adding…",
  },
}

const PRIORITY_LABELS: Record<StudyTaskPriority, string> = {
  low: "Low priority",
  medium: "Medium priority",
  high: "High priority",
}

export function WorkspaceQuickCreateDialog({
  open,
  mode,
  notebooks,
  readOnlyFixture = false,
  onOpenChange,
  onChangeMode,
}: {
  open: boolean
  mode: WorkspaceQuickCreateMode
  notebooks: readonly NotebookRecord[]
  readOnlyFixture?: boolean
  onOpenChange: (open: boolean) => void
  onChangeMode: (mode: WorkspaceQuickCreateMode) => void
}) {
  const router = useRouter()
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [templateId, setTemplateId] = useState("blank")
  const [notebookId, setNotebookId] = useState<string>("none")
  const [iconKey, setIconKey] = useState<WorkspaceIconKey>(
    mode === "collection" ? "collections" : "notebook",
  )
  const [selectedEmoji, setSelectedEmoji] = useState<string>(() =>
    getWorkspaceIconOption(mode === "collection" ? "collections" : "notebook").emoji,
  )
  const [colorKey, setColorKey] = useState<WorkspaceColorKey>("graphite")
  const [priority, setPriority] = useState<StudyTaskPriority>("medium")
  const [plannedDate, setPlannedDate] = useState(() =>
    new Date().toISOString().slice(0, 10),
  )
  const [estimatedMinutes, setEstimatedMinutes] = useState(30)
  const [submitting, setSubmitting] = useState(false)

  const meta = MODE_META[mode]
  const activeIcon = getWorkspaceIconOption(iconKey)
  const isDefaultMappedEmoji = WORKSPACE_ICON_OPTIONS.some(
    (opt) => opt.emoji === selectedEmoji,
  )
  const resolvedName =
    isDefaultMappedEmoji || title.trim().startsWith(selectedEmoji)
      ? title.trim()
      : `${selectedEmoji} ${title.trim()}`

  const handleSelectEmoji = (emoji: string) => {
    setSelectedEmoji(emoji)
    const matched = WORKSPACE_ICON_OPTIONS.find((opt) => opt.emoji === emoji)
    if (matched) {
      setIconKey(matched.key)
    } else {
      setIconKey(mode === "collection" ? "collections" : "notebook")
    }
  }
  const activeColor =
    WORKSPACE_COLOR_OPTIONS.find((c) => c.key === colorKey)?.swatch ?? "#71717a"
  const templateLabel =
    noteTemplates.find((tpl) => tpl.id === templateId)?.name ?? "Blank note"
  const notebookLabel =
    notebookId === "none"
      ? "Personal space (unassigned)"
      : (notebooks.find((n) => n.id === notebookId)?.name ?? "Select notebook")

  const resetForm = () => {
    setTitle("")
    setDescription("")
  }

  const handleSubmit = async () => {
    const cleanTitle = title.trim()
    if (!cleanTitle || submitting) return
    if (readOnlyFixture) {
      toast.success(`${meta.title}: "${cleanTitle}" (preview only)`)
      resetForm()
      onOpenChange(false)
      return
    }

    setSubmitting(true)
    try {
      if (mode === "note") {
        const res = await fetch("/api/workspace/notes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: cleanTitle,
            templateId,
            notebookId: notebookId === "none" ? null : notebookId,
          }),
        })
        if (res.ok) {
          const json = (await res.json()) as { note: { id: string } }
          resetForm()
          onOpenChange(false)
          router.push(`/workspace/notes/${json.note.id}`)
          return
        }
      } else if (mode === "notebook") {
        const res = await fetch("/api/workspace/notebooks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: resolvedName,
            description: description.trim(),
            iconKey,
            colorKey,
          }),
        })
        if (res.ok) {
          const json = (await res.json()) as { notebook: NotebookRecord }
          resetForm()
          onOpenChange(false)
          router.push(`/workspace/notebooks/${json.notebook.id}`)
          return
        }
      } else if (mode === "collection") {
        const res = await fetch("/api/workspace/collections", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: resolvedName,
            description: description.trim(),
            iconKey,
            colorKey,
          }),
        })
        if (res.ok) {
          const json = (await res.json()) as { collection: CollectionRecord }
          resetForm()
          onOpenChange(false)
          router.push(`/workspace/collections/${json.collection.id}`)
          return
        }
      } else if (mode === "task") {
        const res = await fetch("/api/workspace/planner", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: cleanTitle,
            description: description.trim(),
            plannedDate,
            priority,
            estimatedMinutes,
          }),
        })
        if (res.ok) {
          toast.success("Study task added")
          resetForm()
          onOpenChange(false)
          router.refresh()
          return
        }
      }
      toast.error("Could not save changes. Please verify your input.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!submitting) onOpenChange(next)
      }}
      title={meta.title}
      description={meta.subtitle}
      responsiveSheet
    >
      <div className="rabit-ws-dialog-stack">
        {/* Quick type switcher */}
        <div
          className="rabit-ws-dialog-tabs"
          role="tablist"
          aria-label="Creation type"
        >
          {(["note", "notebook", "collection", "task"] as const).map((item) => (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={mode === item}
              className="rabit-ws-study-preset-btn"
              data-active={mode === item ? "true" : undefined}
              disabled={submitting}
              onClick={() => {
                onChangeMode(item)
                if (item === "collection") {
                  setIconKey("collections")
                  setSelectedEmoji(getWorkspaceIconOption("collections").emoji)
                }
                if (item === "notebook") {
                  setIconKey("notebook")
                  setSelectedEmoji(getWorkspaceIconOption("notebook").emoji)
                }
              }}
            >
              {item === "note"
                ? "Note"
                : item === "notebook"
                  ? "Notebook"
                  : item === "collection"
                    ? "Collection"
                    : "Task"}
            </button>
          ))}
        </div>

        {/* Title input + live emoji preview when notebook/collection */}
        <div className="rabit-ws-study-field">
          <label
            htmlFor="ws-quick-create-title"
            className="rabit-ws-study-field-label"
          >
            {mode === "note" || mode === "task" ? "Title" : "Name"}
          </label>
          <div style={{ display: "flex", alignItems: "center", gap: "0.55rem" }}>
            {(mode === "notebook" || mode === "collection") && (
              <span
                className="rabit-ws-emoji-preview"
                style={{ borderColor: activeColor }}
                aria-hidden="true"
                title={activeIcon.label}
              >
                {selectedEmoji}
              </span>
            )}
            <Input
              id="ws-quick-create-title"
              value={title}
              disabled={submitting}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault()
                  void handleSubmit()
                }
              }}
              placeholder={meta.placeholder}
              aria-label="Title"
              style={{ flex: 1, minWidth: 0 }}
            />
          </div>
        </div>

        {mode === "note" && (
          <div className="rabit-ws-study-form-grid">
            <div className="rabit-ws-study-field">
              <span className="rabit-ws-study-field-label">Template</span>
              <SelectField
                label="Note template"
                value={templateId}
                valueLabel={templateLabel}
                disabled={submitting}
                onValueChange={setTemplateId}
                options={noteTemplates.map((tpl) => ({
                  value: tpl.id,
                  label: tpl.name,
                }))}
              />
            </div>

            <div className="rabit-ws-study-field">
              <span className="rabit-ws-study-field-label">Notebook</span>
              <SelectField
                label="Target notebook"
                value={notebookId}
                valueLabel={notebookLabel}
                disabled={submitting}
                onValueChange={setNotebookId}
                options={[
                  { value: "none", label: "Personal space (unassigned)" },
                  ...notebooks.map((nb) => ({
                    value: nb.id,
                    label: `${getWorkspaceIconOption(nb.iconKey).emoji} ${nb.name}`,
                  })),
                ]}
              />
            </div>
          </div>
        )}

        {(mode === "notebook" || mode === "collection") && (
          <>
            <div className="rabit-ws-study-field">
              <span className="rabit-ws-study-field-label">
                Icon &amp; emoji
              </span>
              <WorkspaceEmojiPicker
                value={selectedEmoji}
                accentColor={activeColor}
                disabled={submitting}
                onSelect={handleSelectEmoji}
              />
            </div>

            <div className="rabit-ws-study-field">
              <span className="rabit-ws-study-field-label">Color accent</span>
              <div
                className="rabit-ws-color-row"
                role="radiogroup"
                aria-label="Choose color accent"
              >
                {WORKSPACE_COLOR_OPTIONS.map((c) => {
                  const selected = colorKey === c.key
                  return (
                    <button
                      key={c.key}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      aria-label={c.label}
                      title={c.label}
                      disabled={submitting}
                      className="rabit-ws-color-swatch"
                      data-selected={selected ? "true" : undefined}
                      style={{ backgroundColor: c.swatch }}
                      onClick={() => setColorKey(c.key)}
                    />
                  )
                })}
              </div>
            </div>

            <div className="rabit-ws-study-field">
              <label
                htmlFor="ws-quick-create-desc"
                className="rabit-ws-study-field-label"
              >
                Description (optional)
              </label>
              <Textarea
                id="ws-quick-create-desc"
                rows={2}
                disabled={submitting}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief summary of what belongs here..."
              />
            </div>
          </>
        )}

        {mode === "task" && (
          <>
            <div className="rabit-ws-study-form-grid">
              <div className="rabit-ws-study-field">
                <label
                  htmlFor="ws-task-date"
                  className="rabit-ws-study-field-label"
                >
                  Planned date
                </label>
                <DatePickerField
                  id="ws-task-date"
                  label="Planned date"
                  disabled={submitting}
                  value={plannedDate}
                  onValueChange={setPlannedDate}
                />
              </div>
              <div className="rabit-ws-study-field">
                <label
                  htmlFor="ws-task-minutes"
                  className="rabit-ws-study-field-label"
                >
                  Estimate (min)
                </label>
                <Input
                  id="ws-task-minutes"
                  type="number"
                  min={5}
                  max={480}
                  disabled={submitting}
                  value={estimatedMinutes}
                  onChange={(e) =>
                    setEstimatedMinutes(
                      Math.max(5, Math.min(480, Number(e.target.value) || 30)),
                    )
                  }
                />
              </div>
              <div className="rabit-ws-study-field rabit-ws-study-field-full">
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
          </>
        )}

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
            disabled={submitting || !title.trim()}
            loading={submitting}
            loadingText={meta.loadingCta}
            leading={<Icon name="plus" size={16} />}
            onClick={() => void handleSubmit()}
          >
            {meta.cta}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
