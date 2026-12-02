"use client"

import { Button, Checkbox, Input, SelectField, toast } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import type {
  BookmarkRecord,
  CollectionRecord,
  NotebookRecord,
} from "@rabit/workspace"
import Link from "next/link"
import { useMemo, useState } from "react"
import { EmptyState } from "@/components/feedback"
import { WorkspaceShell } from "./workspace-shell"

export function BookmarksView({
  initialBookmarks,
  collections,
  notebooks,
  readOnlyFixture = false,
}: {
  initialBookmarks: BookmarkRecord[]
  collections: CollectionRecord[]
  notebooks: NotebookRecord[]
  readOnlyFixture?: boolean
}) {
  const [bookmarks, setBookmarks] = useState(initialBookmarks)
  const [query, setQuery] = useState("")
  const [typeFilter, setTypeFilter] = useState<string>("all")
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({})
  const [assignCollectionId, setAssignCollectionId] = useState(
    collections[0]?.id ?? "",
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return bookmarks.filter((bm) => {
      if (typeFilter !== "all" && bm.targetType !== typeFilter) return false
      if (q) {
        return (
          bm.title.toLowerCase().includes(q) ||
          bm.subtitle.toLowerCase().includes(q) ||
          bm.tags.some((t) => t.toLowerCase().includes(q))
        )
      }
      return true
    })
  }, [bookmarks, query, typeFilter])

  const selectedCount = Object.values(selectedIds).filter(Boolean).length

  const handleBulkRemove = async () => {
    if (readOnlyFixture || selectedCount === 0) return
    const ids = Object.entries(selectedIds)
      .filter(([, checked]) => checked)
      .map(([id]) => id)
    const res = await fetch("/api/workspace/bookmarks", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids }),
    })
    if (res.ok) {
      setBookmarks((prev) => prev.filter((b) => !ids.includes(b.id)))
      setSelectedIds({})
      toast.success(`Removed ${ids.length} bookmark(s)`)
    }
  }

  const handleAddToCollection = async (bm: BookmarkRecord) => {
    if (readOnlyFixture || !assignCollectionId) return
    const res = await fetch(
      `/api/workspace/collections/${assignCollectionId}/items`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemType: "bookmark",
          itemKey: bm.id,
          title: bm.title,
          subtitle: bm.subtitle,
          href: bm.href,
        }),
      },
    )
    if (res.ok) {
      toast.success("Added to collection")
    } else {
      toast.info("Already in that collection")
    }
  }

  return (
    <WorkspaceShell
      title="Bookmarks"
      breadcrumb={[
        { label: "Workspace", href: "/workspace" },
        { label: "Bookmarks" },
      ]}
      notebooks={notebooks}
    >
      <div className="rabit-ws-stack">
        <div className="rabit-ws-bevel">
          <div className="rabit-ws-bevel-inner rabit-ws-stack">
            <div className="rabit-ws-hero">
              <div>
                <h1 className="rabit-ws-title">Bookmarks ({filtered.length})</h1>
                <p className="rabit-ws-subtitle">
                  Saved documentation articles, section anchors, notes, and
                  discussions.
                </p>
              </div>
              {selectedCount > 0 && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void handleBulkRemove()}
                >
                  Remove selected ({selectedCount})
                </Button>
              )}
            </div>

            <div className="rabit-ws-pill-row">
              <Input
                style={{ flex: "1 1 220px" }}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search saved bookmarks..."
                aria-label="Search bookmarks"
              />
              <SelectField
                label="Filter by bookmark type"
                value={typeFilter}
                onValueChange={setTypeFilter}
                options={[
                  { value: "all", label: "All types" },
                  { value: "article", label: "Articles" },
                  { value: "article_heading", label: "Headings" },
                  { value: "note", label: "Notes" },
                  { value: "discussion", label: "Discussions" },
                ]}
              />
              {collections.length > 0 && (
                <SelectField
                  label="Target collection"
                  value={assignCollectionId}
                  onValueChange={setAssignCollectionId}
                  options={collections.map((c) => ({
                    value: c.id,
                    label: `Assign to: ${c.name}`,
                  }))}
                />
              )}
            </div>
          </div>
        </div>

        <div className="rabit-ws-bevel">
          <div className="rabit-ws-bevel-inner">
            {filtered.length === 0 ? (
              <EmptyState
                layout="compact"
                illustration="no-bookmarks"
                title="No bookmarks yet"
                description="No bookmarks match the current filter. Bookmark any documentation page to save it here."
                action={{ label: "Browse library", href: "/docs" }}
              />
            ) : (
              <div className="rabit-ws-list">
                {filtered.map((bm) => (
                  <div key={bm.id} className="rabit-ws-row-card">
                    <div className="rabit-ws-pill-row" style={{ flex: 1, minWidth: 0 }}>
                      <Checkbox
                        checked={Boolean(selectedIds[bm.id])}
                        onCheckedChange={(checked) =>
                          setSelectedIds((prev) => ({
                            ...prev,
                            [bm.id]: checked === true,
                          }))
                        }
                        aria-label={`Select ${bm.title}`}
                      />
                      <Link
                        href={bm.href}
                        className="rabit-ws-row-meta"
                        style={{ flex: 1, textDecoration: "none", color: "inherit" }}
                      >
                        <strong>{bm.title}</strong>
                        <small>
                          {bm.targetType} · {bm.subtitle || bm.targetKey}
                        </small>
                      </Link>
                    </div>
                    <div className="rabit-ws-pill-row">
                      {collections.length > 0 && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => void handleAddToCollection(bm)}
                        >
                          + Collection
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`Remove ${bm.title}`}
                        onClick={async () => {
                          if (readOnlyFixture) return
                          const res = await fetch(
                            `/api/workspace/bookmarks?id=${encodeURIComponent(bm.id)}`,
                            { method: "DELETE" },
                          )
                          if (res.ok) {
                            setBookmarks((prev) =>
                              prev.filter((item) => item.id !== bm.id),
                            )
                          }
                        }}
                      >
                        <Icon name="trash" size={16} />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </WorkspaceShell>
  )
}
