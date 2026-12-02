// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"

import {
  articleFrontmatterSchema,
  buildKnowledgeGraph,
  createHeadingAnchorGenerator,
  estimateDetailedReadingTime,
  normalizeDifficulty,
  resolveRelatedArticles,
  stableContentIdSchema,
  validateKnowledgeCorpus,
  type KnowledgeArticleRecord,
} from "@rabit/content/knowledge"
import { discoverDocsCorpus } from "@rabit/content/knowledge-node"
import { MarkdownRenderer } from "@rabit/content/markdown"
import { mdxComponents } from "@rabit/content/mdx"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import path from "node:path"
import { afterEach, describe, expect, it, vi } from "vitest"
import { DocsOutline } from "@/components/docs/outline"
import { validateDiagram } from "../../../packages/content/src/mermaid/security"

afterEach(cleanup)

type TestEntry = KnowledgeArticleRecord & { rawFrontmatter: unknown }

function makeArticle(overrides: Partial<TestEntry> = {}): TestEntry {
  const base: TestEntry = {
    id: "cs.algorithms.searching.binary-search",
    slug: "algorithms/searching/binary-search",
    route: "/docs/algorithms/searching/binary-search",
    filePath: "algorithms/searching/binary-search.mdx",
    subject: "algorithms",
    subjectTitle: "Algorithms",
    chapter: "searching",
    chapterTitle: "Searching",
    order: 1,
    status: "published",
    title: "Binary Search",
    description: "Halve sorted intervals recursively or iteratively.",
    difficulty: "Beginner",
    tags: ["Searching", "Arrays"],
    prerequisites: [],
    related: [],
    objectives: ["Explain logarithmic runtime"],
    complexity: null,
    references: [],
    authors: [],
    updated: null,
    reviewedAt: null,
    readingTime: {
      minutes: 2,
      proseWords: 220,
      codeLines: 0,
      mathExpressions: 0,
      diagrams: 0,
      isEstimate: true,
    },
    headings: [{ level: 2, title: "Overview", anchor: "overview" }],
    internalLinks: [],
    codeExamples: [],
    diagrams: [],
    bodyMarkdown: "## Overview\n\nBinary search narrows sorted bounds.",
    revision: "rev-1",
    rawFrontmatter: {
      id: "cs.algorithms.searching.binary-search",
      title: "Binary Search",
      description: "Halve sorted intervals recursively or iteratively.",
      status: "published",
    },
    ...overrides,
  }
  return base
}

describe("Phase 15 Knowledge Engine", () => {
  it("validates frontmatter contracts, stable content IDs, and reference security", () => {
    expect(
      stableContentIdSchema.safeParse("cs.algorithms.searching.binary-search")
        .success,
    ).toBe(true)
    expect(stableContentIdSchema.safeParse("INVALID_ID!").success).toBe(false)
    expect(normalizeDifficulty("beginner")).toBe("Beginner")
    expect(normalizeDifficulty("Intermediate")).toBe("Intermediate")

    const valid = articleFrontmatterSchema.safeParse({
      id: "cs.algorithms.searching.binary-search",
      title: "Binary Search",
      description: "Divide and conquer lookup.",
      status: "published",
      difficulty: "beginner",
      complexity: {
        best: "O(1)",
        average: "O(log n)",
        worst: "O(log n)",
        space: "O(1)",
      },
      references: [
        {
          title: "MIT Press",
          url: "https://mitpress.mit.edu/algorithms",
        },
      ],
    })
    expect(valid.success).toBe(true)

    const badRef = articleFrontmatterSchema.safeParse({
      title: "Unsafe",
      description: "Reject javascript links",
      references: [{ title: "XSS", url: "javascript:alert(1)" }],
    })
    expect(badRef.success).toBe(false)
  })

  it("produces deterministic reading estimates and deduplicated heading anchors", () => {
    const anchorOf = createHeadingAnchorGenerator()
    expect(anchorOf("Walkthrough")).toBe("walkthrough")
    expect(anchorOf("Walkthrough")).toBe("walkthrough-1")

    const prose =
      "Binary search works cleanly on monotonic collections. ".repeat(40)
    const sample = `${prose}\n\`\`\`ts\nconst x = 1\nconst y = 2\n\`\`\`\n$$\nT(n) = T(n/2) + 1\n$$\n\`\`\`mermaid\nflowchart LR\nA --> B\n\`\`\``
    const estimate = estimateDetailedReadingTime(sample)
    expect(estimate.proseWords).toBeGreaterThan(150)
    expect(estimate.codeLines).toBeGreaterThanOrEqual(2)
    expect(estimate.diagrams).toBe(1)
    expect(estimate.mathExpressions).toBe(1)
    expect(estimate.minutes).toBeGreaterThanOrEqual(2)
  })

  it("detects DAG prerequisite cycles, missing targets, draft leakage, and broken anchors", () => {
    const a = makeArticle({
      id: "cs.algorithms.a",
      route: "/docs/algorithms/a",
      slug: "algorithms/a",
      filePath: "algorithms/a.mdx",
      prerequisites: ["cs.algorithms.b"],
      internalLinks: ["/docs/algorithms/missing#section"],
      rawFrontmatter: {
        id: "cs.algorithms.a",
        title: "Article A",
        description: "Sample cycle source",
        status: "published",
      },
    })
    const b = makeArticle({
      id: "cs.algorithms.b",
      title: "Article B",
      route: "/docs/algorithms/b",
      slug: "algorithms/b",
      filePath: "algorithms/b.mdx",
      prerequisites: ["cs.algorithms.a"],
      related: ["cs.algorithms.draft-topic"],
      rawFrontmatter: {
        id: "cs.algorithms.b",
        title: "Article B",
        description: "Sample cycle sink",
        status: "published",
      },
    })
    const draft = makeArticle({
      id: "cs.algorithms.draft-topic",
      title: "Draft",
      route: "/docs/algorithms/draft",
      slug: "algorithms/draft",
      filePath: "algorithms/draft.mdx",
      status: "draft",
      rawFrontmatter: {
        id: "cs.algorithms.draft-topic",
        title: "Draft",
        description: "Unpublished draft topic",
        status: "draft",
      },
    })

    const report = validateKnowledgeCorpus({ entries: [a, b, draft] })
    expect(report.ok).toBe(false)
    const codes = report.errors.map((e) => e.code)
    expect(codes).toContain("PREREQUISITE_CYCLE")
    expect(codes).toContain("BROKEN_INTERNAL_LINK")
    expect(codes).toContain("PUBLISHED_REFERENCES_UNPUBLISHED")
  })

  it("ranks related articles across explicit links, tags, and subject similarity cleanly", () => {
    const target = makeArticle({
      tags: ["Searching", "Invariants"],
      related: ["cs.algorithms.searching.linear-search"],
    })
    const explicit = makeArticle({
      id: "cs.algorithms.searching.linear-search",
      title: "Linear Search",
      route: "/docs/algorithms/searching/linear-search",
      slug: "algorithms/searching/linear-search",
      tags: ["Searching"],
    })
    const sameSubject = makeArticle({
      id: "cs.algorithms.sorting.fundamentals",
      title: "Sorting",
      route: "/docs/algorithms/sorting/fundamentals",
      slug: "algorithms/sorting/fundamentals",
      tags: ["Sorting", "Invariants"],
    })
    const unrelated = makeArticle({
      id: "docs.authoring",
      title: "Authoring",
      route: "/docs/authoring",
      slug: "authoring",
      subject: "authoring",
      subjectTitle: "Content authoring",
      tags: ["Markdown"],
    })

    const graph = buildKnowledgeGraph([
      target,
      explicit,
      sameSubject,
      unrelated,
    ])
    expect(graph.edges.some((e) => e.type === "related")).toBe(true)

    const ranked = resolveRelatedArticles(
      target,
      [target, explicit, sameSubject, unrelated],
      4,
    )
    expect(ranked[0]?.id).toBe("cs.algorithms.searching.linear-search")
    expect(ranked.map((r) => r.id)).toContain(
      "cs.algorithms.sorting.fundamentals",
    )
  })

  it("validates real repository corpus with strict draft exclusion", () => {
    const docsDir = path.resolve(process.cwd(), "content/docs")
    const corpus = discoverDocsCorpus(docsDir)
    expect(corpus.validation.ok).toBe(true)
    expect(corpus.subjects.map((s) => s.slug)).toEqual(
      expect.arrayContaining([
        "getting-started",
        "authoring",
        "data-structures",
        "algorithms",
      ]),
    )
    expect(
      corpus.publishedArticles.some(
        (a) => a.id === "cs.algorithms.dp.memoization",
      ),
    ).toBe(false)
    expect(
      corpus.allEntries.some(
        (a) => a.id === "cs.algorithms.dp.memoization" && a.status === "draft",
      ),
    ).toBe(true)
    expect(
      corpus.publishedArticles.find(
        (a) => a.id === "cs.algorithms.searching.binary-search",
      )?.codeExamples.length,
    ).toBeGreaterThanOrEqual(1)

    for (const article of corpus.publishedArticles) {
      for (const diagram of article.diagrams) {
        expect(
          validateDiagram(diagram.source, true),
          `${article.filePath} (${diagram.id})`,
        ).toBeUndefined()
      }
    }
  })

  it("renders interactive GlossaryTerm and safe References while keeping untrusted Markdown inert", () => {
    const GlossaryTerm = mdxComponents.GlossaryTerm
    const References = mdxComponents.References
    render(
      <div>
        <GlossaryTerm id="time-complexity">Time Complexity</GlossaryTerm>
        <References
          items={[
            {
              title: "Introduction to Algorithms",
              author: "Cormen et al.",
              url: "https://mitpress.mit.edu",
            },
            {
              title: "Unsafe Scheme",
              url: "javascript:alert(1)",
            },
          ]}
        />
        <MarkdownRenderer
          source={
            '<GlossaryTerm id="time-complexity" />\n\n<script>window.__xss=true</script>\n\nSafe paragraph.'
          }
          idPrefix="inert-"
        />
      </div>,
    )

    const trigger = screen.getByRole("button", {
      name: /Definition of Time Complexity/i,
    })
    fireEvent.click(trigger)
    expect(
      screen.getByText(/how the number of elementary operations grows/i),
    ).toBeInTheDocument()

    expect(
      screen.getByRole("link", { name: "Introduction to Algorithms" }),
    ).toHaveAttribute("href", "https://mitpress.mit.edu")
    expect(
      screen.queryByRole("link", { name: "Unsafe Scheme" }),
    ).not.toBeInTheDocument()
    expect(screen.getByText("Safe paragraph.")).toBeInTheDocument()
    expect((window as unknown as { __xss?: boolean }).__xss).toBeUndefined()
  })

  it("clamps long DocsOutline headings on one line and shows full text in tooltip when truncated", async () => {
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        observe = vi.fn()
        disconnect = vi.fn()
        unobserve = vi.fn()
      },
    )
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe = vi.fn()
        disconnect = vi.fn()
        unobserve = vi.fn()
      },
    )

    try {
      const longTitle = "Hierarchical structure invariants"
      const shortTitle = "Overview"

      render(
        <DocsOutline
          items={[
            { title: longTitle, url: "#hierarchical", depth: 2 },
            { title: shortTitle, url: "#overview", depth: 2 },
          ]}
        />,
      )

      const desktopNav = screen.getByRole("navigation", {
        name: "On this page",
      })
      const longLink = desktopNav.querySelector('a[href="#hierarchical"]')!
      const longSpan = longLink.querySelector(".ui-truncated-text")!
      const shortLink = desktopNav.querySelector('a[href="#overview"]')!
      const shortSpan = shortLink.querySelector(".ui-truncated-text")!

      Object.defineProperty(longSpan, "scrollWidth", {
        value: 260,
        configurable: true,
      })
      Object.defineProperty(longSpan, "clientWidth", {
        value: 140,
        configurable: true,
      })
      Object.defineProperty(shortSpan, "scrollWidth", {
        value: 80,
        configurable: true,
      })
      Object.defineProperty(shortSpan, "clientWidth", {
        value: 140,
        configurable: true,
      })

      fireEvent.mouseEnter(longLink)
      fireEvent.focus(longLink)
      expect(
        await screen.findByRole("tooltip", { name: longTitle }),
      ).toBeInTheDocument()

      fireEvent.blur(longLink)
      fireEvent.mouseEnter(shortLink)
      fireEvent.focus(shortLink)
      expect(
        screen.queryByRole("tooltip", { name: shortTitle }),
      ).not.toBeInTheDocument()
    } finally {
      vi.unstubAllGlobals()
    }
  })
})
