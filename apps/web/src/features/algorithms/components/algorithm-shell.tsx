"use client"

import {
  ALGORITHM_CATEGORIES,
  ALGORITHM_CATEGORY_IDS,
  createDefaultAlgorithmRegistry,
} from "@rabit/algorithm-engine"
import { Icon } from "@rabit/ui/icons"
import Link from "next/link"
import { usePathname } from "next/navigation"
import type { ReactNode } from "react"
import { ApplicationShell } from "@/components/layout/application-shell"
import "@/styles/algorithms.css"

export function AlgorithmShell({
  title,
  breadcrumb,
  actions,
  showDevFixturesLink = false,
  categoryCounts = {},
  children,
}: {
  title?: string
  breadcrumb?: readonly { label: string; href?: string }[]
  actions?: ReactNode
  showDevFixturesLink?: boolean
  categoryCounts?: Partial<Record<string, number>>
  children: ReactNode
}) {
  const pathname = usePathname()
  const registry = createDefaultAlgorithmRegistry({ includeDevFixtures: false })
  const productionAlgorithms = registry.listProduction()
  const computedCounts =
    Object.keys(categoryCounts).length > 0
      ? categoryCounts
      : Object.fromEntries(
          registry.listCategoriesWithCounts().map((c) => [c.id, c.count]),
        )

  const sidebarContent = (
    <nav className="rabit-algo-sidebar-nav" aria-label="Algorithm Lab navigation">
      <div className="rabit-algo-nav-group">
        <span className="rabit-algo-nav-heading">Algorithm Lab</span>
        <Link
          href="/algorithms"
          className="rabit-algo-nav-link"
          data-active={pathname === "/algorithms" ? "true" : undefined}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem" }}>
            <Icon name="home" size={16} />
            Overview
          </span>
        </Link>
        <Link
          href="/algorithms/builder"
          className="rabit-algo-nav-link"
          data-active={pathname === "/algorithms/builder" ? "true" : undefined}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem" }}>
            <Icon name="analytics" size={16} />
            Algorithm Builder
          </span>
        </Link>
        {productionAlgorithms.map((algo) => (
          <Link
            key={algo.id}
            href={`/algorithms/${algo.category}/${algo.id}`}
            className="rabit-algo-nav-link"
            data-active={
              pathname === `/algorithms/${algo.category}/${algo.id}`
                ? "true"
                : undefined
            }
          >
            <span style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem" }}>
              <Icon
                name={
                  algo.category === "searching"
                    ? "search"
                    : algo.category === "arrays"
                      ? "grid"
                      : "sort"
                }
                size={16}
              />
              {algo.name}
            </span>
          </Link>
        ))}
        {showDevFixturesLink && (
          <Link
            href="/dev/algorithms"
            className="rabit-algo-nav-link"
            data-active={pathname === "/dev/algorithms" ? "true" : undefined}
          >
            <span style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem" }}>
              <Icon name="terminal" size={16} />
              Dev fixtures
            </span>
          </Link>
        )}
      </div>

      <div className="rabit-algo-nav-group">
        <span className="rabit-algo-nav-heading">Categories</span>
        {ALGORITHM_CATEGORY_IDS.map((categoryId) => {
          const meta = ALGORITHM_CATEGORIES[categoryId]
          const count = computedCounts[categoryId] ?? 0
          return (
            <Link
              key={categoryId}
              href={`/algorithms/${meta.slug}`}
              className="rabit-algo-nav-link"
              data-active={
                pathname === `/algorithms/${meta.slug}` ? "true" : undefined
              }
            >
              <span>{meta.label}</span>
              <span
                style={{
                  fontSize: "0.72rem",
                  opacity: 0.65,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {count}
              </span>
            </Link>
          )
        })}
      </div>
    </nav>
  )

  return (
    <ApplicationShell
      workspaceId="algorithms"
      contentVariant="wide"
      sidebarContent={sidebarContent}
      sidebarAriaLabel="Algorithm Lab navigation"
      workspaceTitle={title}
      workspaceBreadcrumb={breadcrumb}
      workspaceActions={actions}
      showWorkspaceHeader={Boolean(title || breadcrumb)}
      mobileBackHref="/algorithms"
    >
      {children}
    </ApplicationShell>
  )
}
