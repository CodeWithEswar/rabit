"use client"

import { isEditableTarget } from "@rabit/foundation/commands"
import { usePathname, useRouter } from "next/navigation"
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react"
import { useRegisterContextualCommands } from "@/features/search/context"
import {
  setWorkspaceFocusMode,
  toggleSecondaryPanel,
  toggleSidebarCollapsed,
  toggleWorkspaceFocusMode,
  useWorkspaceLayoutState,
} from "@/lib/layout/store"
import {
  resolveWorkspaceForPath,
  workspaceRegistry,
  type WorkspaceConfig,
} from "@/lib/layout"

interface WorkspaceSlotState {
  title?: string
  subtitle?: string
  breadcrumb?: readonly { label: string; href?: string }[]
  contextualActions?: ReactNode
  secondaryPanelTitle?: string
  secondaryPanel?: ReactNode
  statusBar?: ReactNode
}

interface WorkspaceShellContextValue {
  workspace: WorkspaceConfig
  slots: WorkspaceSlotState
  setSlots: (next: WorkspaceSlotState) => void
  mobileNavOpen: boolean
  setMobileNavOpen: (open: boolean) => void
}

const WorkspaceShellContext = createContext<WorkspaceShellContextValue | null>(
  null,
)

export function WorkspaceShellProvider({
  workspaceId,
  children,
}: {
  workspaceId?: WorkspaceConfig["id"]
  children: ReactNode
}) {
  const pathname = usePathname()
  const router = useRouter()
  const layout = useWorkspaceLayoutState()
  const workspace = workspaceId
    ? workspaceRegistry[workspaceId]
    : resolveWorkspaceForPath(pathname)

  const [slots, setSlots] = useState<WorkspaceSlotState>({})
  const [mobileNavPath, setMobileNavPath] = useState<string | null>(null)
  const mobileNavOpen = mobileNavPath === pathname
  const setMobileNavOpen = (open: boolean) =>
    setMobileNavPath(open ? pathname : null)

  // Keyboard shortcuts: Ctrl/Cmd+B toggles sidebar, Escape exits focus mode when no modal is open
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (isEditableTarget(event.target)) return
      if (
        (event.ctrlKey || event.metaKey) &&
        !event.shiftKey &&
        !event.altKey &&
        event.key.toLowerCase() === "b"
      ) {
        event.preventDefault()
        toggleSidebarCollapsed()
        return
      }
      if (event.key === "Escape" && layout.focusMode) {
        const activeDialog = document.querySelector('[role="dialog"]')
        if (!activeDialog) {
          setWorkspaceFocusMode(false)
        }
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [layout.focusMode])

  useRegisterContextualCommands("workspace-shell-commands", [
    {
      id: "cmd:shell:toggle-sidebar",
      kind: "command",
      domain: "commands",
      title: layout.sidebarCollapsed ? "Expand Sidebar" : "Collapse Sidebar",
      subtitle: "Toggle navigation rail (Ctrl/Cmd+B)",
      breadcrumb: "Workspace / View",
      category: "Workspace",
      icon: "menu",
      shortcut: "Ctrl B",
      score: 45,
      sourceWeight: 32,
      keywords: ["sidebar", "collapse", "expand", "navigation", "panel"],
      run: () => toggleSidebarCollapsed(),
    },
    {
      id: "cmd:shell:focus-mode",
      kind: "command",
      domain: "commands",
      title: layout.focusMode ? "Exit Focus Mode" : "Enter Focus Mode",
      subtitle: "Hide peripheral panels for distraction-free focus",
      breadcrumb: "Workspace / View",
      category: "Workspace",
      icon: "expand",
      score: 42,
      sourceWeight: 30,
      keywords: ["focus", "zen", "reading", "mode"],
      run: () => toggleWorkspaceFocusMode(),
    },
    ...(slots.secondaryPanel
      ? [
          {
            id: "cmd:shell:toggle-inspector",
            kind: "command" as const,
            domain: "commands" as const,
            title: layout.secondaryPanelOpen
              ? "Hide Secondary Inspector"
              : "Show Secondary Inspector",
            subtitle: "Toggle right-side contextual panel",
            breadcrumb: "Workspace / View",
            category: "Workspace",
            icon: "settings" as const,
            score: 36,
            sourceWeight: 26,
            keywords: ["inspector", "panel", "outline", "secondary"],
            run: () => toggleSecondaryPanel(),
          },
        ]
      : []),
    {
      id: "cmd:shell:open-knowledge",
      kind: "navigation",
      domain: "navigation",
      title: "Open Knowledge Library",
      subtitle: "Documentation & computer science articles",
      href: "/docs",
      breadcrumb: "Workspace / Knowledge Library",
      category: "Navigate",
      icon: "book",
      score: 38,
      sourceWeight: 28,
      keywords: ["knowledge", "library", "docs", "cs"],
      run: () => router.push("/docs"),
    },
    {
      id: "cmd:shell:open-mcp",
      kind: "navigation",
      domain: "mcp",
      title: "Open MCP Console",
      subtitle: "Model Context Protocol connections & tools",
      href: "/settings/mcp",
      breadcrumb: "Developer / MCP Console",
      category: "Navigate",
      icon: "terminal",
      score: 36,
      sourceWeight: 26,
      keywords: ["mcp", "console", "tools", "oauth"],
      run: () => router.push("/settings/mcp"),
    },
    {
      id: "cmd:shell:open-studio",
      kind: "navigation",
      domain: "themes",
      title: "Open Theme Studio",
      subtitle: "Customize Solid Bevel colors & typography",
      href: "/settings/appearance",
      breadcrumb: "Developer / Theme Studio",
      category: "Navigate",
      icon: "sun",
      score: 35,
      sourceWeight: 26,
      keywords: ["theme", "studio", "colors", "fonts"],
      run: () => router.push("/settings/appearance"),
    },
    {
      id: "cmd:shell:open-settings",
      kind: "navigation" as const,
      domain: "navigation" as const,
      title: "Open Account Settings",
      subtitle: "Profile, preferences & security",
      href: "/settings/account",
      breadcrumb: "Account / Settings",
      category: "Navigate",
      icon: "settings" as const,
      score: 34,
      sourceWeight: 25,
      keywords: ["account", "settings", "security", "profile"],
      run: () => router.push("/settings/account"),
    },
  ])

  return (
    <WorkspaceShellContext.Provider
      value={{ workspace, slots, setSlots, mobileNavOpen, setMobileNavOpen }}
    >
      {children}
    </WorkspaceShellContext.Provider>
  )
}

export function useWorkspaceShell() {
  return useContext(WorkspaceShellContext)
}
