"use client"

import { Button, Input, SelectField, toast } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import {
  WORKSPACE_MAX_FOLDER_DEPTH,
  noteTemplates,
  type NotebookFolderRecord,
  type NotebookRecord,
  type NoteSummaryRecord,
  type WorkspaceColorKey,
  workspaceColorKeys,
} from "@rabit/workspace"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMemo, useState } from "react"
import { EmptyState } from "@/components/feedback"
import { WorkspaceShell } from "./workspace-shell"

interface FolderTreeNode {
  folder: NotebookFolderRecord
  depth: number
  children: FolderTreeNode[]
}

function buildFolderHierarchy(
  folders: readonly NotebookFolderRecord[],
): FolderTreeNode[] {
  const byParent = new Map<string | null, NotebookFolderRecord[]>()
  for (const f of folders) {
    const key = f.parentFolderId ?? null
    const list = byParent.get(key) ?? []
    list.push(f)
    byParent.set(key, list)
  }
  const walk = (parentId: string | null, depth: number): FolderTreeNode[] => {
    const items = byParent.get(parentId) ?? []
    return items.map((folder) => ({
      folder,
      depth,
      children: walk(folder.id, depth + 1),
    }))
  }
  return walk(null, 1)
}

export function NotebooksExplorerView({
  initialNotebooks,
  initialFolders,
  initialNotes,
  activeNotebookId = null,
  readOnlyFixture = false,
}: {
  initialNotebooks: NotebookRecord[]
  initialFolders: NotebookFolderRecord[]
  initialNotes: NoteSummaryRecord[]
  activeNotebookId?: string | null
  readOnlyFixture?: boolean
}) {
  const router = useRouter()
  const [notebooks, setNotebooks] = useState(initialNotebooks)
  const [folders, setFolders] = useState(initialFolders)
  const [notes, setNotes] = useState(initialNotes)
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null)
  const [collapsedFolders, setCollapsedFolders] = useState<Record<string, boolean>>({})
  const [searchFilter, setSearchFilter] = useState("")
  const [onlyFavorites, setOnlyFavorites] = useState(false)

  // Creation forms
  const [nbName, setNbName] = useState("")
  const [nbColor, setNbColor] = useState<WorkspaceColorKey>("graphite")
  const [folderName, setFolderName] = useState("")
  const [folderParentId, setFolderParentId] = useState<string | null>(null)
  const [noteTitle, setNoteTitle] = useState("")
  const [noteTemplateId, setNoteTemplateId] = useState("blank")
  const [busy, setBusy] = useState(false)

  const activeNotebook = useMemo(
    () => notebooks.find((n) => n.id === activeNotebookId) ?? null,
    [activeNotebookId, notebooks],
  )

  const visibleFolders = useMemo(
    () =>
      activeNotebookId
        ? folders.filter((f) => f.notebookId === activeNotebookId)
        : [],
    [activeNotebookId, folders],
  )

  const folderTree = useMemo(
    () => buildFolderHierarchy(visibleFolders),
    [visibleFolders],
  )

  const filteredNotes = useMemo(() => {
    const q = searchFilter.trim().toLowerCase()
    return notes.filter((n) => {
      if (activeNotebookId && n.notebookId !== activeNotebookId) return false
      if (selectedFolderId && n.folderId !== selectedFolderId) return false
      if (onlyFavorites && !n.isFavorite) return false
      if (q) {
        return (
          n.title.toLowerCase().includes(q) ||
          n.excerpt.toLowerCase().includes(q) ||
          n.tags.some((t) => t.toLowerCase().includes(q))
        )
      }
      return true
    })
  }, [activeNotebookId, notes, onlyFavorites, searchFilter, selectedFolderId])

  const handleCreateNotebook = async () => {
    if (readOnlyFixture || !nbName.trim()) return
    setBusy(true)
    try {
      const res = await fetch("/api/workspace/notebooks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: nbName.trim(),
          colorKey: nbColor,
        }),
      })
      if (res.ok) {
        const json = (await res.json()) as { notebook: NotebookRecord }
        setNotebooks((prev) => [json.notebook, ...prev])
        setNbName("")
        toast.success("Notebook created")
      }
    } finally {
      setBusy(false)
    }
  }

  const handleCreateFolder = async () => {
    if (readOnlyFixture || !activeNotebookId || !folderName.trim()) return
    setBusy(true)
    try {
      const res = await fetch("/api/workspace/folders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          notebookId: activeNotebookId,
          parentFolderId: folderParentId,
          name: folderName.trim(),
        }),
      })
      if (res.ok) {
        const json = (await res.json()) as { folder: NotebookFolderRecord }
        setFolders((prev) => [...prev, json.folder])
        setFolderName("")
        toast.success("Folder created")
      } else {
        const err = (await res.json()) as { error?: { message?: string } }
        toast.error(err.error?.message ?? "Could not create folder")
      }
    } finally {
      setBusy(false)
    }
  }

  const handleCreateNote = async () => {
    if (readOnlyFixture || !noteTitle.trim()) return
    setBusy(true)
    try {
      const res = await fetch("/api/workspace/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          notebookId: activeNotebookId,
          folderId: selectedFolderId,
          title: noteTitle.trim(),
          templateId: noteTemplateId,
        }),
      })
      if (res.ok) {
        const json = (await res.json()) as { note: NoteSummaryRecord }
        router.push(`/workspace/notes/${json.note.id}`)
      }
    } finally {
      setBusy(false)
    }
  }

  const handleToggleNotebookFavorite = async (nb: NotebookRecord) => {
    if (readOnlyFixture) return
    const res = await fetch(`/api/workspace/notebooks/${nb.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isFavorite: !nb.isFavorite }),
    })
    if (res.ok) {
      const json = (await res.json()) as { notebook: NotebookRecord }
      setNotebooks((prev) =>
        prev.map((item) => (item.id === nb.id ? json.notebook : item)),
      )
    }
  }

  const handleTrashNotebook = async (nbId: string) => {
    if (readOnlyFixture) return
    const res = await fetch(`/api/workspace/notebooks/${nbId}`, {
      method: "DELETE",
    })
    if (res.ok) {
      setNotebooks((prev) => prev.filter((n) => n.id !== nbId))
      toast.success("Notebook moved to Trash")
      if (activeNotebookId === nbId) router.push("/workspace/notebooks")
    }
  }

  const handleMoveNoteFolder = async (
    noteId: string,
    targetFolderId: string | null,
  ) => {
    if (readOnlyFixture) return
    const res = await fetch(`/api/workspace/notes/${noteId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        notebookId: activeNotebookId,
        folderId: targetFolderId,
      }),
    })
    if (res.ok) {
      setNotes((prev) =>
        prev.map((n) =>
          n.id === noteId ? { ...n, folderId: targetFolderId } : n,
        ),
      )
      toast.success("Note moved")
    }
  }

  const renderFolderNodes = (nodes: FolderTreeNode[]) =>
    nodes.map((node) => {
      const collapsed = Boolean(collapsedFolders[node.folder.id])
      const selected = selectedFolderId === node.folder.id
      return (
        <div key={node.folder.id} style={{ paddingLeft: `${(node.depth - 1) * 14}px` }}>
          <div
            className="rabit-ws-row-card"
            style={{
              padding: "0.42rem 0.65rem",
              borderColor: selected ? "currentColor" : undefined,
            }}
          >
            <div className="rabit-ws-pill-row" style={{ flex: 1 }}>
              {node.children.length > 0 && (
                <button
                  type="button"
                  aria-label={collapsed ? "Expand folder" : "Collapse folder"}
                  onClick={() =>
                    setCollapsedFolders((prev) => ({
                      ...prev,
                      [node.folder.id]: !prev[node.folder.id],
                    }))
                  }
                  style={{ background: "none", border: 0, cursor: "pointer", color: "inherit" }}
                >
                  <Icon name={collapsed ? "arrow" : "chevron"} size={12} />
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  setSelectedFolderId((prev) =>
                    prev === node.folder.id ? null : node.folder.id,
                  )
                }
                style={{
                  background: "none",
                  border: 0,
                  cursor: "pointer",
                  color: "inherit",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.45rem",
                  fontWeight: selected ? 600 : 450,
                }}
              >
                <Icon name="folder" size={16} />
                <span>{node.folder.name}</span>
              </button>
            </div>
            {node.depth < WORKSPACE_MAX_FOLDER_DEPTH && (
              <button
                type="button"
                className="rabit-ws-pill"
                onClick={() => setFolderParentId(node.folder.id)}
              >
                + Subfolder
              </button>
            )}
          </div>
          {!collapsed && node.children.length > 0 && renderFolderNodes(node.children)}
        </div>
      )
    })

  return (
    <WorkspaceShell
      title={activeNotebook ? activeNotebook.name : "Notebooks"}
      breadcrumb={[
        { label: "Workspace", href: "/workspace" },
        { label: "Notebooks", href: "/workspace/notebooks" },
        ...(activeNotebook ? [{ label: activeNotebook.name }] : []),
      ]}
      notebooks={notebooks}
      mobileBackHref={activeNotebook ? "/workspace/notebooks" : "/workspace"}
    >
      <div className="rabit-ws-stack">
        {!activeNotebook ? (
          <>
            <div className="rabit-ws-bevel">
              <div className="rabit-ws-bevel-inner">
                <div className="rabit-ws-section-head">
                  <h1 className="rabit-ws-title">Personal notebooks</h1>
                </div>
                <div className="rabit-ws-pill-row" style={{ marginTop: "0.75rem" }}>
                  <Input
                    style={{ flex: "1 1 220px" }}
                    placeholder="New notebook name..."
                    value={nbName}
                    onChange={(e) => setNbName(e.target.value)}
                    aria-label="New notebook name"
                  />
                  <SelectField
                    label="Notebook tag color"
                    value={nbColor}
                    onValueChange={(value) =>
                      setNbColor(value as WorkspaceColorKey)
                    }
                    options={workspaceColorKeys.map((c) => ({
                      value: c,
                      label: c,
                    }))}
                  />
                  <Button
                    variant="primary"
                    disabled={busy || !nbName.trim()}
                    onClick={() => void handleCreateNotebook()}
                  >
                    Create notebook
                  </Button>
                </div>
              </div>
            </div>

            <div className="rabit-ws-grid">
              {notebooks.length === 0 ? (
                <div className="rabit-ws-bevel" style={{ gridColumn: "1 / -1" }}>
                  <div className="rabit-ws-bevel-inner">
                    <EmptyState
                      layout="compact"
                      illustration="no-notes"
                      title="No notebooks yet"
                      description="Create your first notebook above to organize folders and Markdown notes."
                    />
                  </div>
                </div>
              ) : (
                notebooks.map((nb) => (
                  <div key={nb.id} className="rabit-ws-bevel">
                    <div className="rabit-ws-bevel-inner">
                      <div className="rabit-ws-section-head">
                        <Link
                          href={`/workspace/notebooks/${nb.id}`}
                          className="rabit-ws-section-title"
                          style={{ textDecoration: "none", color: "inherit" }}
                        >
                          <Icon name="notebook" size={16} />
                          <span>{nb.name}</span>
                        </Link>
                        <div className="rabit-ws-pill-row">
                          <button
                            type="button"
                            className="rabit-ws-pill"
                            aria-label={
                              nb.isFavorite
                                ? "Remove favorite"
                                : "Favorite notebook"
                            }
                            onClick={() => void handleToggleNotebookFavorite(nb)}
                          >
                            <Icon name="star" size={12} />
                            <span>{nb.isFavorite ? "Starred" : "Star"}</span>
                          </button>
                          <button
                            type="button"
                            className="rabit-ws-pill"
                            aria-label="Move notebook to Trash"
                            onClick={() => void handleTrashNotebook(nb.id)}
                          >
                            <Icon name="trash" size={12} />
                          </button>
                        </div>
                      </div>
                      <p className="rabit-ws-subtitle">
                        {nb.description || `Tag: ${nb.colorKey}`}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        ) : (
          <div className="rabit-ws-two-col">
            {/* Explorer Tree */}
            <div className="rabit-ws-bevel">
              <div className="rabit-ws-bevel-inner">
                <div className="rabit-ws-section-head">
                  <h2 className="rabit-ws-section-title">
                    <Icon name="folder" size={16} />
                    <span>Explorer</span>
                  </h2>
                  {selectedFolderId && (
                    <button
                      type="button"
                      className="rabit-ws-pill"
                      onClick={() => setSelectedFolderId(null)}
                    >
                      Show root & all
                    </button>
                  )}
                </div>

                <div className="rabit-ws-pill-row" style={{ marginBottom: "0.75rem" }}>
                  <Input
                    style={{ flex: "1 1 160px" }}
                    value={folderName}
                    onChange={(e) => setFolderName(e.target.value)}
                    placeholder={
                      folderParentId ? "New subfolder name..." : "New folder name..."
                    }
                    aria-label="Folder name"
                  />
                  <Button
                    variant="outline"
                    disabled={busy || !folderName.trim()}
                    onClick={() => void handleCreateFolder()}
                  >
                    + Folder
                  </Button>
                </div>

                {folderParentId && (
                  <div style={{ marginBottom: "0.5rem" }}>
                    <small>
                      Creating inside selected parent folder ·{" "}
                      <button
                        type="button"
                        onClick={() => setFolderParentId(null)}
                        style={{
                          background: "none",
                          border: 0,
                          textDecoration: "underline",
                          cursor: "pointer",
                          color: "inherit",
                        }}
                      >
                        Reset to root
                      </button>
                    </small>
                  </div>
                )}

                <div className="rabit-ws-list">
                  {folderTree.length === 0 ? (
                    <p className="rabit-ws-subtitle">
                      No folders yet. Notes inside this notebook appear on the
                      right.
                    </p>
                  ) : (
                    renderFolderNodes(folderTree)
                  )}
                </div>
              </div>
            </div>

            {/* Notes list & create */}
            <div className="rabit-ws-bevel">
              <div className="rabit-ws-bevel-inner">
                <div className="rabit-ws-section-head">
                  <h2 className="rabit-ws-section-title">
                    <Icon name="note" size={16} />
                    <span>Notes ({filteredNotes.length})</span>
                  </h2>
                  <button
                    type="button"
                    className="rabit-ws-pill"
                    onClick={() => setOnlyFavorites((v) => !v)}
                  >
                    {onlyFavorites ? "Favorites only" : "All notes"}
                  </button>
                </div>

                <div className="rabit-ws-pill-row" style={{ marginBottom: "0.75rem" }}>
                  <Input
                    style={{ flex: "1 1 180px" }}
                    value={noteTitle}
                    onChange={(e) => setNoteTitle(e.target.value)}
                    placeholder="New note title..."
                    aria-label="New note title"
                  />
                  <SelectField
                    label="Template"
                    value={noteTemplateId}
                    onValueChange={setNoteTemplateId}
                    options={noteTemplates.map((tpl) => ({
                      value: tpl.id,
                      label: tpl.name,
                    }))}
                  />
                  <Button
                    variant="primary"
                    disabled={busy || !noteTitle.trim()}
                    onClick={() => void handleCreateNote()}
                  >
                    Create
                  </Button>
                </div>

                <Input
                  style={{ width: "100%", marginBottom: "0.75rem" }}
                  value={searchFilter}
                  onChange={(e) => setSearchFilter(e.target.value)}
                  placeholder="Filter notes in notebook..."
                  aria-label="Filter notes"
                />

                <div className="rabit-ws-list">
                  {filteredNotes.length === 0 ? (
                    <p className="rabit-ws-subtitle">
                      No matching notes in this view.
                    </p>
                  ) : (
                    filteredNotes.map((note) => (
                      <div key={note.id} className="rabit-ws-row-card">
                        <Link
                          href={`/workspace/notes/${note.id}`}
                          className="rabit-ws-row-meta"
                          style={{ flex: 1, textDecoration: "none", color: "inherit" }}
                        >
                          <strong>{note.title}</strong>
                          <small>
                            {note.excerpt || "Empty Markdown note"} · Rev{" "}
                            {note.revision}
                          </small>
                        </Link>
                        {visibleFolders.length > 0 && (
                          <SelectField
                            label={`Move ${note.title} to folder`}
                            size="sm"
                            value={note.folderId ?? "__root__"}
                            onValueChange={(value) =>
                              void handleMoveNoteFolder(
                                note.id,
                                value === "__root__" ? null : value,
                              )
                            }
                            options={[
                              { value: "__root__", label: "Root" },
                              ...visibleFolders.map((f) => ({
                                value: f.id,
                                label: f.name,
                              })),
                            ]}
                          />
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </WorkspaceShell>
  )
}
