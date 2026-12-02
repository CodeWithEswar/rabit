import type { WorkspaceColorKey, WorkspaceIconKey } from "@rabit/workspace"

export interface WorkspaceIconOption {
  key: WorkspaceIconKey
  emoji: string
  label: string
}

export const WORKSPACE_ICON_OPTIONS: readonly WorkspaceIconOption[] = [
  { key: "notebook", emoji: "📓", label: "Notebook" },
  { key: "book", emoji: "📚", label: "Book" },
  { key: "code", emoji: "💻", label: "Code" },
  { key: "terminal", emoji: "⌨️", label: "Terminal" },
  { key: "brain", emoji: "🧠", label: "Concepts" },
  { key: "collections", emoji: "🗂️", label: "Collection" },
  { key: "folder", emoji: "📁", label: "Folder" },
  { key: "note", emoji: "📝", label: "Note" },
  { key: "graph", emoji: "🕸️", label: "Graph" },
  { key: "highlight", emoji: "🖍️", label: "Highlights" },
  { key: "bookmark", emoji: "🔖", label: "Bookmark" },
  { key: "task", emoji: "✅", label: "Checklist" },
  { key: "shield", emoji: "🛡️", label: "Systems" },
  { key: "clock", emoji: "⏱️", label: "Timer" },
]

export const WORKSPACE_COLOR_OPTIONS: readonly {
  key: WorkspaceColorKey
  label: string
  swatch: string
}[] = [
  { key: "graphite", label: "Graphite", swatch: "#71717a" },
  { key: "slate", label: "Slate", swatch: "#64748b" },
  { key: "blue", label: "Blue", swatch: "#3b82f6" },
  { key: "emerald", label: "Emerald", swatch: "#22c55e" },
  { key: "amber", label: "Amber", swatch: "#f59e0b" },
  { key: "rose", label: "Rose", swatch: "#f43f5e" },
  { key: "violet", label: "Violet", swatch: "#8b5cf6" },
]

const ICON_MAP = new Map<WorkspaceIconKey, WorkspaceIconOption>(
  WORKSPACE_ICON_OPTIONS.map((item) => [item.key, item]),
)

export function getWorkspaceIconOption(
  key?: WorkspaceIconKey | string | null,
): WorkspaceIconOption {
  if (key && ICON_MAP.has(key as WorkspaceIconKey)) {
    return ICON_MAP.get(key as WorkspaceIconKey)!
  }
  return WORKSPACE_ICON_OPTIONS[0]!
}
