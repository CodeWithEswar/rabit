"use client"

import { copyText } from "@rabit/foundation/browser"
import { isEditableTarget } from "@rabit/foundation/commands"
import { toast } from "@rabit/ui"
import { usePathname, useRouter } from "next/navigation"
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"
import { type Appearance } from "@/config/theme"
import { useAppearance } from "@/hooks/use-appearance"
import { selectLibraryTheme, useThemeStudio } from "@/lib/theme/store"
import { orchestrateSearch, parseSearchQuery } from "./engine"
import {
  buildCoreCommandItems,
  buildThemeCatalogItems,
  createLocalProviders,
  createRemoteApiProvider,
  type SupplementalNavGroup,
} from "./providers"
import {
  clearRecentSearchHistory,
  readSearchStorage,
  recordSearchHistoryEntry,
  togglePinnedCommand,
  type SearchStorageSnapshot,
} from "./storage"
import type {
  ParsedSearchQuery,
  ProviderDiagnostics,
  SearchItem,
  SearchMode,
} from "./types"

interface NestedStackFrame {
  id: "themes" | "docs-toc"
  title: string
  items: SearchItem[]
}

interface PendingConfirmation {
  message: string
  onConfirm: () => void
}

interface CommandCenterContextValue {
  open: boolean
  setOpen: (open: boolean) => void
  openCommandCenter: (options?: {
    mode?: SearchMode
    query?: string
    view?: NestedStackFrame
  }) => void
  closeCommandCenter: () => void
  query: string
  setQuery: (query: string) => void
  mode: SearchMode
  setMode: (mode: SearchMode) => void
  parsed: ParsedSearchQuery
  results: SearchItem[]
  pinnedItems: SearchItem[]
  recentEntries: SearchStorageSnapshot["recent"]
  activeIndex: number
  setActiveIndex: (index: number) => void
  activeItem: SearchItem | null
  loading: boolean
  diagnostics: ProviderDiagnostics[]
  degradedReason: "offline" | "error" | null
  nestedStack: NestedStackFrame[]
  pushNestedView: (frame: NestedStackFrame) => void
  popNestedView: () => void
  confirmation: PendingConfirmation | null
  confirmPendingAction: () => void
  dismissConfirmation: () => void
  showPreviewPane: boolean
  togglePreviewPane: () => void
  isDesktop: boolean
  authenticated: boolean
  executeItem: (item: SearchItem, openInNewTab?: boolean) => Promise<void>
  togglePin: (item: SearchItem) => void
  clearHistory: () => void
  registerContextualGroup: (
    groupId: string,
    items: readonly SearchItem[],
  ) => () => void
  registerSupplementalNavGroups: (
    sourceId: string,
    groups: readonly SupplementalNavGroup[],
  ) => () => void
  retrySearch: () => void
}

interface CommandRegistrationContextValue {
  registerContextualGroup: (
    groupId: string,
    items: readonly SearchItem[],
  ) => () => void
  registerSupplementalNavGroups: (
    sourceId: string,
    groups: readonly SupplementalNavGroup[],
  ) => () => void
}

const CommandCenterContext = createContext<CommandCenterContextValue | null>(
  null,
)
const CommandRegistrationContext =
  createContext<CommandRegistrationContextValue | null>(null)

export function CommandCenterProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { preference, resolved, setPreference } = useAppearance()
  const library = useThemeStudio((state) => state.library)
  const hasThemeDraft = useThemeStudio((state) => Boolean(state.draft))
  const activeThemeId = useMemo(() => {
    const tone = resolved === "light" ? "light" : "dark"
    return (
      library.active ??
      (preference === "system" ? library.system[tone] : undefined)
    )
  }, [library.active, library.system, preference, resolved])

  const [open, setOpenState] = useState(false)
  const [query, setQuery] = useState("")
  const [mode, setMode] = useState<SearchMode>("all")
  const [results, setResults] = useState<SearchItem[]>([])
  const [activeIndex, setActiveIndex] = useState(0)
  const [loading, setLoading] = useState(false)
  const [diagnostics, setDiagnostics] = useState<ProviderDiagnostics[]>([])
  const [degradedReason, setDegradedReason] = useState<
    "offline" | "error" | null
  >(null)
  const [nestedStack, setNestedStack] = useState<NestedStackFrame[]>([])
  const [confirmation, setConfirmation] = useState<PendingConfirmation | null>(
    null,
  )
  const [showPreviewPane, setShowPreviewPane] = useState(true)
  const [isDesktop, setIsDesktop] = useState(true)
  const [authenticated, setAuthenticated] = useState(false)
  const [scopeId, setScopeId] = useState<string>("guest")
  const [storageSnapshot, setStorageSnapshot] = useState<SearchStorageSnapshot>(
    { recent: [], pinned: [] },
  )
  const [contextualGroups, setContextualGroups] = useState<
    Record<string, readonly SearchItem[]>
  >({})
  const [supplementalMap, setSupplementalMap] = useState<
    Record<string, readonly SupplementalNavGroup[]>
  >({})
  const [retryCounter, setRetryCounter] = useState(0)

  const restoreFocusRef = useRef<HTMLElement | null>(null)
  const searchRequestSeqRef = useRef(0)

  // Track responsive viewport breakpoint cleanly.
  useEffect(() => {
    if (typeof window === "undefined") return
    const mq = window.matchMedia("(min-width: 768px)")
    const update = () => setIsDesktop(mq.matches)
    update()
    mq.addEventListener("change", update)
    return () => mq.removeEventListener("change", update)
  }, [])

  // Discover session state silently without triggering unauthenticated 401 console noise.
  useEffect(() => {
    if (!open) return
    let active = true
    fetch("/api/search?mode=all&limit=1", {
      method: "GET",
      headers: { Accept: "application/json" },
    })
      .then(async (res) => {
        if (!active || !res.ok) return
        const body = (await res.json()) as { authenticated?: boolean }
        const isAuthed = Boolean(body.authenticated)
        const nextScope = isAuthed ? "authenticated" : "guest"
        setAuthenticated(isAuthed)
        setScopeId(nextScope)
        setStorageSnapshot(readSearchStorage(nextScope))
      })
      .catch(() => {
        if (!active) return
        setAuthenticated(false)
        setScopeId("guest")
        setStorageSnapshot(readSearchStorage("guest"))
      })

    return () => {
      active = false
    }
  }, [open])

  const parsed = useMemo(() => parseSearchQuery(query, mode), [query, mode])

  const applyTheme = useCallback(
    (themeId: string, appearance: Appearance) => {
      useThemeStudio.getState().preview(null)
      selectLibraryTheme(themeId)
      setPreference(appearance)
    },
    [setPreference],
  )

  const handleOpenChange = useCallback((nextOpen: boolean) => {
    if (nextOpen) {
      if (
        typeof document !== "undefined" &&
        document.activeElement instanceof HTMLElement
      ) {
        restoreFocusRef.current = document.activeElement
      }
      setOpenState(true)
    } else {
      setOpenState(false)
      setNestedStack([])
      setConfirmation(null)
      setActiveIndex(0)
      requestAnimationFrame(() => {
        restoreFocusRef.current?.focus?.()
      })
    }
  }, [])

  const openCommandCenter = useCallback(
    (options?: {
      mode?: SearchMode
      query?: string
      view?: NestedStackFrame
    }) => {
      if (options?.mode) setMode(options.mode)
      if (options?.query !== undefined) setQuery(options.query)
      if (options?.view) setNestedStack([options.view])
      else setNestedStack([])
      setConfirmation(null)
      handleOpenChange(true)
    },
    [handleOpenChange],
  )

  const closeCommandCenter = useCallback(() => {
    handleOpenChange(false)
  }, [handleOpenChange])

  // Single global Ctrl+K / Cmd+K shortcut honoring IME & editable fields.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.repeat ||
        event.isComposing ||
        event.key === "Process"
      ) {
        return
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        // Allow Ctrl/Cmd+K everywhere except plain non-command inputs if desired,
        // wait: users expect Cmd/Ctrl+K inside Command Center to toggle closed,
        // and inside search bars/nav to open. Skip editable fields unless inside command center.
        const insideCommandCenter =
          event.target instanceof Element &&
          Boolean(event.target.closest("[data-command-center-root]"))
        if (isEditableTarget(event.target) && !insideCommandCenter) {
          return
        }
        event.preventDefault()
        handleOpenChange(!open)
      }
    }

    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [handleOpenChange, open])

  const contextualItems = useMemo(
    () => Object.values(contextualGroups).flat(),
    [contextualGroups],
  )

  const supplementalDocs = useMemo<SearchItem[]>(() => {
    const flattened: SearchItem[] = []
    for (const groups of Object.values(supplementalMap)) {
      for (const group of groups) {
        for (const page of group.pages) {
          flattened.push({
            id: `supplemental:${page.href}`,
            kind: page.href.startsWith("/design-system") ? "design" : "doc",
            domain: "docs",
            title: page.title,
            subtitle: group.label,
            description: page.description,
            href: page.href,
            breadcrumb: group.label,
            category: page.href.startsWith("/design-system")
              ? "Design System"
              : "Documentation",
            icon: "book",
            score: 0,
            sourceWeight: 5,
            preview: {
              summary: page.description ?? `${group.label}: ${page.title}`,
              tags: [group.label],
            },
          })
        }
      }
    }
    return flattened
  }, [supplementalMap])

  const themeItems = useMemo(
    () =>
      buildThemeCatalogItems({
        library,
        activeThemeId,
        hasThemeDraft,
        applyTheme,
        requestConfirmation: (message, onConfirm) =>
          setConfirmation({ message, onConfirm }),
        onNotify: (msg, kind = "info") => {
          if (kind === "success") toast.success(msg)
          else if (kind === "error") toast.error(msg)
          else toast.info(msg)
        },
      }),
    [library, activeThemeId, hasThemeDraft, applyTheme],
  )

  const coreCommands = useMemo(
    () =>
      buildCoreCommandItems({
        pathname,
        authenticated,
        activeThemeId,
        hasThemeDraft,
        hasPreviewPane: showPreviewPane,
        isDesktop,
        library,
        scopeId,
        setPreference,
        applyTheme,
        requestConfirmation: (message, onConfirm) =>
          setConfirmation({ message, onConfirm }),
        onOpenNestedView: (viewId) => {
          if (viewId === "themes") {
            setQuery("")
            setNestedStack((prev) => [
              ...prev,
              { id: "themes", title: "Change Theme", items: themeItems },
            ])
            setActiveIndex(0)
          }
        },
        onTogglePreviewPane: () => setShowPreviewPane((prev) => !prev),
        onCopyUrl: () => {
          if (typeof window === "undefined") return
          void copyText(window.location.href)
            .then(() => toast.success("Page URL copied"))
            .catch(() => toast.error("Clipboard unavailable"))
        },
        onNavigate: (href) => router.push(href),
        onNotify: (msg, kind = "info") => {
          if (kind === "success") toast.success(msg)
          else if (kind === "error") toast.error(msg)
          else toast.info(msg)
        },
        onStorageChange: setStorageSnapshot,
        contextualItems,
      }),
    [
      pathname,
      authenticated,
      activeThemeId,
      hasThemeDraft,
      showPreviewPane,
      isDesktop,
      library,
      scopeId,
      setPreference,
      applyTheme,
      themeItems,
      router,
      contextualItems,
    ],
  )

  const pinSet = useMemo(
    () => new Set(storageSnapshot.pinned.map((p) => p.id)),
    [storageSnapshot.pinned],
  )
  const recentMap = useMemo(
    () => new Map(storageSnapshot.recent.map((r) => [r.itemId ?? r.id, r])),
    [storageSnapshot.recent],
  )

  // Run providers concurrently with AbortController & request sequence protection
  useEffect(() => {
    if (!open || nestedStack.length > 0) return

    const controller = new AbortController()
    const requestSeq = ++searchRequestSeqRef.current
    const needsRemote =
      parsed.mode === "all" || parsed.mode === "docs" || parsed.mode === "mcp"

    const localProviders = createLocalProviders({
      commands: coreCommands,
      themes: themeItems,
      supplementalDocs,
    })
    const providers = needsRemote
      ? [...localProviders, createRemoteApiProvider()]
      : localProviders

    const debounceMs = parsed.isEmpty ? 0 : 90

    const timer = setTimeout(() => {
      setLoading(needsRemote)
      void orchestrateSearch({
        providers,
        parsed,
        signal: controller.signal,
        authenticated,
        limit: 24,
      }).then(({ items, diagnostics: diag }) => {
        if (
          controller.signal.aborted ||
          requestSeq !== searchRequestSeqRef.current
        ) {
          return
        }
        const enriched = items.map((item) => ({
          ...item,
          pinned: pinSet.has(item.id),
          recent: recentMap.has(item.id),
        }))
        setResults(enriched)
        setDiagnostics(diag)
        const remoteDiag = diag.find(
          (d) => d.providerId === "remote-search-api",
        )
        if (remoteDiag?.status === "offline") setDegradedReason("offline")
        else if (
          remoteDiag?.status === "error" ||
          remoteDiag?.status === "timeout"
        ) {
          setDegradedReason("error")
        } else {
          setDegradedReason(null)
        }
        setActiveIndex(0)
        setLoading(false)
      })
    }, debounceMs)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [
    open,
    nestedStack.length,
    parsed,
    coreCommands,
    themeItems,
    supplementalDocs,
    authenticated,
    pinSet,
    recentMap,
    retryCounter,
  ])

  const displayedItems = useMemo(() => {
    const activeFrame = nestedStack[nestedStack.length - 1]
    if (!activeFrame) return results
    if (parsed.isEmpty) return activeFrame.items
    const lower = parsed.normalizedText
    return activeFrame.items.filter(
      (item) =>
        item.title.toLowerCase().includes(lower) ||
        (item.subtitle ?? "").toLowerCase().includes(lower) ||
        item.breadcrumb.toLowerCase().includes(lower),
    )
  }, [nestedStack, results, parsed])

  const pinnedItems = useMemo(
    () =>
      coreCommands
        .filter((cmd) => pinSet.has(cmd.id))
        .map((cmd) => ({ ...cmd, pinned: true })),
    [coreCommands, pinSet],
  )

  const activeItem = displayedItems[activeIndex] ?? null

  const executeItem = useCallback(
    async (item: SearchItem, openInNewTab = false) => {
      const updated = recordSearchHistoryEntry(scopeId, {
        query: query || item.title,
        itemId: item.id,
        title: item.title,
        href: item.href,
        mode: parsed.mode,
      })
      setStorageSnapshot(updated)

      if (item.requiresAuth && !authenticated && item.href) {
        closeCommandCenter()
        toast.info("Sign in required to access this workspace route")
        router.push(`/auth?next=${encodeURIComponent(item.href)}`)
        return
      }

      if (item.nestedViewId) {
        if (item.run) {
          await item.run()
        }
        return
      }

      if (item.run) {
        const prevConfirmCount = confirmation
        await item.run()
        // If confirmation dialog appeared, keep Command Center open so user can confirm
        if (!item.preview?.requiresConfirmation || !hasThemeDraft) {
          if (!prevConfirmCount) {
            closeCommandCenter()
          }
        }
        return
      }

      if (item.href) {
        if (openInNewTab && typeof window !== "undefined") {
          window.open(item.href, "_blank", "noopener,noreferrer")
          return
        }
        closeCommandCenter()
        router.push(item.href)
      }
    },
    [
      scopeId,
      query,
      parsed.mode,
      authenticated,
      confirmation,
      hasThemeDraft,
      closeCommandCenter,
      router,
    ],
  )

  const togglePin = useCallback(
    (item: SearchItem) => {
      const updated = togglePinnedCommand(scopeId, {
        id: item.id,
        title: item.title,
        category: item.category,
      })
      setStorageSnapshot(updated)
    },
    [scopeId],
  )

  const clearHistory = useCallback(() => {
    const updated = clearRecentSearchHistory(scopeId)
    setStorageSnapshot(updated)
    toast.success("Recent searches cleared")
  }, [scopeId])

  const registerContextualGroup = useCallback(
    (groupId: string, items: readonly SearchItem[]) => {
      setContextualGroups((prev) => ({ ...prev, [groupId]: items }))
      return () => {
        setContextualGroups((prev) => {
          const next = { ...prev }
          delete next[groupId]
          return next
        })
      }
    },
    [],
  )

  const registerSupplementalNavGroups = useCallback(
    (sourceId: string, groups: readonly SupplementalNavGroup[]) => {
      setSupplementalMap((prev) => ({ ...prev, [sourceId]: groups }))
      return () => {
        setSupplementalMap((prev) => {
          const next = { ...prev }
          delete next[sourceId]
          return next
        })
      }
    },
    [],
  )

  const registrationValue = useMemo<CommandRegistrationContextValue>(
    () => ({
      registerContextualGroup,
      registerSupplementalNavGroups,
    }),
    [registerContextualGroup, registerSupplementalNavGroups],
  )

  const value = useMemo<CommandCenterContextValue>(
    () => ({
      open,
      setOpen: handleOpenChange,
      openCommandCenter,
      closeCommandCenter,
      query,
      setQuery,
      mode,
      setMode,
      parsed,
      results: displayedItems,
      pinnedItems,
      recentEntries: storageSnapshot.recent,
      activeIndex,
      setActiveIndex,
      activeItem,
      loading,
      diagnostics,
      degradedReason,
      nestedStack,
      pushNestedView: (frame) => {
        setQuery("")
        setNestedStack((prev) => [...prev, frame])
        setActiveIndex(0)
      },
      popNestedView: () => {
        setQuery("")
        setNestedStack((prev) => prev.slice(0, -1))
        setActiveIndex(0)
      },
      confirmation,
      confirmPendingAction: () => {
        const act = confirmation?.onConfirm
        setConfirmation(null)
        if (act) {
          act()
          closeCommandCenter()
        }
      },
      dismissConfirmation: () => setConfirmation(null),
      showPreviewPane,
      togglePreviewPane: () => setShowPreviewPane((prev) => !prev),
      isDesktop,
      authenticated,
      executeItem,
      togglePin,
      clearHistory,
      registerContextualGroup,
      registerSupplementalNavGroups,
      retrySearch: () => setRetryCounter((n) => n + 1),
    }),
    [
      open,
      handleOpenChange,
      openCommandCenter,
      closeCommandCenter,
      query,
      mode,
      parsed,
      displayedItems,
      pinnedItems,
      storageSnapshot.recent,
      activeIndex,
      activeItem,
      loading,
      diagnostics,
      degradedReason,
      nestedStack,
      confirmation,
      showPreviewPane,
      isDesktop,
      authenticated,
      executeItem,
      togglePin,
      clearHistory,
      registerContextualGroup,
      registerSupplementalNavGroups,
    ],
  )

  return (
    <CommandRegistrationContext.Provider value={registrationValue}>
      <CommandCenterContext.Provider value={value}>
        {children}
      </CommandCenterContext.Provider>
    </CommandRegistrationContext.Provider>
  )
}

export function useOptionalCommandCenter() {
  return useContext(CommandCenterContext)
}

export function useCommandCenter() {
  const ctx = useContext(CommandCenterContext)
  if (!ctx) {
    throw new Error(
      "useCommandCenter must be used inside <CommandCenterProvider>",
    )
  }
  return ctx
}

export function useRegisterContextualCommands(
  groupId: string,
  items: readonly SearchItem[],
) {
  const registration = useContext(CommandRegistrationContext)
  const latestRef = useRef(items)
  const signature = items
    .map((item) => `${item.id}:${item.title}:${item.subtitle ?? ""}`)
    .join("|")

  useEffect(() => {
    latestRef.current = items
  }, [items])

  useEffect(() => {
    if (!registration) return
    const wrapped = latestRef.current.map((item) => ({
      ...item,
      run: item.run
        ? () => latestRef.current.find((entry) => entry.id === item.id)?.run?.()
        : undefined,
    }))
    return registration.registerContextualGroup(groupId, wrapped)
  }, [registration, groupId, signature])
}
