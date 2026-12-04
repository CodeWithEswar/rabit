// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"

import {
  applyUniversalEvent,
  arrayRotationAlgorithm,
  buildAlgorithmDocMappings,
  createDefaultAlgorithmRegistry,
  generateExecutionTrace,
} from "@rabit/algorithm-engine"
import { articleFrontmatterSchema } from "@rabit/content/knowledge"
import {
  buildDocsManifestFromDirectory,
  CapabilityRegistry,
  registerAlgorithmCapabilities,
} from "@rabit/mcp-core"
import {
  curatedRoadmaps,
  skillDefinitions,
  validateRoadmapDag,
} from "@rabit/progression"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { existsSync } from "node:fs"
import path from "node:path"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  AlgorithmEmbed,
  AlgorithmHero,
  AlgorithmStepper,
  ExecutionTraceTable,
  GcdCycleExplorer,
  InverseRotationDemo,
  PredictionChallenge,
  ReversalPhaseExplorer,
  RotationMappingExplorer,
  RotationMistakesDemo,
  RotationOperationExplorer,
  RotationStrategyComparison,
} from "@/components/mdx/algorithms"
import {
  resolveValidatedAlgorithm,
  WALKTHROUGH_STAGES,
} from "@/components/mdx/algorithms/helpers"
import {
  ArrayRotationChallenge,
  ArrayRotationComplexityExplorer,
  ArrayRotationExplanation,
  ArrayRotationStatusPanel,
  ArrayRotationVisualization,
} from "@/features/algorithms/arrays/components/array-rotation-visualization"
import { buildCoreCommandItems } from "@/features/search/providers"
import { emptyLibrary } from "@/lib/theme/storage"

vi.mock("next/navigation", () => ({
  usePathname: () => "/docs/algorithms/arrays/array-rotation",
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}))

if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
}

afterEach(() => {
  cleanup()
})

const ARRAYS_DOCS_DIR = path.resolve(
  __dirname,
  "../content/docs/algorithms/arrays",
)

describe("Phase 20.3.05 — Array Rotation UI, Docs & Integrations", () => {
  it("exposes Array Rotation in docs with valid frontmatter and bidirectional mappings", () => {
    expect(existsSync(path.join(ARRAYS_DOCS_DIR, "array-rotation.mdx"))).toBe(
      true,
    )
    const registry = createDefaultAlgorithmRegistry({ includeDevFixtures: false })
    const mappings = buildAlgorithmDocMappings(registry, "arrays")
    const entry = mappings.find((m) => m.algorithmId === "array-rotation")
    expect(entry).toMatchObject({
      algorithmId: "array-rotation",
      documentationPath: "/docs/algorithms/arrays/array-rotation",
    })

    const docsRoot = path.resolve(__dirname, "../content/docs")
    const manifest = buildDocsManifestFromDirectory(docsRoot, "https://rabit.dev")
    const article = manifest.articles.find(
      (a) => a.id === "cs.algorithms.arrays.array-rotation",
    )
    expect(article).toBeDefined()
    expect(
      articleFrontmatterSchema.safeParse({
        id: article!.id,
        title: article!.title,
        description: article!.description,
        subject: article!.subject,
        difficulty: article!.difficulty,
        status: "published",
        tags: article!.tags,
        prerequisites: article!.prerequisites,
        objectives: article!.objectives,
        related: article!.related,
        references: [],
      }).success,
    ).toBe(true)
  })

  it("renders ArrayRotationVisualization across circular, linear, split, juggling, and auxiliary-buffer modes", () => {
    const revTrace = generateExecutionTrace(arrayRotationAlgorithm, {
      values: [10, 20, 30, 40, 50, 60, 70, 80],
      capacity: 8,
      distance: 3,
      direction: "left",
      strategy: "reversal",
    })
    expect(revTrace.ok).toBe(true)
    if (!revTrace.ok) return

    const { rerender } = render(
      <ArrayRotationVisualization state={revTrace.trace.finalState} />,
    )
    expect(screen.getByTestId("array-rotation-visualization")).toBeInTheDocument()
    expect(screen.getByTestId("circular-array-view")).toBeInTheDocument()
    expect(screen.getByTestId("rotation-reversal-phases")).toBeInTheDocument()
    expect(screen.getByTestId("rotation-operation-inspector")).toBeInTheDocument()

    // Switch to GCD Juggling strategy
    const juggTrace = generateExecutionTrace(arrayRotationAlgorithm, {
      values: [10, 20, 30, 40, 50, 60, 70, 80],
      capacity: 8,
      distance: 2,
      direction: "left",
      strategy: "juggling",
    })
    expect(juggTrace.ok).toBe(true)
    if (juggTrace.ok) {
      rerender(
        <ArrayRotationVisualization
          state={juggTrace.trace.events.reduce(
            applyUniversalEvent,
            juggTrace.trace.initialState,
          )}
        />,
      )
      expect(screen.getByTestId("rotation-gcd-inspector")).toBeInTheDocument()
    }

    // Switch to Auxiliary Buffer and Linear / Split mode
    const auxTrace = generateExecutionTrace(arrayRotationAlgorithm, {
      values: [10, 20, 30, 40, 50, 60],
      capacity: 8,
      distance: -2,
      direction: "left",
      strategy: "auxiliary-buffer",
    })
    expect(auxTrace.ok).toBe(true)
    if (auxTrace.ok) {
      rerender(
        <ArrayRotationVisualization
          state={auxTrace.trace.finalState}
          rendererMode="memory"
        />,
      )
      expect(screen.getByText(/Output buffer B/i)).toBeInTheDocument()
    }

    rerender(<ArrayRotationStatusPanel state={revTrace.trace.finalState} />)
    expect(screen.getByTestId("array-rotation-status")).toBeInTheDocument()
  })

  it("renders all 7 interactive MDX explorers, embeds, walkthroughs, and challenges", () => {
    const def = resolveValidatedAlgorithm({
      algorithmId: "array-rotation",
      preset: "rotation-left-3",
    })
    expect(def.id).toBe("array-rotation")
    expect(WALKTHROUGH_STAGES["array-rotation"]?.["rotation-left-3"]?.length).toBe(3)

    render(
      <div>
        <AlgorithmHero algorithmId="array-rotation" preset="rotation-left-3" />
        <AlgorithmEmbed algorithmId="array-rotation" preset="rotation-left-3" mode="guided" />
        <AlgorithmStepper algorithmId="array-rotation" preset="rotation-left-3" walkthroughId="rotation-left-3" />
        <ExecutionTraceTable algorithmId="array-rotation" preset="rotation-left-3" maxRows={8} />
        <RotationMappingExplorer />
        <ReversalPhaseExplorer />
        <GcdCycleExplorer />
        <RotationOperationExplorer />
        <RotationStrategyComparison />
        <InverseRotationDemo />
        <RotationMistakesDemo />
        <PredictionChallenge
          algorithmId="array-rotation"
          sampleValues={[10, 20, 30, 40, 50, 60, 70, 80]}
          capacity={8}
          distance={3}
          rotationDirection="left"
          strategy="reversal"
          targetMetric="swaps"
        />
        <ArrayRotationExplanation />
        <ArrayRotationComplexityExplorer arrayLength={8} />
        <ArrayRotationChallenge />
      </div>,
    )

    expect(screen.getByTestId("rotation-mapping-explorer")).toBeInTheDocument()
    expect(screen.getByTestId("reversal-phase-explorer")).toBeInTheDocument()
    expect(screen.getByTestId("gcd-cycle-explorer")).toBeInTheDocument()
    expect(screen.getByTestId("rotation-operation-explorer")).toBeInTheDocument()
    expect(screen.getByTestId("rotation-strategy-comparison")).toBeInTheDocument()
    expect(screen.getByTestId("inverse-rotation-demo")).toBeInTheDocument()
    expect(screen.getByTestId("rotation-mistakes-demo")).toBeInTheDocument()
    expect(screen.getByTestId("array-rotation-complexity-explorer")).toBeInTheDocument()
    expect(screen.getByTestId("array-rotation-challenge")).toBeInTheDocument()

    // Check challenge answering works cleanly
    const answerBtn = screen.getByRole("button", {
      name: "k = 3, result [4, 5, 1, 2, 3]",
    })
    fireEvent.click(answerBtn)
    expect(screen.getByText(/Score: 1 \/ 3/)).toBeInTheDocument()
  })

  it("connects search commands, progression DAG/skills, and MCP capability registry", () => {
    const items = buildCoreCommandItems({
      pathname: "/docs/algorithms/arrays",
      authenticated: true,
      activeThemeId: "rabit-dark",
      hasThemeDraft: false,
      hasPreviewPane: false,
      isDesktop: true,
      library: emptyLibrary,
      setPreference: vi.fn(),
      applyTheme: vi.fn(),
      requestConfirmation: vi.fn(),
      onOpenNestedView: vi.fn(),
      onTogglePreviewPane: vi.fn(),
      onCopyUrl: vi.fn(),
      onNavigate: vi.fn(),
      onNotify: vi.fn(),
      onStorageChange: vi.fn(),
      contextualItems: [],
    })
    const navCmd = items.find((item) => item.id === "cmd:nav:array-rotation")
    expect(navCmd?.href).toBe("/algorithms/arrays/array-rotation")

    const algoSkill = skillDefinitions.find((s) => s.key === "algorithms")
    expect(algoSkill?.articleKeys).toContain("cs.algorithms.arrays.array-rotation")

    const csf = curatedRoadmaps.find((r) => r.id === "cs-foundations")!
    expect(csf.nodes.some((n) => n.id === "csf-array-rotation")).toBe(true)
    expect(validateRoadmapDag(csf).valid).toBe(true)

    const capReg = new CapabilityRegistry()
    registerAlgorithmCapabilities(capReg)
    expect(capReg.findTool("get_algorithm_execution_trace")).toBeDefined()
  })
})
