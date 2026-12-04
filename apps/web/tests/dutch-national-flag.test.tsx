// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"

import {
  applyUniversalEvent,
  buildAlgorithmDocMappings,
  createDefaultAlgorithmRegistry,
  dutchNationalFlagAlgorithm,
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
  DnfComparisonWorkspace,
  DnfComplexityExplorer,
  DnfInvariantExplorer,
  DnfMemoryExplorer,
  DnfPointerExplorer,
  DnfQuickSortExplorer,
  DnfStabilityExplorer,
  ExecutionTraceTable,
  PredictionChallenge,
} from "@/components/mdx/algorithms"
import { resolveValidatedAlgorithm } from "@/components/mdx/algorithms/helpers"
import {
  DutchNationalFlagChallenge,
  DutchNationalFlagComplexityExplorer,
  DutchNationalFlagExplanation,
  DutchNationalFlagStatusPanel,
  DutchNationalFlagVisualization,
} from "@/features/algorithms/arrays/components/dutch-national-flag-visualization"
import { buildCoreCommandItems } from "@/features/search/providers"
import { emptyLibrary } from "@/lib/theme/storage"

vi.mock("next/navigation", () => ({
  usePathname: () => "/docs/algorithms/arrays/dutch-national-flag",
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

describe("Phase 20.3.12 — Dutch National Flag UI, Docs & Integrations", () => {
  it("exposes Dutch National Flag in docs with valid frontmatter and bidirectional mappings", () => {
    expect(existsSync(path.join(ARRAYS_DOCS_DIR, "dutch-national-flag.mdx"))).toBe(
      true,
    )
    const registry = createDefaultAlgorithmRegistry({ includeDevFixtures: false })
    const mappings = buildAlgorithmDocMappings(registry, "arrays")
    const entry = mappings.find((m) => m.algorithmId === "dutch-national-flag")
    expect(entry).toMatchObject({
      algorithmId: "dutch-national-flag",
      documentationPath: "/docs/algorithms/arrays/dutch-national-flag",
    })

    const docsRoot = path.resolve(__dirname, "../content/docs")
    const manifest = buildDocsManifestFromDirectory(docsRoot, "https://rabit.dev")
    const article = manifest.articles.find(
      (a) => a.id === "cs.algorithms.arrays.dutch-national-flag",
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
    expect(csRoadmap.nodes.some((n) => n.id === "csf-dutch-national-flag")).toBe(
      true,
    )
    expect(
      csRoadmap.edges.some(
        (e) =>
          e.fromNodeId === "csf-kadane" &&
          e.toNodeId === "csf-dutch-national-flag",
      ),
    ).toBe(true)
    const algoSkill = skillDefinitions.find((s) => s.key === "algorithms")
    expect(algoSkill?.articleKeys).toContain(
      "cs.algorithms.arrays.dutch-national-flag",
    )

    const items = buildCoreCommandItems({
      pathname: "/algorithms/arrays/dutch-national-flag",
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
    expect(items.some((i) => i.id === "cmd:nav:dutch-national-flag")).toBe(true)
    expect(
      items.some((i) => i.href === "/docs/algorithms/arrays/dutch-national-flag"),
    ).toBe(true)

    const capRegistry = new CapabilityRegistry()
    registerAlgorithmCapabilities(
      capRegistry,
      createDefaultAlgorithmRegistry({ includeDevFixtures: false }),
    )
    const traceTool = capRegistry.findTool("get_algorithm_execution_trace")!
    const out = (await traceTool.handler(
      {
        algorithmId: "dutch-national-flag",
        input: { values: [-3, 5, 0, -1, 5, 8, -7] },
        options: { mode: "partition-around-pivot", pivot: 0 },
      },
      {
        requestId: "dnf-mcp-test",
        transport: "stdio",
        principal: { actor: "member", scopes: ["algorithms:read"] },
        signal: new AbortController().signal,
        startedAt: 0,
      } as never,
    )) as {
      algorithmId: string
      finalMetrics: { iterations: number }
    }
    expect(out.algorithmId).toBe("dutch-national-flag")
    expect(out.finalMetrics.iterations).toBe(7)
  })

  it("renders DNF visualizer, MDX explorers, Quick Sort explorer, and knowledge checks interactively", () => {
    const out = generateExecutionTrace(dutchNationalFlagAlgorithm, {
      mode: "sort-three-values",
      variant: "canonical",
      values: [2, 0, 2, 1, 1, 0],
      pivot: 1,
    })
    expect(out.ok).toBe(true)
    if (!out.ok) return

    let finalState = out.trace.initialState
    for (const ev of out.trace.events) {
      finalState = applyUniversalEvent(finalState, ev)
    }

    const validated = resolveValidatedAlgorithm({
      algorithmId: "dutch-national-flag",
      preset: "dnf-classic",
    })
    expect(validated.id).toBe("dutch-national-flag")

    render(
      <div>
        <AlgorithmHero algorithmId="dutch-national-flag" />
        <DutchNationalFlagVisualization state={finalState} />
        <DutchNationalFlagStatusPanel state={finalState} />
        <DutchNationalFlagExplanation />
        <DutchNationalFlagComplexityExplorer />
        <DutchNationalFlagChallenge />
        <DnfPointerExplorer />
        <DnfInvariantExplorer />
        <DnfStabilityExplorer />
        <DnfComplexityExplorer />
        <DnfMemoryExplorer />
        <DnfComparisonWorkspace />
        <DnfQuickSortExplorer />
        <AlgorithmEmbed algorithmId="dutch-national-flag" preset="dnf-classic" />
        <ExecutionTraceTable
          algorithmId="dutch-national-flag"
          preset="dnf-classic"
          maxRows={8}
        />
        <PredictionChallenge
          algorithmId="dutch-national-flag"
          sampleValues={[2, 0, 2, 1, 1, 0]}
          sampleTarget={2}
          targetMetric="swaps"
          prompt="Test prompt"
        />
      </div>,
    )

    expect(screen.getAllByTestId("dnf-visualization").length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText(/Three-Way Partition · Pivot = 1/i).length).toBeGreaterThanOrEqual(1)
    fireEvent.click(screen.getByRole("button", { name: /high--, keep mid unchanged/i }))
    expect(screen.getByText(/Correct: keeping mid at 1/i)).toBeInTheDocument()
  })
})
