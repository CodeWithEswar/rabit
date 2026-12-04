// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"

import {
  buildAlgorithmDocMappings,
  createDefaultAlgorithmRegistry,
  validateArrayFixturesManifest,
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
  evaluateRoadmapProgress,
  skillDefinitions,
  validateRoadmapDag,
} from "@rabit/progression"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { existsSync, readFileSync } from "node:fs"
import path from "node:path"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  ArrayMathInverseExplorer,
  ArrayMemoryFundamentalsExplorer,
  ArraysComparisonWorkspace,
  ArraysComplexityExplorer,
  ArraysComplexityTable,
  ArraysDecisionAssistant,
  ArraysDirectory,
  ArraysLearningHub,
  ArraysPracticeExplorer,
} from "@/components/mdx/algorithms"
import { resolveArrayDecisionRule } from "@/components/mdx/algorithms/arrays-comparison"
import { ARRAY_PRACTICE_PROBLEMS } from "@/components/mdx/algorithms/arrays-practice-bank"
import { buildCoreCommandItems } from "@/features/search/providers"
import { emptyLibrary } from "@/lib/theme/storage"

vi.mock("next/navigation", () => ({
  usePathname: () => "/docs/algorithms/arrays",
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

const EXPECTED_ARRAY_SLUGS = [
  "index",
  "fundamentals",
  "array-traversal",
  "array-insertion",
  "array-deletion",
  "array-reversal",
  "array-rotation",
  "prefix-sum",
  "suffix-sum",
  "difference-array",
  "two-pointers",
  "sliding-window",
  "kadane",
  "dutch-national-flag",
  "mathematical-foundations",
  "complexity",
  "comparison",
  "choosing",
  "interview-preparation",
  "practice",
] as const

describe("Phase 20.3.13 — Array Algorithms Category Integration", () => {
  it("contains all 20 MDX pages with valid frontmatter, unique IDs, and 12 registry-backed fixtures", () => {
    const registry = createDefaultAlgorithmRegistry({ includeDevFixtures: false })
    const mappings = buildAlgorithmDocMappings(registry, "arrays")
    expect(mappings).toHaveLength(12)

    const manifestCheck = validateArrayFixturesManifest(registry)
    expect(manifestCheck).toEqual({ ok: true, verifiedCount: 12 })

    for (const slug of EXPECTED_ARRAY_SLUGS) {
      const fp = path.join(ARRAYS_DOCS_DIR, `${slug}.mdx`)
      expect(existsSync(fp), `Missing MDX page: ${slug}.mdx`).toBe(true)
      const raw = readFileSync(fp, "utf8")
      expect(raw.length).toBeGreaterThan(500)
    }

    const docsRoot = path.resolve(__dirname, "../content/docs")
    const manifest = buildDocsManifestFromDirectory(docsRoot, "https://rabit.dev")
    const seen = new Set<string>()
    for (const slug of EXPECTED_ARRAY_SLUGS) {
      const expectedPath =
        slug === "index"
          ? "/docs/algorithms/arrays"
          : `/docs/algorithms/arrays/${slug}`
      const found = manifest.articles.find(
        (a) => a.canonicalUrl.endsWith(expectedPath),
      )
      expect(found, `Manifest missing ${expectedPath}`).toBeDefined()
      expect(seen.has(found!.id)).toBe(false)
      seen.add(found!.id)
      expect(
        articleFrontmatterSchema.safeParse({
          id: found!.id,
          title: found!.title,
          description: found!.description,
          subject: found!.subject,
          difficulty: found!.difficulty,
          status: "published",
          tags: found!.tags,
          prerequisites: found!.prerequisites,
          objectives: found!.objectives,
          related: found!.related,
          references: [],
        }).success,
      ).toBe(true)
    }
  })

  it("verifies 60 practice problems with exact topic distribution and valid references", () => {
    expect(ARRAY_PRACTICE_PROBLEMS).toHaveLength(60)
    const ids = new Set<string>()
    const counts = new Map<string, number>()
    const registry = createDefaultAlgorithmRegistry({ includeDevFixtures: false })

    for (const prob of ARRAY_PRACTICE_PROBLEMS) {
      expect(ids.has(prob.id)).toBe(false)
      ids.add(prob.id)
      counts.set(prob.topic, (counts.get(prob.topic) ?? 0) + 1)
      expect(prob.relatedAlgorithmIds.length).toBeGreaterThanOrEqual(1)
      for (const algoId of prob.relatedAlgorithmIds) {
        expect(registry.getProduction(algoId)).toBeDefined()
      }
    }

    expect(counts.get("fundamentals")).toBe(5)
    expect(counts.get("traversal")).toBe(4)
    expect(counts.get("insertion-deletion")).toBe(6)
    expect(counts.get("reversal-rotation")).toBe(6)
    expect(counts.get("prefix-suffix")).toBe(9)
    expect(counts.get("difference-array")).toBe(5)
    expect(counts.get("two-pointers")).toBe(7)
    expect(counts.get("sliding-window")).toBe(7)
    expect(counts.get("kadane")).toBe(6)
    expect(counts.get("dutch-national-flag")).toBe(5)
  })

  it("wires Array Learning Hub, 8 comparison groups, math/memory explorers, decision rules, roadmap, search, and MCP", async () => {
    render(
      <div>
        <ArraysLearningHub />
        <ArraysDirectory />
        <ArrayMemoryFundamentalsExplorer />
        <ArrayMathInverseExplorer />
        <ArraysComplexityTable />
        <ArraysComplexityExplorer />
        <ArraysComparisonWorkspace />
        <ArraysDecisionAssistant />
        <ArraysPracticeExplorer />
      </div>,
    )

    expect(screen.getByTestId("arrays-learning-hub")).toBeInTheDocument()
    expect(screen.getByTestId("arrays-directory")).toBeInTheDocument()
    expect(screen.getByTestId("array-memory-fundamentals-explorer")).toBeInTheDocument()
    expect(screen.getByTestId("array-math-inverse-explorer")).toBeInTheDocument()
    expect(screen.getByTestId("arrays-complexity-table")).toBeInTheDocument()
    expect(screen.getByTestId("arrays-complexity-explorer")).toBeInTheDocument()
    expect(screen.getByTestId("arrays-comparison-workspace")).toBeInTheDocument()
    expect(screen.getByTestId("arrays-decision-assistant")).toBeInTheDocument()
    expect(screen.getByTestId("arrays-practice-explorer")).toBeInTheDocument()

    // Interactive switching across comparison groups works
    fireEvent.click(screen.getByRole("button", { name: "Range Queries" }))
    expect(screen.getByText(/Direct Summation \(Reference\)/i)).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "Three-Value Sorting" }))
    expect(screen.getByText(/Canonical DNF \(3 pointers, unstable\)/i)).toBeInTheDocument()

    // Deterministic decision rule catches unsound prerequisites
    const unsortedPairRule = resolveArrayDecisionRule({
      objective: "pair-search",
      isSorted: false,
      nonNegativeOnly: true,
      inPlaceOnly: true,
      stabilityRequired: false,
    })
    expect(unsortedPairRule.limitation).toMatch(/Unsorted/i)

    // Progression roadmap & skills
    const arraysRoadmap = curatedRoadmaps.find((r) => r.id === "array-algorithms")!
    expect(arraysRoadmap).toBeDefined()
    expect(arraysRoadmap.phases).toHaveLength(7)
    expect(validateRoadmapDag(arraysRoadmap).valid).toBe(true)
    const evalRes = evaluateRoadmapProgress(arraysRoadmap, new Map())
    expect(evalRes.completionPercentage).toBe(0)

    const algoSkill = skillDefinitions.find((s) => s.key === "algorithms")!
    for (const slug of [
      "fundamentals",
      "mathematical-foundations",
      "complexity",
      "comparison",
      "choosing",
      "interview-preparation",
      "practice",
    ]) {
      expect(algoSkill.articleKeys).toContain(`cs.algorithms.arrays.${slug}`)
    }

    // Search commands & technical synonyms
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
    expect(commands.some((c) => c.id === "cmd:doc:arrays-overview")).toBe(true)
    expect(commands.some((c) => c.id === "cmd:doc:arrays-comparison")).toBe(true)
    expect(commands.some((c) => c.id === "cmd:doc:arrays-practice")).toBe(true)
    expect(commands.some((c) => c.id === "cmd:doc:continue-array-learning")).toBe(true)

    const syn = expandTechnicalSynonyms(["prefixsum", "twopointers", "dutchnationalflag"])
    expect(syn.phrases).toContain("prefix sum")
    expect(syn.phrases).toContain("two pointers")
    expect(syn.phrases).toContain("dutch national flag")

    // MCP list_algorithms category=arrays returns all 12
    const capReg = new CapabilityRegistry()
    registerAlgorithmCapabilities(capReg)
    const listTool = capReg.findTool("list_algorithms")!
    const listOut = (await listTool.handler(
      { category: "arrays" },
      {
        requestId: "arrays-cat-check",
        transport: "stdio",
        principal: { actor: "member", scopes: ["learning:read"] },
        signal: new AbortController().signal,
        startedAt: 0,
      } as never,
    )) as { algorithms: { id: string }[] }
    expect(listOut.algorithms).toHaveLength(12)
  })
})
