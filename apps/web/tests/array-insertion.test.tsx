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
import { expandTechnicalSynonyms } from "@rabit/mcp-core/search"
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
  DynamicGrowthExplorer,
  ExecutionTraceTable,
  InsertionCostExplorer,
  PredictionChallenge,
  ShiftDirectionComparison,
} from "@/components/mdx/algorithms"
import {
  resolveValidatedAlgorithm,
  WALKTHROUGH_STAGES,
} from "@/components/mdx/algorithms/helpers"
import { ArrayInsertionVisualization } from "@/features/algorithms/arrays/components/array-insertion-visualization"
import { buildCoreCommandItems } from "@/features/search/providers"
import { emptyLibrary } from "@/lib/theme/storage"

vi.mock("next/navigation", () => ({
  usePathname: () => "/docs/algorithms/arrays/array-insertion",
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

describe("Phase 20.3.02 — Array Insertion UI, Docs & Integrations", () => {
  it("exposes Array Insertion in navigation meta with valid frontmatter and bidirectional mappings", () => {
    expect(existsSync(path.join(ARRAYS_DOCS_DIR, "array-insertion.mdx"))).toBe(
      true,
    )
    const registry = createDefaultAlgorithmRegistry({ includeDevFixtures: false })
    const mappings = buildAlgorithmDocMappings(registry, "arrays")
    const entry = mappings.find((m) => m.algorithmId === "array-insertion")
    expect(entry).toMatchObject({
      algorithmId: "array-insertion",
      documentationPath: "/docs/algorithms/arrays/array-insertion",
    })

    const docsRoot = path.resolve(__dirname, "../content/docs")
    const manifest = buildDocsManifestFromDirectory(docsRoot, "https://rabit.dev")
    const article = manifest.articles.find(
      (a) => a.id === "cs.algorithms.arrays.array-insertion",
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

    expect(WALKTHROUGH_STAGES["array-insertion"]?.["middle-shift"]).toBeDefined()
    expect(
      WALKTHROUGH_STAGES["array-insertion"]?.["dynamic-resize"],
    ).toBeDefined()
    expect(
      resolveValidatedAlgorithm({ algorithmId: "array-insertion" }).id,
    ).toBe("array-insertion")
  })

  it("renders InsertionCostExplorer, DynamicGrowthExplorer, ShiftDirectionComparison, embed, stepper, and PredictionChallenge", () => {
    render(<AlgorithmHero algorithmId="array-insertion" readingTimeMinutes={14} />)
    expect(screen.getAllByText(/Copy-shift/i).length).toBeGreaterThan(0)

    render(<InsertionCostExplorer />)
    const costExp = screen.getByTestId("insertion-cost-explorer")
    expect(costExp).toHaveTextContent("S = 10 - 3 = 7")
    fireEvent.click(costExp.querySelector("button")!)
    expect(costExp).toBeInTheDocument()

    render(<DynamicGrowthExplorer />)
    const growthExp = screen.getByTestId("dynamic-growth-explorer")
    expect(growthExp).toHaveTextContent("32")
    expect(growthExp).toHaveTextContent("31")
    expect(growthExp).toHaveTextContent("48")

    render(<ShiftDirectionComparison />)
    const demo = screen.getByTestId("shift-direction-comparison")
    expect(demo).toHaveTextContent("Preserved")
    expect(demo).toHaveTextContent("Lost 40, 50")

    render(
      <AlgorithmEmbed
        algorithmId="array-insertion"
        preset="insertion-basic"
        mode="guided"
      />,
    )
    expect(
      screen.getByLabelText("Array Insertion interactive embed"),
    ).toBeInTheDocument()

    render(
      <AlgorithmStepper
        algorithmId="array-insertion"
        walkthroughId="dynamic-resize"
        preset="dynamic-full"
      />,
    )
    render(
      <ExecutionTraceTable
        algorithmId="array-insertion"
        preset="insertion-basic"
      />,
    )
    render(
      <PredictionChallenge
        algorithmId="array-insertion"
        sampleValues={[10, 20, 30, 40, 50]}
        capacity={8}
        insertionIndex={2}
        insertionValue={35}
        storageMode="fixed"
        targetMetric="writes"
      />,
    )
  })

  it("renders ArrayInsertionVisualization across temporary duplicate shift, fixed overflow, and dynamic dual-buffer relocation", () => {
    const registry = createDefaultAlgorithmRegistry({ includeDevFixtures: false })
    const def = registry.getProduction("array-insertion")!

    // 1. Dynamic expansion: check dual-buffer OLD/NEW storage while relocating
    const dynOut = generateExecutionTrace(def, {
      values: [10, 20, 30, 40],
      capacity: 4,
      insertionIndex: 2,
      insertionValue: 25,
      storageMode: "dynamic",
    })
    expect(dynOut.ok).toBe(true)
    if (dynOut.ok) {
      let state = dynOut.trace.initialState
      let sawRelocationBuffers = false
      let sawTempDuplicate = false
      for (const evt of dynOut.trace.events) {
        state = applyUniversalEvent(state, evt)
        if (state.arrayInsertionState?.phase === "RELOCATING") {
          sawRelocationBuffers = true
          cleanup()
          render(<ArrayInsertionVisualization state={state} rendererMode="memory" />)
          expect(screen.getByTestId("relocation-dual-buffers")).toBeInTheDocument()
        }
        if ((state.arrayInsertionState?.duplicateSlotIndices.length ?? 0) > 0) {
          sawTempDuplicate = true
        }
      }
      expect(sawRelocationBuffers).toBe(true)
      expect(sawTempDuplicate).toBe(true)
    }

    // 2. Fixed overflow: non-mutating CAPACITY_EXCEEDED warning
    const fixedOut = generateExecutionTrace(def, {
      values: [10, 20, 30],
      capacity: 3,
      insertionIndex: 1,
      insertionValue: 99,
      storageMode: "fixed",
    })
    expect(fixedOut.ok).toBe(true)
    if (fixedOut.ok) {
      cleanup()
      render(
        <ArrayInsertionVisualization
          state={fixedOut.trace.finalState}
          rendererMode="memory"
        />,
      )
      expect(
        screen.getByTestId("array-insertion-visualization"),
      ).toHaveTextContent(/Capacity exceeded/i)
    }
  })

  it("connects Array Insertion to Global Search, Progression, and MCP tools", async () => {
    const commands = buildCoreCommandItems({
      pathname: "/docs/algorithms/arrays",
      authenticated: false,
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
    const insDocCmd = commands.find((c) => c.id === "cmd:doc:array-insertion")
    expect(insDocCmd?.href).toBe("/docs/algorithms/arrays/array-insertion")
    expect(insDocCmd?.aliases).toContain("Amortized Complexity")

    expect(expandTechnicalSynonyms(["arrayinsertion"]).phrases).toContain(
      "array insertion",
    )

    const algoSkill = skillDefinitions.find((s) => s.key === "algorithms")
    expect(algoSkill?.articleKeys).toContain(
      "cs.algorithms.arrays.array-insertion",
    )
    const csRoadmap = curatedRoadmaps.find((r) => r.id === "cs-foundations")!
    expect(validateRoadmapDag(csRoadmap).valid).toBe(true)

    const capReg = new CapabilityRegistry()
    registerAlgorithmCapabilities(capReg)
    const traceTool = capReg.findTool("get_algorithm_execution_trace")!
    const out = (await traceTool.handler(
      {
        algorithmId: "array-insertion",
        input: { values: [10, 20, 30, 40, 50] },
        options: {
          capacity: 8,
          insertion_index: 2,
          insertion_value: 35,
          storage_mode: "fixed",
        },
        maxReturnedEvents: 100,
      },
      {
        request: {
          requestId: "req-ins-test",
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
    )) as { finalMetrics: { shifts: number; reads: number; writes: number } }
    expect(out.finalMetrics.shifts).toBe(3)
    expect(out.finalMetrics.reads).toBe(3)
    expect(out.finalMetrics.writes).toBe(4)
  })
})
