import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { features } from "@/config/features"
import { AlgorithmBuilderWorkspace } from "@/features/algorithms/components/algorithm-builder-workspace"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Algorithm Engine Dev Fixture — Rabit",
  robots: { index: false, follow: false },
}

export default async function DevAlgorithmsPage({
  searchParams,
}: {
  searchParams: Promise<{ fixture?: string }>
}) {
  if (!features.designPlaygrounds) {
    notFound()
  }

  const fixtureParam = (await searchParams).fixture
  const fixtureId =
    fixtureParam === "large"
      ? "fixture-large-trace-probe"
      : "fixture-array-engine-probe"

  return (
    <div>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.5rem",
          padding: "0.45rem 1rem",
          borderBottom: "1px solid var(--border)",
          background: "var(--surface-recessed, #101012)",
          fontSize: "0.78rem",
        }}
      >
        <span>
          <strong>DEV FIXTURE LAB</strong> — Phase 20.0 verification harness
        </span>
        <div style={{ display: "inline-flex", gap: "0.75rem" }}>
          <Link
            href="/dev/algorithms"
            style={{
              fontWeight: fixtureParam !== "large" ? 700 : 400,
              textDecoration: fixtureParam !== "large" ? "underline" : "none",
            }}
          >
            Standard probe ([42, 78, 26, 65, 35])
          </Link>
          <Link
            href="/dev/algorithms?fixture=large"
            style={{
              fontWeight: fixtureParam === "large" ? 700 : 400,
              textDecoration: fixtureParam === "large" ? "underline" : "none",
            }}
          >
            Large stress trace (500+ steps)
          </Link>
        </div>
      </div>

      <AlgorithmBuilderWorkspace
        algorithmId={fixtureId}
        allowFixtures
        initialSeed={1337}
      />
    </div>
  )
}
