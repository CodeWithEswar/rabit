// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"

import {
  buildAlgorithmDocMappings,
  createDefaultAlgorithmRegistry,
  generateExecutionTrace,
  slidingWindowAlgorithm,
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
  ExecutionTraceTable,
  PredictionChallenge,
  SwComparisonWorkspace,
  SwComplexityExplorer,
  SwDequeExplorer,
  SwFrequencyExplorer,
  SwMinWindowExplorer,
  SwRollingSumExplorer,
  SwVariableWindowExplorer,
} from "@/components/mdx/algorithms"
import { resolveValidatedAlgorithm } from "@/components/mdx/algorithms/helpers"
import {
  SlidingWindowChallenge,
  SlidingWindowComplexityExplorer,
  SlidingWindowExplanation,
  SlidingWindowStatusPanel,
  SlidingWindowVisualization,
} from "@/features/algorithms/arrays/components/sliding-window-visualization"
import { buildCoreCommandItems } from "@/features/search/providers"
import { emptyLibrary } from "@/lib/theme/storage"

vi.mock("next/navigation", () => ({
  usePathname: () => "/docs/algorithms/arrays/sliding-window",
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

describe("Phase 20.3.10 — Sliding Window UI, Docs & Integrations", () => {
  it("exposes Sliding Window in docs with valid frontmatter and bidirectional mappings", () => {
    expect(existsSync(path.join(ARRAYS_DOCS_DIR, "sliding-window.mdx"))).toBe(true)
    const registry = createDefaultAlgorithmRegistry({ includeDevFixtures: false })
    const mappings = buildAlgorithmDocMappings(registry, "arrays")
    const entry = mappings.find((m) => m.algorithmId === "sliding-window")
    expect(entry).toMatchObject({
      algorithmId: "sliding-window",
      documentationPath: "/docs/algorithms/arrays/sliding-window",
    })

    const docsRoot = path.resolve(__dirname, "../content/docs")
    const manifest = buildDocsManifestFromDirectory(docsRoot, "https://rabit.dev")
    const article = manifest.articles.find(
      (a) => a.id === "cs.algorithms.arrays.sliding-window",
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
    expect(csRoadmap.nodes.some((n) => n.id === "csf-sliding-window")).toBe(true)
    expect(
      csRoadmap.edges.some(
        (e) =>
          e.fromNodeId === "csf-two-pointers" && e.toNodeId === "csf-sliding-window",
      ),
    ).toBe(true)
    const algoSkill = skillDefinitions.find((s) => s.key === "algorithms")
    expect(algoSkill?.articleKeys).toContain("cs.algorithms.arrays.sliding-window")

    const items = buildCoreCommandItems({
      pathname: "/algorithms/arrays/sliding-window",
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
    expect(items.some((i) => i.id === "cmd:nav:sliding-window")).toBe(true)
    expect(
      items.some((i) => i.href === "/docs/algorithms/arrays/sliding-window"),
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
    expect(listOut.algorithms.some((a) => a.id === "sliding-window")).toBe(true)
  })

  it("renders SlidingWindowVisualization across fixed sum, min-window substring, and monotonic deque", () => {
    const fixedOut = generateExecutionTrace(slidingWindowAlgorithm, {
      mode: "maximum-fixed-sum",
      values: [2, 1, 5, 1, 3, 2],
      windowSize: 3,
    })
    expect(fixedOut.ok).toBe(true)
    if (!fixedOut.ok) return
    render(
      <>
        <SlidingWindowVisualization state={fixedOut.trace.finalState} />
        <SlidingWindowStatusPanel state={fixedOut.trace.finalState} />
      </>,
    )
    expect(screen.getByTestId("sliding-window-visualization")).toBeInTheDocument()
    expect(screen.getAllByText(/\[2, 5\)/).length).toBeGreaterThan(0)

    cleanup()

    const dequeOut = generateExecutionTrace(slidingWindowAlgorithm, {
      mode: "sliding-maximum",
      values: [1, 3, -1, -3, 5, 3, 6, 7],
      windowSize: 3,
    })
    expect(dequeOut.ok).toBe(true)
    if (!dequeOut.ok) return
    render(<SlidingWindowVisualization state={dequeOut.trace.finalState} />)
    expect(screen.getByLabelText("Bounded circular deque")).toBeInTheDocument()
    expect(screen.getAllByText("[3, 3, 5, 5, 6, 7]").length).toBeGreaterThan(0)

    cleanup()

    const minWinOut = generateExecutionTrace(slidingWindowAlgorithm, {
      mode: "minimum-window-substring",
      textInput: "ADOBECODEBANC",
      patternInput: "ABC",
    })
    expect(minWinOut.ok).toBe(true)
    if (!minWinOut.ok) return
    render(<SlidingWindowVisualization state={minWinOut.trace.finalState} />)
    expect(screen.getAllByText(/BANC/i).length).toBeGreaterThan(0)
  })

  it("renders MDX interactive explorers, hero, embed, trace table, challenge, and workspace panels cleanly", () => {
    const resolved = resolveValidatedAlgorithm({
      algorithmId: "sliding-window",
      preset: "sw-fixed-classic",
    })
    expect(resolved.id).toBe("sliding-window")

    render(
      <>
        <AlgorithmHero algorithmId="sliding-window" preset="sw-fixed-classic" />
        <SwRollingSumExplorer />
        <SwVariableWindowExplorer />
        <SwFrequencyExplorer />
        <SwMinWindowExplorer />
        <SwDequeExplorer />
        <SwComplexityExplorer />
        <SwComparisonWorkspace />
        <ExecutionTraceTable algorithmId="sliding-window" preset="sw-fixed-classic" />
        <PredictionChallenge
          algorithmId="sliding-window"
          sampleValues={[2, 1, 5, 1, 3, 2]}
          sampleTarget={9}
        />
        <AlgorithmEmbed algorithmId="sliding-window" preset="sw-fixed-classic" />
        <SlidingWindowExplanation />
        <SlidingWindowComplexityExplorer />
        <SlidingWindowChallenge />
      </>,
    )

    expect(screen.getAllByText(/Sliding Window/i).length).toBeGreaterThan(0)
    expect(screen.getByText(/Measured Amortized Operations/i)).toBeInTheDocument()
  })
})
