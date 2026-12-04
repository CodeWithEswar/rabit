import type {
  WorkspaceConfig,
  WorkspaceId,
  WorkspaceNavGroup,
  WorkspaceNavItem,
} from "./types"

export const workspaceRegistry: Readonly<Record<WorkspaceId, WorkspaceConfig>> =
  {
    learning: {
      id: "learning",
      title: "Learning & Roadmaps",
      subtitle: "Roadmaps, XP progression & revision",
      icon: "roadmap",
      href: "/learning",
      navigationGroup: "workspace",
      contentVariant: "wide",
      sidebarMode: "contextual",
      requiresAuthentication: true,
    },
    knowledge: {
      id: "knowledge",
      title: "Knowledge Library",
      subtitle: "Computer science docs & guides",
      icon: "book",
      href: "/docs",
      navigationGroup: "workspace",
      contentVariant: "reading",
      sidebarMode: "contextual",
    },
    workspace: {
      id: "workspace",
      title: "Learning Workspace",
      subtitle: "Notes, notebooks, bookmarks & study focus",
      icon: "notebook",
      href: "/workspace",
      navigationGroup: "workspace",
      contentVariant: "wide",
      sidebarMode: "contextual",
      requiresAuthentication: true,
    },
    algorithms: {
      id: "algorithms",
      title: "Algorithm Lab",
      subtitle: "Interactive execution & visualization engine",
      icon: "analytics",
      href: "/algorithms",
      navigationGroup: "workspace",
      contentVariant: "wide",
      sidebarMode: "contextual",
    },
    aptitude: {
      id: "aptitude",
      title: "Aptitude",
      subtitle: "Quantitative, verbal & reasoning",
      icon: "brain",
      href: "/aptitude",
      navigationGroup: "workspace",
      contentVariant: "wide",
      sidebarMode: "contextual",
    },
    leaderboard: {
      id: "leaderboard",
      title: "Leaderboard",
      icon: "award",
      href: "/leaderboard",
      navigationGroup: "community",
      contentVariant: "wide",
      sidebarMode: "global",
    },
    mcp: {
      id: "mcp",
      title: "MCP Console",
      subtitle: "Developer workspace",
      icon: "terminal",
      href: "/settings/mcp",
      navigationGroup: "developer",
      contentVariant: "wide",
      sidebarMode: "contextual",
    },
    studio: {
      id: "studio",
      title: "Theme Studio",
      subtitle: "Tokens, palettes & typography",
      icon: "sun",
      href: "/settings/appearance",
      navigationGroup: "developer",
      contentVariant: "split",
      sidebarMode: "global",
    },
    "design-system": {
      id: "design-system",
      title: "Design System",
      subtitle: "UI primitives & guidelines",
      icon: "code",
      href: "/design-system",
      navigationGroup: "developer",
      contentVariant: "reading",
      sidebarMode: "contextual",
    },
    settings: {
      id: "settings",
      title: "Settings",
      subtitle: "Account & security",
      icon: "settings",
      href: "/settings/account",
      navigationGroup: "account",
      contentVariant: "standard",
      sidebarMode: "global",
      requiresAuthentication: true,
    },
    search: {
      id: "search",
      title: "Search",
      subtitle: "Unified index & commands",
      icon: "search",
      href: "/search",
      navigationGroup: "workspace",
      contentVariant: "wide",
      sidebarMode: "global",
    },
  }

export const workspaceSwitcherOptions: readonly WorkspaceConfig[] = [
  workspaceRegistry.learning,
  workspaceRegistry.knowledge,
  workspaceRegistry.workspace,
  workspaceRegistry.algorithms,
  workspaceRegistry.aptitude,
  workspaceRegistry.leaderboard,
  workspaceRegistry.mcp,
  workspaceRegistry.studio,
  workspaceRegistry["design-system"],
  workspaceRegistry.settings,
]

export const globalNavigationGroups: readonly WorkspaceNavGroup[] = [
  {
    id: "workspace",
    label: "Workspace",
    collapsible: true,
    items: [
      {
        id: "nav-learning",
        label: "Learning & Roadmaps",
        href: "/learning",
        icon: "roadmap",
        description: "Roadmaps, skill trees, XP progression & spaced revision",
        requiresAuthentication: true,
      },
      {
        id: "nav-personal-workspace",
        label: "Learning Workspace",
        href: "/workspace",
        icon: "notebook",
        description: "Personal notes, highlights, bookmarks & timer",
        requiresAuthentication: true,
      },
      {
        id: "nav-knowledge",
        label: "Knowledge Library",
        href: "/docs",
        icon: "book",
        description: "Documentation & CS subjects",
      },
      {
        id: "nav-algorithms",
        label: "Algorithm Lab",
        href: "/algorithms",
        icon: "analytics",
        description: "Algorithm catalog & execution engine",
      },
      {
        id: "nav-aptitude",
        label: "Aptitude",
        href: "/aptitude",
        icon: "brain",
        description: "Quantitative formulas, motion labs & structured practice",
      },
      {
        id: "nav-search",
        label: "Search Workspace",
        href: "/search",
        icon: "search",
        description: "Search docs, themes & commands",
      },
    ],
  },
  {
    id: "community",
    label: "Community",
    items: [
      {
        id: "nav-leaderboard",
        label: "Leaderboard",
        href: "/leaderboard",
        icon: "award",
      },
    ],
  },
  {
    id: "developer",
    label: "Developer",
    collapsible: true,
    items: [
      {
        id: "nav-mcp",
        label: "MCP Console",
        href: "/settings/mcp",
        icon: "terminal",
        description: "Connections, tools & permissions",
      },
      {
        id: "nav-theme-studio",
        label: "Theme Studio",
        href: "/settings/appearance",
        icon: "sun",
        description: "Color tokens & palettes",
        exact: true,
      },
      {
        id: "nav-font-studio",
        label: "Font Studio",
        href: "/settings/appearance/fonts",
        icon: "wrap-text",
        description: "Typography & reading fonts",
      },
      {
        id: "nav-design-system",
        label: "Design System",
        href: "/design-system",
        icon: "code",
        description: "Solid Bevel UI components",
      },
    ],
  },
]

export const bottomNavigationItems: readonly WorkspaceNavItem[] = [
  {
    id: "nav-account",
    label: "Account",
    href: "/settings/account",
    icon: "user",
    description: "Profile & preferences",
    requiresAuthentication: true,
  },
  {
    id: "nav-security",
    label: "Security",
    href: "/settings/security",
    icon: "shield",
    description: "Sessions & MFA",
    requiresAuthentication: true,
  },
]

export function resolveWorkspaceForPath(pathname: string): WorkspaceConfig {
  if (pathname.startsWith("/learning")) return workspaceRegistry.learning
  if (
    pathname.startsWith("/algorithms") ||
    pathname.startsWith("/dev/algorithms")
  ) {
    return workspaceRegistry.algorithms
  }
  if (pathname.startsWith("/aptitude")) return workspaceRegistry.aptitude
  if (pathname.startsWith("/leaderboard")) return workspaceRegistry.leaderboard
  if (pathname.startsWith("/workspace")) return workspaceRegistry.workspace
  if (pathname.startsWith("/docs")) return workspaceRegistry.knowledge
  if (pathname.startsWith("/settings/mcp")) return workspaceRegistry.mcp
  if (pathname.startsWith("/settings/appearance"))
    return workspaceRegistry.studio
  if (pathname.startsWith("/design-system"))
    return workspaceRegistry["design-system"]
  if (pathname.startsWith("/settings/")) return workspaceRegistry.settings
  if (pathname.startsWith("/search")) return workspaceRegistry.search
  return workspaceRegistry.knowledge
}

export function isNavItemActive(
  item: WorkspaceNavItem,
  pathname: string,
): boolean {
  if (item.exact) return pathname === item.href
  if (item.href === "/docs")
    return pathname === "/docs" || pathname.startsWith("/docs/")
  if (item.href === "/settings/mcp")
    return pathname === "/settings/mcp" || pathname.startsWith("/settings/mcp/")
  return pathname === item.href || pathname.startsWith(`${item.href}/`)
}
