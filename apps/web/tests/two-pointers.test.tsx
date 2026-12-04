// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"

import {
  buildAlgorithmDocMappings,
  createDefaultAlgorithmRegistry,
  generateExecutionTrace,
  twoPointersAlgorithm,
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
import { cleanup, render, screen } from "@testing-library/react"
import { existsSync } from "node:fs"
import path from "node:path"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  AlgorithmEmbed,
  AlgorithmHero,
  CycleExplorer,
  ExecutionTraceTable,
  MergeExplorer,
  PairSumExplorer,
  PointerPatternExplorer,
  PredictionChallenge,
  TripletSumExplorer,
  TwoPointersCompactionExplorer,
  TwoPointersComparisonWorkspace,
  WaterExplorer,
} from "@/components/mdx/algorithms"
import { resolveValidatedAlgorithm } from "@/components/mdx/algorithms/helpers"
import {
  TwoPointersChallenge,
  TwoPointersComplexityExplorer,
  TwoPointersExplanation,
  TwoPointersStatusPanel,
  TwoPointersVisualization,
} from "@/features/algorithms/arrays/components/two-pointers-visualization"
import { buildCoreCommandItems } from "@/features/search/providers"
import { emptyLibrary } from "@/lib/theme/storage"

vi.mock("next/navigation", () => ({
  usePathname: () => "/docs/algorithms/arrays/two-pointers",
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

describe("Phase 20.3.09 — Two Pointers UI, Docs & Integrations", () => {
  it("exposes Two Pointers in docs with valid frontmatter and bidirectional mappings", () => {
    expect(existsSync(path.join(ARRAYS_DOCS_DIR, "two-pointers.mdx"))).toBe(true)
    const registry = createDefaultAlgorithmRegistry({ includeDevFixtures: false })
    const mappings = buildAlgorithmDocMappings(registry, "arrays")
    const entry = mappings.find((m) => m.algorithmId === "two-pointers")
    expect(entry).toMatchObject({
      algorithmId: "two-pointers",
      documentationPath: "/docs/algorithms/arrays/two-pointers",
    })

    const docsRoot = path.resolve(__dirname, "../content/docs")
    const manifest = buildDocsManifestFromDirectory(docsRoot, "https://rabit.dev")
    const article = manifest.articles.find(
      (a) => a.id === "cs.algorithms.arrays.two-pointers",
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

  it("registers progression roadmap node, edge, skill coverage, global search command, and MCP capabilities", async () => {
    const csRoadmap = curatedRoadmaps.find((r) => r.id === "cs-foundations")!
    expect(csRoadmap).toBeDefined()
    expect(validateRoadmapDag(csRoadmap).valid).toBe(true)
    expect(csRoadmap.nodes.some((n) => n.id === "csf-two-pointers")).toBe(true)
    expect(
      csRoadmap.edges.some(
        (e) => e.fromNodeId === "csf-difference-array" && e.toNodeId === "csf-two-pointers",
      ),
    ).toBe(true)
    const algoSkill = skillDefinitions.find((s) => s.key === "algorithms")
    expect(algoSkill?.articleKeys).toContain("cs.algorithms.arrays.two-pointers")

    const items = buildCoreCommandItems({
      pathname: "/algorithms/arrays/two-pointers",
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
    expect(items.some((i) => i.id === "cmd:nav:two-pointers")).toBe(true)
    expect(
      items.some((i) => i.href === "/docs/algorithms/arrays/two-pointers"),
    ).toBe(true)

    const capReg = new CapabilityRegistry()
    registerAlgorithmCapabilities(capReg)
    const tool = capReg.findTool("list_algorithms")!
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
    expect(listOut.algorithms.some((a) => a.id === "two-pointers")).toBe(true)
  })

  it("renders TwoPointersVisualization across Pair Sum, Container Water, and Floyd Cycle states", () => {
    const pairOut = generateExecutionTrace(twoPointersAlgorithm, {
      mode: "pair-sum",
      values: [1, 2, 4, 6, 9, 11, 14],
      target: 13,
    })
    expect(pairOut.ok).toBe(true)
    if (!pairOut.ok) return
    render(
      <>
        <TwoPointersVisualization state={pairOut.trace.finalState} />
        <TwoPointersStatusPanel state={pairOut.trace.finalState} />
      </>,
    )
    expect(screen.getByTestId("two-pointers-visualization")).toBeInTheDocument()
    expect(screen.getAllByText(/A\[1\] \+ A\[5\] = 13/i).length).toBeGreaterThan(0)

    cleanup()

    const cycleOut = generateExecutionTrace(twoPointersAlgorithm, {
      mode: "cycle-detection",
      nextIndices: [1, 2, 3, 4, 5, 2],
      cycleStartIndex: 0,
    })
    expect(cycleOut.ok).toBe(true)
    if (!cycleOut.ok) return
    render(<TwoPointersVisualization state={cycleOut.trace.finalState} />)
    expect(screen.getByLabelText("Successor pointer graph")).toBeInTheDocument()
    expect(screen.getByText(/Entry: 2/i)).toBeInTheDocument()
    expect(screen.getByText(/Length: 4/i)).toBeInTheDocument()
  })

  it("renders MDX interactive explorers, hero, embed, trace table, challenge, and workspace panels cleanly", () => {
    const resolved = resolveValidatedAlgorithm({
      algorithmId: "two-pointers",
      preset: "tp-pair-classic",
    })
    expect(resolved.id).toBe("two-pointers")

    render(
      <>
        <AlgorithmHero algorithmId="two-pointers" preset="tp-pair-classic" />
        <PointerPatternExplorer />
        <PairSumExplorer />
        <TripletSumExplorer />
        <TwoPointersCompactionExplorer />
        <MergeExplorer />
        <WaterExplorer />
        <CycleExplorer />
        <TwoPointersComparisonWorkspace />
        <ExecutionTraceTable algorithmId="two-pointers" preset="tp-pair-classic" />
        <PredictionChallenge
          algorithmId="two-pointers"
          sampleValues={[1, 2, 4, 6, 9, 11, 14]}
          sampleTarget={13}
        />
        <AlgorithmEmbed algorithmId="two-pointers" preset="tp-pair-classic" />
        <TwoPointersExplanation />
        <TwoPointersComplexityExplorer />
        <TwoPointersChallenge />
      </>,
    )

    expect(screen.getAllByText(/Two Pointers/i).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/Opposite-direction/i).length).toBeGreaterThan(0)
    expect(screen.getByText(/Container With Most Water/i)).toBeInTheDocument()
  })
})
