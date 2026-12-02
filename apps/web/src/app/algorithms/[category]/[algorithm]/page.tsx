import {
  createDefaultAlgorithmRegistry,
  type InputPresetId,
} from "@rabit/algorithm-engine"
import type { Metadata } from "next"
import { EmptyState } from "@/components/feedback"
import { features } from "@/config/features"
import { AlgorithmBuilderWorkspace } from "@/features/algorithms/components/algorithm-builder-workspace"
import { AlgorithmShell } from "@/features/algorithms/components/algorithm-shell"

export const metadata: Metadata = {
  title: "Algorithm Workspace — Rabit",
}

export default async function AlgorithmDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ category: string; algorithm: string }>
  searchParams: Promise<{ preset?: string; variant?: string }>
}) {
  const { category, algorithm } = await params
  const query = await searchParams
  const registry = createDefaultAlgorithmRegistry({ includeDevFixtures: false })
  const match = registry.getProduction(algorithm)

  if (match && match.category === category) {
    const validPreset =
      query.preset &&
      match.supportedPresets?.includes(query.preset as InputPresetId)
        ? (query.preset as InputPresetId)
        : undefined
    const validVariant =
      query.variant && match.variants?.some((v) => v.id === query.variant)
        ? query.variant
        : undefined

    return (
      <AlgorithmBuilderWorkspace
        algorithmId={match.id}
        initialPreset={validPreset}
        initialVariant={validVariant}
      />
    )
  }

  return (
    <AlgorithmShell
      title="Algorithm not yet published"
      breadcrumb={[
        { label: "Algorithm Lab", href: "/algorithms" },
        { label: category, href: `/algorithms?category=${category}` },
        { label: algorithm },
      ]}
      showDevFixturesLink={features.designPlaygrounds}
    >
      <EmptyState
        title={`"${algorithm}" is not yet available`}
        description="Production algorithms are shipped individually starting in Phase 20.1.01. Check back or explore the universal engine playground."
        action={
          features.designPlaygrounds
            ? { label: "Open Dev Fixture Builder", href: "/dev/algorithms" }
            : { label: "Back to Algorithm Library", href: "/algorithms" }
        }
      />
    </AlgorithmShell>
  )
}
