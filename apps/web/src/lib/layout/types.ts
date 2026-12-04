import type { IconName } from "@rabit/ui/icons"

export type WorkspaceId =
  | "learning"
  | "knowledge"
  | "workspace"
  | "algorithms"
  | "aptitude"
  | "leaderboard"
  | "mcp"
  | "studio"
  | "settings"
  | "design-system"
  | "search"

export type WorkspaceContentVariant =
  "standard" | "wide" | "reading" | "edge-to-edge" | "split" | "fullscreen"

export type WorkspaceSidebarMode = "global" | "contextual" | "hidden"

export interface WorkspaceConfig {
  id: WorkspaceId
  title: string
  subtitle?: string
  icon: IconName
  href: string
  navigationGroup?: string
  contentVariant: WorkspaceContentVariant
  sidebarMode: WorkspaceSidebarMode
  secondaryPanel?: {
    enabled: boolean
    defaultWidth?: number
  }
  requiresAuthentication?: boolean
}

export interface WorkspaceNavItem {
  id: string
  label: string
  href: string
  icon: IconName
  description?: string
  badge?: string
  exact?: boolean
  requiresAuthentication?: boolean
}

export interface WorkspaceNavGroup {
  id: string
  label: string
  collapsible?: boolean
  items: readonly WorkspaceNavItem[]
}

export interface WorkspaceLayoutState {
  sidebarCollapsed: boolean
  sidebarWidth: number
  secondaryPanelOpen: boolean
  secondaryPanelWidth: number
  focusMode: boolean
  expandedNavigationGroups: string[]
}
