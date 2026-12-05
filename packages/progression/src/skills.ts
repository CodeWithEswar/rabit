import type { LearningProgressState } from "@rabit/workspace"
import type { RevisionItemRecord } from "./contracts"
import { curatedRoadmaps, evaluateRoadmapProgress } from "./roadmaps"

export interface SkillDefinition {
  key: string
  name: string
  description: string
  category: string
  articleKeys: readonly string[]
}

export const skillDefinitions: readonly SkillDefinition[] = [
  {
    key: "programming-fundamentals",
    name: "Programming Fundamentals",
    description: "Structured reading, code notation, and reasoning discipline.",
    category: "Core CS",
    articleKeys: ["docs.getting-started.reading"],
  },
  {
    key: "problem-solving",
    name: "Problem Solving & Complexity",
    description: "Asymptotic growth bounds, space tradeoffs, and algorithm invariants.",
    category: "Analytical",
    articleKeys: ["cs.algorithms.complexity.asymptotic-notation"],
  },
  {
    key: "data-structures",
    name: "Data Structures",
    description: "Arrays, LIFO stacks, rooted trees, and graph representations.",
    category: "Core CS",
    articleKeys: [
      "cs.data-structures.arrays.introduction",
      "cs.data-structures.stacks.introduction",
      "cs.data-structures.trees.introduction",
      "cs.data-structures.graphs.introduction",
    ],
  },
  {
    key: "algorithms",
    name: "Algorithms",
    description: "Searching strategies, sorting stability invariants, and complexity bounds.",
    category: "Core CS",
    articleKeys: [
      "cs.algorithms.searching.index",
      "cs.algorithms.searching.fundamentals",
      "cs.algorithms.searching.complexity-analysis",
      "cs.algorithms.searching.linear-search",
      "cs.algorithms.searching.binary-search",
      "cs.algorithms.searching.jump-search",
      "cs.algorithms.searching.interpolation-search",
      "cs.algorithms.searching.exponential-search",
      "cs.algorithms.searching.fibonacci-search",
      "cs.algorithms.searching.ternary-search",
      "cs.algorithms.searching.hash-based-search",
      "cs.algorithms.arrays.index",
      "cs.algorithms.arrays.fundamentals",
      "cs.algorithms.arrays.array-traversal",
      "cs.algorithms.arrays.array-insertion",
      "cs.algorithms.arrays.array-deletion",
      "cs.algorithms.arrays.array-reversal",
      "cs.algorithms.arrays.array-rotation",
      "cs.algorithms.arrays.prefix-sum",
      "cs.algorithms.arrays.suffix-sum",
      "cs.algorithms.arrays.difference-array",
      "cs.algorithms.arrays.two-pointers",
      "cs.algorithms.arrays.sliding-window",
      "cs.algorithms.arrays.kadane",
      "cs.algorithms.arrays.dutch-national-flag",
      "cs.algorithms.arrays.mathematical-foundations",
      "cs.algorithms.arrays.complexity",
      "cs.algorithms.arrays.comparison",
      "cs.algorithms.arrays.choosing",
      "cs.algorithms.arrays.interview-preparation",
      "cs.algorithms.arrays.practice",
      "cs.algorithms.linked-lists.index",
      "cs.algorithms.linked-lists.fundamentals",
      "cs.algorithms.linked-lists.nodes-and-references",
      "cs.algorithms.linked-lists.memory-model",
      "cs.algorithms.linked-lists.singly-linked-list",
      "cs.algorithms.linked-lists.doubly-linked-list",
      "cs.algorithms.linked-lists.circular-linked-list",
      "cs.algorithms.linked-lists.linked-list-traversal",
      "cs.algorithms.linked-lists.linked-list-insertion",
      "cs.algorithms.linked-lists.linked-list-deletion",
      "cs.algorithms.linked-lists.linked-list-reversal",
      "cs.algorithms.linked-lists.find-middle-node",
      "cs.algorithms.linked-lists.cycle-detection",
      "cs.algorithms.linked-lists.cycle-removal",
      "cs.algorithms.linked-lists.merge-sorted-linked-lists",
      "cs.algorithms.linked-lists.remove-nth-node-from-end",
      "cs.algorithms.linked-lists.intersection-of-linked-lists",
      "cs.algorithms.linked-lists.complexity",
      "cs.algorithms.linked-lists.comparison",
      "cs.algorithms.linked-lists.choosing-a-linked-list",
      "cs.algorithms.linked-lists.interview-guide",
      "cs.algorithms.linked-lists.practice",
      "cs.algorithms.searching.comparison-guide",
      "cs.algorithms.searching.choosing-an-algorithm",
      "cs.algorithms.searching.interview-questions",
      "cs.algorithms.searching.practice",
      "cs.algorithms.sorting.fundamentals",
      "cs.algorithms.sorting.complexity-analysis",
      "cs.algorithms.sorting.stability",
      "cs.algorithms.sorting.bubble-sort",
      "cs.algorithms.sorting.selection-sort",
      "cs.algorithms.sorting.insertion-sort",
      "cs.algorithms.sorting.merge-sort",
      "cs.algorithms.sorting.quick-sort",
      "cs.algorithms.sorting.heap-sort",
      "cs.algorithms.sorting.counting-sort",
      "cs.algorithms.sorting.radix-sort",
      "cs.algorithms.sorting.bucket-sort",
      "cs.algorithms.sorting.shell-sort",
      "cs.algorithms.sorting.cocktail-shaker-sort",
      "cs.algorithms.sorting.comb-sort",
    ],
  },
  {
    key: "software-engineering",
    name: "Technical Documentation",
    description: "Communicating architecture diagrams and math notation clearly.",
    category: "Engineering",
    articleKeys: ["docs.authoring.syntax.code-and-diagrams"],
  },
  {
    key: "quantitative-aptitude",
    name: "Quantitative Aptitude",
    description:
      "Time, speed, distance, unit conversions, relative motion, trains, boats, races, and circular tracks.",
    category: "Aptitude",
    articleKeys: [
      "aptitude.tsd.introduction",
      "aptitude.tsd.fundamentals",
      "aptitude.tsd.unit-conversion",
      "aptitude.tsd.average-speed",
      "aptitude.tsd.relative-speed",
      "aptitude.tsd.speed-time-ratios",
      "aptitude.tsd.meeting-overtaking",
      "aptitude.tsd.trains",
      "aptitude.tsd.boats-streams",
      "aptitude.tsd.races",
      "aptitude.tsd.circular-tracks",
      "aptitude.tsd.mixed-journeys",
    ],
  },
] as const

export interface SkillEvidenceSummary {
  skillKey: string
  name: string
  description: string
  category: string
  totalTopics: number
  completedTopics: number
  inProgressTopics: number
  revisionReviewCount: number
  dueRevisionsCount: number
}

export function computeSkillProgress(options: {
  progressByArticle: ReadonlyMap<string, LearningProgressState>
  revisions: readonly RevisionItemRecord[]
  nowMs?: number
}): SkillEvidenceSummary[] {
  const now = options.nowMs ?? Date.now()
  return skillDefinitions.map((skill) => {
    const keySet = new Set(skill.articleKeys)
    let completed = 0
    let inProgress = 0
    for (const k of skill.articleKeys) {
      const st = options.progressByArticle.get(k)
      if (st === "completed") completed += 1
      else if (st === "in_progress") inProgress += 1
    }

    const skillRevs = options.revisions.filter((r) => keySet.has(r.articleKey))
    const revisionReviewCount = skillRevs.reduce(
      (sum, r) => sum + r.repetitions,
      0,
    )
    const dueRevisionsCount = skillRevs.filter(
      (r) => Date.parse(r.dueAt) <= now,
    ).length

    return {
      skillKey: skill.key,
      name: skill.name,
      description: skill.description,
      category: skill.category,
      totalTopics: skill.articleKeys.length,
      completedTopics: completed,
      inProgressTopics: inProgress,
      revisionReviewCount,
      dueRevisionsCount,
    }
  })
}

export interface LearningRecommendation {
  articleKey: string
  title: string
  href: string
  subjectKey: string
  reason: string
  priorityScore: number
  kind: "due_revision" | "roadmap_next" | "in_progress" | "prerequisite_gap" | "interest"
}

export interface SkillGapReport {
  analysisLabel: string
  targetRoadmapId: string | null
  missingFoundations: Array<{
    articleKey: string
    title: string
    href: string
    blockingTopicTitle: string
  }>
  incompleteRequiredTopics: Array<{
    articleKey: string
    title: string
    href: string
  }>
  dueRevisions: number
  recommendations: LearningRecommendation[]
}

/** Deterministic, transparent rule-based skill-gap and next-topic guidance. */
export function buildSkillGapAndRecommendations(options: {
  progressByArticle: ReadonlyMap<string, LearningProgressState>
  enrolledRoadmapIds: readonly string[]
  preferredSubjects: readonly string[]
  revisions: readonly RevisionItemRecord[]
  dueRevisionMeta?: ReadonlyMap<string, { title: string; href: string; subjectKey: string }>
  nowMs?: number
}): SkillGapReport {
  const now = options.nowMs ?? Date.now()
  const recommendations: LearningRecommendation[] = []
  const seenArticles = new Set<string>()
  const missingFoundations: SkillGapReport["missingFoundations"] = []
  const incompleteRequiredTopics: SkillGapReport["incompleteRequiredTopics"] = []

  // 1. Due spaced revisions get immediate gentle priority
  const dueRevs = options.revisions.filter((r) => Date.parse(r.dueAt) <= now)
  for (const rev of dueRevs.slice(0, 3)) {
    const meta = options.dueRevisionMeta?.get(rev.articleKey)
    seenArticles.add(rev.articleKey)
    recommendations.push({
      articleKey: rev.articleKey,
      title: meta?.title ?? rev.articleKey,
      href: "/learning/revision",
      subjectKey: rev.subjectKey ?? meta?.subjectKey ?? "general",
      reason: "This topic is due for scheduled spaced revision.",
      priorityScore: 100,
      kind: "due_revision",
    })
  }

  // 2. Enrolled roadmap evaluation (fallback to primary cs-foundations if none enrolled)
  const targetRoadmapId =
    options.enrolledRoadmapIds[0] ?? curatedRoadmaps[0]?.id ?? null
  const primaryRoadmap =
    curatedRoadmaps.find((r) => r.id === targetRoadmapId) ?? curatedRoadmaps[0]

  if (primaryRoadmap) {
    const evalRes = evaluateRoadmapProgress(
      primaryRoadmap,
      options.progressByArticle,
    )
    for (const node of evalRes.nodes) {
      if (node.optional || node.state === "completed") continue
      incompleteRequiredTopics.push({
        articleKey: node.articleKey,
        title: node.title,
        href: node.articleHref,
      })

      if (node.state === "in_progress" && !seenArticles.has(node.articleKey)) {
        seenArticles.add(node.articleKey)
        recommendations.push({
          articleKey: node.articleKey,
          title: node.title,
          href: node.articleHref,
          subjectKey: node.subjectKey,
          reason: `Continues your active "${primaryRoadmap.title}" roadmap.`,
          priorityScore: 90,
          kind: "in_progress",
        })
      } else if (
        node.state === "available" &&
        !seenArticles.has(node.articleKey)
      ) {
        seenArticles.add(node.articleKey)
        const matchesPref = options.preferredSubjects.includes(node.subjectKey)
        recommendations.push({
          articleKey: node.articleKey,
          title: node.title,
          href: node.articleHref,
          subjectKey: node.subjectKey,
          reason: matchesPref
            ? `Prerequisites complete · matches your ${node.subjectKey} learning goal.`
            : `Next prerequisite-ready topic in "${primaryRoadmap.title}".`,
          priorityScore: matchesPref ? 85 : 80,
          kind: "roadmap_next",
        })
      } else if (node.state === "locked") {
        for (const reqId of node.requiredPredecessorIds) {
          const pred = evalRes.nodes.find((p) => p.id === reqId)
          if (pred && pred.state !== "completed") {
            missingFoundations.push({
              articleKey: pred.articleKey,
              title: pred.title,
              href: pred.articleHref,
              blockingTopicTitle: node.title,
            })
          }
        }
      }
    }
  }

  recommendations.sort((a, b) => b.priorityScore - a.priorityScore)

  return {
    analysisLabel: "Rule-based progression & prerequisite guidance",
    targetRoadmapId,
    missingFoundations: missingFoundations.slice(0, 8),
    incompleteRequiredTopics: incompleteRequiredTopics.slice(0, 12),
    dueRevisions: dueRevs.length,
    recommendations: recommendations.slice(0, 6),
  }
}
