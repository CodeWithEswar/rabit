import {
  ALGORITHM_CATEGORIES,
  ALGORITHM_CATEGORY_IDS,
  createDefaultAlgorithmRegistry,
} from "@rabit/algorithm-engine"
import { Button } from "@rabit/ui"
import type { Metadata } from "next"
import Link from "next/link"
import { EmptyState } from "@/components/feedback"
import { features } from "@/config/features"
import { AlgorithmShell } from "@/features/algorithms/components/algorithm-shell"

export const metadata: Metadata = {
  title: "Algorithm Lab — Rabit",
  description:
    "Interactive visualization engine, execution controls, and published algorithm catalog.",
}

export default async function AlgorithmsOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>
}) {
  const selectedSlug = (await searchParams).category
  const registry = createDefaultAlgorithmRegistry({ includeDevFixtures: false })
  const production = registry.listProduction()
  const filteredProduction = selectedSlug
    ? production.filter((algo) => algo.category === selectedSlug)
    : production
  const categoryCounts = Object.fromEntries(
    registry.listCategoriesWithCounts().map((c) => [c.id, c.count]),
  )

  return (
    <AlgorithmShell
      title="Algorithm Library"
      breadcrumb={[{ label: "Algorithm Lab" }]}
      showDevFixturesLink={features.designPlaygrounds}
      categoryCounts={categoryCounts}
      actions={
        <div className="rabit-algo-row">
          <Button asChild variant="primary" size="sm">
            <Link href="/algorithms/sorting/bubble-sort">
              Open Bubble Sort
            </Link>
          </Button>
          {features.designPlaygrounds && (
            <Button asChild variant="outline" size="sm">
              <Link href="/dev/algorithms">Dev Fixtures</Link>
            </Button>
          )}
        </div>
      }
    >
      <div className="rabit-algo-shell">
        <div className="rabit-algo-frame">
          <div className="rabit-algo-surface">
            <span className="rabit-algo-kicker">
              Algorithm Lab · Universal Visualization Engine
            </span>
            <h1 className="rabit-algo-title" style={{ marginTop: "0.2rem" }}>
              Algorithm library ({production.length} published)
            </h1>
            <p
              style={{
                margin: "0.35rem 0 0",
                fontSize: "0.9rem",
                color: "var(--text-secondary)",
              }}
            >
              Interactive computer science visualizations built on deterministic
              TypeScript execution, reversible checkpoints, and synchronized code.
            </p>
          </div>
        </div>

        {/* Published production algorithms */}
        {filteredProduction.length > 0 ? (
          <div className="rabit-algo-frame">
            <div className="rabit-algo-surface rabit-algo-catalog-surface">
              <span className="rabit-algo-kicker">Published algorithms</span>
              <div className="rabit-algo-catalog-grid">
                {filteredProduction.map((algo) => (
                  <article
                    key={algo.id}
                    className="rabit-algo-metric-card rabit-algo-catalog-card"
                  >
                    <div className="rabit-algo-header-bar">
                      <span className="rabit-algo-kicker">
                        {ALGORITHM_CATEGORIES[algo.category].label} ·{" "}
                        {algo.difficulty}
                      </span>
                      <span className="rabit-algo-kicker">v{algo.version}</span>
                    </div>
                    <h2 style={{ margin: 0, fontSize: "1.08rem" }}>
                      {algo.name}
                    </h2>
                    <p
                      style={{
                        margin: 0,
                        fontSize: "0.82rem",
                        color: "var(--text-secondary)",
                      }}
                    >
                      {algo.description}
                    </p>
                    <div
                      className="rabit-algo-row"
                      style={{ fontSize: "0.74rem", color: "var(--text-secondary)", gap: "0.35rem", flexWrap: "wrap" }}
                    >
                      <span>
                        {algo.category === "arrays"
                          ? "Sequential scan"
                          : algo.category === "searching"
                            ? algo.complexity.adaptive
                              ? "Early-exit"
                              : "Full-scan"
                            : algo.complexity.stable
                              ? "Stable"
                              : "Unstable"}
                      </span>
                      <span>· {algo.complexity.inPlace ? "In-place" : "Out-of-place"}</span>
                      <span>· Space {algo.complexity.auxiliarySpace ?? "—"}</span>
                      <span>· {algo.complexity.adaptive ? "Adaptive" : "Non-adaptive"}</span>
                      <span>· {algo.supportedRenderers.length} views</span>
                      {algo.complexity.strategy && <span>· {algo.complexity.strategy}</span>}
                    </div>
                    {(algo.complexity.bestTime || algo.complexity.worstTime) && (
                      <div
                        style={{
                          fontSize: "0.72rem",
                          color: "var(--text-secondary)",
                          fontFamily: "var(--studio-font-code, monospace)",
                        }}
                      >
                        Best {algo.complexity.bestTime ?? "—"} · Worst {algo.complexity.worstTime ?? "—"}
                      </div>
                    )}
                    <div className="rabit-algo-catalog-card-footer">
                      <Button asChild size="sm" variant="primary">
                        <Link href={`/algorithms/${algo.category}/${algo.id}`}>
                          Launch visualization
                        </Link>
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <EmptyState
            title="No algorithms published in this category yet"
            description={`Category "${selectedSlug}" does not contain published algorithms yet. Bubble Sort is live under Sorting.`}
            action={{ label: "Open Bubble Sort", href: "/algorithms/sorting/bubble-sort" }}
          />
        )}

        <div className="rabit-algo-frame">
          <div className="rabit-algo-surface rabit-algo-catalog-surface">
            <span className="rabit-algo-kicker">All categories</span>
            <div className="rabit-algo-category-grid">
              {ALGORITHM_CATEGORY_IDS.map((categoryId) => {
                const cat = ALGORITHM_CATEGORIES[categoryId]
                const active = selectedSlug === cat.slug
                return (
                  <Link
                    key={cat.id}
                    href={`/algorithms/${cat.slug}`}
                    className="rabit-algo-metric-card"
                    style={{
                      textDecoration: "none",
                      color: "inherit",
                      borderColor: active ? "var(--primary)" : undefined,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "0.5rem",
                      }}
                    >
                      <strong style={{ fontSize: "0.9rem" }}>{cat.label}</strong>
                      <span
                        className="rabit-algo-kicker"
                        style={{ fontVariantNumeric: "tabular-nums" }}
                      >
                        {categoryCounts[cat.id] ?? 0}
                      </span>
                    </div>
                    <p
                      style={{
                        margin: 0,
                        fontSize: "0.78rem",
                        color: "var(--text-secondary)",
                      }}
                    >
                      {cat.description}
                    </p>
                  </Link>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </AlgorithmShell>
  )
}
