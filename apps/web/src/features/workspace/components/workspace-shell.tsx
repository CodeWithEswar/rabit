"use client"

import { Button } from "@rabit/ui"
import { Icon, type IconName } from "@rabit/ui/icons"
import type { CollectionRecord, NotebookRecord } from "@rabit/workspace"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState, type ReactNode } from "react"
import { ApplicationShell } from "@/components/layout/application-shell"
import { getWorkspaceIconOption } from "../lib/workspace-icons"
import { useWorkspaceRealtime } from "../lib/use-workspace-realtime"
import {
  WorkspaceQuickCreateDialog,
  type WorkspaceQuickCreateMode,
} from "./workspace-quick-create-dialog"

interface NavEntry {
  label: string
  href: string
  icon: IconName
  exact?: boolean
}

const WORKSPACE_PRIMARY_NAV: readonly NavEntry[] = [
  { label: "Overview", href: "/workspace", icon: "home", exact: true },
  { label: "Notebooks", href: "/workspace/notebooks", icon: "notebook" },
  { label: "Bookmarks", href: "/workspace/bookmarks", icon: "bookmark" },
  { label: "Collections", href: "/workspace/collections", icon: "collections" },
  { label: "Highlights", href: "/workspace/highlights", icon: "highlight" },
  { label: "Reading history", href: "/workspace/history", icon: "book" },
  { label: "Learning progress", href: "/workspace/progress", icon: "sparkles" },
  { label: "Study sessions", href: "/workspace/study", icon: "clock" },
  { label: "Study planner", href: "/workspace/planner", icon: "calendar" },
  { label: "Knowledge graph", href: "/workspace/graph", icon: "graph" },
]

export function WorkspaceShell({
  title,
  breadcrumb,
  actions,
  notebooks = [],
  pinnedCollections = [],
  forceFocusMode = false,
  onExitFocus,
  enableRealtime = true,
  onRemoteNoteChange,
  mobileBackHref = "/workspace",
  readOnlyFixture = false,
  children,
}: {
  title?: string
  breadcrumb?: readonly { label: string; href?: string }[]
  actions?: ReactNode
  notebooks?: readonly NotebookRecord[]
  pinnedCollections?: readonly CollectionRecord[]
  forceFocusMode?: boolean
  onExitFocus?: () => void
  enableRealtime?: boolean
  onRemoteNoteChange?: (noteId: string) => void
  mobileBackHref?: string
  readOnlyFixture?: boolean
  children: ReactNode
}) {
  const pathname = usePathname()
  const [quickCreateOpen, setQuickCreateOpen] = useState(false)
  const [quickCreateMode, setQuickCreateMode] =
    useState<WorkspaceQuickCreateMode>("note")

  useWorkspaceRealtime(
    enableRealtime ? { onRemoteNoteChange } : undefined,
  )

  const isActive = (entry: NavEntry) =>
    entry.exact
      ? pathname === entry.href
      : pathname === entry.href || pathname.startsWith(`${entry.href}/`)

  const sidebarNav = (
    <div className="rabit-ws-sidebar-blocks">
      <div className="rabit-ws-nav-section">
        <span className="rabit-ws-nav-heading">Workspace</span>
        {WORKSPACE_PRIMARY_NAV.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="rabit-ws-nav-link"
            data-active={isActive(item) ? "true" : undefined}
          >
            <span className="rabit-ws-nav-left">
              <Icon name={item.icon} size={16} />
              <span>{item.label}</span>
            </span>
          </Link>
        ))}
      </div>

      {pinnedCollections.length > 0 && (
        <div className="rabit-ws-nav-section">
          <span className="rabit-ws-nav-heading">Pinned collections</span>
          {pinnedCollections.slice(0, 5).map((col) => (
            <Link
              key={col.id}
              href={`/workspace/collections/${col.id}`}
              className="rabit-ws-nav-link"
              data-active={
                pathname === `/workspace/collections/${col.id}`
                  ? "true"
                  : undefined
              }
            >
              <span className="rabit-ws-nav-left">
                <span aria-hidden="true">
                  {getWorkspaceIconOption(col.iconKey).emoji}
                </span>
                <span>{col.name}</span>
              </span>
            </Link>
          ))}
        </div>
      )}

      {notebooks.length > 0 && (
        <div className="rabit-ws-nav-section">
          <span className="rabit-ws-nav-heading">Notebooks</span>
          {notebooks.slice(0, 10).map((nb) => (
            <Link
              key={nb.id}
              href={`/workspace/notebooks/${nb.id}`}
              className="rabit-ws-nav-link"
              data-active={
                pathname === `/workspace/notebooks/${nb.id}`
                  ? "true"
                  : undefined
              }
            >
              <span className="rabit-ws-nav-left">
                <span aria-hidden="true">
                  {getWorkspaceIconOption(nb.iconKey).emoji}
                </span>
                <span>{nb.name}</span>
              </span>
            </Link>
          ))}
        </div>
      )}

      <div className="rabit-ws-nav-section">
        <span className="rabit-ws-nav-heading">Management</span>
        <Link
          href="/workspace/trash"
          className="rabit-ws-nav-link"
          data-active={pathname === "/workspace/trash" ? "true" : undefined}
        >
          <span className="rabit-ws-nav-left">
            <Icon name="trash" size={16} />
            <span>Trash</span>
          </span>
        </Link>
        <Link
          href="/settings/mcp"
          className="rabit-ws-nav-link"
        >
          <span className="rabit-ws-nav-left">
            <Icon name="settings" size={16} />
            <span>MCP & Access</span>
          </span>
        </Link>
      </div>
    </div>
  )

  return (
    <ApplicationShell
      workspaceId="workspace"
      workspaceTitle={title ?? "Learning Workspace"}
      workspaceBreadcrumb={breadcrumb}
      showWorkspaceHeader
      sidebarContent={sidebarNav}
      mobileDrawerContent={sidebarNav}
      mobileDrawerTitle="Learning Workspace"
      mobileBackHref={pathname === "/workspace" ? undefined : mobileBackHref}
      forceFocusMode={forceFocusMode}
      onExitFocus={onExitFocus}
      toolbarActions={
        <Button
          size="sm"
          variant="primary"
          className="rabit-ws-toolbar-create-btn"
          aria-label="New note"
          leading={<Icon name="plus" size={16} />}
          onClick={() => {
            setQuickCreateMode("note")
            setQuickCreateOpen(true)
          }}
        >
          <span className="rabit-ws-toolbar-create-label">New note</span>
        </Button>
      }
      workspaceActions={actions}
    >
      {children}
      <WorkspaceQuickCreateDialog
        open={quickCreateOpen}
        mode={quickCreateMode}
        notebooks={notebooks}
        readOnlyFixture={readOnlyFixture}
        onOpenChange={setQuickCreateOpen}
        onChangeMode={setQuickCreateMode}
      />
    </ApplicationShell>
  )
}
