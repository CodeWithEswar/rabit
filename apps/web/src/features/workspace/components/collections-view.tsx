"use client"

import {
  AlertDialog,
  Button,
  Dialog,
  IconButton,
  Input,
  Textarea,
  Tooltip,
  toast,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import type {
  CollectionItemRecord,
  CollectionItemType,
  CollectionRecord,
  NotebookRecord,
  WorkspaceColorKey,
  WorkspaceIconKey,
} from "@rabit/workspace"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMemo, useState } from "react"
import { EmptyState } from "@/components/feedback"
import {
  getWorkspaceIconOption,
  WORKSPACE_COLOR_OPTIONS,
  WORKSPACE_ICON_OPTIONS,
} from "../lib/workspace-icons"
import { WorkspaceEmojiPicker } from "./workspace-emoji-picker"
import { WorkspaceShell } from "./workspace-shell"

export interface CollectionCandidateItem {
  itemType: CollectionItemType
  itemKey: string
  title: string
  subtitle: string
  href: string
}

type LayoutMode = "grid" | "row"

function getAccentSwatch(colorKey?: WorkspaceColorKey | string | null): string {
  return (
    WORKSPACE_COLOR_OPTIONS.find((c) => c.key === colorKey)?.swatch ?? "#71717a"
  )
}

function ViewModeSwitch({
  value,
  onChange,
}: {
  value: LayoutMode
  onChange: (next: LayoutMode) => void
}) {
  return (
    <div
      className="rabit-ws-view-switch"
      role="group"
      aria-label="Layout view switch"
    >
      <Tooltip label="Grid view">
        <button
          type="button"
          className="rabit-ws-view-switch-btn"
          data-active={value === "grid" ? "true" : undefined}
          aria-pressed={value === "grid"}
          aria-label="Grid view"
          onClick={() => onChange("grid")}
        >
          <Icon name="grid" size={16} />
        </button>
      </Tooltip>
      <Tooltip label="Row view">
        <button
          type="button"
          className="rabit-ws-view-switch-btn"
          data-active={value === "row" ? "true" : undefined}
          aria-pressed={value === "row"}
          aria-label="Row view"
          onClick={() => onChange("row")}
        >
          <Icon name="list" size={16} />
        </button>
      </Tooltip>
    </div>
  )
}

function CollectionFormDialog({
  open,
  mode,
  initialValue,
  submitting,
  onOpenChange,
  onSubmit,
}: {
  open: boolean
  mode: "create" | "edit"
  initialValue?: {
    name: string
    description: string
    iconKey: WorkspaceIconKey
    colorKey: WorkspaceColorKey
  }
  submitting: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (payload: {
    name: string
    description: string
    iconKey: WorkspaceIconKey
    colorKey: WorkspaceColorKey
  }) => void
}) {
  const defaultIcon = initialValue?.iconKey ?? "collections"
  const [name, setName] = useState(initialValue?.name ?? "")
  const [description, setDescription] = useState(initialValue?.description ?? "")
  const [iconKey, setIconKey] = useState<WorkspaceIconKey>(defaultIcon)
  const [selectedEmoji, setSelectedEmoji] = useState(
    getWorkspaceIconOption(defaultIcon).emoji,
  )
  const [colorKey, setColorKey] = useState<WorkspaceColorKey>(
    initialValue?.colorKey ?? "graphite",
  )

  const accentHex = getAccentSwatch(colorKey)

  const handleConfirm = () => {
    const clean = name.trim()
    if (!clean || submitting) return
    const presetMatch = WORKSPACE_ICON_OPTIONS.find(
      (opt) => opt.emoji === selectedEmoji,
    )
    const startsWithEmoji = /^\p{Extended_Pictographic}/u.test(clean)
    const resolvedName =
      mode === "create" && !presetMatch && !startsWithEmoji
        ? `${selectedEmoji} ${clean}`
        : clean
    onSubmit({
      name: resolvedName,
      description: description.trim(),
      iconKey: presetMatch?.key ?? iconKey,
      colorKey,
    })
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!submitting) onOpenChange(next)
      }}
      title={mode === "create" ? "Create collection" : "Edit collection"}
      description="Organize docs guides, Markdown notes, and bookmarks with an icon and accent."
      responsiveSheet
    >
      <div className="rabit-ws-dialog-stack">
        <div className="rabit-ws-study-field">
          <label
            htmlFor="collection-dialog-name"
            className="rabit-ws-study-field-label"
          >
            Name
          </label>
          <div className="rabit-ws-title-with-emoji">
            <span
              className="rabit-ws-emoji-preview"
              style={{ borderColor: accentHex }}
              aria-hidden="true"
            >
              {selectedEmoji}
            </span>
            <Input
              id="collection-dialog-name"
              placeholder="e.g. Sorting Interview Prep"
              value={name}
              disabled={submitting}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && name.trim()) {
                  e.preventDefault()
                  handleConfirm()
                }
              }}
            />
          </div>
        </div>

        <div className="rabit-ws-study-field">
          <span className="rabit-ws-study-field-label">Icon &amp; emoji</span>
          <WorkspaceEmojiPicker
            value={selectedEmoji}
            accentColor={accentHex}
            disabled={submitting}
            onSelect={(emoji) => {
              setSelectedEmoji(emoji)
              const matched = WORKSPACE_ICON_OPTIONS.find(
                (o) => o.emoji === emoji,
              )
              if (matched) setIconKey(matched.key)
            }}
          />
        </div>

        <div className="rabit-ws-study-field">
          <span className="rabit-ws-study-field-label">Color accent</span>
          <div
            className="rabit-ws-color-row"
            role="radiogroup"
            aria-label="Color accent"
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
            htmlFor="collection-dialog-desc"
            className="rabit-ws-study-field-label"
          >
            Description (optional)
          </label>
          <Textarea
            id="collection-dialog-desc"
            rows={2}
            disabled={submitting}
            placeholder="Brief summary of what belongs here…"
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
            disabled={!name.trim() || submitting}
            loading={submitting}
            loadingText={mode === "create" ? "Creating…" : "Saving…"}
            leading={<Icon name={mode === "create" ? "plus" : "check"} size={16} />}
            onClick={handleConfirm}
          >
            {mode === "create" ? "Create" : "Save"}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}

export function CollectionsListView({
  initialCollections,
  notebooks,
  readOnlyFixture = false,
}: {
  initialCollections: CollectionRecord[]
  notebooks: NotebookRecord[]
  readOnlyFixture?: boolean
}) {
  const [collections, setCollections] = useState(initialCollections)
  const [search, setSearch] = useState("")
  const [filterMode, setFilterMode] = useState<"all" | "pinned">("all")
  const [layoutMode, setLayoutMode] = useState<LayoutMode>("grid")
  const [createOpen, setCreateOpen] = useState(false)
  const [creating, setCreating] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<CollectionRecord | null>(
    null,
  )
  const [pinBusyId, setPinBusyId] = useState<string | null>(null)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return collections.filter((c) => {
      if (filterMode === "pinned" && !c.isPinned) return false
      if (!q) return true
      return (
        c.name.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
      )
    })
  }, [collections, filterMode, search])

  const pinnedCount = useMemo(
    () => collections.filter((c) => c.isPinned).length,
    [collections],
  )

  const handleCreate = async (payload: {
    name: string
    description: string
    iconKey: WorkspaceIconKey
    colorKey: WorkspaceColorKey
  }) => {
    if (readOnlyFixture) {
      const now = new Date().toISOString()
      setCollections((prev) => [
        {
          id: `fixture-col-${Date.now()}`,
          userId: "dev-user",
          name: payload.name,
          description: payload.description,
          iconKey: payload.iconKey,
          colorKey: payload.colorKey,
          isPinned: false,
          isFavorite: false,
          revision: 1,
          archivedAt: null,
          deletedAt: null,
          createdAt: now,
          updatedAt: now,
          itemCount: 0,
        },
        ...prev,
      ])
      setCreateOpen(false)
      toast.success("Collection created (preview)")
      return
    }

    setCreating(true)
    try {
      const res = await fetch("/api/workspace/collections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      if (res.ok) {
        const json = (await res.json()) as { collection: CollectionRecord }
        setCollections((prev) => [
          { ...json.collection, itemCount: json.collection.itemCount ?? 0 },
          ...prev,
        ])
        setCreateOpen(false)
        toast.success("Collection created")
      } else {
        toast.error("Could not create collection")
      }
    } finally {
      setCreating(false)
    }
  }

  const handleConfirmDelete = async () => {
    const target = deleteTarget
    if (!target) return
    setDeleteTarget(null)

    if (readOnlyFixture) {
      setCollections((prev) => prev.filter((c) => c.id !== target.id))
      toast.success("Collection deleted (preview)")
      return
    }

    const res = await fetch(`/api/workspace/collections/${target.id}`, {
      method: "DELETE",
    })
    if (res.ok) {
      setCollections((prev) => prev.filter((c) => c.id !== target.id))
      toast.success("Collection deleted")
    } else {
      toast.error("Could not delete collection")
    }
  }

  return (
    <WorkspaceShell
      title="Collections"
      breadcrumb={[
        { label: "Workspace", href: "/workspace" },
        { label: "Collections" },
      ]}
      notebooks={notebooks}
      pinnedCollections={collections.filter((c) => c.isPinned)}
      actions={
        <div className="rabit-ws-header-actions">
          <Button
            size="sm"
            variant="primary"
            leading={<Icon name="plus" size={16} />}
            onClick={() => setCreateOpen(true)}
          >
            New collection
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
                  {collections.length} collection(s) · {pinnedCount} pinned
                </span>
                <h1 className="rabit-ws-title">Study collections</h1>
                <p className="rabit-ws-subtitle">
                  Curate documentation topics, notes, and bookmarks into ordered
                  study decks.
                </p>
              </div>
              <Button
                variant="primary"
                leading={<Icon name="plus" size={16} />}
                onClick={() => setCreateOpen(true)}
              >
                New collection
              </Button>
            </div>

            <div className="rabit-ws-controls-bar">
              <div className="rabit-ws-search-field">
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search collections…"
                  aria-label="Search collections"
                />
              </div>

              <div className="rabit-ws-filter-group">
                <div
                  className="rabit-ws-pill-row"
                  role="group"
                  aria-label="Filter collections"
                >
                  <Button
                    size="sm"
                    variant={filterMode === "all" ? "primary" : "outline"}
                    onClick={() => setFilterMode("all")}
                  >
                    All ({collections.length})
                  </Button>
                  <Button
                    size="sm"
                    variant={filterMode === "pinned" ? "primary" : "outline"}
                    onClick={() => setFilterMode("pinned")}
                  >
                    Pinned ({pinnedCount})
                  </Button>
                </div>

                <ViewModeSwitch value={layoutMode} onChange={setLayoutMode} />
              </div>
            </div>
          </div>
        </div>

        {/* Collections Grid or Row Layout */}
        {filtered.length === 0 ? (
          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner">
              <EmptyState
                layout="compact"
                illustration="nothing-here"
                title={
                  collections.length === 0
                    ? "No collections yet"
                    : "No matching collections"
                }
                description={
                  collections.length === 0
                    ? "Create a study collection to group related articles, notes, and bookmarks."
                    : "Try clearing your search or switching back to All collections."
                }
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
            {filtered.map((col) => {
              const iconEmoji = getWorkspaceIconOption(col.iconKey).emoji
              const swatch = getAccentSwatch(col.colorKey)
              const hasLeadingEmoji = /^\p{Extended_Pictographic}/u.test(col.name)
              return (
                <div key={col.id} className="rabit-ws-bevel">
                  <div className="rabit-ws-bevel-inner">
                    <div className="rabit-ws-item-header">
                      <Link
                        href={`/workspace/collections/${col.id}`}
                        className="rabit-ws-item-title-link"
                      >
                        <span
                          className="rabit-ws-color-dot"
                          style={{ backgroundColor: swatch }}
                          aria-hidden="true"
                        />
                        {!hasLeadingEmoji && (
                          <span aria-hidden="true">{iconEmoji}</span>
                        )}
                        <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
                          {col.name}
                        </span>
                      </Link>

                      <div className="rabit-ws-pill-row" style={{ flexShrink: 0 }}>
                        <Button
                          size="sm"
                          variant={col.isPinned ? "primary" : "outline"}
                          loading={pinBusyId === col.id}
                          leading={<Icon name="pin" size={12} />}
                          onClick={async () => {
                            if (readOnlyFixture) {
                              setCollections((prev) =>
                                prev.map((c) =>
                                  c.id === col.id
                                    ? { ...c, isPinned: !col.isPinned }
                                    : c,
                                ),
                              )
                              return
                            }
                            setPinBusyId(col.id)
                            try {
                              const res = await fetch(
                                `/api/workspace/collections/${col.id}`,
                                {
                                  method: "PATCH",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ isPinned: !col.isPinned }),
                                },
                              )
                              if (res.ok) {
                                setCollections((prev) =>
                                  prev.map((c) =>
                                    c.id === col.id
                                      ? { ...c, isPinned: !col.isPinned }
                                      : c,
                                  ),
                                )
                              }
                            } finally {
                              setPinBusyId(null)
                            }
                          }}
                        >
                          {col.isPinned ? "Pinned" : "Pin"}
                        </Button>

                        <IconButton
                          label={`Delete ${col.name}`}
                          tooltip={{ label: "Delete collection" }}
                          variant="ghost"
                          className="rabit-ws-icon-action"
                          data-destructive="true"
                          onClick={() => setDeleteTarget(col)}
                        >
                          <Icon name="trash" size={16} />
                        </IconButton>
                      </div>
                    </div>

                    <p className="rabit-ws-subtitle" style={{ marginTop: "0.4rem" }}>
                      {col.description || "Curated study collection"}
                    </p>

                    <div className="rabit-ws-card-footer">
                      <span className="rabit-ws-pill">
                        {col.itemCount ?? 0} item(s)
                      </span>
                      <Link href={`/workspace/collections/${col.id}`}>
                        <Button
                          size="sm"
                          variant="ghost"
                          trailing={<Icon name="arrow" size={16} />}
                        >
                          Open
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        <CollectionFormDialog
          open={createOpen}
          mode="create"
          submitting={creating}
          onOpenChange={setCreateOpen}
          onSubmit={(payload) => void handleCreate(payload)}
        />

        <AlertDialog
          open={Boolean(deleteTarget)}
          onOpenChange={(open) => {
            if (!open) setDeleteTarget(null)
          }}
          title="Delete study collection?"
          description={
            deleteTarget
              ? `Permanently delete "${deleteTarget.name}"? Underlying notes and bookmarks will remain safely in your workspace.`
              : ""
          }
          destructive
          confirmLabel="Delete"
          onConfirm={() => void handleConfirmDelete()}
        />
      </div>
    </WorkspaceShell>
  )
}

export function CollectionDetailView({
  initialCollection,
  initialItems,
  notebooks,
  candidateItems = [],
  readOnlyFixture = false,
}: {
  initialCollection: CollectionRecord
  initialItems: CollectionItemRecord[]
  notebooks: NotebookRecord[]
  candidateItems?: readonly CollectionCandidateItem[]
  readOnlyFixture?: boolean
}) {
  const router = useRouter()
  const [collection, setCollection] = useState(initialCollection)
  const [items, setItems] = useState(initialItems)
  const [search, setSearch] = useState("")
  const [typeFilter, setTypeFilter] = useState<string>("all")
  const [layoutMode, setLayoutMode] = useState<LayoutMode>("row")

  // Dialogs
  const [addDialogOpen, setAddDialogOpen] = useState(false)
  const [addSearch, setAddSearch] = useState("")
  const [addTypeFilter, setAddTypeFilter] = useState<string>("all")
  const [addingKey, setAddingKey] = useState<string | null>(null)

  const [editOpen, setEditOpen] = useState(false)
  const [savingEdit, setSavingEdit] = useState(false)

  const [deleteCollectionOpen, setDeleteCollectionOpen] = useState(false)
  const [removeTarget, setRemoveTarget] = useState<CollectionItemRecord | null>(
    null,
  )

  const includedKeys = useMemo(
    () => new Set(items.map((it) => `${it.itemType}:${it.itemKey}`)),
    [items],
  )

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase()
    return items.filter((it) => {
      if (typeFilter !== "all" && it.itemType !== typeFilter) return false
      if (!q) return true
      return (
        it.title.toLowerCase().includes(q) ||
        it.subtitle.toLowerCase().includes(q) ||
        it.itemKey.toLowerCase().includes(q)
      )
    })
  }, [items, search, typeFilter])

  const filteredCandidates = useMemo(() => {
    const q = addSearch.trim().toLowerCase()
    return candidateItems.filter((c) => {
      if (addTypeFilter !== "all" && c.itemType !== addTypeFilter) return false
      if (!q) return true
      return (
        c.title.toLowerCase().includes(q) ||
        c.subtitle.toLowerCase().includes(q) ||
        c.itemKey.toLowerCase().includes(q)
      )
    })
  }, [addSearch, addTypeFilter, candidateItems])

  const handleAddItem = async (candidate: CollectionCandidateItem) => {
    const composite = `${candidate.itemType}:${candidate.itemKey}`
    if (includedKeys.has(composite)) return

    if (readOnlyFixture) {
      setItems((prev) => [
        ...prev,
        {
          id: `fixture-item-${Date.now()}`,
          collectionId: collection.id,
          userId: collection.userId,
          itemType: candidate.itemType,
          itemKey: candidate.itemKey,
          title: candidate.title,
          subtitle: candidate.subtitle,
          href: candidate.href,
          sortOrder: prev.length,
          createdAt: new Date().toISOString(),
        },
      ])
      toast.success(`Added "${candidate.title}"`)
      return
    }

    setAddingKey(composite)
    try {
      const res = await fetch(`/api/workspace/collections/${collection.id}/items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(candidate),
      })
      if (res.ok) {
        const json = (await res.json()) as { item: CollectionItemRecord }
        setItems((prev) => [...prev, json.item])
        toast.success(`Added "${candidate.title}"`)
      } else {
        toast.error("Could not add item to collection")
      }
    } finally {
      setAddingKey(null)
    }
  }

  const handleMoveItem = async (index: number, delta: -1 | 1) => {
    const target = index + delta
    if (target < 0 || target >= items.length) return
    const next = [...items]
    const [moved] = next.splice(index, 1)
    if (!moved) return
    next.splice(target, 0, moved)
    setItems(next)
    if (!readOnlyFixture) {
      await fetch(`/api/workspace/collections/${collection.id}/items`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedItemIds: next.map((i) => i.id) }),
      })
    }
  }

  const handleEditCollection = async (payload: {
    name: string
    description: string
    iconKey: WorkspaceIconKey
    colorKey: WorkspaceColorKey
  }) => {
    if (readOnlyFixture) {
      setCollection((prev) => ({ ...prev, ...payload }))
      setEditOpen(false)
      toast.success("Collection updated")
      return
    }

    setSavingEdit(true)
    try {
      const res = await fetch(`/api/workspace/collections/${collection.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      if (res.ok) {
        const json = (await res.json()) as { collection: CollectionRecord }
        setCollection((prev) => ({ ...json.collection, itemCount: prev.itemCount }))
        setEditOpen(false)
        toast.success("Collection updated")
      } else {
        toast.error("Could not update collection")
      }
    } finally {
      setSavingEdit(false)
    }
  }

  const handleConfirmDeleteCollection = async () => {
    setDeleteCollectionOpen(false)
    if (readOnlyFixture) {
      router.push("/workspace/collections")
      return
    }
    const res = await fetch(`/api/workspace/collections/${collection.id}`, {
      method: "DELETE",
    })
    if (res.ok) {
      toast.success("Collection deleted")
      router.push("/workspace/collections")
    } else {
      toast.error("Could not delete collection")
    }
  }

  const handleConfirmRemoveItem = async () => {
    const target = removeTarget
    if (!target) return
    setRemoveTarget(null)
    if (readOnlyFixture) {
      setItems((prev) => prev.filter((it) => it.id !== target.id))
      toast.success("Item removed")
      return
    }
    const res = await fetch(
      `/api/workspace/collections/${collection.id}/items?itemId=${encodeURIComponent(target.id)}`,
      { method: "DELETE" },
    )
    if (res.ok) {
      setItems((prev) => prev.filter((it) => it.id !== target.id))
      toast.success("Item removed")
    } else {
      toast.error("Could not remove item")
    }
  }

  return (
    <WorkspaceShell
      title={collection.name}
      breadcrumb={[
        { label: "Workspace", href: "/workspace" },
        { label: "Collections", href: "/workspace/collections" },
        { label: collection.name },
      ]}
      notebooks={notebooks}
      mobileBackHref="/workspace/collections"
      actions={
        <div className="rabit-ws-header-actions">
          <Button
            size="sm"
            variant="primary"
            leading={<Icon name="plus" size={16} />}
            onClick={() => setAddDialogOpen(true)}
          >
            Add item
          </Button>
          <IconButton
            label="Edit collection"
            tooltip={{ label: "Edit collection" }}
            variant="outline"
            onClick={() => setEditOpen(true)}
          >
            <Icon name="edit" size={16} />
          </IconButton>
          <IconButton
            label="Delete collection"
            tooltip={{ label: "Delete collection" }}
            variant="outline"
            className="rabit-ws-icon-action"
            data-destructive="true"
            onClick={() => setDeleteCollectionOpen(true)}
          >
            <Icon name="trash" size={16} />
          </IconButton>
        </div>
      }
    >
      <div className="rabit-ws-stack">
        <div className="rabit-ws-bevel">
          <div className="rabit-ws-bevel-inner rabit-ws-stack">
            <div className="rabit-ws-hero">
              <div>
                <span className="rabit-ws-kicker">
                  {items.length} curated item(s)
                </span>
                <h1 className="rabit-ws-title">{collection.name}</h1>
                <p className="rabit-ws-subtitle">
                  {collection.description || "Ordered study items"}
                </p>
              </div>
              <Button
                variant="primary"
                leading={<Icon name="plus" size={16} />}
                onClick={() => setAddDialogOpen(true)}
              >
                Add items
              </Button>
            </div>

            <div className="rabit-ws-controls-bar">
              <div className="rabit-ws-search-field">
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter items in collection…"
                  aria-label="Filter items in collection"
                />
              </div>

              <div className="rabit-ws-filter-group">
                <div
                  className="rabit-ws-pill-row"
                  role="group"
                  aria-label="Filter item type"
                >
                  {[
                    { value: "all", label: "All" },
                    { value: "article", label: "Docs" },
                    { value: "note", label: "Notes" },
                    { value: "bookmark", label: "Bookmarks" },
                  ].map((opt) => (
                    <Button
                      key={opt.value}
                      size="sm"
                      variant={typeFilter === opt.value ? "primary" : "outline"}
                      onClick={() => setTypeFilter(opt.value)}
                    >
                      {opt.label}
                    </Button>
                  ))}
                </div>

                <ViewModeSwitch value={layoutMode} onChange={setLayoutMode} />
              </div>
            </div>
          </div>
        </div>

        {filteredItems.length === 0 ? (
          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner">
              <EmptyState
                layout="compact"
                illustration="nothing-here"
                title={
                  items.length === 0
                    ? "No items in this collection yet"
                    : "No matching items"
                }
                description={
                  items.length === 0
                    ? "Click Add items to pick Knowledge Library topics, notes, or bookmarks directly into this study deck."
                    : "Adjust your search or type filter to see items."
                }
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
            {filteredItems.map((item, idx) => (
              <div key={item.id} className="rabit-ws-bevel">
                <div className="rabit-ws-bevel-inner">
                  <div className="rabit-ws-item-header">
                    <Link
                      href={item.href}
                      className="rabit-ws-item-title-link"
                      style={{ flex: 1 }}
                    >
                      <Icon
                        name={
                          item.itemType === "note"
                            ? "note"
                            : item.itemType === "bookmark"
                              ? "bookmark"
                              : "book"
                        }
                        size={16}
                      />
                      <span>{item.title}</span>
                    </Link>

                    <div className="rabit-ws-pill-row" style={{ flexShrink: 0 }}>
                      {typeFilter === "all" && !search && (
                        <>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={idx === 0}
                            onClick={() => void handleMoveItem(idx, -1)}
                          >
                            Up
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={idx === items.length - 1}
                            onClick={() => void handleMoveItem(idx, 1)}
                          >
                            Down
                          </Button>
                        </>
                      )}
                      <IconButton
                        label={`Remove ${item.title}`}
                        tooltip={{ label: "Remove item" }}
                        variant="ghost"
                        className="rabit-ws-icon-action"
                        data-destructive="true"
                        onClick={() => setRemoveTarget(item)}
                      >
                        <Icon name="trash" size={16} />
                      </IconButton>
                    </div>
                  </div>
                  <p className="rabit-ws-subtitle" style={{ marginTop: "0.3rem" }}>
                    {item.itemType} · {item.subtitle || item.itemKey}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Add Items Inside Collection Dialog */}
        <Dialog
          open={addDialogOpen}
          onOpenChange={setAddDialogOpen}
          title="Add items to collection"
          description="Select Knowledge Library topics, workspace notes, or bookmarks."
          responsiveSheet
        >
          <div className="rabit-ws-dialog-stack">
            <Input
              value={addSearch}
              onChange={(e) => setAddSearch(e.target.value)}
              placeholder="Search topics, notes, or bookmarks…"
              aria-label="Search candidate items"
            />
            <div
              className="rabit-ws-pill-row"
              role="group"
              aria-label="Filter candidate type"
            >
              {[
                { value: "all", label: "All" },
                { value: "article", label: "Docs" },
                { value: "note", label: "Notes" },
                { value: "bookmark", label: "Bookmarks" },
              ].map((opt) => (
                <Button
                  key={opt.value}
                  size="sm"
                  variant={addTypeFilter === opt.value ? "primary" : "outline"}
                  onClick={() => setAddTypeFilter(opt.value)}
                >
                  {opt.label}
                </Button>
              ))}
            </div>

            <div
              className="rabit-ws-list"
              style={{ maxHeight: "320px", overflowY: "auto" }}
            >
              {filteredCandidates.length === 0 ? (
                <p className="rabit-ws-subtitle">
                  No matching workspace items available.
                </p>
              ) : (
                filteredCandidates.map((cand) => {
                  const key = `${cand.itemType}:${cand.itemKey}`
                  const added = includedKeys.has(key)
                  return (
                    <div key={key} className="rabit-ws-row-card">
                      <div className="rabit-ws-row-meta" style={{ flex: 1 }}>
                        <strong>{cand.title}</strong>
                        <small>
                          {cand.itemType} · {cand.subtitle}
                        </small>
                      </div>
                      <Button
                        size="sm"
                        variant={added ? "outline" : "primary"}
                        disabled={added || addingKey === key}
                        loading={addingKey === key}
                        loadingText="Adding…"
                        leading={
                          <Icon name={added ? "check" : "plus"} size={16} />
                        }
                        onClick={() => void handleAddItem(cand)}
                      >
                        {added ? "Added" : "Add"}
                      </Button>
                    </div>
                  )
                })
              )}
            </div>
          </div>
        </Dialog>

        <CollectionFormDialog
          open={editOpen}
          mode="edit"
          initialValue={{
            name: collection.name,
            description: collection.description,
            iconKey: collection.iconKey,
            colorKey: collection.colorKey,
          }}
          submitting={savingEdit}
          onOpenChange={setEditOpen}
          onSubmit={(payload) => void handleEditCollection(payload)}
        />

        <AlertDialog
          open={deleteCollectionOpen}
          onOpenChange={setDeleteCollectionOpen}
          title="Delete study collection?"
          description={`Permanently delete "${collection.name}"? Underlying notes and bookmarks will remain safely in your workspace.`}
          destructive
          confirmLabel="Delete collection"
          onConfirm={() => void handleConfirmDeleteCollection()}
        />

        <AlertDialog
          open={Boolean(removeTarget)}
          onOpenChange={(open) => {
            if (!open) setRemoveTarget(null)
          }}
          title="Remove item from collection?"
          description={
            removeTarget
              ? `Remove "${removeTarget.title}" from "${collection.name}"? The original note or topic will not be deleted.`
              : ""
          }
          destructive
          confirmLabel="Remove"
          onConfirm={() => void handleConfirmRemoveItem()}
        />
      </div>
    </WorkspaceShell>
  )
}
