"use client"

import { Button, toast } from "@rabit/ui"
import {
  WORKSPACE_TRASH_RETENTION_DAYS,
  type NotebookFolderRecord,
  type NotebookRecord,
  type NoteSummaryRecord,
} from "@rabit/workspace"
import { useState } from "react"
import { EmptyState } from "@/components/feedback"
import { WorkspaceShell } from "./workspace-shell"

export function TrashView({
  initialNotebooks,
  initialFolders,
  initialNotes,
  activeNotebooks,
}: {
  initialNotebooks: NotebookRecord[]
  initialFolders: NotebookFolderRecord[]
  initialNotes: NoteSummaryRecord[]
  activeNotebooks: NotebookRecord[]
}) {
  const [notebooks, setNotebooks] = useState(initialNotebooks)
  const [folders, setFolders] = useState(initialFolders)
  const [notes, setNotes] = useState(initialNotes)

  return (
    <WorkspaceShell
      title="Trash"
      breadcrumb={[
        { label: "Workspace", href: "/workspace" },
        { label: "Trash" },
      ]}
      notebooks={activeNotebooks}
    >
      <div className="rabit-ws-stack">
        <div className="rabit-ws-bevel">
          <div className="rabit-ws-bevel-inner">
            <h1 className="rabit-ws-title">Workspace Trash</h1>
            <p className="rabit-ws-subtitle">
              Deleted notebooks, folders, and notes stay recoverable for{" "}
              {WORKSPACE_TRASH_RETENTION_DAYS} days unless permanently deleted.
            </p>
          </div>
        </div>

        {notebooks.length === 0 &&
        folders.length === 0 &&
        notes.length === 0 ? (
          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner">
              <EmptyState
                layout="compact"
                illustration="nothing-here"
                title="Trash is empty"
                description="Deleted notebooks, folders, and notes stay recoverable here before permanent removal."
              />
            </div>
          </div>
        ) : (
          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner rabit-ws-list">
              {notebooks.map((nb) => (
                <div key={nb.id} className="rabit-ws-row-card">
                  <div className="rabit-ws-row-meta">
                    <strong>Notebook: {nb.name}</strong>
                    <small>Deleted {nb.deletedAt ?? ""}</small>
                  </div>
                  <div className="rabit-ws-pill-row">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={async () => {
                        const res = await fetch(
                          `/api/workspace/notebooks/${nb.id}`,
                          {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ restore: true }),
                          },
                        )
                        if (res.ok) {
                          setNotebooks((prev) =>
                            prev.filter((i) => i.id !== nb.id),
                          )
                          toast.success("Notebook restored")
                        }
                      }}
                    >
                      Restore
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={async () => {
                        const res = await fetch(
                          `/api/workspace/notebooks/${nb.id}?permanent=true`,
                          { method: "DELETE" },
                        )
                        if (res.ok) {
                          setNotebooks((prev) =>
                            prev.filter((i) => i.id !== nb.id),
                          )
                          toast.success("Notebook permanently deleted")
                        }
                      }}
                    >
                      Delete forever
                    </Button>
                  </div>
                </div>
              ))}

              {notes.map((n) => (
                <div key={n.id} className="rabit-ws-row-card">
                  <div className="rabit-ws-row-meta">
                    <strong>Note: {n.title}</strong>
                    <small>Deleted {n.deletedAt ?? ""}</small>
                  </div>
                  <div className="rabit-ws-pill-row">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={async () => {
                        const res = await fetch(`/api/workspace/notes/${n.id}`, {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ restore: true }),
                        })
                        if (res.ok) {
                          setNotes((prev) => prev.filter((i) => i.id !== n.id))
                          toast.success("Note restored")
                        }
                      }}
                    >
                      Restore
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={async () => {
                        const res = await fetch(
                          `/api/workspace/notes/${n.id}?permanent=true`,
                          { method: "DELETE" },
                        )
                        if (res.ok) {
                          setNotes((prev) => prev.filter((i) => i.id !== n.id))
                          toast.success("Note permanently deleted")
                        }
                      }}
                    >
                      Delete forever
                    </Button>
                  </div>
                </div>
              ))}

              {folders.map((f) => (
                <div key={f.id} className="rabit-ws-row-card">
                  <div className="rabit-ws-row-meta">
                    <strong>Folder: {f.name}</strong>
                    <small>Deleted {f.deletedAt ?? ""}</small>
                  </div>
                  <div className="rabit-ws-pill-row">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={async () => {
                        const res = await fetch(
                          `/api/workspace/folders/${f.id}`,
                          {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ restore: true }),
                          },
                        )
                        if (res.ok) {
                          setFolders((prev) =>
                            prev.filter((i) => i.id !== f.id),
                          )
                          toast.success("Folder restored")
                        }
                      }}
                    >
                      Restore
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={async () => {
                        const res = await fetch(
                          `/api/workspace/folders/${f.id}?permanent=true`,
                          { method: "DELETE" },
                        )
                        if (res.ok) {
                          setFolders((prev) =>
                            prev.filter((i) => i.id !== f.id),
                          )
                          toast.success("Folder permanently deleted")
                        }
                      }}
                    >
                      Delete forever
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </WorkspaceShell>
  )
}
