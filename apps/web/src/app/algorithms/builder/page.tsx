import {
  createDefaultAlgorithmRegistry,
  listImplementedRenderers,
} from "@rabit/algorithm-engine"
import type { Metadata } from "next"
import { EmptyState } from "@/components/feedback"
import { features } from "@/config/features"
import { AlgorithmBuilderWorkspace } from "@/features/algorithms/components/algorithm-builder-workspace"
import { AlgorithmShell } from "@/features/algorithms/components/algorithm-shell"

export const metadata: Metadata = {
  title: "Algorithm Builder — Rabit",
  description:
    "Universal Algorithm Builder and interactive visualization workspace.",
}

export default function AlgorithmBuilderPage() {
  const registry = createDefaultAlgorithmRegistry({ includeDevFixtures: false })
  const production = registry.listProduction()

  if (production.length > 0) {
    return <AlgorithmBuilderWorkspace algorithmId={production[0]!.id} />
  }

  const implementedRenderers = listImplementedRenderers()

  return (
    <AlgorithmShell
      title="Algorithm Builder"
      breadcrumb={[
        { label: "Algorithm Lab", href: "/algorithms" },
        { label: "Builder" },
      ]}
      showDevFixturesLink={features.designPlaygrounds}
    >
      <div className="rabit-algo-shell">
        <EmptyState
          title="Universal engine ready for Phase 20.1.01"
          description={`Zero production algorithms are registered yet. Active engine capabilities: ${implementedRenderers.map((r) => r.label).join(", ")} renderers, deterministic checkpoint playback, and isolated worker execution.`}
          action={
            features.designPlaygrounds
              ? { label: "Open Dev Fixture Builder", href: "/dev/algorithms" }
              : { label: "Browse Library", href: "/algorithms" }
          }
        />
      </div>
    </AlgorithmShell>
  )
}
