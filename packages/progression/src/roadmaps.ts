import type { LearningProgressState } from "@rabit/workspace"
import type { RoadmapNodeState } from "./contracts"

export interface RoadmapPhaseDefinition {
  id: string
  order: number
  title: string
  description: string
}

export interface RoadmapNodeDefinition {
  id: string
  phaseId: string
  articleKey: string
  articleHref: string
  subjectKey: string
  skillKey: string
  title: string
  description: string
  difficulty: "Beginner" | "Intermediate" | "Advanced"
  estimatedMinutes: number
  optional?: boolean
  x: number
  y: number
}

export interface RoadmapEdgeDefinition {
  id: string
  fromNodeId: string
  toNodeId: string
  required: boolean
}

export interface RoadmapMilestoneDefinition {
  key: string
  title: string
  description: string
  requiredNodeIds: readonly string[]
  xpReward: number
}

export interface RoadmapDefinition {
  id: string
  version: number
  title: string
  description: string
  subject: string
  difficulty: "Beginner" | "Intermediate" | "Advanced"
  estimatedHours: number
  status: "published" | "draft"
  objectives: readonly string[]
  phases: readonly RoadmapPhaseDefinition[]
  nodes: readonly RoadmapNodeDefinition[]
  edges: readonly RoadmapEdgeDefinition[]
  milestones: readonly RoadmapMilestoneDefinition[]
}

/**
 * Curated roadmaps strictly backed by genuine published articles in `apps/web/content/docs/`.
 * Zero fake articles or dead paths.
 */
export const curatedRoadmaps: readonly RoadmapDefinition[] = [
  {
    id: "cs-foundations",
    version: 1,
    title: "Computer Science Foundations",
    description:
      "Master algorithmic complexity thinking, linear structures, trees, graphs, and core searching/sorting.",
    subject: "Computer Science",
    difficulty: "Beginner",
    estimatedHours: 6,
    status: "published",
    objectives: [
      "Read asymptotic Big-O bounds fluently",
      "Understand memory tradeoffs across arrays, stacks, trees, and graphs",
      "Compare linear search, binary search, and fundamental sorting invariants",
    ],
    phases: [
      {
        id: "phase-orientation",
        order: 1,
        title: "Analytical Foundations",
        description: "Study workflow and asymptotic reasoning.",
      },
      {
        id: "phase-structures",
        order: 2,
        title: "Core Data Structures",
        description: "Contiguous memory, LIFO disciplines, and hierarchical models.",
      },
      {
        id: "phase-algorithms",
        order: 3,
        title: "Foundational Algorithms",
        description: "Searching, sorting, and recursive state optimization.",
      },
    ],
    nodes: [
      {
        id: "csf-reading",
        phaseId: "phase-orientation",
        articleKey: "docs.getting-started.reading",
        articleHref: "/docs/getting-started/reading",
        subjectKey: "getting-started",
        skillKey: "programming-fundamentals",
        title: "Reading Technical Docs Effectively",
        description: "Establish disciplined CS reading, note-taking, and code analysis habits.",
        difficulty: "Beginner",
        estimatedMinutes: 15,
        x: 120,
        y: 80,
      },
      {
        id: "csf-asymptotic",
        phaseId: "phase-orientation",
        articleKey: "cs.algorithms.complexity.asymptotic-notation",
        articleHref: "/docs/algorithms/complexity/asymptotic-notation",
        subjectKey: "algorithms",
        skillKey: "problem-solving",
        title: "Asymptotic Notation",
        description: "Analyze best, average, and worst-case growth cleanly with Big-O.",
        difficulty: "Beginner",
        estimatedMinutes: 30,
        x: 340,
        y: 80,
      },
      {
        id: "csf-arrays",
        phaseId: "phase-structures",
        articleKey: "cs.data-structures.arrays.introduction",
        articleHref: "/docs/data-structures/arrays/introduction",
        subjectKey: "data-structures",
        skillKey: "data-structures",
        title: "Arrays & Contiguous Memory",
        description: "Constant-time indexing, cache locality, and shifting costs.",
        difficulty: "Beginner",
        estimatedMinutes: 25,
        x: 120,
        y: 220,
      },
      {
        id: "csf-stacks",
        phaseId: "phase-structures",
        articleKey: "cs.data-structures.stacks.introduction",
        articleHref: "/docs/data-structures/stacks/introduction",
        subjectKey: "data-structures",
        skillKey: "data-structures",
        title: "Stacks (LIFO)",
        description: "Call stacks, monotonic patterns, and balanced expression checks.",
        difficulty: "Beginner",
        estimatedMinutes: 25,
        x: 340,
        y: 220,
      },
      {
        id: "csf-linear-search",
        phaseId: "phase-algorithms",
        articleKey: "cs.algorithms.searching.linear-search",
        articleHref: "/docs/algorithms/searching/linear-search",
        subjectKey: "algorithms",
        skillKey: "algorithms",
        title: "Linear Search",
        description: "Sequential scanning baseline when ordering guarantees do not hold.",
        difficulty: "Beginner",
        estimatedMinutes: 20,
        x: 120,
        y: 360,
      },
      {
        id: "csf-binary-search",
        phaseId: "phase-algorithms",
        articleKey: "cs.algorithms.searching.binary-search",
        articleHref: "/docs/algorithms/searching/binary-search",
        subjectKey: "algorithms",
        skillKey: "algorithms",
        title: "Binary Search",
        description: "Logarithmic half-interval search invariants on monotonic domains.",
        difficulty: "Intermediate",
        estimatedMinutes: 35,
        x: 340,
        y: 360,
      },
      {
        id: "csf-sorting",
        phaseId: "phase-algorithms",
        articleKey: "cs.algorithms.sorting.fundamentals",
        articleHref: "/docs/algorithms/sorting/fundamentals",
        subjectKey: "algorithms",
        skillKey: "algorithms",
        title: "Sorting Fundamentals",
        description: "Stability, comparison lower bounds, and divide-and-conquer sorting.",
        difficulty: "Intermediate",
        estimatedMinutes: 40,
        x: 560,
        y: 360,
      },
      {
        id: "csf-authoring",
        phaseId: "phase-orientation",
        articleKey: "docs.authoring.syntax.code-and-diagrams",
        articleHref: "/docs/authoring/syntax/code-and-diagrams",
        subjectKey: "authoring",
        skillKey: "software-engineering",
        title: "Code & Diagram Notation",
        description: "Optional skill for documenting diagrams cleanly with Mermaid and KaTeX.",
        difficulty: "Beginner",
        estimatedMinutes: 15,
        optional: true,
        x: 560,
        y: 80,
      },
    ],
    edges: [
      { id: "e-csf-1", fromNodeId: "csf-reading", toNodeId: "csf-asymptotic", required: true },
      { id: "e-csf-2", fromNodeId: "csf-asymptotic", toNodeId: "csf-arrays", required: true },
      { id: "e-csf-3", fromNodeId: "csf-arrays", toNodeId: "csf-stacks", required: true },
      { id: "e-csf-4", fromNodeId: "csf-arrays", toNodeId: "csf-linear-search", required: true },
      { id: "e-csf-5", fromNodeId: "csf-linear-search", toNodeId: "csf-binary-search", required: true },
      { id: "e-csf-6", fromNodeId: "csf-binary-search", toNodeId: "csf-sorting", required: true },
      { id: "e-csf-7", fromNodeId: "csf-reading", toNodeId: "csf-authoring", required: false },
    ],
    milestones: [
      {
        key: "csf_milestone_core",
        title: "Core Analytical Foundations",
        description: "Complete initial reading method, Big-O analysis, and contiguous arrays.",
        requiredNodeIds: ["csf-reading", "csf-asymptotic", "csf-arrays"],
        xpReward: 150,
      },
      {
        key: "csf_milestone_search_sort",
        title: "Searching & Sorting Fluency",
        description: "Finish Linear Search, Binary Search, and Sorting Fundamentals.",
        requiredNodeIds: ["csf-linear-search", "csf-binary-search", "csf-sorting"],
        xpReward: 150,
      },
    ],
  },
  {
    id: "data-structures-algorithms",
    version: 1,
    title: "Data Structures & Algorithms",
    description:
      "Progress systematically from linear arrays and stacks through trees, graphs, searching, sorting, and memoization.",
    subject: "Algorithms & Data Structures",
    difficulty: "Intermediate",
    estimatedHours: 8,
    status: "published",
    objectives: [
      "Connect tree and graph abstractions to real traversal workloads",
      "Prove logarithmic bounds on monotonic search problems",
      "Recognize overlapping subproblems for dynamic programming memoization",
    ],
    phases: [
      {
        id: "dsa-linear",
        order: 1,
        title: "Linear Foundations & Bounds",
        description: "Big-O bounds, arrays, and stacks.",
      },
      {
        id: "dsa-non-linear",
        order: 2,
        title: "Trees & Graphs",
        description: "Hierarchical and networked structures.",
      },
      {
        id: "dsa-paradigms",
        order: 3,
        title: "Search, Sort & Memoization",
        description: "Core problem-solving algorithms.",
      },
    ],
    nodes: [
      {
        id: "dsa-asymptotic",
        phaseId: "dsa-linear",
        articleKey: "cs.algorithms.complexity.asymptotic-notation",
        articleHref: "/docs/algorithms/complexity/asymptotic-notation",
        subjectKey: "algorithms",
        skillKey: "problem-solving",
        title: "Asymptotic Notation",
        description: "Rigorous runtime and memory growth analysis.",
        difficulty: "Beginner",
        estimatedMinutes: 30,
        x: 120,
        y: 80,
      },
      {
        id: "dsa-arrays",
        phaseId: "dsa-linear",
        articleKey: "cs.data-structures.arrays.introduction",
        articleHref: "/docs/data-structures/arrays/introduction",
        subjectKey: "data-structures",
        skillKey: "data-structures",
        title: "Arrays",
        description: "Indexing, amortized resizing, and two-pointer memory layouts.",
        difficulty: "Beginner",
        estimatedMinutes: 25,
        x: 340,
        y: 80,
      },
      {
        id: "dsa-stacks",
        phaseId: "dsa-linear",
        articleKey: "cs.data-structures.stacks.introduction",
        articleHref: "/docs/data-structures/stacks/introduction",
        subjectKey: "data-structures",
        skillKey: "data-structures",
        title: "Stacks",
        description: "LIFO invariants and iterative traversal simulation.",
        difficulty: "Beginner",
        estimatedMinutes: 25,
        x: 560,
        y: 80,
      },
      {
        id: "dsa-trees",
        phaseId: "dsa-non-linear",
        articleKey: "cs.data-structures.trees.introduction",
        articleHref: "/docs/data-structures/trees/introduction",
        subjectKey: "data-structures",
        skillKey: "data-structures",
        title: "Trees & Hierarchies",
        description: "Rooted trees, binary invariants, depth/height, and traversals.",
        difficulty: "Intermediate",
        estimatedMinutes: 40,
        x: 220,
        y: 220,
      },
      {
        id: "dsa-graphs",
        phaseId: "dsa-non-linear",
        articleKey: "cs.data-structures.graphs.introduction",
        articleHref: "/docs/data-structures/graphs/introduction",
        subjectKey: "data-structures",
        skillKey: "data-structures",
        title: "Graphs & Representations",
        description: "Adjacency lists vs matrices, directed cycles, and connectivity.",
        difficulty: "Intermediate",
        estimatedMinutes: 45,
        x: 460,
        y: 220,
      },
      {
        id: "dsa-linear-search",
        phaseId: "dsa-paradigms",
        articleKey: "cs.algorithms.searching.linear-search",
        articleHref: "/docs/algorithms/searching/linear-search",
        subjectKey: "algorithms",
        skillKey: "algorithms",
        title: "Linear Search",
        description: "Unordered sequential scan baseline and best/worst-case analysis.",
        difficulty: "Beginner",
        estimatedMinutes: 20,
        x: 120,
        y: 360,
      },
      {
        id: "dsa-binary-search",
        phaseId: "dsa-paradigms",
        articleKey: "cs.algorithms.searching.binary-search",
        articleHref: "/docs/algorithms/searching/binary-search",
        subjectKey: "algorithms",
        skillKey: "algorithms",
        title: "Binary Search",
        description: "Logarithmic boundary search on ordered sequences.",
        difficulty: "Intermediate",
        estimatedMinutes: 35,
        x: 340,
        y: 360,
      },
      {
        id: "dsa-sorting",
        phaseId: "dsa-paradigms",
        articleKey: "cs.algorithms.sorting.fundamentals",
        articleHref: "/docs/algorithms/sorting/fundamentals",
        subjectKey: "algorithms",
        skillKey: "algorithms",
        title: "Sorting Fundamentals",
        description: "Divide-and-conquer vs quadratic sorting behavior and stability.",
        difficulty: "Intermediate",
        estimatedMinutes: 40,
        x: 560,
        y: 360,
      },
    ],
    edges: [
      { id: "e-dsa-1", fromNodeId: "dsa-asymptotic", toNodeId: "dsa-arrays", required: true },
      { id: "e-dsa-2", fromNodeId: "dsa-arrays", toNodeId: "dsa-stacks", required: true },
      { id: "e-dsa-3", fromNodeId: "dsa-stacks", toNodeId: "dsa-trees", required: true },
      { id: "e-dsa-4", fromNodeId: "dsa-trees", toNodeId: "dsa-graphs", required: true },
      { id: "e-dsa-5", fromNodeId: "dsa-arrays", toNodeId: "dsa-linear-search", required: true },
      { id: "e-dsa-6", fromNodeId: "dsa-linear-search", toNodeId: "dsa-binary-search", required: true },
      { id: "e-dsa-7", fromNodeId: "dsa-binary-search", toNodeId: "dsa-sorting", required: true },
    ],
    milestones: [
      {
        key: "dsa_milestone_non_linear",
        title: "Trees & Graphs Track",
        description: "Master stacks, trees, and graph modeling fundamentals.",
        requiredNodeIds: ["dsa-stacks", "dsa-trees", "dsa-graphs"],
        xpReward: 150,
      },
      {
        key: "dsa_milestone_optimization",
        title: "Searching & Sorting Fluency",
        description: "Complete linear search, binary search, and sorting fundamentals.",
        requiredNodeIds: ["dsa-linear-search", "dsa-binary-search", "dsa-sorting"],
        xpReward: 150,
      },
    ],
  },
] as const

export function validateRoadmapDag(roadmap: RoadmapDefinition): {
  valid: boolean
  errors: string[]
} {
  const errors: string[] = []
  const nodeIds = new Set<string>()
  const phaseIds = new Set(roadmap.phases.map((p) => p.id))

  for (const node of roadmap.nodes) {
    if (nodeIds.has(node.id)) {
      errors.push(`Duplicate node id: ${node.id}`)
    }
    nodeIds.add(node.id)
    if (!phaseIds.has(node.phaseId)) {
      errors.push(`Node ${node.id} references invalid phase ${node.phaseId}`)
    }
    if (!node.articleKey || !node.articleHref.startsWith("/docs/")) {
      errors.push(`Node ${node.id} lacks valid published documentation ref`)
    }
  }

  const adj = new Map<string, string[]>()
  for (const edge of roadmap.edges) {
    if (edge.fromNodeId === edge.toNodeId) {
      errors.push(`Self-dependency detected on ${edge.fromNodeId}`)
    }
    if (!nodeIds.has(edge.fromNodeId) || !nodeIds.has(edge.toNodeId)) {
      errors.push(`Invalid edge ${edge.id}: unknown endpoint`)
    }
    const list = adj.get(edge.fromNodeId) ?? []
    list.push(edge.toNodeId)
    adj.set(edge.fromNodeId, list)
  }

  // Kahn / DFS cycle detection
  const state = new Map<string, 0 | 1 | 2>()
  const hasCycle = (id: string): boolean => {
    const s = state.get(id) ?? 0
    if (s === 1) return true
    if (s === 2) return false
    state.set(id, 1)
    for (const next of adj.get(id) ?? []) {
      if (hasCycle(next)) return true
    }
    state.set(id, 2)
    return false
  }
  for (const id of nodeIds) {
    if (hasCycle(id)) {
      errors.push(`Cycle detected in roadmap ${roadmap.id} involving ${id}`)
      break
    }
  }

  for (const m of roadmap.milestones) {
    for (const reqId of m.requiredNodeIds) {
      if (!nodeIds.has(reqId)) {
        errors.push(`Milestone ${m.key} references missing node ${reqId}`)
      }
    }
  }

  return { valid: errors.length === 0, errors }
}

export interface EvaluatedRoadmapNode extends RoadmapNodeDefinition {
  state: RoadmapNodeState
  requiredPredecessorIds: string[]
  optionalPredecessorIds: string[]
  dependentNodeIds: string[]
  unmetRequiredTitles: string[]
}

export interface EvaluatedRoadmapResult {
  roadmap: RoadmapDefinition
  nodes: EvaluatedRoadmapNode[]
  requiredCount: number
  completedRequiredCount: number
  optionalCount: number
  completedOptionalCount: number
  completionPercentage: number
  completedMilestoneKeys: string[]
  isCompleted: boolean
}

export function evaluateRoadmapProgress(
  roadmap: RoadmapDefinition,
  progressByArticle: ReadonlyMap<string, LearningProgressState>,
): EvaluatedRoadmapResult {
  const nodeMap = new Map(roadmap.nodes.map((n) => [n.id, n]))
  const statusOfNode = new Map<string, LearningProgressState>()

  for (const n of roadmap.nodes) {
    statusOfNode.set(n.id, progressByArticle.get(n.articleKey) ?? "not_started")
  }

  const evaluated: EvaluatedRoadmapNode[] = roadmap.nodes.map((node) => {
    const incoming = roadmap.edges.filter((e) => e.toNodeId === node.id)
    const outgoing = roadmap.edges.filter((e) => e.fromNodeId === node.id)
    const reqPreds = incoming.filter((e) => e.required).map((e) => e.fromNodeId)
    const optPreds = incoming.filter((e) => !e.required).map((e) => e.fromNodeId)

    const unmetRequiredTitles = reqPreds
      .filter((predId) => statusOfNode.get(predId) !== "completed")
      .map((predId) => nodeMap.get(predId)?.title ?? predId)

    const rawStatus = statusOfNode.get(node.id) ?? "not_started"
    let state: RoadmapNodeState
    if (rawStatus === "completed") {
      state = "completed"
    } else if (rawStatus === "in_progress") {
      state = "in_progress"
    } else if (node.optional) {
      state = "optional"
    } else if (unmetRequiredTitles.length > 0) {
      state = "locked"
    } else {
      state = "available"
    }

    return {
      ...node,
      state,
      requiredPredecessorIds: reqPreds,
      optionalPredecessorIds: optPreds,
      dependentNodeIds: outgoing.map((e) => e.toNodeId),
      unmetRequiredTitles,
    }
  })

  const requiredNodes = evaluated.filter((n) => !n.optional)
  const optionalNodes = evaluated.filter((n) => Boolean(n.optional))
  const completedRequiredCount = requiredNodes.filter(
    (n) => n.state === "completed",
  ).length
  const completedOptionalCount = optionalNodes.filter(
    (n) => n.state === "completed",
  ).length
  const completionPercentage =
    requiredNodes.length === 0
      ? 0
      : Math.round((completedRequiredCount / requiredNodes.length) * 100)

  const completedMilestoneKeys = roadmap.milestones
    .filter((m) =>
      m.requiredNodeIds.every((nid) => statusOfNode.get(nid) === "completed"),
    )
    .map((m) => m.key)

  return {
    roadmap,
    nodes: evaluated,
    requiredCount: requiredNodes.length,
    completedRequiredCount,
    optionalCount: optionalNodes.length,
    completedOptionalCount,
    completionPercentage,
    completedMilestoneKeys,
    isCompleted:
      requiredNodes.length > 0 && completedRequiredCount === requiredNodes.length,
  }
}

export function findRoadmapById(roadmapId: string): RoadmapDefinition | null {
  return curatedRoadmaps.find((r) => r.id === roadmapId) ?? null
}
