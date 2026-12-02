// @vitest-environment jsdom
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
  DocumentationService,
  registerAlgorithmCapabilities,
  registerDocumentationCapabilities,
} from "@rabit/mcp-core"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { existsSync, readFileSync } from "node:fs"
import path from "node:path"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  AlgorithmComparison,
  AlgorithmEmbed,
  AlgorithmHero,
  AlgorithmKnowledgeCheck,
  AlgorithmStepper,
  PredictionChallenge,
  SortingComparisonTable,
  SortingDecisionAssistant,
  SortingDirectory,
  StabilityDemo,
} from "@/components/mdx/algorithms"
import { resolveValidatedAlgorithm, WALKTHROUGH_STAGES } from "@/components/mdx/algorithms/helpers"

vi.mock("next/navigation", () => ({
  usePathname: () => "/docs/algorithms/sorting/merge-sort",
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

const SORTING_DOCS_DIR = path.resolve(
  __dirname,
  "../content/docs/algorithms/sorting",
)

const EXPECTED_SORTING_SLUGS = [
  "index",
  "fundamentals",
  "complexity-analysis",
  "stability",
  "bubble-sort",
  "selection-sort",
  "insertion-sort",
  "merge-sort",
  "quick-sort",
  "heap-sort",
  "counting-sort",
  "radix-sort",
  "bucket-sort",
  "shell-sort",
  "cocktail-shaker-sort",
  "comb-sort",
  "comparison-guide",
  "choosing-an-algorithm",
  "interview-questions",
  "practice",
] as const

describe("Phase 20.1.13 — Sorting Documentation & Interactive Knowledge Engine", () => {
  it("contains all 20 sorting MDX pages with valid frontmatter, unique IDs, and bidirectional registry mappings", () => {
    const registry = createDefaultAlgorithmRegistry({ includeDevFixtures: false })
    const mappings = buildAlgorithmDocMappings(registry, "sorting")
    expect(mappings).toHaveLength(12)

    const seenIds = new Set<string>()
    for (const slug of EXPECTED_SORTING_SLUGS) {
      const filePath = path.join(SORTING_DOCS_DIR, `${slug}.mdx`)
      expect(existsSync(filePath), `Missing sorting MDX page: ${slug}.mdx`).toBe(true)

      const raw = readFileSync(filePath, "utf8").replace(/\r\n/g, "\n")
      expect(raw.length).toBeGreaterThan(800)
      expect(raw.toLowerCase()).not.toContain("lorem ipsum")
      expect(raw.toLowerCase()).not.toContain("todo:")

      // Validate JSX <AlgorithmHero / Embed / ComplexityCard / StabilityDemo / Stepper> references
      for (const match of raw.matchAll(/algorithmId="([a-z0-9-]+)"/g)) {
        const algoId = match[1]!
        expect(registry.getProduction(algoId), `Unknown algorithmId "${algoId}" in ${slug}.mdx`).toBeTruthy()
      }
      for (const match of raw.matchAll(
        /<AlgorithmComparison[^>]*algorithms=\{\[([^\]]+)\]\}(?:[^>]*preset="([a-z0-9-]+)")?/g,
      )) {
        const algoList = [...match[1]!.matchAll(/"([a-z0-9-]+)"/g)].map((m) => m[1]!)
        const cmpPreset = match[2]
        for (const aId of algoList) {
          validateAlgorithmEmbedProps(registry, {
            algorithmId: aId,
            preset: cmpPreset,
          })
        }
      }
      for (const match of raw.matchAll(
        /<AlgorithmStepper[^>]*algorithmId="([a-z0-9-]+)"[^>]*walkthroughId="([a-z0-9-]+)"/g,
      )) {
        const aId = match[1]
        const wId = match[2]
        if (aId && wId) {
          expect(WALKTHROUGH_STAGES[aId]?.[wId], `Missing walkthrough "${aId}/${wId}"`).toBeTruthy()
        }
      }
    }

    const docsRoot = path.resolve(__dirname, "../content/docs")
    const manifest = buildDocsManifestFromDirectory(docsRoot, "https://rabit.dev")
    const sortingArticles = manifest.articles.filter((a) =>
      a.canonicalUrl.includes("/docs/algorithms/sorting"),
    )
    expect(sortingArticles).toHaveLength(20)

    for (const article of sortingArticles) {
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
          `Frontmatter schema failed for ${article.canonicalUrl} (id=${JSON.stringify(article.id)}, slug=${JSON.stringify(article.slug)}): ${JSON.stringify(fmResult.error.issues)}`,
        )
      }
    }

    for (const mapping of mappings) {
      expect(mapping.documentationPath).toBe(`/docs/algorithms/sorting/${mapping.algorithmId}`)
      expect(mapping.visualizationPath).toBe(`/algorithms/sorting/${mapping.algorithmId}`)
      const matchingDoc = sortingArticles.find(
        (a) => a.canonicalUrl.endsWith(mapping.documentationPath),
      )
      expect(matchingDoc, `Missing doc for ${mapping.algorithmId}`).toBeTruthy()
    }
  })

  it("rejects unknown algorithm IDs, invalid presets, invalid modes, and unsupported languages strictly", () => {
    const registry = createDefaultAlgorithmRegistry({ includeDevFixtures: false })
    expect(() =>
      resolveValidatedAlgorithm({ algorithmId: "bogus-sort" }),
    ).toThrow(/not registered/i)
    expect(() =>
      validateAlgorithmEmbedProps(registry, {
        algorithmId: "merge-sort",
        mode: "invalid-mode",
      }),
    ).toThrow(/Invalid AlgorithmEmbed mode/i)
    expect(() =>
      validateAlgorithmEmbedProps(registry, {
        algorithmId: "merge-sort",
        preset: "bogus-preset",
      }),
    ).toThrow(/Invalid preset/i)
    expect(() =>
      validateAlgorithmEmbedProps(registry, {
        algorithmId: "merge-sort",
        languages: ["haskell"],
      }),
    ).toThrow(/Unsupported source language/i)
  })

  it("validates every WALKTHROUGH_STAGES entry against live canonical execution traces", () => {
    const registry = createDefaultAlgorithmRegistry({ includeDevFixtures: false })
    for (const [algoId, table] of Object.entries(WALKTHROUGH_STAGES)) {
      const def = registry.getProduction(algoId)
      expect(def).toBeTruthy()
      if (!def) continue
      const out = generateExecutionTrace(def, def.defaultInput, {
        limits: { maxTraceEvents: 4000 },
      })
      expect(out.ok, `Trace failed for ${algoId}`).toBe(true)
      if (!out.ok) continue

      for (const [walkId, stages] of Object.entries(table)) {
        for (const stage of stages) {
          const eventSet = new Set(stage.eventTypes)
          const hit = out.trace.events.some((evt) => eventSet.has(evt.type))
          expect(hit, `Stale walkthrough stage "${algoId}/${walkId}/${stage.id}"`).toBe(true)
        }
      }
    }
  })

  it(
    "renders lazy interactive MDX AlgorithmEmbed, AlgorithmStepper, StabilityDemo, Directory, Comparison, DecisionAssistant & KnowledgeCheck",
    () => {
    render(
      <>
        <AlgorithmHero algorithmId="merge-sort" readingTimeMinutes={9} />
        <AlgorithmEmbed algorithmId="bubble-sort" preset="classic" mode="compact" />
        <AlgorithmStepper
          algorithmId="insertion-sort"
          preset="classic"
          walkthroughId="key-insertion"
        />
        <StabilityDemo algorithmId="selection-sort" />
        <SortingDirectory />
        <SortingComparisonTable />
        <AlgorithmComparison algorithms={["bubble-sort", "insertion-sort"]} preset="nearly-sorted" />
        <SortingDecisionAssistant />
        <PredictionChallenge
          algorithmId="bubble-sort"
          sampleValues={[5, 1, 4, 2, 8]}
          targetMetric="swaps"
        />
        <AlgorithmKnowledgeCheck
          kind="numeric"
          question="Next Comb gap for 25 / 1.3?"
          numericAnswer={19}
        />
      </>,
    )

    // Embed starts in lazy mode (not running full trace until interacted with)
    expect(screen.getByText("Lazy session ready")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: "Next step" }))
    expect(screen.getByText(/Step 1 \/ /)).toBeTruthy()

    // Stepper transitions between canonical stages
    fireEvent.click(screen.getByRole("button", { name: "Next stage" }))
    expect(screen.getByText(/Stage 2 \/ 3/)).toBeTruthy()

    // StabilityDemo proves selection sort counterexample inversion on [2, 2, 1]
    expect(
      screen.getByText(/inverted at least one equal-value identity pair/i),
    ).toBeTruthy()

    // Sorting directory shows all 12 algorithms
    expect(screen.getAllByText("Comb Sort").length).toBeGreaterThanOrEqual(2)
    expect(screen.getAllByText("Cocktail Shaker Sort").length).toBeGreaterThanOrEqual(2)

    // Prediction challenge checks real bubble-sort [5, 1, 4, 2, 8] swaps = 4
    fireEvent.change(screen.getByLabelText("Bubble Sort swaps prediction"), {
      target: { value: "4" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Verify prediction" }))
    expect(screen.getByText(/executes 4 swaps on \[5, 1, 4, 2, 8\]/i)).toBeTruthy()

    // Numeric knowledge check
    fireEvent.change(screen.getByLabelText("Next Comb gap for 25 / 1.3?"), {
      target: { value: "19" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Check answer" }))
    expect(screen.getByText(/Correct/i)).toBeTruthy()
  }, 15_000)

  it("integrates sorting docs aliases & bidirectional mappings into MCP search_docs and list_algorithms", async () => {
    const docsRoot = path.resolve(__dirname, "../content/docs")
    const manifest = buildDocsManifestFromDirectory(docsRoot, "https://rabit.dev")
    const docsService = new DocumentationService(manifest)

    const quickResults = await docsService.searchDocs({ query: "quicksort", limit: 5 })
    expect(quickResults.results.some((r) => r.canonicalUrl.endsWith("/docs/algorithms/sorting/quick-sort"))).toBe(true)

    const combResults = await docsService.searchDocs({ query: "comb sort shrink factor", limit: 5 })
    expect(combResults.results.some((r) => r.canonicalUrl.endsWith("/docs/algorithms/sorting/comb-sort"))).toBe(true)

    const registry = new CapabilityRegistry()
    registerDocumentationCapabilities(registry, docsService)
    registerAlgorithmCapabilities(registry)

    const listTool = registry.findTool("list_algorithms")!
    const listed = (await listTool.handler({ category: "sorting" }, {
      actor: { authenticated: true, userId: "test", scopes: ["learning:read"] },
    } as never)) as {
      algorithms: { id: string; documentationPath: string; visualizationPath: string }[]
    }
    expect(listed.algorithms).toHaveLength(12)
    expect(listed.algorithms.every((a) => a.documentationPath === `/docs/algorithms/sorting/${a.id}`)).toBe(true)
  })
})
