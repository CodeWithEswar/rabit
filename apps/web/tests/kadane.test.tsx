// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"

import {
  buildAlgorithmDocMappings,
  createDefaultAlgorithmRegistry,
  generateExecutionTrace,
  kadaneAlgorithm,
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
  KadaneCircularExplorer,
  KadaneComparisonWorkspace,
  KadaneComplexityExplorer as KadaneMdxComplexityExplorer,
  KadaneDpTableExplorer,
  KadaneMemoryExplorer,
  KadaneRecurrenceExplorer,
  PredictionChallenge,
} from "@/components/mdx/algorithms"
import { resolveValidatedAlgorithm } from "@/components/mdx/algorithms/helpers"
import {
  KadaneChallenge,
  KadaneComplexityExplorer,
  KadaneExplanation,
  KadaneStatusPanel,
  KadaneVisualization,
} from "@/features/algorithms/arrays/components/kadane-visualization"
import { buildCoreCommandItems } from "@/features/search/providers"
import { emptyLibrary } from "@/lib/theme/storage"

vi.mock("next/navigation", () => ({
  usePathname: () => "/docs/algorithms/arrays/kadane",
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

describe("Phase 20.3.11 — Kadane's Algorithm UI, Docs & Integrations", () => {
  it("exposes Kadane's Algorithm in docs with valid frontmatter and bidirectional mappings", () => {
    expect(existsSync(path.join(ARRAYS_DOCS_DIR, "kadane.mdx"))).toBe(true)
    const registry = createDefaultAlgorithmRegistry({ includeDevFixtures: false })
    const mappings = buildAlgorithmDocMappings(registry, "arrays")
    const entry = mappings.find((m) => m.algorithmId === "kadane")
    expect(entry).toMatchObject({
      algorithmId: "kadane",
      documentationPath: "/docs/algorithms/arrays/kadane",
    })

    const docsRoot = path.resolve(__dirname, "../content/docs")
    const manifest = buildDocsManifestFromDirectory(docsRoot, "https://rabit.dev")
    const article = manifest.articles.find(
      (a) => a.id === "cs.algorithms.arrays.kadane",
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

  it("registers progression node, edge, skill coverage, global search command, and MCP capability", async () => {
    const csRoadmap = curatedRoadmaps.find((r) => r.id === "cs-foundations")!
    expect(csRoadmap).toBeDefined()
    expect(validateRoadmapDag(csRoadmap).valid).toBe(true)
    expect(csRoadmap.nodes.some((n) => n.id === "csf-kadane")).toBe(true)
    expect(
      csRoadmap.edges.some(
        (e) => e.fromNodeId === "csf-sliding-window" && e.toNodeId === "csf-kadane",
      ),
    ).toBe(true)
    const algoSkill = skillDefinitions.find((s) => s.key === "algorithms")
    expect(algoSkill?.articleKeys).toContain("cs.algorithms.arrays.kadane")

    const items = buildCoreCommandItems({
      pathname: "/algorithms/arrays/kadane",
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
    expect(items.some((i) => i.id === "cmd:nav:kadane")).toBe(true)
    expect(
      items.some((i) => i.href === "/docs/algorithms/arrays/kadane"),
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
    expect(listOut.algorithms.some((a) => a.id === "kadane")).toBe(true)
  })

  it("renders KadaneVisualization across linear DP table, all-negative, and circular wrap states", () => {
    const dpOut = generateExecutionTrace(kadaneAlgorithm, {
      mode: "maximum-subarray",
      variant: "dp-table",
      values: [-2, 1, -3, 4, -1, 2, 1, -5, 4],
    })
    expect(dpOut.ok).toBe(true)
    if (!dpOut.ok) return
    render(
      <>
        <KadaneVisualization state={dpOut.trace.finalState} />
        <KadaneStatusPanel state={dpOut.trace.finalState} />
      </>,
    )
    expect(screen.getByTestId("kadane-visualization")).toBeInTheDocument()
    expect(screen.getByLabelText("Dynamic Programming State Table")).toBeInTheDocument()
    expect(screen.getAllByText(/sum = 6, range = \[3, 7\)/).length).toBeGreaterThan(0)

    cleanup()

    const circOut = generateExecutionTrace(kadaneAlgorithm, {
      mode: "maximum-circular-subarray",
      values: [8, -1, -3, 8],
    })
    expect(circOut.ok).toBe(true)
    if (!circOut.ok) return
    render(<KadaneVisualization state={circOut.trace.finalState} />)
    expect(screen.getByText(/Circular Complement Analysis/i)).toBeInTheDocument()
    expect(screen.getAllByText(/sum = 16/).length).toBeGreaterThan(0)
  })

  it("renders all MDX interactive explorers, hero, embed, trace table, challenge, and panels cleanly", () => {
    const resolved = resolveValidatedAlgorithm({
      algorithmId: "kadane",
      preset: "kadane-classic",
    })
    expect(resolved.id).toBe("kadane")

    render(
      <>
        <AlgorithmHero algorithmId="kadane" preset="kadane-classic" />
        <KadaneRecurrenceExplorer />
        <KadaneDpTableExplorer />
        <KadaneCircularExplorer />
        <KadaneMdxComplexityExplorer />
        <KadaneMemoryExplorer />
        <KadaneComparisonWorkspace />
        <ExecutionTraceTable algorithmId="kadane" preset="kadane-classic" />
        <PredictionChallenge
          algorithmId="kadane"
          sampleValues={[-2, 1, -3, 4, -1, 2, 1, -5, 4]}
          sampleTarget={6}
        />
        <AlgorithmEmbed algorithmId="kadane" preset="kadane-classic" />
        <KadaneExplanation />
        <KadaneComplexityExplorer />
        <KadaneChallenge />
      </>,
    )

    expect(screen.getAllByText(/Kadane/i).length).toBeGreaterThan(0)
    expect(screen.getByText(/Kernel Workspace: Θ\(n\) DP Table vs Θ\(1\)/i)).toBeInTheDocument()
  })
})
