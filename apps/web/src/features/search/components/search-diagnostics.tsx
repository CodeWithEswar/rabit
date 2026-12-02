"use client"

import { Button } from "@rabit/ui"
import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import { AppearanceSwitch } from "@/components/appearance-switch"
import { RabitBrand } from "@/components/brand"
import { useCommandCenter } from "@/features/search/context"
import { orchestrateSearch, parseSearchQuery } from "@/features/search/engine"
import { createRemoteApiProvider } from "@/features/search/providers"
import type { ProviderDiagnostics, SearchItem } from "@/features/search/types"

export function SearchDiagnostics({
  indexStats,
}: {
  indexStats: {
    docArticles: number
    docHeadings: number
    designEntries: number
    mcpCapabilities: number
  }
}) {
  const { openCommandCenter } = useCommandCenter()
  const [query, setQuery] = useState("DSA")
  const [simulation, setSimulation] = useState<"normal" | "error" | "offline">(
    "normal",
  )
  const [results, setResults] = useState<SearchItem[]>([])
  const [diagnostics, setDiagnostics] = useState<ProviderDiagnostics[]>([])

  const parsed = useMemo(() => parseSearchQuery(query, "all"), [query])

  useEffect(() => {
    const controller = new AbortController()
    const provider = createRemoteApiProvider(simulation)
    void orchestrateSearch({
      providers: [provider],
      parsed,
      signal: controller.signal,
      authenticated: false,
      limit: 25,
    }).then(({ items, diagnostics: diag }) => {
      if (controller.signal.aborted) return
      setResults(items)
      setDiagnostics(diag)
    })
    return () => controller.abort()
  }, [parsed, simulation])

  return (
    <div className="search-page-shell">
      <header className="search-page-header theme-surface">
        <div className="search-page-header-inner">
          <div className="search-page-brand">
            <RabitBrand home size="md" />
            <span className="search-page-divider" aria-hidden="true" />
            <span className="search-page-kicker">Dev Search Diagnostics</span>
          </div>
          <div className="search-page-actions">
            <Button asChild size="sm" variant="ghost">
              <Link href="/search">Public /search</Link>
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => openCommandCenter({ query })}
            >
              Open Modal
            </Button>
            <AppearanceSwitch />
          </div>
        </div>
      </header>

      <main className="search-page-main">
        <section className="search-hero-panel">
          <div className="search-hero-copy">
            <h1>Search & Command Center Diagnostics</h1>
            <p>
              Development-only parser, synonym expansion, provider latency, and
              degraded-mode simulator.
            </p>
          </div>
          <div className="search-page-bar">
            <input
              aria-label="Diagnostic test query"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="search-page-input"
            />
          </div>
          <div
            className="search-page-tabs"
            role="group"
            aria-label="Simulation mode"
          >
            {(["normal", "error", "offline"] as const).map((state) => (
              <button
                key={state}
                type="button"
                className={
                  simulation === state
                    ? "rabit-cmd-tab rabit-cmd-tab-active"
                    : "rabit-cmd-tab"
                }
                onClick={() => setSimulation(state)}
              >
                Simulate: {state}
              </button>
            ))}
          </div>
        </section>

        <section className="dev-search-grid">
          <div className="dev-search-panel">
            <h2>Index Coverage</h2>
            <pre>{JSON.stringify(indexStats, null, 2)}</pre>
          </div>
          <div className="dev-search-panel">
            <h2>Parsed Query AST</h2>
            <pre>{JSON.stringify(parsed, null, 2)}</pre>
          </div>
          <div className="dev-search-panel">
            <h2>Provider Diagnostics</h2>
            <pre>{JSON.stringify(diagnostics, null, 2)}</pre>
          </div>
        </section>

        <section className="dev-search-panel">
          <h2>Ranked Results ({results.length})</h2>
          <pre>
            {JSON.stringify(
              results.map((r) => ({
                id: r.id,
                kind: r.kind,
                title: r.title,
                score: r.score,
                href: r.href,
              })),
              null,
              2,
            )}
          </pre>
        </section>
      </main>
    </div>
  )
}
