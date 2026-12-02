import { describe, expect, it } from "vitest"
import {
  buildContinueLearningQueue,
  buildHighlightAnchor,
  buildLearningHeatmap,
  buildPersonalKnowledgeGraph,
  canTransitionStudySession,
  computeLineDiff,
  computeLiveStudyElapsedSeconds,
  computeSubjectProgressSummaries,
  extractKnowledgeReferences,
  findNoteTemplate,
  formatNoteForExport,
  noteCreateSchema,
  resolveHighlightAnchor,
} from "../index"

describe("@rabit/workspace domain helpers", () => {
  it("resolves exact, contextual, ambiguous, and orphaned highlight anchors safely", () => {
    const text =
      "Binary search splits a sorted array in half. In a balanced array, binary search takes logarithmic steps. Compare two halves cleanly."
    const first = buildHighlightAnchor({
      articleKey: "docs.algorithms.searching.binary-search",
      headingKey: "overview",
      fullText: text,
      startOffset: 0,
      endOffset: 13,
    })

    const exact = resolveHighlightAnchor(text, first)
    expect(exact).toEqual({
      status: "resolved",
      startOffset: 0,
      endOffset: 13,
      confidence: "exact_offset",
    })

    // Shifted offset still disambiguated by surrounding context
    const shifted = resolveHighlightAnchor(`Prefix note. ${text}`, first)
    expect(shifted.status).toBe("resolved")
    expect(shifted.confidence).toBe("unique_quote")

    // Ambiguous repeated snippet with identical surroundings returns ambiguous rather than guessing
    const dupText = "alpha beta gamma. alpha beta gamma."
    const dupAnchor = {
      version: 1 as const,
      articleKey: "a",
      headingKey: null,
      exact: "alpha beta",
      prefix: "none-matching-prefix-xyz",
      suffix: "none-matching-suffix-xyz",
      startOffset: 500,
      endOffset: 510,
    }
    expect(resolveHighlightAnchor(dupText, dupAnchor).status).toBe("ambiguous")
    expect(resolveHighlightAnchor("unrelated body text", dupAnchor).status).toBe(
      "orphaned",
    )
  })

  it("extracts wiki & markdown knowledge links while ignoring fenced code blocks", () => {
    const md = `
# Binary Search

Relates to [[note:11111111-1111-4111-8111-111111111111|Arrays]] and [Complexity](/docs/algorithms/complexity/asymptotic-notation).

\`\`\`ts
const ignored = "[[NotALink]]"
\`\`\`
`
    const refs = extractKnowledgeReferences(md)
    expect(refs).toHaveLength(2)
    expect(refs[0]).toMatchObject({
      targetType: "note",
      targetKey: "11111111-1111-4111-8111-111111111111",
      displayLabel: "Arrays",
    })
    expect(refs[1]).toMatchObject({
      targetType: "article",
      targetKey: "/docs/algorithms/complexity/asymptotic-notation",
    })
  })

  it("computes line diffs, sanitized exports, and note templates", () => {
    const tpl = findNoteTemplate("algorithm-analysis")
    expect(tpl.bodyMarkdown).toContain("## Time complexity")

    const diff = computeLineDiff("line 1\nold line\nline 3", "line 1\nnew line\nline 3")
    expect(diff.addedCount).toBe(1)
    expect(diff.removedCount).toBe(1)

    const exp = formatNoteForExport({
      title: "Binary Search / Part 1?",
      bodyMarkdown: "O(log n)",
      tags: ["algorithms"],
      format: "md",
    })
    expect(exp.filename).toBe("binary-search-part-1.md")
    expect(exp.content).toContain("#algorithms")
  })

  it("validates study transitions, active elapsed duration, progress, heatmap, and graph", () => {
    expect(canTransitionStudySession("active", "paused")).toBe(true)
    expect(canTransitionStudySession("completed", "active")).toBe(false)

    const elapsed = computeLiveStudyElapsedSeconds(
      {
        status: "active",
        activeDurationSeconds: 120,
        lastResumedAt: "2026-12-01T00:00:00.000Z",
        startedAt: "2026-12-01T00:00:00.000Z",
      },
      Date.parse("2026-12-01T00:03:00.000Z"),
    )
    expect(elapsed).toBe(300)

    const subjects = computeSubjectProgressSummaries(
      [
        {
          articleKey: "a1",
          subjectKey: "algorithms",
          subjectTitle: "Algorithms",
          title: "Binary search",
          href: "/docs/algorithms/searching/binary-search",
          order: 1,
        },
        {
          articleKey: "a2",
          subjectKey: "algorithms",
          subjectTitle: "Algorithms",
          title: "Sorting",
          href: "/docs/algorithms/sorting/fundamentals",
          order: 2,
        },
      ],
      [
        {
          userId: "u1",
          articleKey: "a1",
          subjectKey: "algorithms",
          status: "completed",
          startedAt: null,
          completedAt: "2026-12-01T00:00:00Z",
          lastReviewedAt: null,
          updatedAt: "2026-12-01T00:00:00Z",
        },
      ],
    )
    expect(subjects[0]?.completionPercentage).toBe(50)

    const queue = buildContinueLearningQueue({
      eligibleArticles: [
        {
          articleKey: "a2",
          subjectKey: "algorithms",
          subjectTitle: "Algorithms",
          title: "Sorting",
          href: "/docs/algorithms/sorting/fundamentals",
          order: 2,
        },
      ],
      progressRecords: [],
      readingHistory: [],
      pendingTasks: [],
      preferredSubjects: ["algorithms"],
    })
    expect(queue).toHaveLength(1)

    const heatmap = buildLearningHeatmap({
      range: "12w",
      timezone: "Asia/Kolkata",
      referenceNow: new Date("2026-12-01T12:00:00Z"),
      activities: [
        { occurredAt: "2026-12-01T10:00:00Z", studyMinutes: 45, eventCount: 2 },
      ],
    })
    expect(heatmap.days).toHaveLength(84)
    expect(heatmap.totalStudyMinutes).toBe(45)
    expect(heatmap.activeDays).toBe(1)

    const graph = buildPersonalKnowledgeGraph({
      notebooks: [
        {
          id: "nb-1",
          userId: "u1",
          name: "Algorithms",
          description: "",
          iconKey: "notebook",
          colorKey: "graphite",
          sortOrder: 0,
          isFavorite: false,
          archivedAt: null,
          deletedAt: null,
          createdAt: "",
          updatedAt: "",
        },
      ],
      notes: [
        {
          id: "n-1",
          userId: "u1",
          notebookId: "nb-1",
          folderId: null,
          title: "Binary Search",
          excerpt: "",
          tags: [],
          revision: 1,
          isFavorite: false,
          archivedAt: null,
          deletedAt: null,
          createdAt: "",
          updatedAt: "",
        },
      ],
      collections: [],
      collectionItems: [],
      links: [
        {
          id: "l-1",
          userId: "u1",
          sourceType: "note",
          sourceId: "n-1",
          targetType: "article",
          targetId: "/docs/algorithms/searching/binary-search",
          targetLabel: "Binary Search",
          createdAt: "",
        },
      ],
    })
    expect(graph.nodes).toHaveLength(3)
    expect(graph.edges).toHaveLength(2)

    expect(noteCreateSchema.safeParse({ title: "" }).success).toBe(false)
  })
})
