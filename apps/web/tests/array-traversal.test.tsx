// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"

import {
  applyUniversalEvent,
  buildAlgorithmDocMappings,
  computeSimulatedAddress,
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
import { existsSync, readFileSync } from "node:fs"
import path from "node:path"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  AlgorithmEmbed,
  AlgorithmHero,
  AlgorithmStepper,
  ArrayMemoryAddressExplorer,
  ExecutionTraceTable,
  PredictionChallenge,
  TraversalStrideExplorer,
} from "@/components/mdx/algorithms"
import {
  resolveValidatedAlgorithm,
  WALKTHROUGH_STAGES,
} from "@/components/mdx/algorithms/helpers"
import { ArrayTraversalVisualization } from "@/features/algorithms/arrays/components/array-traversal-visualization"
import { buildCoreCommandItems } from "@/features/search/providers"
import { emptyLibrary } from "@/lib/theme/storage"

vi.mock("next/navigation", () => ({
  usePathname: () => "/docs/algorithms/arrays/array-traversal",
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

describe("Phase 20.3.01 — Array Traversal UI, Docs & Integrations", () => {
  it("exposes only Arrays Overview and Array Traversal in navigation meta with valid MDX frontmatter and mappings", () => {
    const metaPath = path.join(ARRAYS_DOCS_DIR, "meta.json")
    expect(existsSync(metaPath)).toBe(true)
    const meta = JSON.parse(readFileSync(metaPath, "utf8")) as {
      pagesIndex: string
      pages: string[]
    }
    expect(meta.pagesIndex).toBe("index")
    expect(meta.pages).toEqual([
      "---Array Fundamentals---",
      "fundamentals",
      "array-traversal",
      "array-insertion",
      "array-deletion",
      "---Transformations---",
      "array-reversal",
      "array-rotation",
      "---Cumulative Computation---",
      "prefix-sum",
      "suffix-sum",
      "difference-array",
      "---Problem-Solving Patterns---",
      "two-pointers",
      "sliding-window",
      "kadane",
      "dutch-national-flag",
      "---Resources---",
      "mathematical-foundations",
      "complexity",
      "comparison",
      "choosing",
      "interview-preparation",
      "practice",
    ])

    const registry = createDefaultAlgorithmRegistry({ includeDevFixtures: false })
    const mappings = buildAlgorithmDocMappings(registry, "arrays")
    expect(mappings.length).toBeGreaterThanOrEqual(1)
    expect(mappings.find((m) => m.algorithmId === "array-traversal")).toMatchObject({
      algorithmId: "array-traversal",
      documentationPath: "/docs/algorithms/arrays/array-traversal",
    })

    for (const slug of ["index", "array-traversal"] as const) {
      const filePath = path.join(ARRAYS_DOCS_DIR, `${slug}.mdx`)
      expect(existsSync(filePath)).toBe(true)
    }

    const docsRoot = path.resolve(__dirname, "../content/docs")
    const manifest = buildDocsManifestFromDirectory(docsRoot, "https://rabit.dev")
    const arrayArticles = manifest.articles.filter((a) =>
      a.canonicalUrl.includes("/docs/algorithms/arrays"),
    )
    expect(arrayArticles.length).toBeGreaterThanOrEqual(2)
    for (const article of arrayArticles) {
      expect(
        articleFrontmatterSchema.safeParse({
          id: article.id,
          title: article.title,
          description: article.description,
          subject: article.subject,
          difficulty: article.difficulty,
          status: "published",
          tags: article.tags,
          prerequisites: article.prerequisites,
          objectives: article.objectives,
          related: article.related,
          references: [],
        }).success,
      ).toBe(true)
    }

    expect(WALKTHROUGH_STAGES["array-traversal"]?.["forward-sum"]).toBeDefined()
    expect(resolveValidatedAlgorithm({ algorithmId: "array-traversal" }).id).toBe(
      "array-traversal",
    )
  })

  it("renders interactive MDX explorers, embed, stepper, trace table, and PredictionChallenge for Array Traversal", () => {
    render(<AlgorithmHero algorithmId="array-traversal" readingTimeMinutes={10} />)
    expect(screen.getAllByText(/Read-only/i).length).toBeGreaterThan(0)

    render(<ArrayMemoryAddressExplorer />)
    const addrExplorer = screen.getByTestId("array-memory-address-explorer")
    expect(addrExplorer).toHaveTextContent("4104")
    fireEvent.click(addrExplorer.querySelectorAll("button").item(2)!)
    fireEvent.click(screen.getByRole("button", { name: "8B" }))
    fireEvent.click(screen.getByRole("button", { name: "Hex" }))
    expect(addrExplorer).toHaveTextContent("0x")

    render(<TraversalStrideExplorer />)
    const strideExplorer = screen.getByTestId("traversal-stride-explorer")
    expect(strideExplorer).toHaveTextContent("55")
    fireEvent.click(screen.getByRole("button", { name: "Reverse" }))
    expect(strideExplorer).toHaveTextContent("[5, 3, 1]")
    expect(strideExplorer).toHaveTextContent("20")

    render(
      <AlgorithmEmbed
        algorithmId="array-traversal"
        preset="traversal-basic"
        mode="guided"
      />,
    )
    expect(
      screen.getByLabelText("Array Traversal interactive embed"),
    ).toBeInTheDocument()

    render(
      <AlgorithmStepper
        algorithmId="array-traversal"
        walkthroughId="forward-sum"
        preset="traversal-basic"
      />,
    )
    render(<ExecutionTraceTable algorithmId="array-traversal" preset="traversal-basic" />)
    render(
      <PredictionChallenge
        algorithmId="array-traversal"
        sampleValues={[12, 7, 25, 9, 18, 4]}
        direction="forward"
        stride={2}
        operation="sum"
        targetMetric="reads"
      />,
    )
  })

  it("renders ArrayTraversalVisualization with simulated address controls without mutating input", () => {
    const registry = createDefaultAlgorithmRegistry({ includeDevFixtures: false })
    const def = registry.getProduction("array-traversal")!
    const outcome = generateExecutionTrace(def, {
      values: [-8, -3, -12, -1, -6],
      direction: "reverse",
      stride: 2,
      operation: "min",
    })
    expect(outcome.ok).toBe(true)
    if (!outcome.ok) return

    let state = outcome.trace.initialState
    for (const evt of outcome.trace.events) {
      state = applyUniversalEvent(state, evt)
    }

    render(<ArrayTraversalVisualization state={state} rendererMode="memory" />)
    expect(screen.getByTestId("array-traversal-visualization")).toHaveTextContent(
      "min = -12",
    )
    expect(screen.getByTestId("traversal-operation-inspector")).toHaveTextContent(
      "Input unchanged (read-only)",
    )
    expect(screen.getByTestId("simulated-memory-controls")).toBeInTheDocument()
    const addrCalc = computeSimulatedAddress({
      baseAddress: 4096,
      index: 4,
      elementSize: 4,
    })
    expect(screen.getByTestId("sim-addr-4")).toHaveTextContent(
      String(addrCalc.decimal),
    )
  })

  it("connects Array Traversal cleanly to Global Search, Progression, and MCP tools", async () => {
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
    const atDocCmd = commands.find((c) => c.id === "cmd:doc:array-traversal")
    expect(atDocCmd?.href).toBe("/docs/algorithms/arrays/array-traversal")

    const synonyms = expandTechnicalSynonyms(["arraytraversal"])
    expect(synonyms.phrases).toContain("array traversal")

    const algoSkill = skillDefinitions.find((s) => s.key === "algorithms")
    expect(algoSkill?.articleKeys).toContain("cs.algorithms.arrays.array-traversal")
    const csRoadmap = curatedRoadmaps.find((r) => r.id === "cs-foundations")!
    expect(validateRoadmapDag(csRoadmap).valid).toBe(true)

    const capReg = new CapabilityRegistry()
    registerAlgorithmCapabilities(capReg)
    const traceTool = capReg.findTool("get_algorithm_execution_trace")!
    const ctx = {
      requestId: "req-array-test",
      principal: {
        authenticated: true,
        userId: "u1",
        scopes: ["learning:read"],
        verification: "none" as const,
      },
      request: {
        requestId: "req-array-test",
        transport: "stdio" as const,
        principal: {
          authenticated: true,
          userId: "u1",
          scopes: ["learning:read"],
          verification: "none" as const,
        },
        signal: new AbortController().signal,
        startedAt: 0,
      },
    }
    const out = (await traceTool.handler(
      {
        algorithmId: "array-traversal",
        input: { values: [12, 7, 25, 9, 18, 4] },
        options: { direction: "reverse", stride: 2, operation: "sum" },
        maxReturnedEvents: 100,
      },
      ctx,
    )) as { finalMetrics: { reads: number; writes: number } }
    expect(out.finalMetrics.reads).toBe(3)
    expect(out.finalMetrics.writes).toBe(0)
  })
})
