// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"

import {
  applyUniversalEvent,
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
  CapacityShrinkingExplorer,
  CompactionExplorer,
  DeletionCostExplorer,
  DeletionShiftDirectionComparison,
  ExecutionTraceTable,
  PredictionChallenge,
  RepeatedDeletionComparison,
} from "@/components/mdx/algorithms"
import {
  resolveValidatedAlgorithm,
  WALKTHROUGH_STAGES,
} from "@/components/mdx/algorithms/helpers"
import { ArrayDeletionVisualization } from "@/features/algorithms/arrays/components/array-deletion-visualization"
import { buildCoreCommandItems } from "@/features/search/providers"
import { emptyLibrary } from "@/lib/theme/storage"

vi.mock("next/navigation", () => ({
  usePathname: () => "/docs/algorithms/arrays/array-deletion",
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

describe("Phase 20.3.03 — Array Deletion UI, Docs & Integrations", () => {
  it("exposes Array Deletion in navigation meta with valid frontmatter and bidirectional mappings", () => {
    expect(existsSync(path.join(ARRAYS_DOCS_DIR, "array-deletion.mdx"))).toBe(
      true,
    )
    const registry = createDefaultAlgorithmRegistry({ includeDevFixtures: false })
    const mappings = buildAlgorithmDocMappings(registry, "arrays")
    const entry = mappings.find((m) => m.algorithmId === "array-deletion")
    expect(entry).toMatchObject({
      algorithmId: "array-deletion",
      documentationPath: "/docs/algorithms/arrays/array-deletion",
    })

    const docsRoot = path.resolve(__dirname, "../content/docs")
    const manifest = buildDocsManifestFromDirectory(docsRoot, "https://rabit.dev")
    const article = manifest.articles.find(
      (a) => a.id === "cs.algorithms.arrays.array-deletion",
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

    expect(WALKTHROUGH_STAGES["array-deletion"]?.["middle-delete"]).toBeDefined()
    expect(WALKTHROUGH_STAGES["array-deletion"]?.["compaction"]).toBeDefined()
    expect(
      resolveValidatedAlgorithm({ algorithmId: "array-deletion" }).id,
    ).toBe("array-deletion")
  })

  it("renders DeletionCostExplorer, CompactionExplorer, RepeatedDeletionComparison, CapacityShrinkingExplorer, embed & PredictionChallenge", () => {
    render(<AlgorithmHero algorithmId="array-deletion" readingTimeMinutes={16} />)
    expect(screen.getAllByText(/Shift & Compaction/i).length).toBeGreaterThan(0)

    render(<DeletionCostExplorer />)
    const costExp = screen.getByTestId("deletion-cost-explorer")
    expect(costExp).toHaveTextContent("S = 10 - 3 - 1 = 6")
    fireEvent.click(costExp.querySelector("button")!)

    render(<CompactionExplorer />)
    const compExp = screen.getByTestId("compaction-explorer")
    expect(compExp).toHaveTextContent("Result: [7, 9, 2]")

    render(<RepeatedDeletionComparison />)
    const repCmp = screen.getByTestId("repeated-deletion-comparison")
    expect(repCmp).toHaveTextContent("83.3% fewer value writes")

    render(<CapacityShrinkingExplorer />)
    const capExp = screen.getByTestId("capacity-shrinking-explorer")
    expect(capExp).toHaveTextContent("Length 5 / Capacity 8")

    render(<DeletionShiftDirectionComparison />)
    const shiftCmp = screen.getByTestId("deletion-shift-direction-comparison")
    expect(shiftCmp).toHaveTextContent("Corrupted suffix")

    render(
      <AlgorithmEmbed
        algorithmId="array-deletion"
        preset="deletion-basic"
        mode="guided"
      />,
    )
    expect(
      screen.getByLabelText("Array Deletion interactive embed"),
    ).toBeInTheDocument()

    render(
      <AlgorithmStepper
        algorithmId="array-deletion"
        walkthroughId="middle-delete"
        preset="deletion-basic"
      />,
    )
    render(
      <ExecutionTraceTable
        algorithmId="array-deletion"
        preset="deletion-basic"
      />,
    )
    render(
      <PredictionChallenge
        algorithmId="array-deletion"
        sampleValues={[10, 20, 30, 40, 50]}
        capacity={8}
        deletionIndex={0}
        storageMode="fixed"
        shrinkPolicy="disabled"
        targetMetric="shifts"
        prompt="Predict shifts"
      />,
    )
    expect(screen.getAllByText(/Predict shifts/i).length).toBeGreaterThan(0)
  })

  it("renders ArrayDeletionVisualization cleanly through compaction, slot clearing, removed elements inspector, and shrinking relocation", () => {
    const registry = createDefaultAlgorithmRegistry({ includeDevFixtures: false })
    const def = registry.getProduction("array-deletion")!
    const outcome = generateExecutionTrace(
      def,
      {
        values: [10, 20, 30, 40, 50],
        capacity: 16,
        storageMode: "dynamic",
        shrinkPolicy: "quarter-full",
        operation: { kind: "index", index: 2 },
      },
      { variant: "dynamic" },
    )
    expect(outcome.ok).toBe(true)
    if (!outcome.ok) return

    // Step midway into shrinking relocation to verify dual OLD/NEW buffers
    const allocStep = outcome.trace.events.findIndex(
      (e) => e.type === "element.relocated",
    )
    expect(allocStep).toBeGreaterThan(0)
    let state = outcome.trace.initialState
    for (let i = 0; i <= allocStep; i++) {
      state = applyUniversalEvent(state, outcome.trace.events[i]!)
    }

    render(
      <ArrayDeletionVisualization
        state={state}
        rendererMode="memory"
        onSeekStep={() => {}}
      />,
    )
    expect(screen.getByTestId("array-deletion-visualization")).toBeInTheDocument()
    expect(screen.getByTestId("relocation-dual-buffers")).toBeInTheDocument()
    expect(screen.getByTestId("removed-element-inspector")).toHaveTextContent(
      "Value 30",
    )
    expect(screen.getByTestId("deletion-operation-inspector")).toHaveTextContent(
      "Capacity: 16",
    )
  })

  it("integrates with Global Search commands, Progression roadmap, and MCP capabilities", async () => {
    const commands = buildCoreCommandItems({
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
    const delNav = commands.find((c) => c.id === "cmd:nav:array-deletion")
    const delDoc = commands.find((c) => c.id === "cmd:doc:array-deletion")
    expect(delNav?.href).toBe("/algorithms/arrays/array-deletion")
    expect(delNav?.aliases).toContain("Stable Compaction")
    expect(delDoc?.href).toBe("/docs/algorithms/arrays/array-deletion")

    const algoSkill = skillDefinitions.find((s) => s.key === "algorithms")
    expect(algoSkill?.articleKeys).toContain("cs.algorithms.arrays.array-deletion")
    const csRoadmap = curatedRoadmaps.find((r) => r.id === "cs-foundations")!
    expect(validateRoadmapDag(csRoadmap).valid).toBe(true)

    const capReg = new CapabilityRegistry()
    registerAlgorithmCapabilities(capReg)
    const traceTool = capReg.findTool("get_algorithm_execution_trace")!
    const out = (await traceTool.handler(
      {
        algorithmId: "array-deletion",
        input: { values: [4, 7, 4, 9, 4, 2] },
        options: {
          capacity: 8,
          target: 4,
          occurrence: "all",
          storage_mode: "fixed",
          shrink_policy: "disabled",
        },
        maxReturnedEvents: 100,
      },
      {
        request: {
          requestId: "req-del-test",
          transport: "stdio" as const,
          principal: {
            authenticated: true,
            userId: "u1",
            scopes: ["learning:read"],
          },
          signal: new AbortController().signal,
          startedAt: 0,
        },
      },
    )) as {
      finalMetrics: {
        compactionWrites: number
        slotClears: number
        removedElements: number
        reads: number
      }
    }
    expect(out.finalMetrics.compactionWrites).toBe(3)
    expect(out.finalMetrics.slotClears).toBe(3)
    expect(out.finalMetrics.removedElements).toBe(3)
    expect(out.finalMetrics.reads).toBe(6)
  })
})
