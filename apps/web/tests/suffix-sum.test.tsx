// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"

import {
  applyUniversalEvent,
  buildAlgorithmDocMappings,
  createDefaultAlgorithmRegistry,
  generateExecutionTrace,
  suffixSumAlgorithm,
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
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react"
import { existsSync } from "node:fs"
import path from "node:path"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  AlgorithmEmbed,
  AlgorithmHero,
  EquilibriumExplorer,
  ExecutionTraceTable,
  PartitionExplorer,
  PredictionChallenge,
  PrefixSuffixExplorer,
  ProductExceptSelfExplorer,
  SuffixComparisonWorkspace,
  SuffixConstructionExplorer,
} from "@/components/mdx/algorithms"
import {
  resolveValidatedAlgorithm,
  WALKTHROUGH_STAGES,
} from "@/components/mdx/algorithms/helpers"
import {
  SuffixSumChallenge,
  SuffixSumComplexityExplorer,
  SuffixSumExplanation,
  SuffixSumStatusPanel,
  SuffixSumVisualization,
} from "@/features/algorithms/arrays/components/suffix-sum-visualization"
import { buildCoreCommandItems } from "@/features/search/providers"
import { emptyLibrary } from "@/lib/theme/storage"

vi.mock("next/navigation", () => ({
  usePathname: () => "/docs/algorithms/arrays/suffix-sum",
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

describe("Phase 20.3.07 — Suffix Sum UI, Docs & Integrations", () => {
  it("exposes Suffix Sum in docs with valid frontmatter and bidirectional mappings", () => {
    expect(existsSync(path.join(ARRAYS_DOCS_DIR, "suffix-sum.mdx"))).toBe(true)
    const registry = createDefaultAlgorithmRegistry({ includeDevFixtures: false })
    const mappings = buildAlgorithmDocMappings(registry, "arrays")
    const entry = mappings.find((m) => m.algorithmId === "suffix-sum")
    expect(entry).toMatchObject({
      algorithmId: "suffix-sum",
      documentationPath: "/docs/algorithms/arrays/suffix-sum",
    })

    const docsRoot = path.resolve(__dirname, "../content/docs")
    const manifest = buildDocsManifestFromDirectory(docsRoot, "https://rabit.dev")
    const article = manifest.articles.find(
      (a) => a.id === "cs.algorithms.arrays.suffix-sum",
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

    expect(
      resolveValidatedAlgorithm({ algorithmId: "suffix-sum", preset: "suffix-classic" }).id,
    ).toBe("suffix-sum")
    expect(
      WALKTHROUGH_STAGES["suffix-sum"]?.["suffix-classic"]?.length,
    ).toBeGreaterThanOrEqual(3)
  })

  it("renders SuffixSumVisualization across range-query, equilibrium, partition, and product states", () => {
    const rq = generateExecutionTrace(suffixSumAlgorithm, {
      values: [3, 1, 4, 2, 5, 6, 2],
      capacity: 8,
      mode: "range-query",
      representation: "padded-inclusive",
      query: { id: "sq1", left: 2, right: 5 },
    })
    expect(rq.ok).toBe(true)
    if (!rq.ok) return
    let state = rq.trace.initialState
    for (const evt of rq.trace.events) {
      state = applyUniversalEvent(state, evt)
    }
    const { rerender } = render(<SuffixSumVisualization state={state} />)
    expect(screen.getAllByText(/Sum: 17/i).length).toBeGreaterThan(0)
    render(<SuffixSumStatusPanel state={state} />)

    const eq = generateExecutionTrace(suffixSumAlgorithm, {
      values: [1, 7, 3, 6, 5, 6],
      mode: "equilibrium-index",
      equilibriumStrategy: "optimized",
    })
    expect(eq.ok).toBe(true)
    if (eq.ok) {
      rerender(<SuffixSumVisualization state={eq.trace.finalState} />)
      expect(screen.getAllByText(/Equilibria: \[3\]/i).length).toBeGreaterThan(0)
    }

    const prod = generateExecutionTrace(suffixSumAlgorithm, {
      values: [1, 2, 0, 4],
      mode: "product-except-self",
      productStrategy: "optimized",
    })
    expect(prod.ok).toBe(true)
    if (prod.ok) {
      rerender(<SuffixSumVisualization state={prod.trace.finalState} />)
      expect(screen.getAllByText(/Product ready/i).length).toBeGreaterThan(0)
    }
  })

  it("renders all Suffix Sum interactive MDX explorers and learning components", () => {
    render(
      <div>
        <AlgorithmHero algorithmId="suffix-sum" preset="suffix-classic" />
        <AlgorithmEmbed algorithmId="suffix-sum" preset="suffix-basic" mode="compact" />
        <ExecutionTraceTable algorithmId="suffix-sum" preset="suffix-classic" maxRows={8} />
        <SuffixConstructionExplorer />
        <PrefixSuffixExplorer />
        <EquilibriumExplorer />
        <PartitionExplorer />
        <ProductExceptSelfExplorer />
        <SuffixComparisonWorkspace />
        <SuffixSumExplanation />
        <SuffixSumComplexityExplorer arrayLength={7} />
        <SuffixSumChallenge />
        <PredictionChallenge
          algorithmId="suffix-sum"
          variant="construction"
          sampleValues={[3, 1, 4, 2, 5]}
          targetMetric="suffixWrites"
        />
      </div>,
    )
    expect(screen.getAllByText(/Suffix Sum/i).length).toBeGreaterThan(0)
    expect(screen.getByTestId("suffix-construction-studio")).toBeInTheDocument()
    expect(screen.getByTestId("prefix-suffix-explorer")).toBeInTheDocument()
    expect(screen.getByTestId("equilibrium-explorer")).toBeInTheDocument()
    expect(screen.getByTestId("partition-explorer")).toBeInTheDocument()
    expect(screen.getByTestId("product-explorer")).toBeInTheDocument()

    const studio = screen.getByTestId("suffix-construction-studio")
    const nextStepBtn = within(studio).getByRole("button", { name: /Next step/i })
    fireEvent.click(nextStepBtn)
    expect(within(studio).getByText(/Step 2 \/ /i)).toBeInTheDocument()
  })

  it("wires Global Search, Progression DAG, and MCP capabilities for Suffix Sum", async () => {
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
    expect(items.some((item) => item.id === "cmd:nav:suffix-sum")).toBe(true)
    expect(items.some((item) => item.id === "cmd:doc:suffix-sum")).toBe(true)

    const algoSkill = skillDefinitions.find((s) => s.key === "algorithms")
    expect(algoSkill?.articleKeys).toContain("cs.algorithms.arrays.suffix-sum")
    const csRoadmap = curatedRoadmaps.find((r) => r.id === "cs-foundations")
    expect(csRoadmap).toBeDefined()
    expect(validateRoadmapDag(csRoadmap!).valid).toBe(true)
    expect(csRoadmap!.nodes.some((n) => n.id === "csf-suffix-sum")).toBe(true)

    const capRegistry = new CapabilityRegistry()
    registerAlgorithmCapabilities(capRegistry)
    const listTool = capRegistry.findTool("list_algorithms")!
    const listRes = (await listTool.handler(
      {},
      {
        requestId: "test-req-suffix",
        principal: {
          authenticated: true,
          userId: "user-1",
          scopes: ["learning:read"],
          verification: "none" as const,
        },
        request: {
          requestId: "test-req-suffix",
        },
      } as never,
    )) as {
      algorithms: { id: string }[]
    }
    expect(listRes.algorithms.some((a) => a.id === "suffix-sum")).toBe(true)
  })
})
