// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"

import {
  applyUniversalEvent,
  buildAlgorithmDocMappings,
  createDefaultAlgorithmRegistry,
  differenceArrayAlgorithm,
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
  BatchUpdateExplorer,
  BoundaryUpdateExplorer,
  DifferenceComparisonWorkspace,
  DifferenceConstructionExplorer,
  ExecutionTraceTable,
  IntervalCoverageExplorer,
  PredictionChallenge,
  RectangleUpdateExplorer,
} from "@/components/mdx/algorithms"
import {
  resolveValidatedAlgorithm,
  WALKTHROUGH_STAGES,
} from "@/components/mdx/algorithms/helpers"
import {
  DifferenceArrayChallenge,
  DifferenceArrayComplexityExplorer,
  DifferenceArrayExplanation,
  DifferenceArrayStatusPanel,
  DifferenceArrayVisualization,
} from "@/features/algorithms/arrays/components/difference-array-visualization"
import { buildCoreCommandItems } from "@/features/search/providers"
import { emptyLibrary } from "@/lib/theme/storage"

vi.mock("next/navigation", () => ({
  usePathname: () => "/docs/algorithms/arrays/difference-array",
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

describe("Phase 20.3.08 — Difference Array UI, Docs & Integrations", () => {
  it("exposes Difference Array in docs with valid frontmatter and bidirectional mappings", () => {
    expect(existsSync(path.join(ARRAYS_DOCS_DIR, "difference-array.mdx"))).toBe(
      true,
    )
    const registry = createDefaultAlgorithmRegistry({ includeDevFixtures: false })
    const mappings = buildAlgorithmDocMappings(registry, "arrays")
    const entry = mappings.find((m) => m.algorithmId === "difference-array")
    expect(entry).toMatchObject({
      algorithmId: "difference-array",
      documentationPath: "/docs/algorithms/arrays/difference-array",
    })

    const docsRoot = path.resolve(__dirname, "../content/docs")
    const manifest = buildDocsManifestFromDirectory(docsRoot, "https://rabit.dev")
    const article = manifest.articles.find(
      (a) => a.id === "cs.algorithms.arrays.difference-array",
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

  it("renders Difference Array visualization, 2D MatrixMemoryView, status panel, explanation, and challenge", () => {
    const out1D = generateExecutionTrace(differenceArrayAlgorithm, {
      mode: "single-update",
      representation: "padded",
      endpointConvention: "inclusive",
      values: [2, 4, 6, 8, 10, 12],
      updates: [{ id: "u1", left: 1, right: 3, delta: 5 }],
      deferredReconstruction: true,
      reconstructAtEnd: false,
      rejectInvalidNonMutating: false,
      verifySentinelAfterReconstruction: false,
      undoLastApplied: false,
      redoLastUndone: false,
    })
    expect(out1D.ok).toBe(true)
    if (!out1D.ok) return

    let state1D = out1D.trace.initialState
    for (const ev of out1D.trace.events) {
      state1D = applyUniversalEvent(state1D, ev)
    }

    const { rerender } = render(
      <>
        <DifferenceArrayVisualization state={state1D} />
        <DifferenceArrayStatusPanel state={state1D} />
        <DifferenceArrayExplanation state={state1D} />
        <DifferenceArrayComplexityExplorer />
        <DifferenceArrayChallenge />
      </>,
    )

    expect(screen.getByTestId("difference-array-visualization")).toBeInTheDocument()
    expect(screen.getByTestId("boundary-update-inspector")).toBeInTheDocument()
    expect(screen.getByTestId("difference-status-panel")).toHaveTextContent(
      /Boundary writes: 2/,
    )
    expect(
      screen.getByText(/Stale output — reconstruction deferred/i),
    ).toBeInTheDocument()

    // 2D Matrix render check
    const out2D = generateExecutionTrace(differenceArrayAlgorithm, {
      mode: "matrix-update",
      representation: "padded",
      endpointConvention: "inclusive",
      values: [1, 2, 3, 4, 5, 6, 7, 8, 9],
      matrix: [
        [1, 2, 3],
        [4, 5, 6],
        [7, 8, 9],
      ],
      rectangles: [{ id: "r1", r1: 0, c1: 1, r2: 1, c2: 2, delta: 5 }],
      deferredReconstruction: true,
      reconstructAtEnd: true,
      rejectInvalidNonMutating: false,
      verifySentinelAfterReconstruction: false,
      undoLastApplied: false,
      redoLastUndone: false,
    })
    expect(out2D.ok).toBe(true)
    if (!out2D.ok) return
    rerender(<DifferenceArrayVisualization state={out2D.trace.finalState} />)
    expect(screen.getByTestId("matrix-memory-view")).toBeInTheDocument()
    expect(screen.getByText(/Rows & cols sum to 0/i)).toBeInTheDocument()
  })

  it("renders all Difference Array MDX explorers, embeds, search entries, roadmap DAG, and MCP tools", async () => {
    const def = resolveValidatedAlgorithm({
      algorithmId: "difference-array",
      preset: "diff-basic",
    })
    expect(def.id).toBe("difference-array")
    expect(WALKTHROUGH_STAGES["difference-array"]?.["diff-basic"]).toBeDefined()

    render(
      <>
        <AlgorithmHero algorithmId="difference-array" preset="diff-basic" />
        <AlgorithmEmbed algorithmId="difference-array" preset="diff-basic" />
        <DifferenceConstructionExplorer />
        <BoundaryUpdateExplorer />
        <BatchUpdateExplorer />
        <IntervalCoverageExplorer />
        <RectangleUpdateExplorer />
        <DifferenceComparisonWorkspace />
        <ExecutionTraceTable
          algorithmId="difference-array"
          preset="diff-basic"
          maxRows={6}
        />
        <PredictionChallenge
          algorithmId="difference-array"
          variant="single-update"
          sampleValues={[2, 4, 6, 8, 10, 12]}
          sampleTarget={5}
          insertionIndex={1}
          deletionIndex={3}
          targetMetric="boundaryWrites"
        />
      </>,
    )

    expect(
      screen.getByTestId("mdx-diff-construction-explorer"),
    ).toBeInTheDocument()
    expect(screen.getByTestId("mdx-boundary-update-explorer")).toBeInTheDocument()
    expect(screen.getByTestId("mdx-batch-update-explorer")).toBeInTheDocument()
    expect(
      screen.getByTestId("mdx-interval-coverage-explorer"),
    ).toBeInTheDocument()
    expect(screen.getByTestId("mdx-rectangle-update-explorer")).toBeInTheDocument()
    expect(
      screen.getByTestId("mdx-difference-comparison-workspace"),
    ).toBeInTheDocument()

    // Interactive apply check on BoundaryUpdateExplorer
    fireEvent.click(
      screen.getByRole("button", { name: /Apply boundary update/i }),
    )
    expect(
      screen.getByText(/Stale output — reconstruction deferred/i),
    ).toBeInTheDocument()

    // Search, Progression DAG, and MCP verification
    const cmds = buildCoreCommandItems({
      pathname: "/algorithms/arrays/difference-array",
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
    expect(cmds.some((c) => c.id === "cmd:nav:difference-array")).toBe(true)

    const algoSkill = skillDefinitions.find((s) => s.key === "algorithms")
    expect(algoSkill?.articleKeys).toContain(
      "cs.algorithms.arrays.difference-array",
    )

    const csRoadmap = curatedRoadmaps.find((r) => r.id === "cs-foundations")!
    expect(validateRoadmapDag(csRoadmap).valid).toBe(true)
    expect(
      csRoadmap.nodes.some((n) => n.id === "csf-difference-array"),
    ).toBe(true)

    const mcpRegistry = new CapabilityRegistry()
    registerAlgorithmCapabilities(mcpRegistry)
    const tool = mcpRegistry.findTool("list_algorithms")!
    const principal = {
      authenticated: true,
      userId: "u1",
      scopes: ["learning:read"],
      verification: "none" as const,
    }
    const listOut = (await tool.handler(
      {},
      {
        principal,
        request: {
          requestId: "r1",
          transport: "stdio",
          principal,
          signal: new AbortController().signal,
          startedAt: 0,
        },
      } as never,
    )) as { algorithms: { id: string }[] }
    expect(listOut.algorithms.some((a) => a.id === "difference-array")).toBe(
      true,
    )
  })
})
