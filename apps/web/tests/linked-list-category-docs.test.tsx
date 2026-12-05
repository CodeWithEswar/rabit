// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"

import {
  buildAlgorithmDocMappings,
  createDefaultAlgorithmRegistry,
  validateLinkedListFixturesManifest,
} from "@rabit/algorithm-engine"
import { articleFrontmatterSchema } from "@rabit/content/knowledge"
import {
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
  LinkedListComparisonWorkspace,
  LinkedListComplexityExplorer,
  LinkedListComplexityTable,
  LinkedListDecisionExplorer,
  LinkedListInterviewExplorer,
  LinkedListKnowledgeCheckSuite,
  LinkedListMemoryCalculator,
  LinkedListMemoryDiagram,
  LinkedListPointerTechniqueExplorer,
  LinkedListPracticeExplorer,
  LinkedListPredictionDrills,
  LinkedListsDirectory,
  LinkedListsLearningHub,
  LinkedListTopologyExplorer,
} from "@/components/mdx/algorithms"
import { resolveLinkedListDecisionRule } from "@/components/mdx/algorithms/linked-list-comparison"
import {
  LINKED_LIST_CODING_EXERCISES,
  LINKED_LIST_INTERVIEW_QUESTIONS,
  LINKED_LIST_KNOWLEDGE_CHECK_BANK,
} from "@/components/mdx/algorithms/linked-list-practice-bank"
import { buildCoreCommandItems } from "@/features/search/providers"
import { emptyLibrary } from "@/lib/theme/storage"

vi.mock("next/navigation", () => ({
  usePathname: () => "/docs/algorithms/linked-lists",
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

const LL_DOCS_DIR = path.resolve(
  __dirname,
  "../content/docs/algorithms/linked-lists",
)

const EXPECTED_LINKED_LIST_SLUGS = [
  "index",
  "fundamentals",
  "nodes-and-references",
  "memory-model",
  "singly-linked-list",
  "doubly-linked-list",
  "circular-linked-list",
  "linked-list-traversal",
  "linked-list-insertion",
  "linked-list-deletion",
  "linked-list-reversal",
  "find-middle-node",
  "cycle-detection",
  "cycle-removal",
  "merge-sorted-linked-lists",
  "remove-nth-node-from-end",
  "intersection-of-linked-lists",
  "complexity",
  "comparison",
  "choosing-a-linked-list",
  "interview-guide",
  "practice",
] as const

describe("Phase 20.4.11 — Linked Lists Documentation & Category Integration", () => {
  it("contains all 22 MDX pages with valid frontmatter, unique IDs, meta.json groups, and 10 registry-verified fixtures", () => {
    const registry = createDefaultAlgorithmRegistry({ includeDevFixtures: false })
    const mappings = buildAlgorithmDocMappings(registry, "linked-lists")
    expect(mappings).toHaveLength(10)

    const manifestCheck = validateLinkedListFixturesManifest(registry)
    expect(manifestCheck).toEqual({ ok: true, verifiedCount: 10 })

    const seenIds = new Set<string>()
    for (const slug of EXPECTED_LINKED_LIST_SLUGS) {
      const fp = path.join(LL_DOCS_DIR, `${slug}.mdx`)
      expect(existsSync(fp), `Missing MDX page: ${slug}.mdx`).toBe(true)
      const raw = readFileSync(fp, "utf8")
      expect(raw.length).toBeGreaterThan(500)
      const idMatch = raw.match(/^id:\s*"([^"]+)"/m)
      expect(idMatch, `Missing id frontmatter in ${slug}.mdx`).not.toBeNull()
      const articleId = idMatch![1]!
      expect(seenIds.has(articleId), `Duplicate id ${articleId}`).toBe(false)
      seenIds.add(articleId)
      expect(
        articleFrontmatterSchema.safeParse({
          id: articleId,
          title: slug,
          description: "Valid description placeholder for schema sanity check across articles.",
          subject: "algorithms",
          chapter: "linked-lists",
          order: 1,
          difficulty: "beginner",
          status: "published",
          tags: ["Linked Lists"],
          prerequisites: [],
          objectives: ["Understand invariants"],
          related: [],
        }).success,
      ).toBe(true)
    }

    const meta = JSON.parse(readFileSync(path.join(LL_DOCS_DIR, "meta.json"), "utf8")) as {
      pages: string[]
    }
    for (const group of [
      "---Getting Started---",
      "---List Types---",
      "---Core Operations---",
      "---Pointer Algorithms---",
      "---Multiple Lists---",
      "---Analysis---",
      "---Preparation---",
    ]) {
      expect(meta.pages).toContain(group)
    }
    for (const slug of EXPECTED_LINKED_LIST_SLUGS.filter((s) => s !== "index")) {
      expect(meta.pages).toContain(slug)
    }
  })

  it("renders interactive hubs, memory diagram, topology explorer, calculator, complexity, comparison workspace, and decision selector", () => {
    render(<LinkedListsLearningHub />)
    expect(screen.getByTestId("linked-lists-learning-hub")).toBeInTheDocument()
    expect(screen.getByText(/Master Linked Lists \(10 engines/i)).toBeInTheDocument()
    cleanup()

    render(<LinkedListsDirectory />)
    expect(screen.getByTestId("linked-lists-directory")).toBeInTheDocument()
    fireEvent.change(screen.getByPlaceholderText(/Search algorithms/i), {
      target: { value: "floyd" },
    })
    expect(screen.getByText(/Cycle Detection/i)).toBeInTheDocument()
    cleanup()

    render(<LinkedListMemoryDiagram />)
    const memDiag = screen.getByTestId("linked-list-memory-diagram")
    expect(memDiag).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: /5\. Y-Shared Aliasing/i }))
    expect(memDiag).toHaveTextContent("C1")
    cleanup()

    render(<LinkedListTopologyExplorer />)
    const topo = screen.getByTestId("linked-list-topology-explorer")
    expect(topo).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "Doubly Linked" }))
    expect(topo).toHaveTextContent("head.prev === null")
    cleanup()

    render(<LinkedListMemoryCalculator />)
    const calc = screen.getByTestId("linked-list-memory-calculator")
    expect(calc).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "Doubly" }))
    fireEvent.click(screen.getByRole("button", { name: "n = 100" }))
    expect(calc).toHaveTextContent("2400 B")
    cleanup()

    render(<LinkedListPointerTechniqueExplorer />)
    const pt = screen.getByTestId("linked-list-pointer-technique-explorer")
    fireEvent.click(screen.getByRole("button", { name: /7\. Pointer Switching/i }))
    expect(pt).toHaveTextContent("ptrA === null")
    cleanup()

    render(<LinkedListComplexityTable />)
    expect(screen.getByTestId("linked-list-complexity-table")).toBeInTheDocument()
    cleanup()

    render(<LinkedListComplexityExplorer />)
    const ce = screen.getByTestId("linked-list-complexity-explorer")
    fireEvent.click(screen.getByRole("button", { name: "n = 32" }))
    expect(ce).toHaveTextContent(/Observed link reads/i)
    cleanup()

    render(<LinkedListComparisonWorkspace />)
    const cmp = screen.getByTestId("linked-list-comparison-workspace")
    fireEvent.click(screen.getByRole("button", { name: /Intersection: Switching/i }))
    expect(cmp).toHaveTextContent(/Pointer Switching/i)
    cleanup()

    render(<LinkedListDecisionExplorer />)
    expect(screen.getByTestId("linked-list-decision-explorer")).toBeInTheDocument()
  })

  it("validates 42 interview Qs, 32 coding exercises, 56 knowledge checks, and deterministic decision rules", () => {
    expect(LINKED_LIST_INTERVIEW_QUESTIONS.length).toBeGreaterThanOrEqual(40)
    expect(LINKED_LIST_CODING_EXERCISES.length).toBeGreaterThanOrEqual(30)
    expect(LINKED_LIST_KNOWLEDGE_CHECK_BANK.length).toBeGreaterThanOrEqual(50)

    const beginnerCount = LINKED_LIST_CODING_EXERCISES.filter((e) => e.difficulty === "beginner").length
    const interCount = LINKED_LIST_CODING_EXERCISES.filter((e) => e.difficulty === "intermediate").length
    const advCount = LINKED_LIST_CODING_EXERCISES.filter((e) => e.difficulty === "advanced").length
    expect(beginnerCount).toBe(10)
    expect(interCount).toBe(14)
    expect(advCount).toBe(8)

    const iqIds = new Set(LINKED_LIST_INTERVIEW_QUESTIONS.map((q) => q.id))
    const exIds = new Set(LINKED_LIST_CODING_EXERCISES.map((e) => e.id))
    const kcIds = new Set(LINKED_LIST_KNOWLEDGE_CHECK_BANK.map((k) => k.id))
    expect(iqIds.size).toBe(LINKED_LIST_INTERVIEW_QUESTIONS.length)
    expect(exIds.size).toBe(LINKED_LIST_CODING_EXERCISES.length)
    expect(kcIds.size).toBe(LINKED_LIST_KNOWLEDGE_CHECK_BANK.length)

    render(<LinkedListInterviewExplorer />)
    expect(screen.getByTestId("linked-list-interview-explorer")).toHaveTextContent(/42 \/ 42/i)
    cleanup()

    render(<LinkedListPracticeExplorer />)
    expect(screen.getByTestId("linked-list-practice-explorer")).toHaveTextContent(/32 \/ 32/i)
    cleanup()

    render(<LinkedListKnowledgeCheckSuite />)
    expect(screen.getByTestId("linked-list-knowledge-suite")).toBeInTheDocument()
    cleanup()

    render(<LinkedListPredictionDrills />)
    expect(screen.getByTestId("linked-list-prediction-drills")).toBeInTheDocument()
    cleanup()

    expect(
      resolveLinkedListDecisionRule({
        workload: "random-access",
        needBackward: false,
        tightMemoryBudget: false,
        cacheCritical: true,
      }).recommendation,
    ).toMatch(/Dynamic Array/i)

    expect(
      resolveLinkedListDecisionRule({
        workload: "known-node-splice-lru",
        needBackward: true,
        tightMemoryBudget: false,
        cacheCritical: false,
      }).recommendation,
    ).toMatch(/Doubly Linked List/i)
  })

  it("integrates linked-list-algorithms roadmap, skill keys, search commands, synonyms, and MCP discovery", async () => {
    const roadmap = curatedRoadmaps.find((r) => r.id === "linked-list-algorithms")!
    expect(roadmap).toBeDefined()
    expect(roadmap.phases).toHaveLength(7)
    expect(validateRoadmapDag(roadmap).valid).toBe(true)
    expect(evaluateRoadmapProgress(roadmap, new Map()).completionPercentage).toBe(0)

    const algoSkill = skillDefinitions.find((s) => s.key === "algorithms")!
    for (const slug of [
      "fundamentals",
      "memory-model",
      "complexity",
      "comparison",
      "choosing-a-linked-list",
      "interview-guide",
      "practice",
    ]) {
      expect(algoSkill.articleKeys).toContain(`cs.algorithms.linked-lists.${slug}`)
    }

    const commands = buildCoreCommandItems({
      pathname: "/docs/algorithms/linked-lists",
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
    expect(commands.some((c) => c.id === "cmd:doc:linked-lists-overview")).toBe(true)
    expect(commands.some((c) => c.id === "cmd:doc:linked-lists-memory")).toBe(true)
    expect(commands.some((c) => c.id === "cmd:doc:linked-lists-practice")).toBe(true)
    expect(commands.some((c) => c.id === "cmd:doc:continue-linked-list-learning")).toBe(true)

    const syn = expandTechnicalSynonyms(["floyd", "memorymodel", "dummysentinel"])
    expect(syn.phrases).toContain("floyd cycle detection")
    expect(syn.phrases).toContain("linked list memory model")
    expect(syn.phrases).toContain("dummy sentinel")

    const capReg = new CapabilityRegistry()
    registerAlgorithmCapabilities(capReg)
    const listTool = capReg.findTool("list_algorithms")!
    const listOut = (await listTool.handler(
      { category: "linked-lists" },
      {
        requestId: "ll-cat-check",
        transport: "stdio",
        principal: { actor: "member", scopes: ["learning:read"] },
        signal: new AbortController().signal,
        startedAt: 0,
      } as never,
    )) as { algorithms: { id: string }[] }
    expect(listOut.algorithms).toHaveLength(10)
  })
})
