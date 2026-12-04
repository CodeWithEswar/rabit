// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"

import {
  applyUniversalEvent,
  buildAlgorithmDocMappings,
  createDefaultAlgorithmRegistry,
  generateExecutionTrace,
  prefixSumAlgorithm,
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
  ExecutionTraceTable,
  MatrixInclusionExclusionExplorer,
  PredictionChallenge,
  PrefixAlgorithmComparison,
  PrefixConstructionExplorer,
  PreprocessingCostExplorer,
  RangeQueryExplorer,
  SubarraySumExplorer,
} from "@/components/mdx/algorithms"
import {
  resolveValidatedAlgorithm,
  WALKTHROUGH_STAGES,
} from "@/components/mdx/algorithms/helpers"
import {
  PrefixSumChallenge,
  PrefixSumComplexityExplorer,
  PrefixSumExplanation,
  PrefixSumStatusPanel,
  PrefixSumVisualization,
} from "@/features/algorithms/arrays/components/prefix-sum-visualization"
import { buildCoreCommandItems } from "@/features/search/providers"
import { emptyLibrary } from "@/lib/theme/storage"

vi.mock("next/navigation", () => ({
  usePathname: () => "/docs/algorithms/arrays/prefix-sum",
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

describe("Phase 20.3.06 — Prefix Sum UI, Docs & Integrations", () => {
  it("exposes Prefix Sum in docs with valid frontmatter and bidirectional mappings", () => {
    expect(existsSync(path.join(ARRAYS_DOCS_DIR, "prefix-sum.mdx"))).toBe(true)
    const registry = createDefaultAlgorithmRegistry({ includeDevFixtures: false })
    const mappings = buildAlgorithmDocMappings(registry, "arrays")
    const entry = mappings.find((m) => m.algorithmId === "prefix-sum")
    expect(entry).toMatchObject({
      algorithmId: "prefix-sum",
      documentationPath: "/docs/algorithms/arrays/prefix-sum",
    })

    const docsRoot = path.resolve(__dirname, "../content/docs")
    const manifest = buildDocsManifestFromDirectory(docsRoot, "https://rabit.dev")
    const article = manifest.articles.find(
      (a) => a.id === "cs.algorithms.arrays.prefix-sum",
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
      resolveValidatedAlgorithm({ algorithmId: "prefix-sum", preset: "prefix-basic" }).id,
    ).toBe("prefix-sum")
    expect(WALKTHROUGH_STAGES["prefix-sum"]?.["prefix-basic"]?.length).toBeGreaterThanOrEqual(3)
  })

  it("renders PrefixSumVisualization across range-query, subarray-sum, and matrix-prefix states", () => {
    const out = generateExecutionTrace(
      prefixSumAlgorithm,
      {
        values: [3, 1, 4, 2, 5, 6, 2],
        capacity: 8,
        mode: "range-query",
        representation: "exclusive",
        query: { id: "q1", left: 2, right: 5 },
      },
      { variant: "range-query" },
    )
    expect(out.ok).toBe(true)
    if (!out.ok) return

    let state = out.trace.initialState
    for (const evt of out.trace.events) {
      state = applyUniversalEvent(state, evt)
    }
    const { rerender } = render(<PrefixSumVisualization state={state} />)
    expect(screen.getAllByText(/Sum: 17/i).length).toBeGreaterThan(0)
    render(<PrefixSumStatusPanel state={state} />)
    expect(screen.getAllByText(/range-query/i).length).toBeGreaterThan(0)

    const matrixOut = generateExecutionTrace(
      prefixSumAlgorithm,
      {
        values: [],
        capacity: 0,
        mode: "matrix-prefix",
        matrix: [
          [1, 2, 3],
          [4, 5, 6],
          [7, 8, 9],
        ],
        rectangle: { id: "rect-1", top: 1, left: 1, bottom: 2, right: 2 },
      },
      { variant: "matrix-prefix" },
    )
    expect(matrixOut.ok).toBe(true)
    if (matrixOut.ok) {
      rerender(<PrefixSumVisualization state={matrixOut.trace.finalState} />)
      expect(screen.getAllByText(/28/).length).toBeGreaterThan(0)
    }
  })

  it("renders all Prefix Sum interactive MDX explorers and learning components", () => {
    render(
      <div>
        <AlgorithmHero algorithmId="prefix-sum" preset="prefix-basic" />
        <AlgorithmEmbed algorithmId="prefix-sum" preset="prefix-basic" mode="compact" />
        <ExecutionTraceTable algorithmId="prefix-sum" preset="prefix-basic" maxRows={8} />
        <PrefixConstructionExplorer />
        <RangeQueryExplorer />
        <PreprocessingCostExplorer />
        <SubarraySumExplorer />
        <MatrixInclusionExclusionExplorer />
        <PrefixAlgorithmComparison />
        <PrefixSumExplanation />
        <PrefixSumComplexityExplorer arrayLength={7} />
        <PrefixSumChallenge />
        <PredictionChallenge
          algorithmId="prefix-sum"
          variant="range-query"
          sampleValues={[3, 1, 4, 2, 5, 6, 2]}
          targetMetric="prefixWrites"
        />
      </div>,
    )
    expect(screen.getAllByText(/Prefix Sum/i).length).toBeGreaterThan(0)
    expect(screen.getByText(/Interactive Prefix Construction Studio/i)).toBeInTheDocument()
    expect(screen.getByText(/Range Query Cancellation Explorer/i)).toBeInTheDocument()
    expect(screen.getByText(/2D Prefix Matrix/i)).toBeInTheDocument()

    const studio = screen.getByTestId("prefix-construction-studio")
    const nextStepBtn = within(studio).getByRole("button", { name: /Next step/i })
    fireEvent.click(nextStepBtn)
    expect(within(studio).getByText(/Step 2 \/ /i)).toBeInTheDocument()
  })

  it("wires Global Search, Progression DAG, and MCP capabilities for Prefix Sum", async () => {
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
    expect(items.some((item) => item.id === "cmd:nav:prefix-sum")).toBe(true)
    expect(items.some((item) => item.id === "cmd:doc:prefix-sum")).toBe(true)

    const algoSkill = skillDefinitions.find((s) => s.key === "algorithms")
    expect(algoSkill?.articleKeys).toContain("cs.algorithms.arrays.prefix-sum")
    const csRoadmap = curatedRoadmaps.find((r) => r.id === "cs-foundations")
    expect(csRoadmap).toBeDefined()
    expect(validateRoadmapDag(csRoadmap!).valid).toBe(true)
    expect(csRoadmap!.nodes.some((n) => n.id === "csf-prefix-sum")).toBe(true)

    const capRegistry = new CapabilityRegistry()
    registerAlgorithmCapabilities(capRegistry)
    const listTool = capRegistry.findTool("list_algorithms")!
    const listRes = (await listTool.handler(
      {},
      {
        requestId: "test-req-prefix",
        principal: {
          authenticated: true,
          userId: "user-1",
          scopes: ["learning:read"],
          verification: "none" as const,
        },
        request: {
          requestId: "test-req-prefix",
        },
      } as never,
    )) as {
      algorithms: { id: string }[]
    }
    expect(listRes.algorithms.some((a) => a.id === "prefix-sum")).toBe(true)
  })
})
