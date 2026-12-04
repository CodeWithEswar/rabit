// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"

import {
  applyUniversalEvent,
  arrayReversalAlgorithm,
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
  DoubleReversalDemo,
  ExecutionTraceTable,
  PredictionChallenge,
  ReversalMathExplorer,
  ReversalMistakesDemo,
  ReversalRecursionExplorer,
  ReversalStrategyComparison,
  ReversalSwapExplorer,
  SymmetricMappingExplorer,
} from "@/components/mdx/algorithms"
import {
  resolveValidatedAlgorithm,
  WALKTHROUGH_STAGES,
} from "@/components/mdx/algorithms/helpers"
import {
  ArrayReversalChallenge,
  ArrayReversalComplexityExplorer,
  ArrayReversalExplanation,
  ArrayReversalStatusPanel,
  ArrayReversalVisualization,
} from "@/features/algorithms/arrays/components/array-reversal-visualization"
import { buildCoreCommandItems } from "@/features/search/providers"
import { emptyLibrary } from "@/lib/theme/storage"

vi.mock("next/navigation", () => ({
  usePathname: () => "/docs/algorithms/arrays/array-reversal",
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

describe("Phase 20.3.04 — Array Reversal UI, Docs & Integrations", () => {
  it("exposes Array Reversal in docs with valid frontmatter and bidirectional mappings", () => {
    expect(existsSync(path.join(ARRAYS_DOCS_DIR, "array-reversal.mdx"))).toBe(
      true,
    )
    const registry = createDefaultAlgorithmRegistry({ includeDevFixtures: false })
    const mappings = buildAlgorithmDocMappings(registry, "arrays")
    const entry = mappings.find((m) => m.algorithmId === "array-reversal")
    expect(entry).toMatchObject({
      algorithmId: "array-reversal",
      documentationPath: "/docs/algorithms/arrays/array-reversal",
    })

    const docsRoot = path.resolve(__dirname, "../content/docs")
    const manifest = buildDocsManifestFromDirectory(docsRoot, "https://rabit.dev")
    const article = manifest.articles.find(
      (a) => a.id === "cs.algorithms.arrays.array-reversal",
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

  it("renders ArrayReversalVisualization across iterative, recursive, and out-of-place traces", () => {
    const iterTrace = generateExecutionTrace(arrayReversalAlgorithm, {
      values: [10, 20, 30, 40, 50, 60],
      capacity: 8,
      strategy: "iterative",
      rangeMode: { kind: "partial", start: 1, end: 4 },
    })
    expect(iterTrace.ok).toBe(true)
    if (!iterTrace.ok) return

    const { rerender } = render(
      <ArrayReversalVisualization state={iterTrace.trace.finalState} />,
    )
    expect(screen.getByTestId("array-reversal-visualization")).toBeInTheDocument()
    expect(screen.getByTestId("reversal-temp-register")).toBeInTheDocument()
    expect(screen.getByTestId("reversal-operation-inspector")).toBeInTheDocument()
    expect(screen.getByText(/Partial \[1\.\.4\]/)).toBeInTheDocument()

    const recTrace = generateExecutionTrace(arrayReversalAlgorithm, {
      values: [10, 20, 30, 40, 50],
      capacity: 6,
      strategy: "recursive",
      rangeMode: { kind: "full" },
    })
    expect(recTrace.ok).toBe(true)
    if (recTrace.ok) {
      rerender(
        <ArrayReversalVisualization state={recTrace.trace.events.reduce(applyUniversalEvent, recTrace.trace.initialState)} />,
      )
      expect(screen.getByTestId("reversal-call-stack-panel")).toBeInTheDocument()
    }

    const outTrace = generateExecutionTrace(arrayReversalAlgorithm, {
      values: [10, 20, 30, 40],
      capacity: 6,
      strategy: "out-of-place",
      rangeMode: { kind: "full" },
    })
    expect(outTrace.ok).toBe(true)
    if (outTrace.ok) {
      rerender(<ArrayReversalVisualization state={outTrace.trace.finalState} />)
      expect(screen.getByTestId("out-of-place-dual-buffers")).toBeInTheDocument()
    }

    rerender(<ArrayReversalStatusPanel state={iterTrace.trace.finalState} />)
    expect(screen.getByTestId("array-reversal-status")).toBeInTheDocument()
  })

  it("renders all 7 interactive MDX explorers, embeds, walkthroughs, and challenges", () => {
    const def = resolveValidatedAlgorithm({
      algorithmId: "array-reversal",
      preset: "reversal-even",
    })
    expect(def.id).toBe("array-reversal")
    expect(WALKTHROUGH_STAGES["array-reversal"]?.["even-reversal"]?.length).toBe(3)

    render(
      <div>
        <AlgorithmHero algorithmId="array-reversal" preset="reversal-even" />
        <AlgorithmEmbed algorithmId="array-reversal" preset="reversal-even" mode="guided" />
        <AlgorithmStepper algorithmId="array-reversal" preset="reversal-even" walkthroughId="even-reversal" />
        <ExecutionTraceTable algorithmId="array-reversal" preset="reversal-even" maxRows={8} />
        <ReversalSwapExplorer />
        <ReversalMathExplorer />
        <SymmetricMappingExplorer />
        <ReversalRecursionExplorer />
        <ReversalStrategyComparison />
        <DoubleReversalDemo />
        <ReversalMistakesDemo />
        <PredictionChallenge
          algorithmId="array-reversal"
          sampleValues={[10, 20, 30, 40, 50, 60, 70]}
          capacity={8}
          strategy="iterative"
          targetMetric="swaps"
        />
        <ArrayReversalExplanation />
        <ArrayReversalComplexityExplorer arrayLength={8} />
        <ArrayReversalChallenge />
      </div>,
    )

    expect(screen.getByTestId("reversal-swap-explorer")).toBeInTheDocument()
    expect(screen.getByTestId("reversal-math-explorer")).toBeInTheDocument()
    expect(screen.getByTestId("symmetric-mapping-explorer")).toBeInTheDocument()
    expect(screen.getByTestId("reversal-recursion-explorer")).toBeInTheDocument()
    expect(screen.getByTestId("reversal-strategy-comparison")).toBeInTheDocument()
    expect(screen.getByTestId("double-reversal-demo")).toBeInTheDocument()
    expect(screen.getByTestId("reversal-mistakes-demo")).toBeInTheDocument()
    expect(screen.getByTestId("array-reversal-complexity-explorer")).toBeInTheDocument()
    expect(screen.getByTestId("array-reversal-challenge")).toBeInTheDocument()

    // Check challenge answering works cleanly
    const answerBtn = screen.getByRole("button", {
      name: "4 swaps and 8 array writes",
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
    const navCmd = items.find((item) => item.id === "cmd:nav:array-reversal")
    expect(navCmd?.href).toBe("/algorithms/arrays/array-reversal")

    const algoSkill = skillDefinitions.find((s) => s.key === "algorithms")
    expect(algoSkill?.articleKeys).toContain("cs.algorithms.arrays.array-reversal")

    const csf = curatedRoadmaps.find((r) => r.id === "cs-foundations")!
    expect(csf.nodes.some((n) => n.id === "csf-array-reversal")).toBe(true)
    expect(validateRoadmapDag(csf).valid).toBe(true)

    const capReg = new CapabilityRegistry()
    registerAlgorithmCapabilities(capReg)
    expect(capReg.findTool("get_algorithm_execution_trace")).toBeDefined()
  })
})
