import type { Appearance } from "@/config/theme"
import {
  buildAlgorithmDocMappings,
  createDefaultAlgorithmRegistry,
} from "@rabit/algorithm-engine"
import {
  listPublishedLessonsForTopic,
  TSD_TOPIC_BASE_PATH,
  tsdFormulas,
} from "@rabit/aptitude-engine"
import { builtInThemes, preset } from "@/lib/theme/presets"
import type { RabitTheme } from "@/lib/theme/schema"
import type { ThemeLibrary } from "@/lib/theme/storage"
import {
  clearRecentSearchHistory,
  readSearchStorage,
  type SearchStorageSnapshot,
} from "./storage"
import { scoreSearchItem } from "./engine"
import type {
  ParsedSearchQuery,
  SearchItem,
  SearchProvider,
  SearchResponsePayload,
} from "./types"

export interface SupplementalNavGroup {
  label: string
  pages: readonly {
    title: string
    href: string
    description?: string
  }[]
}

export interface CommandDependencies {
  pathname: string
  authenticated: boolean
  activeThemeId?: string
  hasThemeDraft: boolean
  hasPreviewPane: boolean
  isDesktop: boolean
  library: ThemeLibrary
  scopeId?: string | null
  setPreference: (appearance: Appearance) => void
  applyTheme: (themeId: string, appearance: Appearance) => void
  requestConfirmation: (prompt: string, onConfirm: () => void) => void
  onOpenNestedView: (viewId: "themes" | "docs-toc") => void
  onTogglePreviewPane: () => void
  onCopyUrl: () => void
  onNavigate: (href: string) => void
  onNotify: (message: string, kind?: "success" | "info" | "error") => void
  onStorageChange: (snapshot: SearchStorageSnapshot) => void
  contextualItems: readonly SearchItem[]
}

export function buildThemeCatalogItems(deps: {
  library: ThemeLibrary
  activeThemeId?: string
  hasThemeDraft: boolean
  applyTheme: (themeId: string, appearance: Appearance) => void
  requestConfirmation: (prompt: string, onConfirm: () => void) => void
  onNotify: (message: string, kind?: "success" | "info" | "error") => void
}): SearchItem[] {
  const savedItems: SearchItem[] = deps.library.themes.map(
    (theme: RabitTheme) => {
      const isActive = deps.activeThemeId === theme.id
      const basePreset = theme.baseTheme ? preset(theme.baseTheme) : undefined
      const palette = basePreset?.palette ?? [
        theme.appearance === "dark" ? "#09090b" : "#ffffff",
        theme.appearance === "dark" ? "#18181b" : "#fafafa",
        theme.appearance === "dark" ? "#fafafa" : "#09090b",
      ]
      return {
        id: `theme:saved:${theme.id}`,
        kind: "theme",
        domain: "themes",
        title: theme.name,
        subtitle: `${theme.appearance === "dark" ? "Dark" : "Light"} · Saved theme`,
        description: `Apply saved personal theme "${theme.name}" (${theme.appearance} appearance).`,
        breadcrumb: "Theme Studio / Saved Themes",
        category: "Themes",
        icon: theme.appearance === "dark" ? "moon" : "sun",
        score: isActive ? 22 : 16,
        sourceWeight: 14,
        badges: [isActive ? "Active" : "Saved", theme.appearance],
        keywords: ["theme", "saved", theme.appearance, theme.name],
        preview: {
          summary: `Saved Theme Studio configuration (${theme.appearance} mode).`,
          palette,
          appearance: theme.appearance,
          themeSource: "Saved",
          requiresConfirmation: deps.hasThemeDraft,
          confirmationMessage: `Discard your unsaved Theme Studio preview and apply "${theme.name}"?`,
        },
        run: () => {
          const execute = () => {
            deps.applyTheme(theme.id, theme.appearance)
            deps.onNotify(`Applied theme "${theme.name}"`, "success")
          }
          if (deps.hasThemeDraft) {
            deps.requestConfirmation(
              `Discard your unsaved Theme Studio draft and apply "${theme.name}"?`,
              execute,
            )
            return
          }
          execute()
        },
      }
    },
  )

  const builtInItems: SearchItem[] = builtInThemes.map((theme) => {
    const isActive = deps.activeThemeId === theme.id
    return {
      id: `theme:builtin:${theme.id}`,
      kind: "theme",
      domain: "themes",
      title: theme.name,
      subtitle: `${theme.appearance === "dark" ? "Dark" : "Light"} · ${theme.collection}`,
      description: `Switch Rabit to the ${theme.name} preset (${theme.collection}).`,
      breadcrumb: `Themes / ${theme.collection}`,
      category: "Themes",
      icon: theme.appearance === "dark" ? "moon" : "sun",
      score: isActive ? 20 : 12,
      sourceWeight: 12,
      badges: [
        ...(isActive ? ["Active"] : []),
        theme.appearance,
        theme.collection,
      ],
      keywords: [
        "theme",
        "preset",
        theme.collection,
        theme.appearance,
        theme.id,
      ],
      preview: {
        summary: `${theme.collection} built-in palette for Rabit UI and docs.`,
        palette: theme.palette,
        appearance: theme.appearance,
        themeSource: "Built-in",
        requiresConfirmation: deps.hasThemeDraft,
        confirmationMessage: `Discard your unsaved Theme Studio preview and apply "${theme.name}"?`,
      },
      run: () => {
        const execute = () => {
          deps.applyTheme(theme.id, theme.appearance)
          deps.onNotify(`Applied theme "${theme.name}"`, "success")
        }
        if (deps.hasThemeDraft) {
          deps.requestConfirmation(
            `Discard your unsaved Theme Studio draft and apply "${theme.name}"?`,
            execute,
          )
          return
        }
        execute()
      },
    }
  })

  return [...savedItems, ...builtInItems]
}

export function buildCoreCommandItems(deps: CommandDependencies): SearchItem[] {
  const storage = readSearchStorage(deps.scopeId)
  const leaderboardDestinations = [
    ["open", "Open Leaderboard", "/leaderboard"],
    ["weekly", "Open Weekly Rankings", "/leaderboard?period=weekly"],
    ["monthly", "Open Monthly Rankings", "/leaderboard?period=monthly"],
    ["all-time", "Open All-Time Rankings", "/leaderboard?period=all-time"],
    [
      "algorithms",
      "Open Algorithms Leaderboard",
      "/leaderboard?category=algorithms",
    ],
    ["aptitude", "Open Aptitude Leaderboard", "/leaderboard?category=aptitude"],
    ["position", "View My Position", "/leaderboard#my-ranking"],
    ["history", "View Ranking History", "/leaderboard/history"],
    [
      "participation",
      "Manage Leaderboard Participation",
      "/leaderboard?participation=1",
    ],
  ] as const
  const items: SearchItem[] = [
    ...leaderboardDestinations.map(([key, title, href]): SearchItem => ({
      id: `cmd:leaderboard:${key}`,
      kind: "navigation",
      domain: "navigation",
      title,
      href,
      breadcrumb: "Community / Leaderboard",
      category: "Community",
      icon: "award",
      score: 12,
      sourceWeight: 12,
      keywords: ["leaderboard", "ranking", "community"],
    })),
    {
      id: "cmd:theme:change",
      kind: "command",
      domain: "commands",
      title: "Change Theme",
      subtitle: "Browse built-in and saved Theme Studio palettes",
      description:
        "Open nested theme picker to switch across Rabit presets and saved personal themes.",
      breadcrumb: "Appearance / Themes",
      category: "Commands",
      icon: "sun",
      score: 18,
      sourceWeight: 18,
      nestedViewId: "themes",
      badges: ["Nested menu"],
      aliases: ["switch theme", "palette", "color scheme"],
      keywords: ["theme", "palette", "studio", "colors"],
      preview: {
        summary:
          "Browse all built-in Rabit presets and saved cloud/local themes cleanly.",
        commandGroup: "Appearance",
      },
      run: () => deps.onOpenNestedView("themes"),
    },
    {
      id: "cmd:appearance:dark",
      kind: "command",
      domain: "commands",
      title: "Switch appearance to Dark",
      subtitle: "Set interface mode to dark",
      description: "Apply dark appearance immediately without page reload.",
      breadcrumb: "Appearance / Mode",
      category: "Commands",
      icon: "moon",
      score: 16,
      sourceWeight: 16,
      aliases: ["dark mode", "night mode", "appearance dark"],
      keywords: ["dark", "theme", "appearance"],
      preview: {
        summary: "Switches global CSS color mode to dark immediately.",
        commandGroup: "Appearance",
      },
      run: () => {
        const applyDark = () => {
          deps.setPreference("dark")
          deps.onNotify("Switched to dark mode", "success")
        }
        if (deps.hasThemeDraft) {
          deps.requestConfirmation(
            "Switch to dark appearance? Active draft overrides will be cleared.",
            applyDark,
          )
          return
        }
        applyDark()
      },
    },
    {
      id: "cmd:appearance:light",
      kind: "command",
      domain: "commands",
      title: "Switch appearance to Light",
      subtitle: "Set interface mode to light",
      description: "Apply light appearance immediately without page reload.",
      breadcrumb: "Appearance / Mode",
      category: "Commands",
      icon: "sun",
      score: 16,
      sourceWeight: 16,
      aliases: ["light mode", "day mode", "appearance light"],
      keywords: ["light", "theme", "appearance"],
      preview: {
        summary: "Switches global CSS color mode to light immediately.",
        commandGroup: "Appearance",
      },
      run: () => {
        const applyLight = () => {
          deps.setPreference("light")
          deps.onNotify("Switched to light mode", "success")
        }
        if (deps.hasThemeDraft) {
          deps.requestConfirmation(
            "Switch to light appearance? Active draft overrides will be cleared.",
            applyLight,
          )
          return
        }
        applyLight()
      },
    },
    {
      id: "cmd:appearance:system",
      kind: "command",
      domain: "commands",
      title: "Use System appearance",
      subtitle: "Follow operating system light/dark preference",
      description:
        "Synchronize Rabit interface theme with your OS color preference.",
      breadcrumb: "Appearance / Mode",
      category: "Commands",
      icon: "monitor",
      score: 12,
      sourceWeight: 12,
      aliases: ["system theme", "auto appearance"],
      keywords: ["system", "auto", "appearance"],
      preview: {
        summary: "Follows OS prefers-color-scheme light/dark state.",
        commandGroup: "Appearance",
      },
      run: () => {
        deps.setPreference("system")
        deps.onNotify("Appearance set to follow system", "success")
      },
    },
    {
      id: "cmd:nav:docs",
      kind: "navigation",
      domain: "navigation",
      title: "Open Documentation",
      subtitle: "Browse published computer science guides and articles",
      href: "/docs",
      breadcrumb: "Navigation / Documentation",
      category: "Navigation",
      icon: "book",
      score: 15,
      sourceWeight: 15,
      aliases: ["docs", "knowledge library", "articles"],
      keywords: ["documentation", "docs", "read"],
      preview: {
        summary: "Open the main Rabit documentation library at /docs.",
        commandGroup: "Navigation",
      },
    },
    ...(deps.authenticated
      ? [
          {
            id: "cmd:ws:overview",
            kind: "navigation" as const,
            domain: "navigation" as const,
            title: "Open Learning Workspace",
            subtitle: "Personal dashboard, notes, bookmarks & activity",
            href: "/workspace",
            breadcrumb: "Workspace / Overview",
            category: "Navigation",
            icon: "notebook" as const,
            score: 18,
            sourceWeight: 18,
            requiresAuth: true,
            aliases: ["workspace", "dashboard", "personal notes"],
            keywords: ["workspace", "notes", "dashboard", "study"],
            preview: {
              summary: "Open your private Rabit learning workspace.",
              commandGroup: "Workspace",
            },
          },
          {
            id: "cmd:ws:notebooks",
            kind: "navigation" as const,
            domain: "navigation" as const,
            title: "Open Notebooks",
            subtitle: "Folders and Markdown technical notes",
            href: "/workspace/notebooks",
            breadcrumb: "Workspace / Notebooks",
            category: "Navigation",
            icon: "folder" as const,
            score: 15,
            sourceWeight: 15,
            requiresAuth: true,
            aliases: ["notebooks", "notes", "markdown"],
            keywords: ["notebook", "notes", "editor"],
            preview: {
              summary: "Open notebook explorer and Markdown notes.",
              commandGroup: "Workspace",
            },
          },
          {
            id: "cmd:ws:study",
            kind: "navigation" as const,
            domain: "navigation" as const,
            title: "Open Focus Timer & Study Sessions",
            subtitle: "Start stopwatch, countdown, or Pomodoro session",
            href: "/workspace/study",
            breadcrumb: "Workspace / Study",
            category: "Navigation",
            icon: "clock" as const,
            score: 14,
            sourceWeight: 14,
            requiresAuth: true,
            aliases: ["study timer", "pomodoro", "focus session"],
            keywords: ["timer", "focus", "pomodoro", "study"],
            preview: {
              summary: "Open server-backed focus timer and study log.",
              commandGroup: "Workspace",
            },
          },
          {
            id: "cmd:ws:planner",
            kind: "navigation" as const,
            domain: "navigation" as const,
            title: "Open Study Planner",
            subtitle: "Plan topics, tasks, and review schedules",
            href: "/workspace/planner",
            breadcrumb: "Workspace / Planner",
            category: "Navigation",
            icon: "calendar" as const,
            score: 13,
            sourceWeight: 13,
            requiresAuth: true,
            aliases: ["planner", "tasks", "schedule"],
            keywords: ["planner", "calendar", "tasks"],
            preview: {
              summary: "Open your personal study task planner.",
              commandGroup: "Workspace",
            },
          },
          {
            id: "cmd:ws:graph",
            kind: "navigation" as const,
            domain: "navigation" as const,
            title: "Open Knowledge Graph",
            subtitle: "Inspect links across notes, articles, and collections",
            href: "/workspace/graph",
            breadcrumb: "Workspace / Graph",
            category: "Navigation",
            icon: "graph" as const,
            score: 12,
            sourceWeight: 12,
            requiresAuth: true,
            aliases: ["graph", "backlinks", "knowledge graph"],
            keywords: ["graph", "links", "connections"],
            preview: {
              summary: "Visualize personal knowledge connections.",
              commandGroup: "Workspace",
            },
          },
          {
            id: "cmd:nav:learning",
            kind: "navigation" as const,
            domain: "navigation" as const,
            title: "Open Learning & Roadmaps Hub",
            subtitle: "Developer rank, XP progression, skill trees & streaks",
            href: "/learning",
            breadcrumb: "Learning / Overview",
            category: "Navigation",
            icon: "roadmap" as const,
            score: 16,
            sourceWeight: 16,
            requiresAuth: true,
            aliases: ["xp", "progression", "level", "rank", "gamification"],
            keywords: ["learning", "progression", "xp", "roadmaps"],
            preview: {
              summary:
                "View active roadmaps, daily objectives, and developer XP level.",
              commandGroup: "Learning",
            },
          },
          {
            id: "cmd:nav:learning-roadmaps",
            kind: "navigation" as const,
            domain: "navigation" as const,
            title: "Open Learning Roadmaps",
            subtitle: "Interactive CS dependency graphs and milestones",
            href: "/learning/roadmaps",
            breadcrumb: "Learning / Roadmaps",
            category: "Navigation",
            icon: "roadmap" as const,
            score: 14,
            sourceWeight: 14,
            requiresAuth: true,
            aliases: ["roadmaps", "cs roadmap", "skill graph"],
            keywords: ["roadmap", "milestones", "prerequisites"],
            preview: {
              summary: "Follow curated CS roadmaps and track topic milestones.",
              commandGroup: "Learning",
            },
          },
          {
            id: "cmd:nav:learning-achievements",
            kind: "navigation" as const,
            domain: "navigation" as const,
            title: "Open Achievements",
            subtitle: "Geometric badge gallery and showcase",
            href: "/learning/achievements",
            breadcrumb: "Learning / Achievements",
            category: "Navigation",
            icon: "award" as const,
            score: 13,
            sourceWeight: 13,
            requiresAuth: true,
            aliases: ["badges", "achievements", "trophies"],
            keywords: ["achievements", "badges", "rarity"],
            preview: {
              summary: "Browse unlocked, in-progress, and secret badges.",
              commandGroup: "Learning",
            },
          },
          {
            id: "cmd:nav:learning-revision",
            kind: "navigation" as const,
            domain: "navigation" as const,
            title: "Open Spaced Revision",
            subtitle: "Due reviews and deterministic interval scheduling",
            href: "/learning/revision",
            breadcrumb: "Learning / Revision",
            category: "Navigation",
            icon: "refresh" as const,
            score: 13,
            sourceWeight: 13,
            requiresAuth: true,
            aliases: ["revision", "spaced repetition", "flashcards"],
            keywords: ["revision", "review", "recall"],
            preview: {
              summary:
                "Review due topics with recall ratings and linked notes.",
              commandGroup: "Learning",
            },
          },
        ]
      : []),
    {
      id: "cmd:nav:design-system",
      kind: "navigation",
      domain: "navigation",
      title: "Open Design System",
      subtitle: "Solid Bevel UI primitives, typography, and component docs",
      href: "/design-system",
      breadcrumb: "Navigation / UI Reference",
      category: "Navigation",
      icon: "code",
      score: 12,
      sourceWeight: 12,
      aliases: ["components", "rabit ui", "tokens"],
      keywords: ["design system", "ui", "components"],
      preview: {
        summary: "Open Rabit UI component and token specifications.",
        commandGroup: "Navigation",
      },
    },
    {
      id: "cmd:nav:theme-studio",
      kind: "navigation",
      domain: "navigation",
      title: "Open Theme Studio",
      subtitle: "Customize colors, typography, and saved themes",
      href: "/settings/appearance",
      breadcrumb: "Appearance / Theme Studio",
      category: "Navigation",
      icon: "settings",
      score: 14,
      sourceWeight: 14,
      aliases: ["appearance settings", "theme editor", "studio"],
      keywords: ["theme", "studio", "appearance", "colors"],
      preview: {
        summary: "Open full Theme Studio workspace at /settings/appearance.",
        commandGroup: "Appearance",
      },
    },
    {
      id: "cmd:nav:mcp-console",
      kind: "navigation",
      domain: "navigation",
      title: "Open MCP Console",
      subtitle: "Manage external AI clients, tools, scopes, and activity",
      href: "/settings/mcp",
      breadcrumb: "Settings / MCP",
      category: "Navigation",
      icon: "terminal",
      score: 14,
      sourceWeight: 14,
      requiresAuth: true,
      badges: deps.authenticated ? ["Console"] : ["Sign in required"],
      aliases: ["mcp", "integrations", "oauth clients"],
      keywords: ["mcp", "console", "tools", "claude", "cursor"],
      preview: {
        summary:
          "Inspect connected OAuth 2.1 clients, MCP tool explorer, and telemetry.",
        commandGroup: "MCP",
      },
    },
    {
      id: "cmd:nav:account",
      kind: "navigation",
      domain: "navigation",
      title: "Account settings",
      subtitle: "Manage profile, identity, and geometric avatar",
      href: "/settings/account",
      breadcrumb: "Settings / Account",
      category: "Navigation",
      icon: "user",
      score: 11,
      sourceWeight: 11,
      requiresAuth: true,
      badges: deps.authenticated ? ["Profile"] : ["Sign in required"],
      aliases: ["profile settings", "account"],
      keywords: ["account", "profile", "settings"],
      preview: {
        summary: "Manage your Rabit profile details and identity.",
        commandGroup: "Account",
      },
    },
    {
      id: "cmd:nav:security",
      kind: "navigation",
      domain: "navigation",
      title: "Security settings",
      subtitle: "Manage authenticator MFA and active sessions",
      href: "/settings/security",
      breadcrumb: "Settings / Security",
      category: "Navigation",
      icon: "shield",
      score: 11,
      sourceWeight: 11,
      requiresAuth: true,
      badges: deps.authenticated ? ["MFA"] : ["Sign in required"],
      aliases: ["mfa", "totp", "sessions"],
      keywords: ["security", "mfa", "sessions", "totp"],
      preview: {
        summary: "Manage TOTP two-factor authentication and session grants.",
        commandGroup: "Security",
      },
    },
    {
      id: "cmd:nav:algorithms",
      kind: "navigation",
      domain: "navigation",
      title: "Open Algorithm Lab",
      subtitle: "Interactive algorithm catalog & builder",
      href: "/algorithms",
      breadcrumb: "Algorithm Lab",
      category: "Navigation",
      icon: "analytics",
      score: 14,
      sourceWeight: 14,
      aliases: ["algorithms", "algorithm builder", "visualizer"],
      keywords: ["algorithm", "algorithms", "sorting", "lab", "visualizer"],
      preview: {
        summary:
          "Explore published algorithms and interactive execution workspaces.",
        commandGroup: "Algorithms",
      },
    },
    {
      id: "cmd:nav:bubble-sort",
      kind: "navigation",
      domain: "navigation",
      title: "Bubble Sort Visualization",
      subtitle: "Sorting · Beginner · Stable · In-place",
      href: "/algorithms/sorting/bubble-sort",
      breadcrumb: "Algorithm Lab / Sorting / Bubble Sort",
      category: "Algorithms",
      icon: "analytics",
      score: 16,
      sourceWeight: 16,
      badges: ["Sorting", "Beginner"],
      aliases: ["bubble sort", "bubble-sort", "sorting visualizer"],
      keywords: ["bubble", "sort", "sorting", "adjacent", "swaps", "algorithm"],
      preview: {
        summary:
          "Compare adjacent elements step by step with standard and early-exit optimized Bubble Sort.",
        commandGroup: "Algorithms",
      },
    },
    {
      id: "cmd:nav:selection-sort",
      kind: "navigation",
      domain: "navigation",
      title: "Selection Sort Visualization",
      subtitle: "Sorting · Beginner · Unstable · In-place",
      href: "/algorithms/sorting/selection-sort",
      breadcrumb: "Algorithm Lab / Sorting / Selection Sort",
      category: "Algorithms",
      icon: "analytics",
      score: 16,
      sourceWeight: 16,
      badges: ["Sorting", "Beginner"],
      aliases: ["selection sort", "selection-sort", "minimum sort", "min sort"],
      keywords: [
        "selection",
        "sort",
        "sorting",
        "minimum",
        "candidate",
        "swap",
        "algorithm",
      ],
      preview: {
        summary:
          "Track minimum candidates, sorted prefix growth, long-distance swaps, and Bubble Sort comparison.",
        commandGroup: "Algorithms",
      },
    },
    {
      id: "cmd:nav:insertion-sort",
      kind: "navigation",
      domain: "navigation",
      title: "Insertion Sort Visualization",
      subtitle: "Sorting · Beginner · Stable · In-place · Adaptive",
      href: "/algorithms/sorting/insertion-sort",
      breadcrumb: "Algorithm Lab / Sorting / Insertion Sort",
      category: "Algorithms",
      icon: "analytics",
      score: 16,
      sourceWeight: 16,
      badges: ["Sorting", "Beginner"],
      aliases: [
        "insertion sort",
        "insertion-sort",
        "shift sort",
        "key extraction",
      ],
      keywords: [
        "insertion",
        "sort",
        "sorting",
        "key",
        "shift",
        "inversion",
        "stable",
        "adaptive",
        "algorithm",
      ],
      preview: {
        summary:
          "Extract floating keys, shift elements into the conceptual slot, inspect inversions, and compare sorting algorithms.",
        commandGroup: "Algorithms",
      },
    },
    {
      id: "cmd:nav:merge-sort",
      kind: "navigation",
      domain: "navigation",
      title: "Merge Sort Visualization",
      subtitle:
        "Sorting · Intermediate · Stable · Divide & Conquer · O(n log n)",
      href: "/algorithms/sorting/merge-sort",
      breadcrumb: "Algorithm Lab / Sorting / Merge Sort",
      category: "Algorithms",
      icon: "analytics",
      score: 16,
      sourceWeight: 16,
      badges: ["Sorting", "Intermediate"],
      aliases: [
        "merge sort",
        "merge-sort",
        "divide and conquer",
        "recursion tree",
      ],
      keywords: [
        "merge",
        "sort",
        "sorting",
        "recursion",
        "tree",
        "auxiliary",
        "stable",
        "divide",
        "conquer",
        "algorithm",
      ],
      preview: {
        summary:
          "Trace recursive array splits, call stack frames, auxiliary buffers, dual merge pointers, and recurrence complexity.",
        commandGroup: "Algorithms",
      },
    },
    {
      id: "cmd:nav:quick-sort",
      kind: "navigation",
      domain: "navigation",
      title: "Quick Sort Visualization",
      subtitle:
        "Sorting · Intermediate · In-place Partition · Divide & Conquer",
      href: "/algorithms/sorting/quick-sort",
      breadcrumb: "Algorithm Lab / Sorting / Quick Sort",
      category: "Algorithms",
      icon: "analytics",
      score: 16,
      sourceWeight: 16,
      badges: ["Sorting", "Intermediate"],
      aliases: [
        "quick sort",
        "quick-sort",
        "lomuto",
        "partition sort",
        "pivot",
      ],
      keywords: [
        "quick",
        "sort",
        "sorting",
        "pivot",
        "lomuto",
        "partition",
        "median",
        "recursion",
        "divide",
        "conquer",
        "algorithm",
      ],
      preview: {
        summary:
          "Trace Lomuto partitioning, 5 pivot strategies (last, first, middle, random, median-of-three), loop invariants, and unbalanced vs balanced recursion.",
        commandGroup: "Algorithms",
      },
    },
    {
      id: "cmd:nav:heap-sort",
      kind: "navigation",
      domain: "navigation",
      title: "Heap Sort Visualization",
      subtitle:
        "Sorting · Intermediate · Floyd Bottom-Up · Complete Binary Heap",
      href: "/algorithms/sorting/heap-sort",
      breadcrumb: "Algorithm Lab / Sorting / Heap Sort",
      category: "Algorithms",
      icon: "analytics",
      score: 16,
      sourceWeight: 16,
      badges: ["Sorting", "Intermediate"],
      aliases: [
        "heap sort",
        "heap-sort",
        "binary heap",
        "sift down",
        "floyd heap",
      ],
      keywords: [
        "heap",
        "sort",
        "sorting",
        "max-heap",
        "min-heap",
        "sift",
        "floyd",
        "binary tree",
        "extract",
        "algorithm",
      ],
      preview: {
        summary:
          "Trace synchronized complete binary heap + contiguous array, Floyd O(n) bottom-up construction, max/min modes, and root extraction boundary.",
        commandGroup: "Algorithms",
      },
    },
    {
      id: "cmd:nav:counting-sort",
      kind: "navigation",
      domain: "navigation",
      title: "Counting Sort Visualization",
      subtitle:
        "Sorting · Intermediate · Distribution · Non-Comparison O(n + k)",
      href: "/algorithms/sorting/counting-sort",
      breadcrumb: "Algorithm Lab / Sorting / Counting Sort",
      category: "Algorithms",
      icon: "analytics",
      score: 16,
      sourceWeight: 16,
      badges: ["Sorting", "Intermediate"],
      aliases: [
        "counting sort",
        "counting-sort",
        "frequency histogram",
        "prefix sum",
        "non comparison",
      ],
      keywords: [
        "counting",
        "sort",
        "sorting",
        "histogram",
        "prefix",
        "frequency",
        "distribution",
        "stable",
        "negative offset",
        "algorithm",
      ],
      preview: {
        summary:
          "Trace range scanning, offset-mapped frequency counting, interactive histograms, prefix sums, and right-to-left stable output placement.",
        commandGroup: "Algorithms",
      },
    },
    {
      id: "cmd:nav:radix-sort",
      kind: "navigation",
      domain: "navigation",
      title: "Radix Sort Visualization",
      subtitle:
        "Sorting · Intermediate · LSD Multi-Pass Digits · Bases 2/4/8/10/16",
      href: "/algorithms/sorting/radix-sort",
      breadcrumb: "Algorithm Lab / Sorting / Radix Sort",
      category: "Algorithms",
      icon: "analytics",
      score: 16,
      sourceWeight: 16,
      badges: ["Sorting", "Intermediate"],
      aliases: [
        "radix sort",
        "radix-sort",
        "lsd radix",
        "digit extraction",
        "bucket distribution",
      ],
      keywords: [
        "radix",
        "sort",
        "sorting",
        "lsd",
        "digit",
        "bucket",
        "base",
        "binary",
        "hexadecimal",
        "stable",
        "non comparison",
        "algorithm",
      ],
      preview: {
        summary:
          "Trace LSD positional digit extraction, encounter-order distribution buckets, stable Counting Sort passes, buffer swaps, and Base 2/4/8/10/16 complexity.",
        commandGroup: "Algorithms",
      },
    },
    {
      id: "cmd:nav:bucket-sort",
      kind: "navigation",
      domain: "navigation",
      title: "Bucket Sort Visualization",
      subtitle:
        "Sorting · Intermediate · Range Partition + Nested Insertion Sort",
      href: "/algorithms/sorting/bucket-sort",
      breadcrumb: "Algorithm Lab / Sorting / Bucket Sort",
      category: "Algorithms",
      icon: "analytics",
      score: 16,
      sourceWeight: 16,
      badges: ["Sorting", "Intermediate"],
      aliases: [
        "bucket sort",
        "bucket-sort",
        "range partition",
        "bin sort",
        "nested insertion sort",
      ],
      keywords: [
        "bucket",
        "sort",
        "sorting",
        "partition",
        "distribution",
        "density",
        "occupancy",
        "insertion",
        "stable",
        "algorithm",
      ],
      preview: {
        summary:
          "Partition signed integers into equal-width buckets, inspect occupancy density, trace nested stable Insertion Sort, and collect B0..B(k-1).",
        commandGroup: "Algorithms",
      },
    },
    {
      id: "cmd:nav:shell-sort",
      kind: "navigation",
      domain: "navigation",
      title: "Shell Sort Visualization",
      subtitle: "Sorting · Intermediate · Diminishing-Gap Insertion Sort",
      href: "/algorithms/sorting/shell-sort",
      breadcrumb: "Algorithm Lab / Sorting / Shell Sort",
      category: "Algorithms",
      icon: "analytics",
      score: 16,
      sourceWeight: 16,
      aliases: [
        "shell sort",
        "shell-sort",
        "diminishing increment",
        "gap insertion sort",
        "knuth gaps",
        "hibbard gaps",
        "ciura gaps",
      ],
      keywords: [
        "shell",
        "sort",
        "sorting",
        "gap",
        "knuth",
        "hibbard",
        "ciura",
        "interleaved",
        "insertion",
        "algorithm",
      ],
      preview: {
        summary:
          "Explore Shell Sort across Shell, Knuth, Hibbard, Ciura, and custom gap schedules with interleaved subarrays, long-distance insertion shifts, and h-sorted verification.",
        commandGroup: "Algorithms",
      },
    },
    {
      id: "cmd:nav:cocktail-shaker-sort",
      kind: "navigation",
      domain: "navigation",
      title: "Cocktail Shaker Sort Visualization",
      subtitle: "Sorting · Beginner · Bidirectional Adjacent Exchange",
      href: "/algorithms/sorting/cocktail-shaker-sort",
      breadcrumb: "Algorithm Lab / Sorting / Cocktail Shaker Sort",
      category: "Algorithms",
      icon: "analytics",
      score: 16,
      sourceWeight: 16,
      aliases: [
        "Cocktail Sort",
        "Cocktail Shaker Sort",
        "Bidirectional Bubble Sort",
        "Shaker Sort",
        "cocktail-shaker-sort",
      ],
      keywords: [
        "cocktail",
        "shaker",
        "sort",
        "sorting",
        "bidirectional",
        "bubble",
        "turtle",
        "rabbit",
        "sweep",
        "stable",
        "algorithm",
      ],
      preview: {
        summary:
          "Trace alternating forward and backward sweeps, dual shrinking boundaries [left, right], adaptive early exit, and smallest-last turtle recovery.",
        commandGroup: "Algorithms",
      },
    },
    {
      id: "cmd:nav:comb-sort",
      kind: "navigation",
      domain: "navigation",
      title: "Comb Sort Visualization",
      subtitle: "Sorting · Intermediate · Dynamic Shrinking-Gap Exchange",
      href: "/algorithms/sorting/comb-sort",
      breadcrumb: "Algorithm Lab / Sorting / Comb Sort",
      category: "Algorithms",
      icon: "analytics",
      score: 16,
      sourceWeight: 16,
      aliases: [
        "Comb Sort",
        "comb-sort",
        "shrinking gap sort",
        "gap exchange sort",
      ],
      keywords: [
        "comb",
        "sort",
        "sorting",
        "shrink",
        "factor",
        "1.3",
        "gap",
        "convergence",
        "instability",
        "algorithm",
      ],
      preview: {
        summary:
          "Explore dynamic gap reduction (floor(gap / shrinkFactor)), variable-distance pair bridges, long-distance swaps, shrink-factor comparison, and gap-1 convergence.",
        commandGroup: "Algorithms",
      },
    },
    {
      id: "cmd:nav:searching",
      kind: "navigation",
      domain: "navigation",
      title: "Searching Algorithms",
      subtitle: "Algorithm Lab · Category Overview",
      href: "/algorithms/searching",
      breadcrumb: "Algorithm Lab / Searching",
      category: "Algorithms",
      icon: "search",
      score: 16,
      sourceWeight: 16,
      aliases: ["Searching Algorithms", "searching", "search category"],
      keywords: ["searching", "search", "linear", "sequential", "algorithms"],
      preview: {
        summary:
          "Explore sequential and interval searching labs with step-by-step comparisons and target queries.",
        commandGroup: "Algorithms",
      },
    },
    {
      id: "cmd:nav:linear-search",
      kind: "navigation",
      domain: "navigation",
      title: "Open Linear Search",
      subtitle: "Searching · Beginner · Sequential Traversal",
      href: "/algorithms/searching/linear-search",
      breadcrumb: "Algorithm Lab / Searching / Linear Search",
      category: "Algorithms",
      icon: "search",
      score: 17,
      sourceWeight: 17,
      aliases: [
        "Linear Search",
        "Sequential Search",
        "Linear Scan",
        "linear-search",
        "Visualize Linear Search",
      ],
      keywords: [
        "linear",
        "search",
        "sequential",
        "scan",
        "target",
        "unsorted",
        "early exit",
        "first",
        "last",
        "all occurrences",
      ],
      preview: {
        summary:
          "Trace sequential array traversal, live target comparisons, and First / Last / All occurrence search modes.",
        commandGroup: "Algorithms",
      },
    },
    {
      id: "cmd:nav:linear-search-all",
      kind: "navigation",
      domain: "navigation",
      title: "Search all occurrences (Linear Search)",
      subtitle: "Searching · All Occurrences Mode",
      href: "/algorithms/searching/linear-search?variant=all",
      breadcrumb: "Algorithm Lab / Searching / Linear Search / All Occurrences",
      category: "Algorithms",
      icon: "search",
      score: 14,
      sourceWeight: 14,
      aliases: [
        "Search all occurrences",
        "linear search all",
        "find all matches",
      ],
      keywords: [
        "linear",
        "search",
        "all",
        "occurrences",
        "duplicates",
        "matches",
      ],
      preview: {
        summary:
          "Scan the entire array to collect every index where a[i] matches target.",
        commandGroup: "Algorithms",
      },
    },
    {
      id: "cmd:nav:binary-search",
      kind: "navigation",
      domain: "navigation",
      title: "Open Binary Search",
      subtitle: "Searching · Beginner · Divide & Conquer Interval Halving",
      href: "/algorithms/searching/binary-search",
      breadcrumb: "Algorithm Lab / Searching / Binary Search",
      category: "Algorithms",
      icon: "search",
      score: 18,
      sourceWeight: 18,
      aliases: [
        "Binary Search",
        "Binary Search algorithm",
        "Divide and conquer",
        "Visualize Binary Search",
        "Low mid high",
        "Search range",
        "Logarithmic complexity",
      ],
      keywords: [
        "binary",
        "search",
        "midpoint",
        "low",
        "mid",
        "high",
        "divide",
        "conquer",
        "logarithmic",
        "recursive",
      ],
      preview: {
        summary:
          "Animate interval elimination across sorted arrays, inspect overflow-safe midpoints, recursive stack unwinding, and boundary searches.",
        commandGroup: "Algorithms",
      },
    },
    {
      id: "cmd:nav:binary-search-first",
      kind: "navigation",
      domain: "navigation",
      title: "Find first occurrence (Binary Search)",
      subtitle: "Searching · Left Boundary Search",
      href: "/algorithms/searching/binary-search?variant=first",
      breadcrumb: "Algorithm Lab / Searching / Binary Search / First",
      category: "Algorithms",
      icon: "search",
      score: 14,
      sourceWeight: 14,
      aliases: [
        "Find first occurrence",
        "First occurrence",
        "left boundary binary search",
      ],
      keywords: [
        "binary",
        "search",
        "first",
        "occurrence",
        "duplicates",
        "boundary",
      ],
      preview: {
        summary:
          "Preserve candidate match and shrink high = mid - 1 to locate leftmost occurrence.",
        commandGroup: "Algorithms",
      },
    },
    {
      id: "cmd:nav:binary-search-last",
      kind: "navigation",
      domain: "navigation",
      title: "Find last occurrence (Binary Search)",
      subtitle: "Searching · Right Boundary Search",
      href: "/algorithms/searching/binary-search?variant=last",
      breadcrumb: "Algorithm Lab / Searching / Binary Search / Last",
      category: "Algorithms",
      icon: "search",
      score: 14,
      sourceWeight: 14,
      aliases: [
        "Find last occurrence",
        "Last occurrence",
        "right boundary binary search",
      ],
      keywords: [
        "binary",
        "search",
        "last",
        "occurrence",
        "duplicates",
        "boundary",
      ],
      preview: {
        summary:
          "Preserve candidate match and advance low = mid + 1 to locate rightmost occurrence.",
        commandGroup: "Algorithms",
      },
    },
    {
      id: "cmd:nav:binary-search-lower-bound",
      kind: "navigation",
      domain: "navigation",
      title: "Explore lower bound (Binary Search)",
      subtitle: "Searching · First Element >= Target",
      href: "/algorithms/searching/binary-search?variant=lower-bound",
      breadcrumb: "Algorithm Lab / Searching / Binary Search / Lower Bound",
      category: "Algorithms",
      icon: "search",
      score: 14,
      sourceWeight: 14,
      aliases: ["Explore lower bound", "Lower bound", "Insertion position"],
      keywords: ["lower", "bound", "insertion", "position", "half-open"],
      preview: {
        summary:
          "Find first element >= target on half-open [low, high) bounds including insertion index n.",
        commandGroup: "Algorithms",
      },
    },
    {
      id: "cmd:nav:binary-search-upper-bound",
      kind: "navigation",
      domain: "navigation",
      title: "Explore upper bound (Binary Search)",
      subtitle: "Searching · First Element > Target",
      href: "/algorithms/searching/binary-search?variant=upper-bound",
      breadcrumb: "Algorithm Lab / Searching / Binary Search / Upper Bound",
      category: "Algorithms",
      icon: "search",
      score: 14,
      sourceWeight: 14,
      aliases: [
        "Explore upper bound",
        "Upper bound",
        "strictly greater insertion position",
      ],
      keywords: ["upper", "bound", "insertion", "position", "half-open"],
      preview: {
        summary:
          "Find first element strictly > target on half-open [low, high) bounds.",
        commandGroup: "Algorithms",
      },
    },
    {
      id: "cmd:nav:compare-linear-binary",
      kind: "navigation",
      domain: "navigation",
      title: "Compare Linear, Binary & Jump Search",
      subtitle: "Searching · Identical-Input Probe & Complexity Comparison",
      href: "/docs/algorithms/searching/jump-search#comparison-linear-binary-and-jump-search",
      breadcrumb: "Documentation / Searching / Comparison",
      category: "Algorithms",
      icon: "analytics",
      score: 14,
      sourceWeight: 14,
      aliases: [
        "Compare searching algorithms",
        "Compare Linear and Binary Search",
        "Linear vs Binary Search",
        "Jump Search vs Binary Search",
        "Jump Search vs Linear Search",
        "Logarithmic complexity",
      ],
      keywords: [
        "compare",
        "linear",
        "binary",
        "jump",
        "search",
        "probes",
        "complexity",
      ],
      preview: {
        summary:
          "Compare sequential scanning, logarithmic range halving, and square-root block jumping on identical sorted inputs.",
        commandGroup: "Algorithms",
      },
    },
    {
      id: "cmd:nav:jump-search",
      kind: "navigation",
      domain: "navigation",
      title: "Open Jump Search",
      subtitle: "Searching · Beginner · Block-Based Searching Θ(√n)",
      href: "/algorithms/searching/jump-search",
      breadcrumb: "Algorithm Lab / Searching / Jump Search",
      category: "Algorithms",
      icon: "search",
      score: 18,
      sourceWeight: 18,
      aliases: [
        "Jump Search",
        "Jump Search algorithm",
        "Visualize Jump Search",
        "Block search",
        "Square root search",
        "Jump size",
        "Block endpoint",
        "Candidate block",
        "Sequential scan",
        "Jump Search complexity",
      ],
      keywords: [
        "jump",
        "search",
        "block",
        "square root",
        "sqrt",
        "endpoint",
        "candidate",
        "scan",
        "search-space",
        "reduction",
      ],
      preview: {
        summary:
          "Animate block partitioning, SVG endpoint hops, candidate block detection, and left-to-right sequential scanning.",
        commandGroup: "Algorithms",
      },
    },
    {
      id: "cmd:nav:jump-search-custom",
      kind: "navigation",
      domain: "navigation",
      title: "Explore jump size (Jump Search)",
      subtitle: "Searching · Custom Block Width Optimization",
      href: "/algorithms/searching/jump-search?variant=custom",
      breadcrumb: "Algorithm Lab / Searching / Jump Search / Custom",
      category: "Algorithms",
      icon: "analytics",
      score: 14,
      sourceWeight: 14,
      aliases: [
        "Explore jump size",
        "Custom jump size",
        "Jump size optimization",
        "Optimal jump size",
      ],
      keywords: ["jump", "size", "optimization", "sqrt", "blocks", "custom"],
      preview: {
        summary:
          "Configure custom block step widths m in [1, n] and inspect the f(m) = n/m + m optimization curve.",
        commandGroup: "Algorithms",
      },
    },
    {
      id: "cmd:nav:interpolation-search",
      kind: "navigation",
      domain: "navigation",
      title: "Open Interpolation Search",
      subtitle: "Searching · Intermediate · Value Estimation O(log log n)*",
      href: "/algorithms/searching/interpolation-search",
      breadcrumb: "Algorithm Lab / Searching / Interpolation Search",
      category: "Algorithms",
      icon: "search",
      score: 18,
      sourceWeight: 18,
      aliases: [
        "Interpolation Search",
        "Visualize Interpolation Search",
        "Adaptive search",
        "Estimated search position",
        "Value-based search",
        "Interpolation Search complexity",
        "Interpolation vs Binary Search",
        "Division by zero",
        "First occurrence",
      ],
      keywords: [
        "interpolation",
        "search",
        "adaptive",
        "formula",
        "uniform",
        "nonuniform",
        "skewed",
        "secant",
        "division",
        "first-occurrence",
      ],
      preview: {
        summary:
          "Animate value-estimated probe indices, live KaTeX formula substitution, uniform vs skewed distributions, and equal-boundary protection.",
        commandGroup: "Algorithms",
      },
    },
    {
      id: "cmd:nav:interpolation-formula",
      kind: "navigation",
      domain: "navigation",
      title: "Explore interpolation formula",
      subtitle: "Docs · Searching · Numerator, Denominator & Secant Line",
      href: "/docs/algorithms/searching/interpolation-search#3-mathematical-formula--geometric-derivation",
      breadcrumb: "Documentation / Searching / Interpolation Search / Formula",
      category: "Documentation",
      icon: "analytics",
      score: 14,
      sourceWeight: 14,
      aliases: [
        "Interpolation formula",
        "Explore interpolation formula",
        "Value estimation formula",
      ],
      keywords: [
        "interpolation",
        "formula",
        "numerator",
        "denominator",
        "floor",
        "secant",
      ],
      preview: {
        summary:
          "Substitute low, high, boundary values, and target interactively into the linear interpolation equation.",
        commandGroup: "Documentation",
      },
    },
    {
      id: "cmd:nav:interpolation-distributions",
      kind: "navigation",
      domain: "navigation",
      title: "Explore value distributions",
      subtitle: "Docs · Searching · Uniform vs Skewed & Quadratic Analysis",
      href: "/docs/algorithms/searching/interpolation-search#6-uniform-vs-nonuniform-distributions--duplicate-modes",
      breadcrumb:
        "Documentation / Searching / Interpolation Search / Distributions",
      category: "Documentation",
      icon: "analytics",
      score: 14,
      sourceWeight: 14,
      aliases: [
        "Uniform distribution",
        "Nonuniform distribution",
        "Explore value distributions",
      ],
      keywords: [
        "distribution",
        "uniform",
        "nonuniform",
        "skewed",
        "quadratic",
        "exponential",
        "clustered",
      ],
      preview: {
        summary:
          "Compare probe counts across uniform arithmetic, quadratic, exponential, clustered, and skewed distributions.",
        commandGroup: "Documentation",
      },
    },
    {
      id: "cmd:nav:compare-searching-algorithms",
      kind: "navigation",
      domain: "navigation",
      title: "Compare searching algorithms",
      subtitle:
        "Docs · Linear, Binary, Jump, Interpolation, Exponential, Fibonacci & Ternary",
      href: "/docs/algorithms/searching/ternary-search#10-searching-algorithm-comparison",
      breadcrumb: "Documentation / Searching / Comparison",
      category: "Documentation",
      icon: "analytics",
      score: 15,
      sourceWeight: 15,
      aliases: [
        "Compare searching algorithms",
        "Linear vs Binary vs Jump vs Interpolation vs Exponential vs Fibonacci vs Ternary",
        "Interpolation vs Binary Search",
        "Exponential Search vs Binary Search",
        "Fibonacci Search vs Binary Search",
        "Ternary Search vs Binary Search",
      ],
      keywords: [
        "compare",
        "searching",
        "linear",
        "binary",
        "jump",
        "interpolation",
        "exponential",
        "fibonacci",
        "ternary",
      ],
      preview: {
        summary:
          "Execute Linear, Binary, Jump, Interpolation, Exponential, Fibonacci, and Ternary Search on identical sorted input.",
        commandGroup: "Documentation",
      },
    },
    {
      id: "cmd:nav:exponential-search",
      kind: "navigation",
      domain: "navigation",
      title: "Open Exponential Search",
      subtitle:
        "Searching · Intermediate · Doubling + Bounded Binary O(log(p+2))",
      href: "/algorithms/searching/exponential-search",
      breadcrumb: "Algorithm Lab / Searching / Exponential Search",
      category: "Algorithms",
      icon: "search",
      score: 18,
      sourceWeight: 18,
      aliases: [
        "Exponential Search",
        "Doubling search",
        "Exponential range discovery",
        "Galloping search",
        "Bounded Binary Search",
        "Exponential Search complexity",
        "Position-sensitive search",
        "Exponential Search vs Binary Search",
        "Visualize range expansion",
      ],
      keywords: [
        "exponential",
        "doubling",
        "galloping",
        "range discovery",
        "bounded binary",
        "position-sensitive",
        "search",
      ],
      preview: {
        summary:
          "Animate doubling index bounds 1 -> 2 -> 4 -> 8 and hand off candidate intervals to bounded Binary Search.",
        commandGroup: "Algorithms",
      },
    },
    {
      id: "cmd:nav:exponential-growth-explorer",
      kind: "navigation",
      domain: "navigation",
      title: "Explore exponential growth",
      subtitle:
        "Docs · Searching · Doubling Sequence & Candidate Interval Explorer",
      href: "/docs/algorithms/searching/exponential-search#3-candidate-interval-derivation--out-of-bounds-clamping",
      breadcrumb: "Documentation / Searching / Exponential Search / Explorer",
      category: "Documentation",
      icon: "analytics",
      score: 14,
      sourceWeight: 14,
      aliases: [
        "Explore exponential growth",
        "Visualize range expansion",
        "Exponential range discovery",
      ],
      keywords: ["exponential", "growth", "doubling", "candidate", "interval"],
      preview: {
        summary:
          "Inspect position-sensitive O(log(p + 2)) range discovery and candidate interval clamping across sizes.",
        commandGroup: "Documentation",
      },
    },
    {
      id: "cmd:nav:fibonacci-search",
      kind: "navigation",
      domain: "navigation",
      title: "Open Fibonacci Search",
      subtitle:
        "Searching · Intermediate · Fibonacci Partitioning & Offset Pointer O(log n)",
      href: "/algorithms/searching/fibonacci-search",
      breadcrumb: "Algorithm Lab / Searching / Fibonacci Search",
      category: "Algorithms",
      icon: "search",
      score: 18,
      sourceWeight: 18,
      aliases: [
        "Fibonacci Search",
        "Fibonacci partitioning",
        "Offset-based search",
        "Golden ratio search",
        "Division-free search",
        "Fibonacci Search complexity",
        "Fibonacci Search vs Binary Search",
        "Explore Fibonacci sequence",
      ],
      keywords: [
        "fibonacci",
        "golden ratio",
        "offset",
        "partition",
        "division-free",
        "search",
      ],
      preview: {
        summary:
          "Animate Fibonacci window generation, excluded-prefix offset tracking, and clamped probes i = min(offset + F(m-2), n - 1).",
        commandGroup: "Algorithms",
      },
    },
    {
      id: "cmd:nav:fibonacci-sequence-explorer",
      kind: "navigation",
      domain: "navigation",
      title: "Explore Fibonacci sequence & partitioning",
      subtitle:
        "Docs · Searching · Golden Ratio, Conceptual Window & Probe Clamping",
      href: "/docs/algorithms/searching/fibonacci-search#2-iterative-fibonacci-window-construction",
      breadcrumb: "Documentation / Searching / Fibonacci Search / Explorer",
      category: "Documentation",
      icon: "analytics",
      score: 14,
      sourceWeight: 14,
      aliases: [
        "Explore Fibonacci sequence",
        "Fibonacci partitioning",
        "Golden ratio partitioning",
        "Offset pointer search",
      ],
      keywords: ["fibonacci", "sequence", "golden ratio", "offset", "probe"],
      preview: {
        summary:
          "Explore constant-space Fibonacci triple initialization, asymmetric 1-step/2-step reductions, and clamped probe indexing.",
        commandGroup: "Documentation",
      },
    },
    {
      id: "cmd:nav:ternary-search",
      kind: "navigation",
      domain: "navigation",
      title: "Open Ternary Search",
      subtitle:
        "Searching · Intermediate · Dual Midpoints & Three-Way Partitioning O(log n)",
      href: "/algorithms/searching/ternary-search",
      breadcrumb: "Algorithm Lab / Searching / Ternary Search",
      category: "Algorithms",
      icon: "search",
      score: 18,
      sourceWeight: 18,
      aliases: [
        "Ternary Search",
        "Three-way partitioning",
        "Dual midpoint search",
        "Ternary Search formula",
        "Ternary Search complexity",
        "Ternary Search duplicates",
        "Ternary Search vs Binary Search",
      ],
      keywords: [
        "ternary",
        "three-way",
        "dual midpoint",
        "mid1",
        "mid2",
        "search",
      ],
      preview: {
        summary:
          "Animate iterative exact-value Ternary Search with M1/M2 pointers, three-way partitioning, coinciding guard, and first-occurrence continuation.",
        commandGroup: "Algorithms",
      },
    },
    {
      id: "cmd:nav:ternary-partition-explorer",
      kind: "navigation",
      domain: "navigation",
      title: "Explore ternary partitions",
      subtitle:
        "Docs · Searching · Dual Midpoint & Three-Way Partition Explorer",
      href: "/docs/algorithms/searching/ternary-search#4-interactive-midpoint-and-partition-explorer",
      breadcrumb: "Documentation / Searching / Ternary Search / Explorer",
      category: "Documentation",
      icon: "analytics",
      score: 14,
      sourceWeight: 14,
      aliases: [
        "Explore ternary partitions",
        "Ternary Search formula",
        "Dual midpoint search",
        "Ternary Search vs Binary Search",
      ],
      keywords: ["ternary", "partitions", "mid1", "mid2", "third"],
      preview: {
        summary:
          "Experiment with third = floor((high - low) / 3), hypothetical left/middle/right splits, and actual Binary vs Ternary counts.",
        commandGroup: "Documentation",
      },
    },
    {
      id: "cmd:nav:hash-based-search",
      kind: "navigation",
      domain: "navigation",
      title: "Open Hash-based Search",
      subtitle:
        "Searching · Intermediate · Bucket Hashing O(1) Expected & Separate Chaining / Linear Probing",
      href: "/algorithms/searching/hash-based-search",
      breadcrumb: "Algorithm Lab / Searching / Hash-based Search",
      category: "Algorithms",
      icon: "search",
      score: 18,
      sourceWeight: 18,
      aliases: [
        "Hash-based Search",
        "Hash Search",
        "Hash Table Search",
        "Separate Chaining",
        "Linear Probing",
        "Load Factor",
        "Collision Resolution",
      ],
      keywords: [
        "hash",
        "hashing",
        "bucket",
        "chaining",
        "probing",
        "load factor",
        "collision",
        "search",
      ],
      preview: {
        summary:
          "Visualize two-phase bucket construction h(k) = ((k % m) + m) % m and O(1 + α) expected exact-key lookup with separate chaining or linear probing.",
        commandGroup: "Algorithms",
      },
    },
    {
      id: "cmd:nav:hash-bucket-explorer",
      kind: "navigation",
      domain: "navigation",
      title: "Explore hash buckets & load factor",
      subtitle:
        "Docs · Searching · Separate Chaining vs Linear Probing & Load Factor α",
      href: "/docs/algorithms/searching/hash-based-search#3-collision-strategies--interactive-diagram",
      breadcrumb: "Documentation / Searching / Hash-based Search / Explorer",
      category: "Documentation",
      icon: "analytics",
      score: 14,
      sourceWeight: 14,
      aliases: [
        "Explore hash buckets",
        "Hash collision diagram",
        "Load factor explorer",
      ],
      keywords: ["hash", "bucket", "collision", "load factor", "chaining", "probing"],
      preview: {
        summary:
          "Compare separate chaining vs. linear probing paths, negative remainder normalization, and load factor sensitivity.",
        commandGroup: "Documentation",
      },
    },
    ...(
      [
        ["searching-overview", "Open Searching Algorithms Overview", "/docs/algorithms/searching", "Taxonomy, comparison matrix, and interactive labs for all 8 searching algorithms"],
        ["searching-fundamentals", "Open Searching Fundamentals", "/docs/algorithms/searching/fundamentals", "Search contracts, monotonic invariants, duplicate resolution, and edge-case traps"],
        ["searching-complexity", "Open Searching Complexity Analysis", "/docs/algorithms/searching/complexity-analysis", "Decision trees, O(log n), O(sqrt(n)), O(log log n), and amortized hash analysis"],
        ["searching-comparison", "Open Searching Comparison Guide", "/docs/algorithms/searching/comparison-guide", "Filterable matrix and side-by-side live comparison across all 8 searching algorithms"],
        ["searching-choosing", "Open Choosing a Search Algorithm", "/docs/algorithms/searching/choosing-an-algorithm", "Decision flowchart and interactive rule-based selector across search constraints"],
        ["searching-interviews", "Open Searching Interview Questions", "/docs/algorithms/searching/interview-questions", "Boundary debugging, overflow prevention, rotated arrays, and binary search on answer"],
        ["searching-practice", "Open Searching Practice & Challenges", "/docs/algorithms/searching/practice", "Deterministic metric prediction drills and invariant knowledge checks"],
      ] as const
    ).map(([id, title, href, summary]) => ({
      id: `cmd:doc:${id}`,
      kind: "navigation" as const,
      domain: "docs" as const,
      title,
      subtitle: "Docs · Searching Knowledge Engine",
      href,
      breadcrumb: `Documentation / Searching / ${title.replace("Open ", "")}`,
      category: "Documentation",
      icon: "book" as const,
      score: 14,
      sourceWeight: 14,
      aliases: [title, title.replace("Open ", ""), "Searching documentation"],
      keywords: ["searching", "algorithms", "documentation", id],
      preview: {
        summary,
        commandGroup: "Documentation",
      },
    })),
    ...buildAlgorithmDocMappings(
      createDefaultAlgorithmRegistry({ includeDevFixtures: false }),
      "searching",
    ).map((entry) => ({
      id: `cmd:doc:${entry.algorithmId}`,
      kind: "navigation" as const,
      domain: "docs" as const,
      title: `Read ${entry.name} documentation`,
      subtitle: `Docs · Searching · ${entry.strategy}`,
      href: entry.documentationPath,
      breadcrumb: `Documentation / Searching / ${entry.name}`,
      category: "Documentation",
      icon: "book" as const,
      score: 15,
      sourceWeight: 15,
      aliases: [
        `Read ${entry.name} documentation`,
        `${entry.name} docs`,
        `Learn ${entry.name} complexity`,
        ...(entry.algorithmId === "linear-search"
          ? ["Sequential Search", "Linear Scan"]
          : [entry.strategy]),
      ],
      keywords: [
        entry.name.toLowerCase(),
        entry.algorithmId,
        entry.strategy.toLowerCase(),
        "searching",
        "complexity",
        "documentation",
        ...(entry.algorithmId === "linear-search" ? ["linear search"] : []),
      ],
      preview: {
        summary: `Interactive textbook chapter, loop invariant proof, and trace explorer for ${entry.name}.`,
        commandGroup: "Documentation",
      },
    })),
    {
      id: "cmd:nav:array-deletion",
      kind: "navigation" as const,
      domain: "navigation" as const,
      title: "Open Array Deletion Visualizer",
      subtitle:
        "Algorithm Lab · Arrays · Left Shifting, Stable Compaction & Capacity Shrinking",
      href: "/algorithms/arrays/array-deletion",
      breadcrumb: "Algorithm Lab / Arrays / Array Deletion",
      category: "Algorithms",
      icon: "analytics" as const,
      score: 18,
      sourceWeight: 18,
      aliases: [
        "Array Deletion",
        "Array Remove",
        "Delete by Index",
        "Delete by Value",
        "Remove First Occurrence",
        "Remove All Occurrences",
        "Left Shifting",
        "Stable Compaction",
        "Read Write Pointers",
        "Array Shrinking",
        "Capacity Management",
        "Remove Duplicates",
      ],
      keywords: [
        "array deletion",
        "remove",
        "delete",
        "left shift",
        "compaction",
        "two pointers",
        "shrink",
        "capacity",
        "remove duplicates",
      ],
      preview: {
        summary:
          "Animate indexed left-shift deletion, first-occurrence scan, Θ(n) read/write compaction, trailing slot clearing, and quarter-full shrinking (distinct from general unique deduplication).",
        commandGroup: "Algorithms",
      },
    },
    {
      id: "cmd:doc:arrays-overview",
      kind: "navigation",
      domain: "docs",
      title: "Open Array Algorithms Overview",
      subtitle: "Docs · Arrays · Contiguous memory, indexing, and traversal roadmap",
      href: "/docs/algorithms/arrays",
      breadcrumb: "Documentation / Arrays / Overview",
      category: "Documentation",
      icon: "book",
      score: 15,
      sourceWeight: 15,
      aliases: ["Array Algorithms", "Arrays documentation", "Array memory layout"],
      keywords: ["arrays", "algorithms", "memory", "indexing", "documentation"],
      preview: {
        summary:
          "Master zero-based indexing, simulated byte offsets Address(A[i]) = B + i * w, and read-only Array Traversal.",
        commandGroup: "Documentation",
      },
    },
    ...buildAlgorithmDocMappings(
      createDefaultAlgorithmRegistry({ includeDevFixtures: false }),
      "arrays",
    ).map((entry) => ({
      id: `cmd:doc:${entry.algorithmId}`,
      kind: "navigation" as const,
      domain: "docs" as const,
      title: `Read ${entry.name} documentation`,
      subtitle: `Docs · Arrays · ${entry.strategy}`,
      href: entry.documentationPath,
      breadcrumb: `Documentation / Arrays / ${entry.name}`,
      category: "Documentation",
      icon: "book" as const,
      score: 16,
      sourceWeight: 16,
      aliases: [
        `Read ${entry.name} documentation`,
        `${entry.name} docs`,
        ...(entry.algorithmId === "array-deletion"
          ? [
              "Array Deletion",
              "Array Remove",
              "Delete by Index",
              "Delete by Value",
              "Remove First Occurrence",
              "Remove All Occurrences",
              "Left Shifting",
              "Stable Compaction",
              "Read Write Pointers",
              "Array Shrinking",
              "Capacity Management",
              "Remove Duplicates",
            ]
          : entry.algorithmId === "array-insertion"
          ? [
              "Array Insertion",
              "Array Insert",
              "Insert at Beginning",
              "Insert at Middle",
              "Insert at End",
              "Array Capacity",
              "Logical Length",
              "Array Shifting",
              "Dynamic Array",
              "Memory Allocation",
              "Amortized Complexity",
              "Array Append",
            ]
          : [
              "Array Traversal",
              "Forward traversal",
              "Reverse traversal",
              "Strided traversal",
              "Simulated memory addresses",
            ]),
      ],
      keywords: [
        entry.name.toLowerCase(),
        entry.algorithmId,
        "arrays",
        ...(entry.algorithmId === "array-deletion"
          ? [
              "delete",
              "remove",
              "left-shift",
              "compaction",
              "read-write",
              "shrink",
              "quarter-full",
              "capacity",
            ]
          : entry.algorithmId === "array-insertion"
          ? [
              "insert",
              "capacity",
              "shift",
              "dynamic",
              "allocation",
              "relocation",
              "amortized",
              "append",
            ]
          : ["traversal", "stride", "forward", "reverse", "memory"]),
        "documentation",
      ],
      preview: {
        summary: `Interactive workbook, simulated byte addresses, strided scheduling, and multi-language code for ${entry.name}.`,
        commandGroup: "Documentation",
      },
    })),
    {
      id: "cmd:nav:aptitude-overview",
      kind: "navigation",
      domain: "navigation",
      title: "Open Aptitude",
      subtitle: "Aptitude Learning Engine · Quantitative, Verbal & Reasoning",
      href: "/aptitude",
      breadcrumb: "Aptitude / Overview",
      category: "Aptitude",
      icon: "brain",
      score: 19,
      sourceWeight: 19,
      aliases: ["Aptitude", "Aptitude overview", "Time and Distance", "TSD"],
      keywords: ["aptitude", "quantitative", "verbal", "reasoning", "tsd"],
      preview: {
        summary:
          "Browse Verbal, Non-Verbal (Quantitative Aptitude), and Reasoning topics, formulas, simulators, and practice.",
        commandGroup: "Aptitude",
      },
    },
    {
      id: "cmd:nav:quantitative-aptitude",
      kind: "navigation",
      domain: "navigation",
      title: "Open Quantitative Aptitude",
      subtitle: "Aptitude · Non-Verbal · Mathematical & Proportional Systems",
      href: "/aptitude/non-verbal/quantitative",
      breadcrumb: "Aptitude / Non-Verbal / Quantitative Aptitude",
      category: "Aptitude",
      icon: "analytics",
      score: 18,
      sourceWeight: 18,
      aliases: ["Quantitative Aptitude", "Non-Verbal Quantitative"],
      keywords: ["quantitative", "aptitude", "non-verbal", "math"],
      preview: {
        summary:
          "Open Quantitative Aptitude modules starting with Time, Speed & Distance.",
        commandGroup: "Aptitude",
      },
    },
    {
      id: "cmd:nav:learn-tsd",
      kind: "navigation",
      domain: "navigation",
      title: "Learn Time, Speed and Distance",
      subtitle: "12 lessons · Interactive motion labs · 120+ practice questions",
      href: TSD_TOPIC_BASE_PATH,
      breadcrumb: "Aptitude / Non-Verbal / Quantitative / Time, Speed & Distance",
      category: "Aptitude",
      icon: "brain",
      score: 20,
      sourceWeight: 20,
      aliases: [
        "Time and Distance",
        "Time Speed Distance",
        "TSD",
        "Speed Distance Time",
      ],
      keywords: ["time", "speed", "distance", "tsd", "uniform motion"],
      preview: {
        summary:
          "Master uniform motion, unit conversions, average speed, relative motion, trains, boats, races, and circular tracks.",
        commandGroup: "Aptitude",
      },
    },
    {
      id: "cmd:nav:tsd-formulas",
      kind: "navigation",
      domain: "navigation",
      title: "Open Formula Reference",
      subtitle: "Aptitude · 15 Verified TSD Formulas & Interactive Calculator",
      href: `${TSD_TOPIC_BASE_PATH}/formulas`,
      breadcrumb: "Aptitude / Time, Speed & Distance / Formulas",
      category: "Aptitude",
      icon: "code",
      score: 17,
      sourceWeight: 17,
      aliases: ["Formula reference", "TSD formulas", "Speed Distance Time formulas"],
      keywords: ["formula", "latex", "calculator", "tsd"],
      preview: {
        summary:
          "Searchable formula table, live substitution explorer, derivations, and shortcuts.",
        commandGroup: "Aptitude",
      },
    },
    {
      id: "cmd:nav:tsd-motion-lab",
      kind: "navigation",
      domain: "navigation",
      title: "Open Motion Laboratory",
      subtitle: "Aptitude · Shared Playback Simulators & Motion Graphs",
      href: `${TSD_TOPIC_BASE_PATH}/visualize`,
      breadcrumb: "Aptitude / Time, Speed & Distance / Visualize",
      category: "Aptitude",
      icon: "play",
      score: 17,
      sourceWeight: 17,
      aliases: ["Motion laboratory", "Motion visualizer", "Speed Distance Time simulator"],
      keywords: ["visualize", "motion", "simulator", "graphs"],
      preview: {
        summary:
          "Experiment with constant motion, relative speed, trains, boats, races, circular tracks, and kinematics plots.",
        commandGroup: "Aptitude",
      },
    },
    {
      id: "cmd:nav:tsd-unit-converter",
      kind: "navigation",
      domain: "navigation",
      title: "Convert Speed Units",
      subtitle: "Aptitude · Exact 5/18 & 18/5 Conversion Workbench",
      href: `${TSD_TOPIC_BASE_PATH}/unit-conversion`,
      breadcrumb: "Aptitude / Time, Speed & Distance / Unit Conversion",
      category: "Aptitude",
      icon: "refresh",
      score: 16,
      sourceWeight: 16,
      aliases: ["kmph to mps", "km/h to m/s", "Convert speed units", "m/s to km/h"],
      keywords: ["unit conversion", "kmph", "mps", "5/18", "18/5", "miles"],
      preview: {
        summary:
          "Live exact unit converter across mm, cm, m, km, mi, s, min, h, days, m/s, km/h, and mph.",
        commandGroup: "Aptitude",
      },
    },
    {
      id: "cmd:nav:tsd-average-speed",
      kind: "navigation",
      domain: "navigation",
      title: "Explore Average Speed",
      subtitle: "Aptitude · Harmonic Mean 2ab/(a+b) & Segment Explorer",
      href: `${TSD_TOPIC_BASE_PATH}/average-speed`,
      breadcrumb: "Aptitude / Time, Speed & Distance / Average Speed",
      category: "Aptitude",
      icon: "analytics",
      score: 16,
      sourceWeight: 16,
      aliases: ["Average Speed", "Harmonic mean speed"],
      keywords: ["average speed", "harmonic mean", "segments", "rest stop"],
      preview: {
        summary:
          "Compare equal-distance, equal-time, and rest-inclusive multi-segment journeys.",
        commandGroup: "Aptitude",
      },
    },
    {
      id: "cmd:nav:tsd-relative-speed",
      kind: "navigation",
      domain: "navigation",
      title: "Explore Relative Speed",
      subtitle: "Aptitude · Signed Collinear Velocities & Meeting Simulation",
      href: `${TSD_TOPIC_BASE_PATH}/relative-speed`,
      breadcrumb: "Aptitude / Time, Speed & Distance / Relative Speed",
      category: "Aptitude",
      icon: "analytics",
      score: 16,
      sourceWeight: 16,
      aliases: ["Relative Speed", "Overtaking", "Pursuit"],
      keywords: ["relative speed", "toward", "pursuit", "delayed start"],
      preview: {
        summary:
          "Simulate approaching, diverging, pursuit, equal-speed, and delayed-departure scenarios.",
        commandGroup: "Aptitude",
      },
    },
    {
      id: "cmd:nav:tsd-train-sim",
      kind: "navigation",
      domain: "navigation",
      title: "Open Train Simulator",
      subtitle: "Aptitude · Pole, Platform & Two-Train Rear-Clearance SVG",
      href: `${TSD_TOPIC_BASE_PATH}/trains`,
      breadcrumb: "Aptitude / Time, Speed & Distance / Problems on Trains",
      category: "Aptitude",
      icon: "play",
      score: 16,
      sourceWeight: 16,
      aliases: ["Train Problems", "Train simulator", "Problems on trains"],
      keywords: ["train", "platform", "pole", "crossing", "clearance"],
      preview: {
        summary:
          "Interactive SVG train crossing simulator demonstrating exact rear-clearance completion.",
        commandGroup: "Aptitude",
      },
    },
    {
      id: "cmd:nav:tsd-boats-streams",
      kind: "navigation",
      domain: "navigation",
      title: "Open Boats and Streams",
      subtitle: "Aptitude · Upstream & Downstream River Simulator",
      href: `${TSD_TOPIC_BASE_PATH}/boats-streams`,
      breadcrumb: "Aptitude / Time, Speed & Distance / Boats and Streams",
      category: "Aptitude",
      icon: "play",
      score: 16,
      sourceWeight: 16,
      aliases: ["Boat and Stream", "Upstream", "Downstream"],
      keywords: ["boats", "streams", "upstream", "downstream", "current"],
      preview: {
        summary:
          "Explore river ground speeds u + c, u - c, and upstream viability bounds u > c.",
        commandGroup: "Aptitude",
      },
    },
    {
      id: "cmd:nav:tsd-race-sim",
      kind: "navigation",
      domain: "navigation",
      title: "Open Race Simulator",
      subtitle: "Aptitude · Linear Head Starts, Margins & Circular Tracks",
      href: `${TSD_TOPIC_BASE_PATH}/races`,
      breadcrumb: "Aptitude / Time, Speed & Distance / Races",
      category: "Aptitude",
      icon: "target",
      score: 15,
      sourceWeight: 15,
      aliases: ["Circular Race", "Races", "Winning margin"],
      keywords: ["races", "head start", "circular track", "margin", "lcm"],
      preview: {
        summary:
          "Inspect multi-lane finish margins, head starts, and modular circular meeting times.",
        commandGroup: "Aptitude",
      },
    },
    {
      id: "cmd:nav:tsd-practice",
      kind: "navigation",
      domain: "navigation",
      title: "Start Aptitude Practice",
      subtitle: "120+ Verified Questions · Learning Mode & Timed Assessment",
      href: `${TSD_TOPIC_BASE_PATH}/practice`,
      breadcrumb: "Aptitude / Time, Speed & Distance / Practice",
      category: "Aptitude",
      icon: "task",
      score: 18,
      sourceWeight: 18,
      aliases: ["Aptitude practice", "TSD practice", "Timed aptitude test"],
      keywords: ["practice", "quiz", "timed assessment", "questions"],
      preview: {
        summary:
          "Configure custom lessons, difficulty, progressive hints, scratchpad, and timed assessments.",
        commandGroup: "Aptitude",
      },
    },
    {
      id: "cmd:nav:tsd-continue",
      kind: "navigation",
      domain: "navigation",
      title: "Continue Aptitude Learning",
      subtitle: "Aptitude Overview · Resume Progress & Revision",
      href: "/aptitude#continue-learning",
      breadcrumb: "Aptitude / Continue Learning",
      category: "Aptitude",
      icon: "roadmap",
      score: 15,
      sourceWeight: 15,
      aliases: ["Continue Aptitude Learning"],
      keywords: ["continue", "aptitude", "progress", "revision"],
      preview: {
        summary:
          "Jump back into your active Quantitative Aptitude lessons, saved formulas, and due revisions.",
        commandGroup: "Aptitude",
      },
    },
    ...listPublishedLessonsForTopic("time-speed-distance").map((lesson) => ({
      id: `cmd:apt-lesson:${lesson.id}`,
      kind: "navigation" as const,
      domain: "docs" as const,
      title: `${lesson.title} — Time, Speed & Distance`,
      subtitle: `Aptitude Lesson ${String(lesson.order).padStart(2, "0")} · ${lesson.difficulty} · ${lesson.estimatedMinutes} min`,
      href: lesson.href,
      breadcrumb: `Aptitude / Quantitative / TSD / ${lesson.title}`,
      category: "Aptitude Lessons",
      icon: "book" as const,
      score: 12,
      sourceWeight: 12,
      aliases: [lesson.title, `${lesson.title} TSD`, "Time and Distance", "TSD"],
      keywords: [lesson.title, "aptitude", "time speed distance", lesson.difficulty],
      preview: {
        summary: lesson.objectives[0] ?? lesson.title,
        commandGroup: "Aptitude",
      },
    })),
    ...tsdFormulas.map((formula) => ({
      id: `cmd:apt-formula:${formula.id}`,
      kind: "navigation" as const,
      domain: "docs" as const,
      title: `Formula: ${formula.title}`,
      subtitle: `TSD Formula · ${formula.conditionSummary}`,
      href: `${TSD_TOPIC_BASE_PATH}/formulas#${formula.id}`,
      breadcrumb: `Aptitude / Formulas / ${formula.title}`,
      category: "Aptitude Formulas",
      icon: "code" as const,
      score: 11,
      sourceWeight: 11,
      aliases: [formula.title, formula.conditionSummary],
      keywords: [formula.title, "formula", "tsd", formula.difficulty],
      preview: {
        summary: `${formula.title}: ${formula.conditionSummary}`,
        commandGroup: "Aptitude",
      },
    })),
    ...buildAlgorithmDocMappings(
      createDefaultAlgorithmRegistry({ includeDevFixtures: false }),
      "sorting",
    ).map((entry) => ({
      id: `cmd:doc:${entry.algorithmId}`,
      kind: "navigation" as const,
      domain: "docs" as const,
      title: `Open ${entry.name} documentation`,
      subtitle: `Docs · Sorting · ${entry.strategy}`,
      href: entry.documentationPath,
      breadcrumb: `Documentation / Sorting / ${entry.name}`,
      category: "Documentation",
      icon: "book" as const,
      score: 14,
      sourceWeight: 14,
      aliases: [
        `${entry.name} docs`,
        `Open ${entry.name} documentation`,
        `Find ${entry.name} complexity`,
      ],
      keywords: [
        entry.name.toLowerCase(),
        entry.algorithmId,
        "documentation",
        "complexity",
        "stability",
        "sorting",
      ],
      preview: {
        summary: `Read proofs, interactive walkthroughs, multi-language code, and complexity derivations for ${entry.name}.`,
        commandGroup: "Documentation",
      },
    })),
    {
      id: "cmd:doc:sorting-comparison",
      kind: "navigation",
      domain: "docs",
      title: "Compare sorting algorithms",
      subtitle: "Docs · Registry comparison matrix across all 12 algorithms",
      href: "/docs/algorithms/sorting/comparison-guide",
      breadcrumb: "Documentation / Sorting / Comparison Guide",
      category: "Documentation",
      icon: "analytics",
      score: 15,
      sourceWeight: 15,
      aliases: [
        "comparison guide",
        "sorting comparison",
        "compare sorting algorithms",
      ],
      keywords: ["compare", "sorting", "matrix", "tradeoffs", "complexity"],
      preview: {
        summary:
          "Interactive 12-algorithm comparison table and live benchmark runner.",
        commandGroup: "Documentation",
      },
    },
    {
      id: "cmd:doc:sorting-stability",
      kind: "navigation",
      domain: "docs",
      title: "Learn sorting stability",
      subtitle: "Docs · Duplicate identity preservation & counterexamples",
      href: "/docs/algorithms/sorting/stability",
      breadcrumb: "Documentation / Sorting / Stability",
      category: "Documentation",
      icon: "book",
      score: 14,
      sourceWeight: 14,
      aliases: ["learn sorting stability", "stable sort", "duplicate order"],
      keywords: ["stability", "stable", "unstable", "duplicates", "sorting"],
      preview: {
        summary:
          "Understand equal-key identity ordering and compare stable vs unstable sorts.",
        commandGroup: "Documentation",
      },
    },
    {
      id: "cmd:doc:sorting-practice",
      kind: "navigation",
      domain: "docs",
      title: "Open sorting practice",
      subtitle: "Docs · Operation prediction drills & interview preparation",
      href: "/docs/algorithms/sorting/practice",
      breadcrumb: "Documentation / Sorting / Practice",
      category: "Documentation",
      icon: "book",
      score: 14,
      sourceWeight: 14,
      aliases: [
        "open sorting practice",
        "sorting exercises",
        "sorting interview questions",
      ],
      keywords: ["practice", "drills", "exercises", "sorting", "quiz"],
      preview: {
        summary:
          "Solve deterministic sorting operation predictions and debugging drills.",
        commandGroup: "Documentation",
      },
    },
    {
      id: "cmd:nav:home",
      kind: "navigation",
      domain: "navigation",
      title: "Go to Home",
      subtitle: "Return to Rabit landing overview",
      href: "/",
      breadcrumb: "Navigation / Home",
      category: "Navigation",
      icon: "home",
      score: 8,
      sourceWeight: 8,
      aliases: ["landing", "start"],
      keywords: ["home", "landing"],
      preview: {
        summary: "Navigate to the Rabit home page.",
        commandGroup: "Navigation",
      },
    },
    {
      id: "cmd:nav:search-page",
      kind: "navigation",
      domain: "navigation",
      title: "Open Search Results Page",
      subtitle: "Full-page searchable index across docs, MCP, and commands",
      href: "/search",
      breadcrumb: "Search / Full View",
      category: "Navigation",
      icon: "search",
      score: 9,
      sourceWeight: 9,
      aliases: ["full search", "search page"],
      keywords: ["search", "results", "filter"],
      preview: {
        summary: "Open the dedicated full-page search view at /search.",
        commandGroup: "Search",
      },
    },
    {
      id: "cmd:util:copy-url",
      kind: "command",
      domain: "commands",
      title: "Copy Current Page URL",
      subtitle: deps.pathname,
      description: "Copy the active route address to your clipboard.",
      breadcrumb: "Utilities / Clipboard",
      category: "Commands",
      icon: "copy",
      score: 10,
      sourceWeight: 10,
      aliases: ["copy link", "share link"],
      keywords: ["copy", "url", "link"],
      preview: {
        summary: `Copies the current URL (${deps.pathname}) to your clipboard.`,
        commandGroup: "Utilities",
      },
      run: () => deps.onCopyUrl(),
    },
  ]

  if (deps.isDesktop) {
    items.push({
      id: "cmd:util:toggle-preview",
      kind: "command",
      domain: "commands",
      title: deps.hasPreviewPane
        ? "Hide Command Center Preview Pane"
        : "Show Command Center Preview Pane",
      subtitle: "Toggle split result preview inspector",
      description:
        "Show or collapse the right-hand detail inspector inside the desktop Command Center.",
      breadcrumb: "Search / Layout",
      category: "Commands",
      icon: "expand",
      score: 7,
      sourceWeight: 7,
      aliases: ["preview pane", "inspector"],
      keywords: ["preview", "pane", "inspector", "layout"],
      preview: {
        summary: "Toggles the split detail preview pane on desktop screens.",
        commandGroup: "Search",
      },
      run: () => deps.onTogglePreviewPane(),
    })
  }

  if (storage.recent.length > 0) {
    items.push({
      id: "cmd:util:clear-history",
      kind: "command",
      domain: "commands",
      title: "Clear recent searches",
      subtitle: `Remove ${storage.recent.length} stored recent item${storage.recent.length === 1 ? "" : "s"}`,
      description: "Clear local Command Center recent search history.",
      breadcrumb: "Privacy / Search History",
      category: "Commands",
      icon: "refresh",
      score: 9,
      sourceWeight: 9,
      aliases: ["clear history", "reset recent"],
      keywords: ["clear", "history", "recent", "privacy"],
      preview: {
        summary:
          "Removes recent searches stored locally for the active account.",
        commandGroup: "Privacy",
      },
      run: () => {
        const next = clearRecentSearchHistory(deps.scopeId)
        deps.onStorageChange(next)
        deps.onNotify("Recent searches cleared", "success")
      },
    })
  }

  if (process.env.NODE_ENV === "development") {
    items.push({
      id: "cmd:dev:search-diagnostics",
      kind: "navigation",
      domain: "navigation",
      title: "Open Search Diagnostics (/dev/search)",
      subtitle: "Development-only parser, scoring, and provider inspector",
      href: "/dev/search",
      breadcrumb: "Development / Search Playground",
      category: "Navigation",
      icon: "filter",
      score: 6,
      sourceWeight: 6,
      badges: ["Dev only"],
      aliases: ["dev search", "search diagnostics"],
      keywords: ["dev", "diagnostics", "ranking", "playground"],
      preview: {
        summary:
          "Inspect query tokenization, synonyms, scores, and provider latency.",
        commandGroup: "Development",
      },
    })
  }

  return [...deps.contextualItems, ...items]
}

export function createLocalProviders(params: {
  commands: readonly SearchItem[]
  themes: readonly SearchItem[]
  supplementalDocs: readonly SearchItem[]
}): SearchProvider[] {
  return [
    {
      id: "local-commands",
      domain: "commands",
      supportsMode: (mode) => mode === "all" || mode === "commands",
      search: async ({ parsed, limit }) => {
        const candidates = params.commands.filter(
          (item) =>
            parsed.mode !== "commands" ||
            item.domain === "commands" ||
            item.domain === "navigation",
        )
        return candidates
          .map((item) => ({
            ...item,
            score: scoreSearchItem(item, parsed),
          }))
          .filter((item) => item.score > 0 || parsed.isEmpty)
          .slice(0, limit)
      },
    },
    {
      id: "local-themes",
      domain: "themes",
      supportsMode: (mode) => mode === "all" || mode === "themes",
      search: async ({ parsed, limit }) => {
        return params.themes
          .map((item) => ({
            ...item,
            score: scoreSearchItem(item, parsed),
          }))
          .filter((item) => item.score > 0 || parsed.isEmpty)
          .slice(0, limit)
      },
    },
    ...(params.supplementalDocs.length > 0
      ? [
          {
            id: "local-supplemental-docs",
            domain: "docs" as const,
            supportsMode: (
              mode: "all" | "docs" | "commands" | "themes" | "mcp",
            ) => mode === "all" || mode === "docs",
            search: async ({
              parsed,
              limit,
            }: {
              parsed: ParsedSearchQuery
              limit: number
            }) => {
              return params.supplementalDocs
                .map((item) => ({
                  ...item,
                  score: scoreSearchItem(item, parsed),
                }))
                .filter((item) => item.score > 0)
                .slice(0, limit)
            },
          },
        ]
      : []),
  ]
}

export function createRemoteApiProvider(
  simulateMode: "normal" | "error" | "offline" = "normal",
): SearchProvider {
  return {
    id: "remote-search-api",
    domain: "docs",
    supportsMode: (mode) => mode === "all" || mode === "docs" || mode === "mcp",
    search: async ({ parsed, signal, limit }) => {
      if (simulateMode === "offline") {
        throw new Error("Simulated offline network state")
      }
      if (simulateMode === "error") {
        throw new Error("Simulated search index provider failure")
      }
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        throw new Error("Browser offline")
      }

      const url = new URL("/api/search", window.location.origin)
      url.searchParams.set("q", parsed.text)
      url.searchParams.set("mode", parsed.mode)
      url.searchParams.set("limit", String(limit))

      const response = await fetch(url.toString(), {
        method: "GET",
        headers: { Accept: "application/json" },
        signal,
      })

      if (!response.ok) {
        throw new Error(`Search endpoint returned HTTP ${response.status}`)
      }

      const payload = (await response.json()) as SearchResponsePayload
      return payload.results
    },
  }
}
