import {
  ALGORITHM_CATEGORIES,
  ALGORITHM_CATEGORY_IDS,
  type AlgorithmCategory,
  createDefaultAlgorithmRegistry,
} from "@rabit/algorithm-engine"
import { Button } from "@rabit/ui"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { EmptyState } from "@/components/feedback"
import { AlgorithmShell } from "@/features/algorithms/components/algorithm-shell"

function resolveCategory(raw: string): AlgorithmCategory | null {
  return ALGORITHM_CATEGORY_IDS.includes(raw as AlgorithmCategory)
    ? (raw as AlgorithmCategory)
    : null
}

const DOCS_CATEGORY_HREF: Partial<Record<AlgorithmCategory, string>> = {
  sorting: "/docs/algorithms/sorting",
  searching: "/docs/algorithms/searching",
  arrays: "/docs/algorithms/arrays",
  "linked-lists": "/docs/algorithms/linked-lists",
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>
}): Promise<Metadata> {
  const { category: rawCategory } = await params
  const category = resolveCategory(rawCategory)
  if (!category) {
    return { title: "Category Not Found — Rabit" }
  }
  const meta = ALGORITHM_CATEGORIES[category]
  return {
    title: `${meta.label} Algorithms — Rabit`,
    description: meta.description,
  }
}

export default async function AlgorithmCategoryPage({
  params,
}: {
  params: Promise<{ category: string }>
}) {
  const { category: rawCategory } = await params
  const category = resolveCategory(rawCategory)
  if (!category) {
    notFound()
  }

  const meta = ALGORITHM_CATEGORIES[category]
  const registry = createDefaultAlgorithmRegistry({ includeDevFixtures: false })
  const algorithms = registry.listProductionByCategory(category)
  const categoryCounts = Object.fromEntries(
    registry.listCategoriesWithCounts().map((c) => [c.id, c.count]),
  )
  const firstAlgo = algorithms[0]
  const docsHref = DOCS_CATEGORY_HREF[category]

  return (
    <AlgorithmShell
      title={`${meta.label} Algorithms`}
      breadcrumb={[
        { label: "Algorithm Lab", href: "/algorithms" },
        { label: meta.label },
      ]}
      categoryCounts={categoryCounts}
      actions={
        <div className="rabit-algo-row">
          {docsHref && (
            <Button asChild variant="outline" size="sm">
              <Link href={docsHref}>Read documentation</Link>
            </Button>
          )}
          {category === "arrays" && (
            <>
              <Button asChild variant="outline" size="sm">
                <Link href="/docs/algorithms/arrays/comparison">Compare algorithms</Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href="/docs/algorithms/arrays/practice">Practice (60)</Link>
              </Button>
            </>
          )}
          {category === "linked-lists" && (
            <>
              <Button asChild variant="outline" size="sm">
                <Link href="/docs/algorithms/linked-lists/comparison">Compare algorithms</Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href="/docs/algorithms/linked-lists/interview-guide">Interview guide (42)</Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href="/docs/algorithms/linked-lists/practice">Practice (32)</Link>
              </Button>
            </>
          )}
          {firstAlgo && (
            <Button asChild variant="primary" size="sm">
              <Link href={`/algorithms/${firstAlgo.category}/${firstAlgo.id}`}>
                Open {firstAlgo.name}
              </Link>
            </Button>
          )}
        </div>
      }
    >
      <div className="rabit-algo-shell">
        <div className="rabit-algo-frame">
          <div className="rabit-algo-surface">
            <span className="rabit-algo-kicker">
              Algorithm Category · {meta.label}
            </span>
            <h1 className="rabit-algo-title" style={{ marginTop: "0.2rem" }}>
              {meta.label} ({algorithms.length} published)
            </h1>
            <p
              style={{
                margin: "0.35rem 0 0",
                fontSize: "0.9rem",
                color: "var(--text-secondary)",
              }}
            >
              {meta.description}
            </p>
          </div>
        </div>

        {algorithms.length > 0 ? (
          <div className="rabit-algo-frame">
            <div className="rabit-algo-surface rabit-algo-catalog-surface">
              <span className="rabit-algo-kicker">
                Published {meta.label.toLowerCase()} algorithms
              </span>
              <div className="rabit-algo-catalog-grid">
                {algorithms.map((algo) => (
                  <article
                    key={algo.id}
                    className="rabit-algo-metric-card rabit-algo-catalog-card"
                  >
                    <div className="rabit-algo-header-bar">
                      <span className="rabit-algo-kicker">
                        {meta.label} · {algo.difficulty}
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
                      style={{
                        fontSize: "0.74rem",
                        color: "var(--text-secondary)",
                        gap: "0.35rem",
                        flexWrap: "wrap",
                      }}
                    >
                      <span>{algo.complexity.stable ? "Stable" : "Comparison / Position"}</span>
                      <span>
                        · {algo.complexity.inPlace ? "In-place" : "Out-of-place"}
                      </span>
                      <span>
                        · Space {algo.complexity.auxiliarySpace ?? "—"}
                      </span>
                      <span>
                        · {algo.complexity.adaptive ? "Adaptive" : "Non-adaptive"}
                      </span>
                      <span>· {algo.supportedRenderers.length} views</span>
                    </div>
                    {(algo.complexity.bestTime || algo.complexity.worstTime) && (
                      <div
                        style={{
                          fontSize: "0.72rem",
                          color: "var(--text-secondary)",
                          fontFamily: "var(--studio-font-code, monospace)",
                        }}
                      >
                        Best {algo.complexity.bestTime ?? "—"} · Worst{" "}
                        {algo.complexity.worstTime ?? "—"}
                      </div>
                    )}
                    <div className="rabit-algo-catalog-card-footer">
                      <Button asChild size="sm" variant="primary">
                        <Link href={`/algorithms/${algo.category}/${algo.id}`}>
                          Launch visualization
                        </Link>
                      </Button>
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/docs/algorithms/${algo.category}/${algo.id}`}>
                          Read guide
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
            title={`No ${meta.label.toLowerCase()} algorithms published yet`}
            description="Only implemented, tested algorithms appear in Algorithm Lab. Explore published Sorting or Searching labs."
            action={{
              label: "Open Algorithm Library",
              href: "/algorithms",
            }}
          />
        )}
      </div>
    </AlgorithmShell>
  )
}
