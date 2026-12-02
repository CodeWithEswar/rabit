"use client"

import { MarkdownRenderer, downloadContent } from "@rabit/content"
import { Button, Input, toast } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import {
  WORKSPACE_AUTOSAVE_DEBOUNCE_MS,
  computeLineDiff,
  type KnowledgeLinkRecord,
  type NotebookRecord,
  type NoteEditorMode,
  type NoteRecord,
  type NoteRevisionRecord,
  type NoteSaveState,
} from "@rabit/workspace"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  clearLocalNoteDraft,
  readLocalNoteDraft,
  writeLocalNoteDraft,
} from "../lib/workspace-drafts"
import { WorkspaceShell } from "./workspace-shell"

interface BacklinkNoteSummary {
  id: string
  title: string
  updatedAt: string
}

interface NoteDetailPayload {
  note: NoteRecord
  revisions: NoteRevisionRecord[]
  backlinks: BacklinkNoteSummary[]
  outgoingLinks: KnowledgeLinkRecord[]
  articleTitles: Record<string, { title: string; href: string; subjectKey: string }>
}

export function NoteEditorView({
  userId,
  initialDetail,
  notebooks,
  initialMode = "split",
  readOnlyFixture = false,
}: {
  userId: string
  initialDetail: NoteDetailPayload
  notebooks: NotebookRecord[]
  initialMode?: NoteEditorMode
  readOnlyFixture?: boolean
}) {
  const router = useRouter()
  const [note, setNote] = useState(initialDetail.note)
  const [revisions, setRevisions] = useState(initialDetail.revisions)
  const [backlinks, setBacklinks] = useState(initialDetail.backlinks)
  const [outgoingLinks, setOutgoingLinks] = useState(
    initialDetail.outgoingLinks,
  )
  const [articleTitles] = useState(initialDetail.articleTitles)

  const [title, setTitle] = useState(initialDetail.note.title)
  const [body, setBody] = useState(initialDetail.note.bodyMarkdown)
  const [tagsInput, setTagsInput] = useState(initialDetail.note.tags.join(", "))
  const [mode, setMode] = useState<NoteEditorMode>(initialMode)
  const [saveState, setSaveState] = useState<NoteSaveState>("saved")
  const [conflictNote, setConflictNote] = useState<NoteRecord | null>(null)
  const [localDraftBanner, setLocalDraftBanner] = useState<{
    title: string
    bodyMarkdown: string
    tags: string[]
    baseRevision: number
  } | null>(() => {
    const draft = readLocalNoteDraft(userId, initialDetail.note.id)
    if (
      draft &&
      (draft.bodyMarkdown !== initialDetail.note.bodyMarkdown ||
        draft.title !== initialDetail.note.title)
    ) {
      return draft
    }
    return null
  })
  const [showHistory, setShowHistory] = useState(false)
  const [selectedRevision, setSelectedRevision] =
    useState<NoteRevisionRecord | null>(null)
  const [showLinkPicker, setShowLinkPicker] = useState(false)
  const [linkQuery, setLinkQuery] = useState("")

  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const dirtyRef = useRef(false)
  const latestPayloadRef = useRef({
    title,
    body,
    tags: initialDetail.note.tags,
    expectedRevision: initialDetail.note.revision,
  })

  const parsedTags = useMemo(
    () =>
      tagsInput
        .split(",")
        .map((t) => t.trim())
        .filter((t) => /^[\w-]+$/i.test(t))
        .slice(0, 16),
    [tagsInput],
  )

  useEffect(() => {
    latestPayloadRef.current = {
      title: title.trim() || "Untitled note",
      body,
      tags: parsedTags,
      expectedRevision: note.revision,
    }
  }, [body, note.revision, parsedTags, title])

  const markDirtyState = () => {
    dirtyRef.current = true
    const isOffline =
      typeof navigator !== "undefined" && navigator.onLine === false
    setSaveState(isOffline ? "saved_locally" : "unsaved")
  }

  const persistToCloud = useCallback(
    async (source: "autosave" | "manual_save" | "conflict_merge") => {
      if (readOnlyFixture) {
        setSaveState("saved")
        return
      }
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        setSaveState("offline")
        return
      }
      const payload = latestPayloadRef.current
      setSaveState("saving")

      try {
        const res = await fetch(`/api/workspace/notes/${note.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            expectedRevision: payload.expectedRevision,
            title: payload.title,
            bodyMarkdown: payload.body,
            tags: payload.tags,
            source,
          }),
        })

        if (res.status === 409) {
          const err = (await res.json()) as { latestNote?: NoteRecord }
          setConflictNote(err.latestNote ?? null)
          setSaveState("conflict")
          return
        }

        if (!res.ok) {
          setSaveState("failed")
          return
        }

        const json = (await res.json()) as { detail?: NoteDetailPayload }
        if (json.detail) {
          setNote(json.detail.note)
          setRevisions(json.detail.revisions)
          setBacklinks(json.detail.backlinks)
          setOutgoingLinks(json.detail.outgoingLinks)
        }
        clearLocalNoteDraft(userId, note.id)
        dirtyRef.current = false
        setSaveState("saved")
      } catch {
        setSaveState("failed")
      }
    },
    [note.id, readOnlyFixture, userId],
  )

  // Debounced local draft + cloud autosave (1000ms idle).
  useEffect(() => {
    if (!dirtyRef.current) return
    writeLocalNoteDraft({
      userId,
      noteId: note.id,
      baseRevision: note.revision,
      title: title.trim() || "Untitled note",
      bodyMarkdown: body,
      tags: parsedTags,
      updatedAt: Date.now(),
    })

    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      return
    }

    const timer = setTimeout(() => {
      void persistToCloud("autosave")
    }, WORKSPACE_AUTOSAVE_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [body, note.id, note.revision, parsedTags, persistToCloud, title, userId])

  // Keyboard Ctrl/Cmd+S manual save inside editor.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault()
        void persistToCloud("manual_save")
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [persistToCloud])

  const insertFormatting = (prefix: string, suffix = "") => {
    const el = textareaRef.current
    if (!el) return
    const start = el.selectionStart
    const end = el.selectionEnd
    const selected = body.slice(start, end)
    const nextText =
      body.slice(0, start) + prefix + selected + suffix + body.slice(end)
    markDirtyState()
    setBody(nextText)
    requestAnimationFrame(() => {
      el.focus()
      const cursor = start + prefix.length + selected.length + suffix.length
      el.setSelectionRange(cursor, cursor)
    })
  }

  const handleRestoreRevision = async (rev: NoteRevisionRecord) => {
    if (readOnlyFixture) return
    const res = await fetch(`/api/workspace/notes/${note.id}/revisions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ revisionId: rev.id }),
    })
    if (res.ok) {
      const json = (await res.json()) as { detail?: NoteDetailPayload }
      if (json.detail) {
        setNote(json.detail.note)
        setTitle(json.detail.note.title)
        setBody(json.detail.note.bodyMarkdown)
        setTagsInput(json.detail.note.tags.join(", "))
        setRevisions(json.detail.revisions)
        dirtyRef.current = false
        setSaveState("saved")
        toast.success(`Restored revision #${rev.revision}`)
      }
    }
  }

  const handleToggleFavorite = async () => {
    if (readOnlyFixture) return
    const res = await fetch(`/api/workspace/notes/${note.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isFavorite: !note.isFavorite }),
    })
    if (res.ok) {
      const json = (await res.json()) as { note: NoteRecord }
      setNote(json.note)
    }
  }

  const handleMoveToTrash = async () => {
    if (readOnlyFixture) return
    const res = await fetch(`/api/workspace/notes/${note.id}`, {
      method: "DELETE",
    })
    if (res.ok) {
      clearLocalNoteDraft(userId, note.id)
      toast.success("Note moved to Trash")
      router.push("/workspace/notebooks")
    }
  }

  const filteredArticleSuggestions = useMemo(() => {
    const q = linkQuery.trim().toLowerCase()
    const entries = Object.entries(articleTitles)
    return entries
      .filter(
        ([k, v]) =>
          !k.startsWith("/") &&
          (!q ||
            v.title.toLowerCase().includes(q) ||
            k.toLowerCase().includes(q)),
      )
      .slice(0, 12)
  }, [articleTitles, linkQuery])

  const diffPreview = useMemo(() => {
    if (!selectedRevision) return null
    return computeLineDiff(selectedRevision.bodyMarkdown, body)
  }, [body, selectedRevision])

  return (
    <WorkspaceShell
      title={title || "Untitled note"}
      breadcrumb={[
        { label: "Workspace", href: "/workspace" },
        { label: "Notebooks", href: "/workspace/notebooks" },
        { label: title || "Note" },
      ]}
      notebooks={notebooks}
      forceFocusMode={mode === "focus"}
      onExitFocus={() => setMode("split")}
      mobileBackHref={
        note.notebookId
          ? `/workspace/notebooks/${note.notebookId}`
          : "/workspace/notebooks"
      }
      onRemoteNoteChange={(remoteId) => {
        if (remoteId === note.id && !dirtyRef.current) {
          router.refresh()
        }
      }}
      actions={
        <div className="rabit-ws-pill-row">
          <span className="rabit-ws-pill" role="status" aria-live="polite">
            {saveState === "saving"
              ? "Saving..."
              : saveState === "unsaved"
                ? "Unsaved changes"
                : saveState === "saved_locally" || saveState === "offline"
                  ? "Saved locally (offline)"
                  : saveState === "conflict"
                    ? "Revision conflict"
                    : saveState === "failed"
                      ? "Save failed"
                      : `Saved · Rev ${note.revision}`}
          </span>
          <Button
            size="sm"
            variant="primary"
            onClick={() => void persistToCloud("manual_save")}
          >
            Save
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setShowHistory((v) => !v)}
          >
            History ({revisions.length})
          </Button>
        </div>
      }
    >
      <div className="rabit-ws-stack">
        {localDraftBanner && (
          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner rabit-ws-hero">
              <div>
                <strong>Unsynced local draft available</strong>
                <p className="rabit-ws-subtitle">
                  Recovered an unsaved local edit from this browser (base rev #
                  {localDraftBanner.baseRevision}).
                </p>
              </div>
              <div className="rabit-ws-pill-row">
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => {
                    dirtyRef.current = true
                    setTitle(localDraftBanner.title)
                    setBody(localDraftBanner.bodyMarkdown)
                    setTagsInput(localDraftBanner.tags.join(", "))
                    setLocalDraftBanner(null)
                  }}
                >
                  Restore draft
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    clearLocalNoteDraft(userId, note.id)
                    setLocalDraftBanner(null)
                  }}
                >
                  Discard
                </Button>
              </div>
            </div>
          </div>
        )}

        {conflictNote && (
          <div className="rabit-ws-bevel" role="alert">
            <div className="rabit-ws-bevel-inner">
              <div className="rabit-ws-section-head">
                <h2 className="rabit-ws-section-title">
                  Cloud revision #{conflictNote.revision} conflicts with your
                  edits
                </h2>
              </div>
              <p className="rabit-ws-subtitle">
                Choose whether to overwrite the newer cloud note with your local
                text or reload the cloud copy.
              </p>
              <div className="rabit-ws-pill-row" style={{ marginTop: "0.75rem" }}>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => {
                    latestPayloadRef.current.expectedRevision =
                      conflictNote.revision
                    setNote((prev) => ({
                      ...prev,
                      revision: conflictNote.revision,
                    }))
                    setConflictNote(null)
                    void persistToCloud("conflict_merge")
                  }}
                >
                  Keep mine & overwrite rev #{conflictNote.revision}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    dirtyRef.current = false
                    setNote(conflictNote)
                    setTitle(conflictNote.title)
                    setBody(conflictNote.bodyMarkdown)
                    setTagsInput(conflictNote.tags.join(", "))
                    setConflictNote(null)
                    clearLocalNoteDraft(userId, note.id)
                    setSaveState("saved")
                  }}
                >
                  Accept cloud copy
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Note Header & Mode Bar */}
        <div className="rabit-ws-bevel">
          <div className="rabit-ws-bevel-inner rabit-ws-stack">
            <div className="rabit-ws-hero">
              <Input
                style={{
                  flex: "1 1 280px",
                  fontSize: "1.15rem",
                  fontWeight: 650,
                }}
                value={title}
                onChange={(e) => {
                  markDirtyState()
                  setTitle(e.target.value)
                }}
                aria-label="Note title"
              />
              <div className="rabit-ws-pill-row">
                {(["write", "split", "preview", "focus"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    className="rabit-ws-pill"
                    aria-pressed={mode === m}
                    onClick={() => setMode(m)}
                    style={{ fontWeight: mode === m ? 650 : 400 }}
                  >
                    {m}
                  </button>
                ))}
                <button
                  type="button"
                  className="rabit-ws-pill"
                  onClick={() => void handleToggleFavorite()}
                >
                  <Icon name="star" size={16} />
                  <span>{note.isFavorite ? "Starred" : "Star"}</span>
                </button>
                <button
                  type="button"
                  className="rabit-ws-pill"
                  onClick={() =>
                    downloadContent(`${title || "note"}.md`, body, "text/markdown")
                  }
                >
                  Export .md
                </button>
                <button
                  type="button"
                  className="rabit-ws-pill"
                  onClick={() => void handleMoveToTrash()}
                >
                  <Icon name="trash" size={16} />
                </button>
              </div>
            </div>

            <div className="rabit-ws-pill-row">
              <label htmlFor="note-tags-input" style={{ fontSize: "0.78rem", opacity: 0.72 }}>
                Tags:
              </label>
              <Input
                id="note-tags-input"
                style={{ flex: "1 1 220px" }}
                value={tagsInput}
                onChange={(e) => {
                  markDirtyState()
                  setTagsInput(e.target.value)
                }}
                placeholder="algorithms, sorting, revision"
              />
            </div>

            {/* Selection-preserving Markdown formatting toolbar */}
            {mode !== "preview" && (
              <div
                className="rabit-ws-toolbar-strip"
                role="toolbar"
                aria-label="Markdown formatting tools"
              >
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => insertFormatting("## ")}
                >
                  H2
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => insertFormatting("**", "**")}
                >
                  Bold
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => insertFormatting("_", "_")}
                >
                  Italic
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => insertFormatting("`", "`")}
                >
                  Code
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => insertFormatting("\n```ts\n", "\n```\n")}
                >
                  Code block
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => insertFormatting("\n- [ ] ")}
                >
                  Task
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => insertFormatting("\n$$\n", "\n$$\n")}
                >
                  Math
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setShowLinkPicker((v) => !v)}
                >
                  + Link [[...]]
                </Button>
              </div>
            )}

            {showLinkPicker && (
              <div className="rabit-ws-bevel">
                <div className="rabit-ws-bevel-inner rabit-ws-stack">
                  <Input
                    value={linkQuery}
                    onChange={(e) => setLinkQuery(e.target.value)}
                    placeholder="Search documentation articles to link..."
                  />
                  <div className="rabit-ws-pill-row">
                    {filteredArticleSuggestions.map(([articleKey, meta]) => (
                      <button
                        key={articleKey}
                        type="button"
                        className="rabit-ws-pill"
                        onClick={() => {
                          insertFormatting(`[[article:${articleKey}]]`)
                          setShowLinkPicker(false)
                        }}
                      >
                        {meta.title}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className="rabit-ws-editor-panes" data-mode={mode}>
              {mode !== "preview" && (
                <textarea
                  ref={textareaRef}
                  className="rabit-ws-textarea"
                  value={body}
                  onChange={(e) => {
                    markDirtyState()
                    setBody(e.target.value)
                  }}
                  placeholder="Write technical Markdown, math ($$O(n \log n)$$), fenced code blocks, and [[article:...]] references..."
                  aria-label="Markdown note editor"
                />
              )}
              {(mode === "preview" || mode === "split") && (
                <div
                  className="rabit-ws-bevel-inner"
                  style={{
                    border:
                      "1px solid var(--rabit-border-subtle, rgba(128,128,128,0.2))",
                    borderRadius: "10px",
                    overflow: "auto",
                  }}
                >
                  <MarkdownRenderer
                    source={body || "_Empty note_"}
                    idPrefix={`note-${note.id.slice(0, 8)}-`}
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Backlinks & Linked knowledge */}
        {(backlinks.length > 0 || outgoingLinks.length > 0) && (
          <div className="rabit-ws-two-col">
            <div className="rabit-ws-bevel">
              <div className="rabit-ws-bevel-inner">
                <h2 className="rabit-ws-section-title">
                  <Icon name="link" size={16} />
                  <span>Incoming backlinks ({backlinks.length})</span>
                </h2>
                <div className="rabit-ws-list" style={{ marginTop: "0.65rem" }}>
                  {backlinks.map((bl) => (
                    <Link
                      key={bl.id}
                      href={`/workspace/notes/${bl.id}`}
                      className="rabit-ws-row-card"
                    >
                      <span>{bl.title}</span>
                      <Icon name="arrow" size={16} />
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            <div className="rabit-ws-bevel">
              <div className="rabit-ws-bevel-inner">
                <h2 className="rabit-ws-section-title">
                  <Icon name="graph" size={16} />
                  <span>Outgoing links ({outgoingLinks.length})</span>
                </h2>
                <div className="rabit-ws-list" style={{ marginTop: "0.65rem" }}>
                  {outgoingLinks.map((ol) => (
                    <div key={ol.id} className="rabit-ws-row-card">
                      <span>
                        {ol.targetLabel} ({ol.targetType})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Revision History & Diff Inspector */}
        {showHistory && (
          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner rabit-ws-stack">
              <div className="rabit-ws-section-head">
                <h2 className="rabit-ws-section-title">
                  Version history ({revisions.length})
                </h2>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setShowHistory(false)}
                >
                  Close
                </Button>
              </div>
              <div className="rabit-ws-list">
                {revisions.map((rev) => (
                  <div key={rev.id} className="rabit-ws-row-card">
                    <div className="rabit-ws-row-meta">
                      <strong>
                        Rev #{rev.revision} · {rev.source}
                      </strong>
                      <small>
                        {rev.changeSummary || rev.title} ·{" "}
                        {new Date(rev.createdAt).toLocaleString()}
                      </small>
                    </div>
                    <div className="rabit-ws-pill-row">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setSelectedRevision(rev)}
                      >
                        Diff
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void handleRestoreRevision(rev)}
                      >
                        Restore
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
              {selectedRevision && diffPreview && (
                <div className="rabit-ws-bevel">
                  <div className="rabit-ws-bevel-inner">
                    <div className="rabit-ws-section-head">
                      <strong>
                        Diff: Rev #{selectedRevision.revision} vs Current (+
                        {diffPreview.addedCount} / -{diffPreview.removedCount})
                      </strong>
                    </div>
                    <pre
                      style={{
                        overflowX: "auto",
                        fontSize: "0.8rem",
                        lineHeight: 1.5,
                        margin: 0,
                      }}
                    >
                      {diffPreview.lines
                        .filter((l) => l.kind !== "context")
                        .slice(0, 80)
                        .map((l, idx) => (
                          <div key={idx}>
                            {l.kind === "added" ? "+ " : "- "}
                            {l.text}
                          </div>
                        ))}
                    </pre>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </WorkspaceShell>
  )
}
