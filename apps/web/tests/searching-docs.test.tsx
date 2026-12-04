// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"

import {
  buildAlgorithmDocMappings,
  createDefaultAlgorithmRegistry,
  generateExecutionTrace,
  validateAlgorithmEmbedProps,
} from "@rabit/algorithm-engine"
import { articleFrontmatterSchema } from "@rabit/content/knowledge"
import {
  buildDocsManifestFromDirectory,
  CapabilityRegistry,
  registerAlgorithmCapabilities,
} from "@rabit/mcp-core"
import { expandTechnicalSynonyms } from "@rabit/mcp-core/search"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { existsSync, readFileSync } from "node:fs"
import path from "node:path"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  AlgorithmEmbed,
  AlgorithmHero,
  AlgorithmStepper,
  ExecutionTraceTable,
  HashBucketDiagram,
  HashSearchComplexityDocsExplorer,
  PredictionChallenge,
  SearchAlgorithmComparison,
  SearchComplexityExplorer,
  SearchEdgeCaseExplorer,
  SearchingComparisonTable,
  SearchingDecisionAssistant,
  SearchingDirectory,
} from "@/components/mdx/algorithms"
import {
  resolveValidatedAlgorithm,
  WALKTHROUGH_STAGES,
} from "@/components/mdx/algorithms/helpers"
import { buildCoreCommandItems } from "@/features/search/providers"
import { emptyLibrary } from "@/lib/theme/storage"

vi.mock("next/navigation", () => ({
  usePathname: () => "/docs/algorithms/searching/binary-search",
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

const SEARCHING_DOCS_DIR = path.resolve(
  __dirname,
  "../content/docs/algorithms/searching",
)

const EXPECTED_SEARCHING_SLUGS = [
  "index",
  "fundamentals",
  "complexity-analysis",
  "linear-search",
  "binary-search",
  "jump-search",
  "interpolation-search",
  "exponential-search",
  "fibonacci-search",
  "ternary-search",
  "hash-based-search",
  "comparison-guide",
  "choosing-an-algorithm",
  "interview-questions",
  "practice",
] as const

describe("Phase 20.2.09 — Searching Documentation & Knowledge Engine", () => {
  it("contains all 15 searching MDX pages with valid frontmatter, unique IDs, and bidirectional mappings for all 8 engines", () => {
    const registry = createDefaultAlgorithmRegistry({ includeDevFixtures: false })
    const mappings = buildAlgorithmDocMappings(registry, "searching")
    expect(mappings).toHaveLength(8)

    const seenIds = new Set<string>()
    for (const slug of EXPECTED_SEARCHING_SLUGS) {
      const filePath = path.join(SEARCHING_DOCS_DIR, `${slug}.mdx`)
      expect(existsSync(filePath), `Missing searching MDX page: ${slug}.mdx`).toBe(true)

      const raw = readFileSync(filePath, "utf8").replace(/\r\n/g, "\n")
      expect(raw.length).toBeGreaterThan(700)
      expect(raw.toLowerCase()).not.toContain("lorem ipsum")
      expect(raw.toLowerCase()).not.toContain("todo:")

      for (const match of raw.matchAll(/algorithmId="([a-z0-9-]+)"/g)) {
        const algoId = match[1]!
        expect(
          registry.getProduction(algoId),
          `Unknown algorithmId "${algoId}" in ${slug}.mdx`,
        ).toBeTruthy()
      }

      for (const match of raw.matchAll(
        /<AlgorithmStepper[^>]*algorithmId="([a-z0-9-]+)"[^>]*walkthroughId="([a-z0-9-]+)"/g,
      )) {
        const aId = match[1]
        const wId = match[2]
        if (aId && wId) {
          expect(
            WALKTHROUGH_STAGES[aId]?.[wId],
            `Missing walkthrough "${aId}/${wId}" in ${slug}.mdx`,
          ).toBeTruthy()
        }
      }
    }

    const docsRoot = path.resolve(__dirname, "../content/docs")
    const manifest = buildDocsManifestFromDirectory(docsRoot, "https://rabit.dev")
    const searchingArticles = manifest.articles.filter((a) =>
      a.canonicalUrl.includes("/docs/algorithms/searching"),
    )
    expect(searchingArticles).toHaveLength(15)

    for (const article of searchingArticles) {
      expect(seenIds.has(article.id)).toBe(false)
      seenIds.add(article.id)
      const fmResult = articleFrontmatterSchema.safeParse({
        id: article.id,
        title: article.title,
        description: article.description,
        subject: article.subject,
        difficulty: article.difficulty ?? undefined,
        tags: article.tags,
        prerequisites: article.prerequisites,
        related: article.related,
        objectives: article.objectives,
        complexity: article.complexity ?? undefined,
      })
      if (!fmResult.success) {
        throw new Error(
          `Frontmatter schema failed for ${article.canonicalUrl}: ${JSON.stringify(fmResult.error.issues)}`,
        )
      }
    }

    for (const mapping of mappings) {
      expect(mapping.documentationPath).toBe(
        `/docs/algorithms/searching/${mapping.algorithmId}`,
      )
      expect(mapping.visualizationPath).toBe(
        `/algorithms/searching/${mapping.algorithmId}`,
      )
      expect(
        searchingArticles.find((a) =>
          a.canonicalUrl.endsWith(mapping.documentationPath),
        ),
      ).toBeTruthy()
    }
  })

  it("validates WALKTHROUGH_STAGES and strict prop guards across all searching algorithms", () => {
    const registry = createDefaultAlgorithmRegistry({ includeDevFixtures: false })
    expect(() =>
      resolveValidatedAlgorithm({ algorithmId: "unknown-search" }),
    ).toThrow(/not registered/i)

    const hashDef = resolveValidatedAlgorithm({
      algorithmId: "hash-based-search",
      preset: "classic-hash",
    })
    expect(hashDef.complexity.comparisonModel).toBe("non-comparison")

    expect(() =>
      validateAlgorithmEmbedProps(registry, {
        algorithmId: "hash-based-search",
        preset: "bogus-preset",
      }),
    ).toThrow(/Invalid preset/i)

    const searchAlgoIds = [
      "linear-search",
      "binary-search",
      "jump-search",
      "interpolation-search",
      "exponential-search",
      "fibonacci-search",
      "ternary-search",
      "hash-based-search",
    ] as const

    for (const algoId of searchAlgoIds) {
      const def = registry.getProduction(algoId)!
      expect(def).toBeTruthy()
      const table = WALKTHROUGH_STAGES[algoId]
      expect(table).toBeTruthy()
      const out = generateExecutionTrace(def, def.defaultInput, {
        limits: { maxTraceEvents: 4000 },
      })
      expect(out.ok).toBe(true)
      if (!out.ok || !table) continue
      const typesInTrace = new Set<string>(out.trace.events.map((e) => e.type))
      for (const stages of Object.values(table)) {
        for (const stage of stages) {
          expect(
            stage.eventTypes.some((t) => typesInTrace.has(t)),
            `Stage "${stage.id}" in ${algoId} never emits in default trace`,
          ).toBe(true)
        }
      }
    }
  })

  it("renders interactive searching directory, comparison matrix, complexity explorer, hash bucket diagram, and trace embeds", () => {
    render(
      <>
        <AlgorithmHero algorithmId="hash-based-search" />
        <SearchingDirectory />
        <SearchingComparisonTable />
        <SearchingDecisionAssistant />
        <SearchComplexityExplorer />
        <SearchEdgeCaseExplorer />
        <HashBucketDiagram />
        <HashSearchComplexityDocsExplorer />
        <SearchAlgorithmComparison />
        <ExecutionTraceTable algorithmId="hash-based-search" preset="classic-hash" />
        <AlgorithmEmbed algorithmId="hash-based-search" preset="classic-hash" mode="guided" />
        <AlgorithmStepper
          algorithmId="jump-search"
          preset="classic"
          walkthroughId="block-jumps"
        />
        <PredictionChallenge
          algorithmId="hash-based-search"
          sampleValues={[24, 15, 7, 31, 42, 18, 9]}
          sampleTarget={31}
          variant="separate-chaining"
          targetMetric="hashEvaluations"
        />
      </>,
    )

    expect(screen.getByTestId("searching-directory")).toBeInTheDocument()
    expect(screen.getByTestId("searching-comparison-table")).toBeInTheDocument()
    expect(screen.getByTestId("searching-decision-assistant")).toBeInTheDocument()
    expect(screen.getByTestId("search-complexity-explorer")).toBeInTheDocument()
    expect(screen.getByTestId("search-edge-case-explorer")).toBeInTheDocument()
    expect(screen.getByTestId("hash-bucket-diagram")).toBeInTheDocument()

    // Toggle n=0 in SearchComplexityExplorer
    fireEvent.click(screen.getByRole("button", { name: "n = 0" }))
    expect(
      screen.getByText(/Asymptotic Work Explorer Across Input Sizes \(n = 0\)/i),
    ).toBeInTheDocument()

    // Toggle sorted input off in SearchingDecisionAssistant -> recommends Linear Search
    fireEvent.click(screen.getByRole("button", { name: /Sorted input: Yes/i }))
    expect(screen.getByText(/Recommended algorithm: Linear Search/i)).toBeInTheDocument()

    // Toggle Linear Probing in HashBucketDiagram
    fireEvent.click(screen.getByRole("button", { name: "Linear Probing" }))
    fireEvent.click(screen.getByRole("button", { name: "35" }))
    expect(screen.getByText(/-1 \(miss\)/i)).toBeInTheDocument()

    // PredictionChallenge verifies hashEvaluations = 8 (7 inserts + 1 target)
    const predInput = screen.getByLabelText("Hash-based Search hashEvaluations prediction")
    fireEvent.change(predInput, { target: { value: "8" } })
    fireEvent.click(screen.getByRole("button", { name: "Verify prediction" }))
    expect(screen.getByText(/Exact match/i)).toBeInTheDocument()
  })

  it("exposes accurate Command Center commands, fixed doc aliases, and Hash-based Search via MCP", async () => {
    const commands = buildCoreCommandItems({
      pathname: "/docs/algorithms/searching",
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

    expect(commands.some((c) => c.id === "cmd:nav:hash-based-search")).toBe(true)
    expect(commands.some((c) => c.id === "cmd:doc:hash-based-search")).toBe(true)
    expect(commands.some((c) => c.id === "cmd:doc:searching-practice")).toBe(true)

    const binaryDoc = commands.find((c) => c.id === "cmd:doc:binary-search")!
    expect(binaryDoc.aliases).not.toContain("Sequential Search")
    expect(binaryDoc.aliases).not.toContain("Linear Scan")

    expect(expandTechnicalSynonyms(["hashsearch"]).phrases).toContain("hash-based search")

    const registry = new CapabilityRegistry()
    registerAlgorithmCapabilities(registry)
    const ctx = {
      requestId: "req-search-test",
      principal: {
        authenticated: true,
        userId: "u1",
        scopes: ["learning:read"],
        verification: "none" as const,
      },
      request: {
        requestId: "req-search-test",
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

    const listOut = (await registry.findTool("list_algorithms")!.handler(
      { category: "searching" },
      ctx,
    )) as { algorithms: { id: string }[] }
    expect(listOut.algorithms).toHaveLength(8)
    expect(listOut.algorithms.some((a) => a.id === "hash-based-search")).toBe(true)

    const traceOut = (await registry
      .findTool("get_algorithm_execution_trace")!
      .handler(
        {
          algorithmId: "hash-based-search",
          input: { values: [7, 14, 21, 10], target: 21 },
          options: { strategy: "linear-probing", capacity: 7 },
          maxReturnedEvents: 100,
        },
        ctx,
      )) as { finalMetrics: { bucketInspections: number } }
    expect(traceOut.finalMetrics.bucketInspections).toBeGreaterThanOrEqual(1)
  })
})
