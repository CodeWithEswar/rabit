"use client"

import { Button, IconButton } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { cn } from "@rabit/ui/lib/utils"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useMemo, useState } from "react"
import { RabitIllustration } from "@/components/illustrations"
import { useCommandCenter } from "@/features/search/context"
import { orchestrateSearch, parseSearchQuery } from "@/features/search/engine"
import {
  buildCoreCommandItems,
  buildThemeCatalogItems,
  createLocalProviders,
  createRemoteApiProvider,
} from "@/features/search/providers"
import type { SearchItem, SearchMode } from "@/features/search/types"
import { useAppearance } from "@/hooks/use-appearance"
import { selectLibraryTheme, useThemeStudio } from "@/lib/theme/store"
import { HighlightText } from "./highlight-text"

const MODES: readonly { id: SearchMode; label: string }[] = [
  { id: "all", label: "All" },
  { id: "docs", label: "Docs" },
  { id: "commands", label: "Commands" },
  { id: "themes", label: "Themes" },
  { id: "mcp", label: "MCP" },
]

export function SearchPageClient({
  initialQuery,
  initialMode,
  initialSubject,
  initialServerResults,
  initialLatencyMs,
  subjects,
  authenticated,
}: {
  initialQuery: string
  initialMode: SearchMode
  initialSubject?: string
  initialServerResults: SearchItem[]
  initialLatencyMs: number
  subjects: readonly { id: string; title: string }[]
  authenticated: boolean
}) {
  const router = useRouter()
  const { openCommandCenter } = useCommandCenter()
  const { setPreference, preference, resolved } = useAppearance()
  const library = useThemeStudio((state) => state.library)
  const hasThemeDraft = useThemeStudio((state) => Boolean(state.draft))
  const [query, setQuery] = useState(initialQuery)
  const [mode, setMode] = useState<SearchMode>(initialMode)
  const [subject, setSubject] = useState<string>(initialSubject ?? "")
  const [results, setResults] = useState<SearchItem[]>(initialServerResults)
  const [loading, setLoading] = useState(false)
  const [latencyMs, setLatencyMs] = useState(initialLatencyMs)
  const [providerError, setProviderError] = useState<
    "offline" | "error" | null
  >(null)

  const parsed = useMemo(() => parseSearchQuery(query, mode), [query, mode])

  const activeThemeId = useMemo(() => {
    const tone = resolved === "light" ? "light" : "dark"
    return (
      library.active ??
      (preference === "system" ? library.system[tone] : undefined)
    )
  }, [library.active, library.system, preference, resolved])

  const localThemes = useMemo(
    () =>
      buildThemeCatalogItems({
        library,
        activeThemeId,
        hasThemeDraft,
        applyTheme: (themeId, appearance) => {
          useThemeStudio.getState().preview(null)
          selectLibraryTheme(themeId)
          setPreference(appearance)
        },
        requestConfirmation: (_msg, confirm) => confirm(),
        onNotify: () => undefined,
      }),
    [library, activeThemeId, hasThemeDraft, setPreference],
  )

  const localCommands = useMemo(
    () =>
      buildCoreCommandItems({
        pathname: "/search",
        authenticated,
        activeThemeId,
        hasThemeDraft,
        hasPreviewPane: false,
        isDesktop: true,
        library,
        scopeId: authenticated ? "authenticated" : "guest",
        setPreference,
        applyTheme: (themeId, appearance) => {
          useThemeStudio.getState().preview(null)
          selectLibraryTheme(themeId)
          setPreference(appearance)
        },
        requestConfirmation: (_msg, confirm) => confirm(),
        onOpenNestedView: () => openCommandCenter({ mode: "themes" }),
        onTogglePreviewPane: () => undefined,
        onCopyUrl: () => undefined,
        onNavigate: (href) => router.push(href),
        onNotify: () => undefined,
        onStorageChange: () => undefined,
        contextualItems: [],
      }),
    [
      authenticated,
      activeThemeId,
      hasThemeDraft,
      library,
      setPreference,
      openCommandCenter,
      router,
    ],
  )

  useEffect(() => {
    const controller = new AbortController()
    const timer = setTimeout(() => {
      const started = performance.now()
      setLoading(true)

      const url = new URL(window.location.href)
      if (parsed.text) url.searchParams.set("q", parsed.text)
      else url.searchParams.delete("q")
      if (parsed.mode !== "all") url.searchParams.set("mode", parsed.mode)
      else url.searchParams.delete("mode")
      if (subject) url.searchParams.set("subject", subject)
      else url.searchParams.delete("subject")
      const nextTarget = `${url.pathname}${url.search}`
      const currentTarget = `${window.location.pathname}${window.location.search}`
      if (nextTarget !== currentTarget) {
        router.replace(nextTarget, { scroll: false })
      }

      const providers = [
        ...createLocalProviders({
          commands: localCommands,
          themes: localThemes,
          supplementalDocs: [],
        }),
        createRemoteApiProvider("normal"),
      ]

      void orchestrateSearch({
        providers,
        parsed,
        signal: controller.signal,
        authenticated,
        limit: 40,
      }).then(({ items, diagnostics }) => {
        if (controller.signal.aborted) return
        setResults(items)
        setLatencyMs(Math.max(1, Math.round(performance.now() - started)))
        const remote = diagnostics.find(
          (d) => d.providerId === "remote-search-api",
        )
        setProviderError(
          remote?.status === "offline"
            ? "offline"
            : remote?.status === "error" || remote?.status === "timeout"
              ? "error"
              : null,
        )
        setLoading(false)
      })
    }, 100)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [parsed, subject, authenticated, localCommands, localThemes, router])

  const filteredResults = useMemo(() => {
    if (!subject) return results
    return results.filter(
      (item) =>
        item.domain !== "docs" ||
        item.breadcrumb.toLowerCase().includes(subject.toLowerCase()) ||
        (item.href ?? "").includes(`/docs/${subject}`),
    )
  }, [results, subject])

  return (
    <div className="search-page-shell">
      <main className="search-page-main">
        <section className="search-hero-panel">
          <div className="search-hero-copy">
            <h1>Search Rabit</h1>
            <p>
              Search documentation articles, section headings, Theme Studio
              palettes, MCP capabilities, and instant commands.
            </p>
          </div>

          <div className="search-page-bar">
            <span aria-hidden="true" className="search-page-bar-icon">
              <Icon
                name={loading ? "loading" : "search"}
                size={18}
                className={loading ? "rabit-cmd-spin" : undefined}
              />
            </span>
            <input
              type="search"
              aria-label="Search Rabit catalog"
              placeholder="Search docs, > commands, @themes, @mcp…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="search-page-input"
            />
            {query && (
              <IconButton
                label="Clear search"
                variant="ghost"
                onClick={() => setQuery("")}
              >
                <Icon name="close" size={16} />
              </IconButton>
            )}
            <Button
              variant="secondary"
              size="sm"
              onClick={() => openCommandCenter({ query, mode })}
            >
              Command Center
            </Button>
          </div>

          <div className="search-page-controls">
            <div
              className="search-page-tabs"
              role="tablist"
              aria-label="Search categories"
            >
              {MODES.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={parsed.mode === tab.id}
                  className={cn(
                    "rabit-cmd-tab",
                    parsed.mode === tab.id && "rabit-cmd-tab-active",
                  )}
                  onClick={() => setMode(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {(parsed.mode === "all" || parsed.mode === "docs") &&
              subjects.length > 0 && (
                <div
                  className="search-page-subjects"
                  role="group"
                  aria-label="Filter by subject"
                >
                  <button
                    type="button"
                    className={cn(
                      "search-subject-chip",
                      subject === "" && "search-subject-chip-active",
                    )}
                    onClick={() => setSubject("")}
                  >
                    All subjects
                  </button>
                  {subjects.map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      className={cn(
                        "search-subject-chip",
                        subject === sub.id && "search-subject-chip-active",
                      )}
                      onClick={() => setSubject(sub.id)}
                    >
                      {sub.title}
                    </button>
                  ))}
                </div>
              )}
          </div>
        </section>

        <section className="search-results-section" aria-live="polite">
          <div className="search-results-meta">
            <span>
              {filteredResults.length} result
              {filteredResults.length === 1 ? "" : "s"}
              {parsed.text ? ` for "${parsed.text}"` : ""}
            </span>
            <span className="search-latency-pill">{latencyMs} ms</span>
          </div>

          {providerError && (
            <div className="rabit-cmd-status-banner" role="status">
              <div className="rabit-cmd-status-copy">
                <Icon
                  name={providerError === "offline" ? "wifi-off" : "alert"}
                  size={16}
                />
                <span>
                  {providerError === "offline"
                    ? "You appear offline. Displaying locally available commands and themes."
                    : "Remote search provider encountered an error."}
                </span>
              </div>
            </div>
          )}

          {filteredResults.length > 0 ? (
            <ul className="search-results-grid">
              {filteredResults.map((item) => (
                <li key={item.id} className="search-result-card">
                  <div className="search-result-top">
                    <span className="rabit-cmd-item-icon" aria-hidden="true">
                      <Icon name={item.icon} size={16} />
                    </span>
                    <div className="search-result-copy">
                      <span className="search-result-crumb">
                        {item.breadcrumb}
                      </span>
                      <h2>
                        {item.href ? (
                          <Link href={item.href}>
                            <HighlightText
                              text={item.title}
                              query={parsed.text}
                            />
                          </Link>
                        ) : (
                          <button
                            type="button"
                            className="search-result-action-title"
                            onClick={() => void item.run?.()}
                          >
                            <HighlightText
                              text={item.title}
                              query={parsed.text}
                            />
                          </button>
                        )}
                      </h2>
                    </div>
                    <div className="search-result-badges">
                      {item.badges?.slice(0, 3).map((badge) => (
                        <span key={badge} className="rabit-cmd-badge">
                          {badge}
                        </span>
                      ))}
                    </div>
                  </div>
                  {(item.description || item.subtitle) && (
                    <p className="search-result-desc">
                      <HighlightText
                        text={item.description ?? item.subtitle ?? ""}
                        query={parsed.text}
                        maxLength={200}
                      />
                    </p>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <div className="rabit-cmd-empty-state">
              <RabitIllustration
                name={
                  providerError === "offline"
                    ? "offline"
                    : providerError === "error"
                      ? "failed"
                      : "no-search-results"
                }
                size="sm"
                decorative
              />
              <h2>No matching results found</h2>
              <p>
                Try broader technical terms, switch categories, or open the
                Command Center for quick navigation actions.
              </p>
              <div className="rabit-cmd-empty-actions">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setQuery("")
                    setMode("all")
                    setSubject("")
                  }}
                >
                  Reset filters
                </Button>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
