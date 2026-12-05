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
      {
        id: "csf-array-traversal",
        phaseId: "phase-algorithms",
        articleKey: "cs.algorithms.arrays.array-traversal",
        articleHref: "/docs/algorithms/arrays/array-traversal",
        subjectKey: "algorithms",
        skillKey: "algorithms",
        title: "Array Traversal",
        description: "Forward, reverse, and strided read-only sequential scans with simulated addresses.",
        difficulty: "Beginner",
        estimatedMinutes: 25,
        optional: true,
        x: 120,
        y: 290,
      },
      {
        id: "csf-array-insertion",
        phaseId: "phase-algorithms",
        articleKey: "cs.algorithms.arrays.array-insertion",
        articleHref: "/docs/algorithms/arrays/array-insertion",
        subjectKey: "algorithms",
        skillKey: "algorithms",
        title: "Array Insertion",
        description: "Right-to-left copy shifting, fixed capacity guards, and 2x dynamic buffer relocation.",
        difficulty: "Beginner",
        estimatedMinutes: 30,
        optional: true,
        x: 240,
        y: 290,
      },
      {
        id: "csf-array-deletion",
        phaseId: "phase-algorithms",
        articleKey: "cs.algorithms.arrays.array-deletion",
        articleHref: "/docs/algorithms/arrays/array-deletion",
        subjectKey: "algorithms",
        skillKey: "algorithms",
        title: "Array Deletion",
        description: "Left shifting, single-pass read/write compaction, trailing slot clearing, and quarter-full shrinking.",
        difficulty: "Beginner",
        estimatedMinutes: 30,
        optional: true,
        x: 360,
        y: 290,
      },
      {
        id: "csf-array-reversal",
        phaseId: "phase-algorithms",
        articleKey: "cs.algorithms.arrays.array-reversal",
        articleHref: "/docs/algorithms/arrays/array-reversal",
        subjectKey: "algorithms",
        skillKey: "algorithms",
        title: "Array Reversal",
        description:
          "Bidirectional two-pointer swaps, partial-range reversal, recursive stack frames, and out-of-place copying.",
        difficulty: "Beginner",
        estimatedMinutes: 20,
        optional: true,
        x: 495,
        y: 290,
      },
      {
        id: "csf-array-rotation",
        phaseId: "phase-algorithms",
        articleKey: "cs.algorithms.arrays.array-rotation",
        articleHref: "/docs/algorithms/arrays/array-rotation",
        subjectKey: "algorithms",
        skillKey: "algorithms",
        title: "Array Rotation",
        description:
          "Cyclic index mapping, signed distance normalization, three-reversal decomposition, and Euclidean GCD juggling.",
        difficulty: "Beginner",
        estimatedMinutes: 25,
        optional: true,
        x: 565,
        y: 290,
      },
      {
        id: "csf-prefix-sum",
        phaseId: "phase-algorithms",
        articleKey: "cs.algorithms.arrays.prefix-sum",
        articleHref: "/docs/algorithms/arrays/prefix-sum",
        subjectKey: "algorithms",
        skillKey: "algorithms",
        title: "Prefix Sum",
        description:
          "Inclusive and exclusive cumulative preprocessing, O(1) range queries, frequency counting, Subarray Sum = K, and 2D inclusion-exclusion.",
        difficulty: "Beginner",
        estimatedMinutes: 30,
        optional: true,
        x: 635,
        y: 290,
      },
      {
        id: "csf-suffix-sum",
        phaseId: "phase-algorithms",
        articleKey: "cs.algorithms.arrays.suffix-sum",
        articleHref: "/docs/algorithms/arrays/suffix-sum",
        subjectKey: "algorithms",
        skillKey: "algorithms",
        title: "Suffix Sum",
        description:
          "Reverse accumulation, padded/inclusive/exclusive suffix queries, prefix-suffix identity, O(1) equilibrium & partitioning, and Product Except Self.",
        difficulty: "Beginner",
        estimatedMinutes: 30,
        optional: true,
        x: 705,
        y: 290,
      },
      {
        id: "csf-difference-array",
        phaseId: "phase-algorithms",
        articleKey: "cs.algorithms.arrays.difference-array",
        articleHref: "/docs/algorithms/arrays/difference-array",
        subjectKey: "algorithms",
        skillKey: "algorithms",
        title: "Difference Array",
        description:
          "Discrete differences, Θ(1) boundary cancellation range updates, deferred Θ(n) prefix reconstruction, interval coverage, and 2D 4-corner rectangle updates.",
        difficulty: "Intermediate",
        estimatedMinutes: 35,
        optional: true,
        x: 775,
        y: 290,
      },
      {
        id: "csf-two-pointers",
        phaseId: "phase-algorithms",
        articleKey: "cs.algorithms.arrays.two-pointers",
        articleHref: "/docs/algorithms/arrays/two-pointers",
        subjectKey: "algorithms",
        skillKey: "algorithms",
        title: "Two Pointers",
        description:
          "Opposite-direction, same-direction compaction, dual sorted merge, container & rain water optimization, and Floyd cycle detection.",
        difficulty: "Intermediate",
        estimatedMinutes: 35,
        optional: true,
        x: 845,
        y: 290,
      },
      {
        id: "csf-sliding-window",
        phaseId: "phase-algorithms",
        articleKey: "cs.algorithms.arrays.sliding-window",
        articleHref: "/docs/algorithms/arrays/sliding-window",
        subjectKey: "algorithms",
        skillKey: "algorithms",
        title: "Sliding Window",
        description:
          "Half-open fixed rolling sums, monotonic variable windows, frequency coverage maps, and bounded circular monotonic deque optimization.",
        difficulty: "Intermediate",
        estimatedMinutes: 35,
        optional: true,
        x: 915,
        y: 290,
      },
      {
        id: "csf-kadane",
        phaseId: "phase-algorithms",
        articleKey: "cs.algorithms.arrays.kadane",
        articleHref: "/docs/algorithms/arrays/kadane",
        subjectKey: "algorithms",
        skillKey: "algorithms",
        title: "Kadane's Algorithm",
        description:
          "Dynamic programming optimal substructure, greedy negative-prefix elimination, Theta(1) space optimization, and fused Circular Kadane.",
        difficulty: "Intermediate",
        estimatedMinutes: 40,
        optional: true,
        x: 985,
        y: 290,
      },
      {
        id: "csf-dutch-national-flag",
        phaseId: "phase-algorithms",
        articleKey: "cs.algorithms.arrays.dutch-national-flag",
        articleHref: "/docs/algorithms/arrays/dutch-national-flag",
        subjectKey: "algorithms",
        skillKey: "algorithms",
        title: "Dutch National Flag",
        description:
          "Three-way in-place partitioning using low/mid/high pointers, shrinking unknown invariant, and 3-way Quick Sort integration.",
        difficulty: "Intermediate",
        estimatedMinutes: 35,
        optional: true,
        x: 1055,
        y: 290,
      },
      {
        id: "csf-linked-list-traversal",
        phaseId: "phase-algorithms",
        articleKey: "cs.algorithms.linked-lists.linked-list-traversal",
        articleHref: "/docs/algorithms/linked-lists/linked-list-traversal",
        subjectKey: "algorithms",
        skillKey: "algorithms",
        title: "Linked List Traversal",
        description:
          "Pointer-driven forward, backward, and bounded traversal across singly, doubly, and circular linked lists.",
        difficulty: "Beginner",
        estimatedMinutes: 30,
        optional: true,
        x: 1125,
        y: 290,
      },
      {
        id: "csf-linked-list-insertion",
        phaseId: "phase-algorithms",
        articleKey: "cs.algorithms.linked-lists.linked-list-insertion",
        articleHref: "/docs/algorithms/linked-lists/linked-list-insertion",
        subjectKey: "algorithms",
        skillKey: "algorithms",
        title: "Linked List Insertion",
        description:
          "Allocate nodes and rewire next, prev, head, tail, and circular boundary references in head, tail, index, relative, and sorted modes.",
        difficulty: "Beginner",
        estimatedMinutes: 35,
        optional: true,
        x: 1195,
        y: 290,
      },
      {
        id: "csf-linked-list-deletion",
        phaseId: "phase-algorithms",
        articleKey: "cs.algorithms.linked-lists.linked-list-deletion",
        articleHref: "/docs/algorithms/linked-lists/linked-list-deletion",
        subjectKey: "algorithms",
        skillKey: "algorithms",
        title: "Linked List Deletion",
        description:
          "Bypass head, tail, index, NodeId-selected, first-value, and all matching nodes cleanly while tracking detached and released memory.",
        difficulty: "Beginner",
        estimatedMinutes: 35,
        optional: true,
        x: 1265,
        y: 290,
      },
      {
        id: "csf-linked-list-reversal",
        phaseId: "phase-algorithms",
        articleKey: "cs.algorithms.linked-lists.linked-list-reversal",
        articleHref: "/docs/algorithms/linked-lists/linked-list-reversal",
        subjectKey: "algorithms",
        skillKey: "algorithms",
        title: "Linked List Reversal",
        description:
          "Reverse singly, doubly, circular, recursive stack-unwinding, and sublist [start, end) pointer topologies in place.",
        difficulty: "Intermediate",
        estimatedMinutes: 40,
        optional: true,
        x: 1335,
        y: 290,
      },
      {
        id: "csf-find-middle-node",
        phaseId: "phase-algorithms",
        articleKey: "cs.algorithms.linked-lists.find-middle-node",
        articleHref: "/docs/algorithms/linked-lists/find-middle-node",
        subjectKey: "algorithms",
        skillKey: "algorithms",
        title: "Find Middle Node",
        description:
          "Apply synchronized Fast (2×) and Slow (1×) pointer traversal with first vs. second even-length policy.",
        difficulty: "Beginner",
        estimatedMinutes: 25,
        optional: true,
        x: 1405,
        y: 290,
      },
      {
        id: "csf-cycle-detection",
        phaseId: "phase-algorithms",
        articleKey: "cs.algorithms.linked-lists.cycle-detection",
        articleHref: "/docs/algorithms/linked-lists/cycle-detection",
        subjectKey: "algorithms",
        skillKey: "algorithms",
        title: "Floyd's Cycle Detection",
        description:
          "Detect cycles by NodeId identity in Θ(1) extra space, uncover cycle entry and length λ, and compare with Visited Map.",
        difficulty: "Intermediate",
        estimatedMinutes: 35,
        optional: true,
        x: 1475,
        y: 290,
      },
      {
        id: "csf-cycle-removal",
        phaseId: "phase-algorithms",
        articleKey: "cs.algorithms.linked-lists.cycle-removal",
        articleHref: "/docs/algorithms/linked-lists/cycle-removal",
        subjectKey: "algorithms",
        skillKey: "algorithms",
        title: "Cycle Removal",
        description:
          "Locate the closing cycle predecessor and sever predecessor.next = null cleanly with zero node allocations.",
        difficulty: "Intermediate",
        estimatedMinutes: 30,
        optional: true,
        x: 1545,
        y: 290,
      },
      {
        id: "csf-merge-sorted-linked-lists",
        phaseId: "phase-algorithms",
        articleKey: "cs.algorithms.linked-lists.merge-sorted-linked-lists",
        articleHref: "/docs/algorithms/linked-lists/merge-sorted-linked-lists",
        subjectKey: "algorithms",
        skillKey: "algorithms",
        title: "Merge Sorted Linked Lists",
        description:
          "Stabilize and splice two sorted linear singly chains via iterative reference rewiring, recursive unwinding, or copy allocation.",
        difficulty: "Intermediate",
        estimatedMinutes: 35,
        optional: true,
        x: 1615,
        y: 290,
      },
      {
        id: "csf-remove-nth-node-from-end",
        phaseId: "phase-algorithms",
        articleKey: "cs.algorithms.linked-lists.remove-nth-node-from-end",
        articleHref: "/docs/algorithms/linked-lists/remove-nth-node-from-end",
        subjectKey: "algorithms",
        skillKey: "algorithms",
        title: "Remove Nth Node from End",
        description:
          "Maintain an exact N-step fast/slow offset to detach the target node in one pass cleanly without premature target reveal.",
        difficulty: "Intermediate",
        estimatedMinutes: 30,
        optional: true,
        x: 1685,
        y: 290,
      },
      {
        id: "csf-intersection-of-linked-lists",
        phaseId: "phase-algorithms",
        articleKey: "cs.algorithms.linked-lists.intersection-of-linked-lists",
        articleHref: "/docs/algorithms/linked-lists/intersection-of-linked-lists",
        subjectKey: "algorithms",
        skillKey: "algorithms",
        title: "Intersection of Linked Lists",
        description:
          "Detect shared NodeId identities across converging Y-chains using pointer switching, length alignment, or an identity hash set.",
        difficulty: "Intermediate",
        estimatedMinutes: 35,
        optional: true,
        x: 1755,
        y: 290,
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
      { id: "e-csf-8", fromNodeId: "csf-arrays", toNodeId: "csf-array-traversal", required: false },
      { id: "e-csf-9", fromNodeId: "csf-array-traversal", toNodeId: "csf-array-insertion", required: false },
      { id: "e-csf-10", fromNodeId: "csf-array-insertion", toNodeId: "csf-array-deletion", required: false },
      { id: "e-csf-11", fromNodeId: "csf-array-deletion", toNodeId: "csf-array-reversal", required: false },
      { id: "e-csf-12", fromNodeId: "csf-array-reversal", toNodeId: "csf-array-rotation", required: false },
      { id: "e-csf-13", fromNodeId: "csf-array-rotation", toNodeId: "csf-prefix-sum", required: false },
      { id: "e-csf-14", fromNodeId: "csf-prefix-sum", toNodeId: "csf-suffix-sum", required: false },
      { id: "e-csf-15", fromNodeId: "csf-suffix-sum", toNodeId: "csf-difference-array", required: false },
      { id: "e-csf-16", fromNodeId: "csf-difference-array", toNodeId: "csf-two-pointers", required: false },
      { id: "e-csf-17", fromNodeId: "csf-two-pointers", toNodeId: "csf-sliding-window", required: false },
      { id: "e-csf-18", fromNodeId: "csf-sliding-window", toNodeId: "csf-kadane", required: false },
      { id: "e-csf-19", fromNodeId: "csf-kadane", toNodeId: "csf-dutch-national-flag", required: false },
      { id: "e-csf-20", fromNodeId: "csf-dutch-national-flag", toNodeId: "csf-linked-list-traversal", required: false },
      { id: "e-csf-21", fromNodeId: "csf-linked-list-traversal", toNodeId: "csf-linked-list-insertion", required: false },
      { id: "e-csf-22", fromNodeId: "csf-linked-list-insertion", toNodeId: "csf-linked-list-deletion", required: false },
      { id: "e-csf-23", fromNodeId: "csf-linked-list-deletion", toNodeId: "csf-linked-list-reversal", required: false },
      { id: "e-csf-24", fromNodeId: "csf-linked-list-reversal", toNodeId: "csf-find-middle-node", required: false },
      { id: "e-csf-25", fromNodeId: "csf-find-middle-node", toNodeId: "csf-cycle-detection", required: false },
      { id: "e-csf-26", fromNodeId: "csf-cycle-detection", toNodeId: "csf-cycle-removal", required: false },
      { id: "e-csf-27", fromNodeId: "csf-cycle-removal", toNodeId: "csf-merge-sorted-linked-lists", required: false },
      { id: "e-csf-28", fromNodeId: "csf-merge-sorted-linked-lists", toNodeId: "csf-remove-nth-node-from-end", required: false },
      { id: "e-csf-29", fromNodeId: "csf-remove-nth-node-from-end", toNodeId: "csf-intersection-of-linked-lists", required: false },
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
  {
    id: "quantitative-time-speed-distance",
    version: 1,
    title: "Quantitative Aptitude — Time, Speed & Distance",
    description:
      "Master proportional motion models, unit conversions, average speed, relative velocity, trains, boats, races, circular tracks, and multi-stage journeys.",
    subject: "Aptitude",
    difficulty: "Intermediate",
    estimatedHours: 3,
    status: "published",
    objectives: [
      "Normalize speed, distance, and elapsed time dimensions without unit errors",
      "Model collinear relative motion, delayed starts, train clearances, and upstream bounds",
      "Solve linear races, modular circular meetings, and multi-segment journeys algebraically",
    ],
    phases: [
      {
        id: "phase-tsd-foundations",
        order: 1,
        title: "Core Motion & Proportions",
        description: "Fundamentals, exact unit multipliers, averages, and speed-time ratios.",
      },
      {
        id: "phase-tsd-relative",
        order: 2,
        title: "Relative Motion Systems",
        description: "Relative velocity, intersecting trajectories, trains, and river currents.",
      },
      {
        id: "phase-tsd-advanced",
        order: 3,
        title: "Races, Loops & Assessments",
        description: "Linear races, circular modular motion, mixed journeys, and topic mastery.",
      },
    ],
    nodes: [
      {
        id: "tsd-fundamentals",
        phaseId: "phase-tsd-foundations",
        articleKey: "aptitude.tsd.fundamentals",
        articleHref: "/aptitude/non-verbal/quantitative/time-speed-distance/fundamentals",
        subjectKey: "aptitude",
        skillKey: "quantitative-aptitude",
        title: "Fundamentals",
        description: "Core equations v = d/t, d = vt, t = d/v, and proportional invariance.",
        difficulty: "Beginner",
        estimatedMinutes: 12,
        x: 80,
        y: 80,
      },
      {
        id: "tsd-unit-conversion",
        phaseId: "phase-tsd-foundations",
        articleKey: "aptitude.tsd.unit-conversion",
        articleHref: "/aptitude/non-verbal/quantitative/time-speed-distance/unit-conversion",
        subjectKey: "aptitude",
        skillKey: "quantitative-aptitude",
        title: "Unit Conversion",
        description: "Exact 5/18 and 18/5 conversions, miles, and mixed-unit time.",
        difficulty: "Beginner",
        estimatedMinutes: 10,
        x: 260,
        y: 80,
      },
      {
        id: "tsd-average-speed",
        phaseId: "phase-tsd-foundations",
        articleKey: "aptitude.tsd.average-speed",
        articleHref: "/aptitude/non-verbal/quantitative/time-speed-distance/average-speed",
        subjectKey: "aptitude",
        skillKey: "quantitative-aptitude",
        title: "Average Speed",
        description: "Harmonic mean vs arithmetic mean and rest-inclusive elapsed averages.",
        difficulty: "Intermediate",
        estimatedMinutes: 15,
        x: 440,
        y: 80,
      },
      {
        id: "tsd-relative-speed",
        phaseId: "phase-tsd-relative",
        articleKey: "aptitude.tsd.relative-speed",
        articleHref: "/aptitude/non-verbal/quantitative/time-speed-distance/relative-speed",
        subjectKey: "aptitude",
        skillKey: "quantitative-aptitude",
        title: "Relative Speed",
        description: "Signed collinear velocity vA - vB and approach vs separation cases.",
        difficulty: "Intermediate",
        estimatedMinutes: 14,
        x: 620,
        y: 80,
      },
      {
        id: "tsd-speed-time-ratios",
        phaseId: "phase-tsd-foundations",
        articleKey: "aptitude.tsd.speed-time-ratios",
        articleHref: "/aptitude/non-verbal/quantitative/time-speed-distance/speed-time-ratios",
        subjectKey: "aptitude",
        skillKey: "quantitative-aptitude",
        title: "Speed-Time Ratios",
        description: "Inverse ratios, percentage time shifts, and early/late arrival equations.",
        difficulty: "Intermediate",
        estimatedMinutes: 15,
        x: 260,
        y: 220,
      },
      {
        id: "tsd-meeting-overtaking",
        phaseId: "phase-tsd-relative",
        articleKey: "aptitude.tsd.meeting-overtaking",
        articleHref: "/aptitude/non-verbal/quantitative/time-speed-distance/meeting-overtaking",
        subjectKey: "aptitude",
        skillKey: "quantitative-aptitude",
        title: "Meeting & Overtaking",
        description: "Intersection times, divergent bounds, and delayed departures.",
        difficulty: "Intermediate",
        estimatedMinutes: 16,
        x: 620,
        y: 220,
      },
      {
        id: "tsd-trains",
        phaseId: "phase-tsd-relative",
        articleKey: "aptitude.tsd.trains",
        articleHref: "/aptitude/non-verbal/quantitative/time-speed-distance/trains",
        subjectKey: "aptitude",
        skillKey: "quantitative-aptitude",
        title: "Trains",
        description: "Rear-clearance geometry for poles, platforms, and two-train crossings.",
        difficulty: "Intermediate",
        estimatedMinutes: 18,
        x: 440,
        y: 220,
      },
      {
        id: "tsd-boats-streams",
        phaseId: "phase-tsd-relative",
        articleKey: "aptitude.tsd.boats-streams",
        articleHref: "/aptitude/non-verbal/quantitative/time-speed-distance/boats-streams",
        subjectKey: "aptitude",
        skillKey: "quantitative-aptitude",
        title: "Boats & Streams",
        description: "Downstream/upstream speeds u + c, u - c and upstream viability u > c.",
        difficulty: "Intermediate",
        estimatedMinutes: 14,
        x: 620,
        y: 360,
      },
      {
        id: "tsd-races",
        phaseId: "phase-tsd-advanced",
        articleKey: "aptitude.tsd.races",
        articleHref: "/aptitude/non-verbal/quantitative/time-speed-distance/races",
        subjectKey: "aptitude",
        skillKey: "quantitative-aptitude",
        title: "Races",
        description: "Winning distance/time margins, head starts, and dead-heat resolution.",
        difficulty: "Advanced",
        estimatedMinutes: 15,
        x: 260,
        y: 360,
      },
      {
        id: "tsd-circular-tracks",
        phaseId: "phase-tsd-advanced",
        articleKey: "aptitude.tsd.circular-tracks",
        articleHref: "/aptitude/non-verbal/quantitative/time-speed-distance/circular-tracks",
        subjectKey: "aptitude",
        skillKey: "quantitative-aptitude",
        title: "Circular Tracks",
        description: "Modular lap wraparound, offset starts, and LCM simultaneous origin return.",
        difficulty: "Advanced",
        estimatedMinutes: 18,
        x: 440,
        y: 360,
      },
      {
        id: "tsd-mixed-journeys",
        phaseId: "phase-tsd-advanced",
        articleKey: "aptitude.tsd.mixed-journeys",
        articleHref: "/aptitude/non-verbal/quantitative/time-speed-distance/mixed-journeys",
        subjectKey: "aptitude",
        skillKey: "quantitative-aptitude",
        title: "Mixed Journeys",
        description: "Multi-stage speed shifts, scheduled stops, and algebraic round trips.",
        difficulty: "Advanced",
        estimatedMinutes: 20,
        x: 620,
        y: 480,
      },
      {
        id: "tsd-topic-assessment",
        phaseId: "phase-tsd-advanced",
        articleKey: "aptitude.tsd.introduction",
        articleHref: "/aptitude/non-verbal/quantitative/time-speed-distance/practice",
        subjectKey: "aptitude",
        skillKey: "quantitative-aptitude",
        title: "Topic Assessment",
        description: "Timed and guided mixed problem assessment across Time, Speed & Distance.",
        difficulty: "Advanced",
        estimatedMinutes: 25,
        optional: true,
        x: 440,
        y: 480,
      },
    ],
    edges: [
      { id: "e-tsd-1", fromNodeId: "tsd-fundamentals", toNodeId: "tsd-unit-conversion", required: true },
      { id: "e-tsd-2", fromNodeId: "tsd-unit-conversion", toNodeId: "tsd-average-speed", required: true },
      { id: "e-tsd-3", fromNodeId: "tsd-average-speed", toNodeId: "tsd-relative-speed", required: true },
      { id: "e-tsd-4", fromNodeId: "tsd-relative-speed", toNodeId: "tsd-speed-time-ratios", required: true },
      { id: "e-tsd-5", fromNodeId: "tsd-speed-time-ratios", toNodeId: "tsd-meeting-overtaking", required: true },
      { id: "e-tsd-6", fromNodeId: "tsd-meeting-overtaking", toNodeId: "tsd-trains", required: true },
      { id: "e-tsd-7", fromNodeId: "tsd-trains", toNodeId: "tsd-boats-streams", required: true },
      { id: "e-tsd-8", fromNodeId: "tsd-boats-streams", toNodeId: "tsd-races", required: true },
      { id: "e-tsd-9", fromNodeId: "tsd-races", toNodeId: "tsd-circular-tracks", required: true },
      { id: "e-tsd-10", fromNodeId: "tsd-circular-tracks", toNodeId: "tsd-mixed-journeys", required: true },
      { id: "e-tsd-11", fromNodeId: "tsd-mixed-journeys", toNodeId: "tsd-topic-assessment", required: false },
    ],
    milestones: [
      {
        key: "tsd_milestone_core",
        title: "Core Motion & Averages",
        description: "Complete Fundamentals, Unit Conversion, Average Speed, and Relative Speed.",
        requiredNodeIds: [
          "tsd-fundamentals",
          "tsd-unit-conversion",
          "tsd-average-speed",
          "tsd-relative-speed",
        ],
        xpReward: 150,
      },
      {
        key: "tsd_milestone_applied",
        title: "Applied Motion Systems",
        description: "Master Trains, Boats & Streams, Races, Circular Tracks, and Mixed Journeys.",
        requiredNodeIds: [
          "tsd-trains",
          "tsd-boats-streams",
          "tsd-races",
          "tsd-circular-tracks",
          "tsd-mixed-journeys",
        ],
        xpReward: 150,
      },
    ],
  },
  {
    id: "searching-algorithms",
    version: 1,
    title: "Searching Algorithms Mastery",
    description:
      "Master sequential, ordered interval, estimation, Fibonacci, ternary, and hash-based searching with proofs and interactive traces.",
    subject: "Computer Science",
    difficulty: "Intermediate",
    estimatedHours: 5,
    status: "published",
    objectives: [
      "Select the optimal searching algorithm by ordering preconditions, key distribution, and query multiplicity",
      "Prove O(log n) worst-case vs. O(sqrt(n)), O(log log n) expected, and O(1 + alpha) amortized bounds",
      "Handle duplicate contracts (first, last, all, lower/upper bounds) and modular hash collisions cleanly",
    ],
    phases: [
      {
        id: "phase-search-foundations",
        order: 1,
        title: "Contracts & Baselines",
        description: "Preconditions, sequential traversal, and logarithmic interval halving.",
      },
      {
        id: "phase-search-ordered",
        order: 2,
        title: "Ordered & Specialized Partitioning",
        description: "Jump blocks, value interpolation, exponential doubling, Fibonacci offsets, and three-way splits.",
      },
      {
        id: "phase-search-synthesis",
        order: 3,
        title: "Hash Addressing & Synthesis",
        description: "Direct bucket hashing, head-to-head comparison, architectural selection, and verified drills.",
      },
    ],
    nodes: [
      {
        id: "srch-fundamentals",
        phaseId: "phase-search-foundations",
        articleKey: "cs.algorithms.searching.fundamentals",
        articleHref: "/docs/algorithms/searching/fundamentals",
        subjectKey: "algorithms",
        skillKey: "algorithms",
        title: "Searching Fundamentals",
        description: "Return contracts, monotonic elimination invariants, and boundary traps.",
        difficulty: "Beginner",
        estimatedMinutes: 15,
        x: 100,
        y: 80,
      },
      {
        id: "srch-linear",
        phaseId: "phase-search-foundations",
        articleKey: "cs.algorithms.searching.linear-search",
        articleHref: "/docs/algorithms/searching/linear-search",
        subjectKey: "algorithms",
        skillKey: "algorithms",
        title: "Linear Search",
        description: "Sequential scan for unsorted collections in O(n) time and O(1) space.",
        difficulty: "Beginner",
        estimatedMinutes: 20,
        x: 320,
        y: 80,
      },
      {
        id: "srch-binary",
        phaseId: "phase-search-foundations",
        articleKey: "cs.algorithms.searching.binary-search",
        articleHref: "/docs/algorithms/searching/binary-search",
        subjectKey: "algorithms",
        skillKey: "algorithms",
        title: "Binary Search",
        description: "Interval halving, first/last bounds, and overflow-safe midpoints.",
        difficulty: "Intermediate",
        estimatedMinutes: 30,
        x: 540,
        y: 80,
      },
      {
        id: "srch-jump",
        phaseId: "phase-search-ordered",
        articleKey: "cs.algorithms.searching.jump-search",
        articleHref: "/docs/algorithms/searching/jump-search",
        subjectKey: "algorithms",
        skillKey: "algorithms",
        title: "Jump Search",
        description: "Block stepping at sqrt(n) width with strict < endpoint bounds.",
        difficulty: "Beginner",
        estimatedMinutes: 18,
        x: 100,
        y: 220,
      },
      {
        id: "srch-interpolation",
        phaseId: "phase-search-ordered",
        articleKey: "cs.algorithms.searching.interpolation-search",
        articleHref: "/docs/algorithms/searching/interpolation-search",
        subjectKey: "algorithms",
        skillKey: "algorithms",
        title: "Interpolation Search",
        description: "Distribution-aware secant probing in O(log log n) expected uniform time.",
        difficulty: "Intermediate",
        estimatedMinutes: 22,
        x: 320,
        y: 220,
      },
      {
        id: "srch-exponential",
        phaseId: "phase-search-ordered",
        articleKey: "cs.algorithms.searching.exponential-search",
        articleHref: "/docs/algorithms/searching/exponential-search",
        subjectKey: "algorithms",
        skillKey: "algorithms",
        title: "Exponential Search",
        description: "Doubling bounds 1 -> 2 -> 4 plus bounded Binary Search in O(log(p + 2)).",
        difficulty: "Intermediate",
        estimatedMinutes: 22,
        x: 540,
        y: 220,
      },
      {
        id: "srch-fibonacci",
        phaseId: "phase-search-ordered",
        articleKey: "cs.algorithms.searching.fibonacci-search",
        articleHref: "/docs/algorithms/searching/fibonacci-search",
        subjectKey: "algorithms",
        skillKey: "algorithms",
        title: "Fibonacci Search",
        description: "Addition/subtraction Fibonacci offsets and clamped boundary probes.",
        difficulty: "Intermediate",
        estimatedMinutes: 24,
        x: 210,
        y: 350,
      },
      {
        id: "srch-ternary",
        phaseId: "phase-search-ordered",
        articleKey: "cs.algorithms.searching.ternary-search",
        articleHref: "/docs/algorithms/searching/ternary-search",
        subjectKey: "algorithms",
        skillKey: "algorithms",
        title: "Ternary Search",
        description: "Dual-midpoint three-way partitioning and 4 log_3 n comparison constants.",
        difficulty: "Intermediate",
        estimatedMinutes: 22,
        x: 430,
        y: 350,
      },
      {
        id: "srch-hash",
        phaseId: "phase-search-synthesis",
        articleKey: "cs.algorithms.searching.hash-based-search",
        articleHref: "/docs/algorithms/searching/hash-based-search",
        subjectKey: "algorithms",
        skillKey: "algorithms",
        title: "Hash-based Search",
        description: "Direct modular bucketing with separate chaining and linear probing.",
        difficulty: "Intermediate",
        estimatedMinutes: 25,
        x: 210,
        y: 480,
      },
      {
        id: "srch-practice",
        phaseId: "phase-search-synthesis",
        articleKey: "cs.algorithms.searching.practice",
        articleHref: "/docs/algorithms/searching/practice",
        subjectKey: "algorithms",
        skillKey: "algorithms",
        title: "Comparison, Selection & Practice",
        description: "Cross-algorithm decision matrix and deterministic operation drills.",
        difficulty: "Intermediate",
        estimatedMinutes: 25,
        x: 430,
        y: 480,
      },
    ],
    edges: [
      { id: "e-srch-1", fromNodeId: "srch-fundamentals", toNodeId: "srch-linear", required: true },
      { id: "e-srch-2", fromNodeId: "srch-linear", toNodeId: "srch-binary", required: true },
      { id: "e-srch-3", fromNodeId: "srch-binary", toNodeId: "srch-jump", required: false },
      { id: "e-srch-4", fromNodeId: "srch-binary", toNodeId: "srch-interpolation", required: false },
      { id: "e-srch-5", fromNodeId: "srch-binary", toNodeId: "srch-exponential", required: true },
      { id: "e-srch-6", fromNodeId: "srch-binary", toNodeId: "srch-fibonacci", required: false },
      { id: "e-srch-7", fromNodeId: "srch-binary", toNodeId: "srch-ternary", required: false },
      { id: "e-srch-8", fromNodeId: "srch-linear", toNodeId: "srch-hash", required: true },
      { id: "e-srch-9", fromNodeId: "srch-exponential", toNodeId: "srch-practice", required: true },
      { id: "e-srch-10", fromNodeId: "srch-hash", toNodeId: "srch-practice", required: true },
    ],
    milestones: [
      {
        key: "srch_milestone_core",
        title: "Sequential & Logarithmic Core",
        description: "Complete Searching Fundamentals, Linear Search, and Binary Search.",
        requiredNodeIds: ["srch-fundamentals", "srch-linear", "srch-binary"],
        xpReward: 150,
      },
      {
        key: "srch_milestone_mastery",
        title: "Full Searching Spectrum",
        description: "Finish Exponential Search, Hash-based Search, and Searching Practice.",
        requiredNodeIds: ["srch-exponential", "srch-hash", "srch-practice"],
        xpReward: 150,
      },
    ],
  },
  {
    id: "array-algorithms",
    version: 1,
    title: "Array Algorithms Mastery",
    description:
      "Seven-stage structured curriculum spanning contiguous memory fundamentals, mutation, transformations, cumulative arrays, dual pointers, sliding windows, Kadane's DP, Dutch National Flag, and 60 verified drills.",
    subject: "Algorithms",
    difficulty: "Beginner",
    estimatedHours: 8,
    status: "published",
    objectives: [
      "Master contiguous memory addressing, shifting bounds, and read-only scans",
      "Execute in-place reversal, GCD/triple-reversal rotation, and read/write compaction",
      "Accelerate range queries and offline updates via Prefix, Suffix, and Difference arrays",
      "Solve pair sums, sliding windows, maximum subarrays, and 3-way partitions cleanly",
    ],
    phases: [
      { id: "phase-arr-1", order: 1, title: "1. Foundation", description: "Memory, indexing, capacity, and traversal." },
      { id: "phase-arr-2", order: 2, title: "2. Mutation", description: "Insertion, deletion, shifting, and dynamic resizing." },
      { id: "phase-arr-3", order: 3, title: "3. Transformation", description: "Reversal, rotation, and cycle decomposition." },
      { id: "phase-arr-4", order: 4, title: "4. Cumulative Computation", description: "Prefix Sum, Suffix Sum, and Difference Array." },
      { id: "phase-arr-5", order: 5, title: "5. Problem-Solving Patterns", description: "Two Pointers and Sliding Window." },
      { id: "phase-arr-6", order: 6, title: "6. Advanced Techniques", description: "Kadane's Algorithm and Dutch National Flag." },
      { id: "phase-arr-7", order: 7, title: "7. Mastery", description: "Comparison, interview prep, and 60 practice problems." },
    ],
    nodes: [
      { id: "arr-fundamentals", phaseId: "phase-arr-1", articleKey: "cs.algorithms.arrays.fundamentals", articleHref: "/docs/algorithms/arrays/fundamentals", subjectKey: "algorithms", skillKey: "algorithms", title: "Memory & Indexing", description: "Simulated 1D/2D byte offsets and capacity vs logical length.", difficulty: "Beginner", estimatedMinutes: 20, x: 40, y: 120 },
      { id: "arr-traversal", phaseId: "phase-arr-1", articleKey: "cs.algorithms.arrays.array-traversal", articleHref: "/docs/algorithms/arrays/array-traversal", subjectKey: "algorithms", skillKey: "algorithms", title: "Array Traversal", description: "Forward, reverse, and strided non-mutating scans.", difficulty: "Beginner", estimatedMinutes: 20, x: 180, y: 120 },
      { id: "arr-insertion", phaseId: "phase-arr-2", articleKey: "cs.algorithms.arrays.array-insertion", articleHref: "/docs/algorithms/arrays/array-insertion", subjectKey: "algorithms", skillKey: "algorithms", title: "Array Insertion", description: "Right-shift indexed writes and 2x dynamic growth.", difficulty: "Beginner", estimatedMinutes: 25, x: 320, y: 60 },
      { id: "arr-deletion", phaseId: "phase-arr-2", articleKey: "cs.algorithms.arrays.array-deletion", articleHref: "/docs/algorithms/arrays/array-deletion", subjectKey: "algorithms", skillKey: "algorithms", title: "Array Deletion", description: "Left shifts, read/write compaction, and shrink guards.", difficulty: "Beginner", estimatedMinutes: 25, x: 320, y: 180 },
      { id: "arr-reversal", phaseId: "phase-arr-3", articleKey: "cs.algorithms.arrays.array-reversal", articleHref: "/docs/algorithms/arrays/array-reversal", subjectKey: "algorithms", skillKey: "algorithms", title: "Array Reversal", description: "Bidirectional two-pointer swaps and involution kernel.", difficulty: "Beginner", estimatedMinutes: 20, x: 460, y: 60 },
      { id: "arr-rotation", phaseId: "phase-arr-3", articleKey: "cs.algorithms.arrays.array-rotation", articleHref: "/docs/algorithms/arrays/array-rotation", subjectKey: "algorithms", skillKey: "algorithms", title: "Array Rotation", description: "Triple reversal, GCD juggling cycles, and modulo math.", difficulty: "Intermediate", estimatedMinutes: 30, x: 460, y: 180 },
      { id: "arr-prefix", phaseId: "phase-arr-4", articleKey: "cs.algorithms.arrays.prefix-sum", articleHref: "/docs/algorithms/arrays/prefix-sum", subjectKey: "algorithms", skillKey: "algorithms", title: "Prefix Sum", description: "Exclusive P[0]=0 construction and O(1) range queries.", difficulty: "Intermediate", estimatedMinutes: 30, x: 600, y: 40 },
      { id: "arr-suffix", phaseId: "phase-arr-4", articleKey: "cs.algorithms.arrays.suffix-sum", articleHref: "/docs/algorithms/arrays/suffix-sum", subjectKey: "algorithms", skillKey: "algorithms", title: "Suffix Sum", description: "Reverse sweeps, equilibrium index, and splits.", difficulty: "Intermediate", estimatedMinutes: 30, x: 600, y: 140 },
      { id: "arr-diff", phaseId: "phase-arr-4", articleKey: "cs.algorithms.arrays.difference-array", articleHref: "/docs/algorithms/arrays/difference-array", subjectKey: "algorithms", skillKey: "algorithms", title: "Difference Array", description: "Boundary updates D[L]+=v, D[R+1]-=v and 2D rectangles.", difficulty: "Intermediate", estimatedMinutes: 30, x: 600, y: 240 },
      { id: "arr-tp", phaseId: "phase-arr-5", articleKey: "cs.algorithms.arrays.two-pointers", articleHref: "/docs/algorithms/arrays/two-pointers", subjectKey: "algorithms", skillKey: "algorithms", title: "Two Pointers", description: "Opposite convergence, 3Sum, compaction, and Floyd cycles.", difficulty: "Intermediate", estimatedMinutes: 35, x: 740, y: 80 },
      { id: "arr-sw", phaseId: "phase-arr-5", articleKey: "cs.algorithms.arrays.sliding-window", articleHref: "/docs/algorithms/arrays/sliding-window", subjectKey: "algorithms", skillKey: "algorithms", title: "Sliding Window", description: "Rolling fixed sums, frequency maps, and monotonic deque.", difficulty: "Intermediate", estimatedMinutes: 40, x: 740, y: 200 },
      { id: "arr-kadane", phaseId: "phase-arr-6", articleKey: "cs.algorithms.arrays.kadane", articleHref: "/docs/algorithms/arrays/kadane", subjectKey: "algorithms", skillKey: "algorithms", title: "Kadane's Algorithm", description: "Linear DP recurrence, negative prefix safety, circular max.", difficulty: "Intermediate", estimatedMinutes: 35, x: 880, y: 80 },
      { id: "arr-dnf", phaseId: "phase-arr-6", articleKey: "cs.algorithms.arrays.dutch-national-flag", articleHref: "/docs/algorithms/arrays/dutch-national-flag", subjectKey: "algorithms", skillKey: "algorithms", title: "Dutch National Flag", description: "Three-way low/mid/high invariant and 3-way Quick Sort.", difficulty: "Intermediate", estimatedMinutes: 35, x: 880, y: 200 },
      { id: "arr-comparison", phaseId: "phase-arr-7", articleKey: "cs.algorithms.arrays.comparison", articleHref: "/docs/algorithms/arrays/comparison", subjectKey: "algorithms", skillKey: "algorithms", title: "Comparison & Complexity", description: "8 problem-based comparisons and complexity reference.", difficulty: "Intermediate", estimatedMinutes: 30, x: 1020, y: 80 },
      { id: "arr-practice", phaseId: "phase-arr-7", articleKey: "cs.algorithms.arrays.practice", articleHref: "/docs/algorithms/arrays/practice", subjectKey: "algorithms", skillKey: "algorithms", title: "Interview & 60 Drills", description: "Selection guide, interview Q&A, and 60 verified problems.", difficulty: "Intermediate", estimatedMinutes: 45, x: 1020, y: 200 },
    ],
    edges: [
      { id: "e-arr-1", fromNodeId: "arr-fundamentals", toNodeId: "arr-traversal", required: true },
      { id: "e-arr-2", fromNodeId: "arr-traversal", toNodeId: "arr-insertion", required: true },
      { id: "e-arr-3", fromNodeId: "arr-traversal", toNodeId: "arr-deletion", required: true },
      { id: "e-arr-4", fromNodeId: "arr-insertion", toNodeId: "arr-reversal", required: false },
      { id: "e-arr-5", fromNodeId: "arr-deletion", toNodeId: "arr-reversal", required: false },
      { id: "e-arr-6", fromNodeId: "arr-reversal", toNodeId: "arr-rotation", required: true },
      { id: "e-arr-7", fromNodeId: "arr-traversal", toNodeId: "arr-prefix", required: true },
      { id: "e-arr-8", fromNodeId: "arr-prefix", toNodeId: "arr-suffix", required: false },
      { id: "e-arr-9", fromNodeId: "arr-prefix", toNodeId: "arr-diff", required: false },
      { id: "e-arr-10", fromNodeId: "arr-reversal", toNodeId: "arr-tp", required: true },
      { id: "e-arr-11", fromNodeId: "arr-prefix", toNodeId: "arr-sw", required: true },
      { id: "e-arr-12", fromNodeId: "arr-tp", toNodeId: "arr-sw", required: false },
      { id: "e-arr-13", fromNodeId: "arr-sw", toNodeId: "arr-kadane", required: true },
      { id: "e-arr-14", fromNodeId: "arr-tp", toNodeId: "arr-dnf", required: true },
      { id: "e-arr-15", fromNodeId: "arr-kadane", toNodeId: "arr-comparison", required: true },
      { id: "e-arr-16", fromNodeId: "arr-dnf", toNodeId: "arr-comparison", required: true },
      { id: "e-arr-17", fromNodeId: "arr-comparison", toNodeId: "arr-practice", required: true },
    ],
    milestones: [
      {
        key: "arr_milestone_foundation",
        title: "Fundamentals & Mutation",
        description: "Complete Memory Fundamentals, Array Traversal, Insertion, and Deletion.",
        requiredNodeIds: ["arr-fundamentals", "arr-traversal", "arr-insertion", "arr-deletion"],
        xpReward: 150,
      },
      {
        key: "arr_milestone_patterns",
        title: "Cumulative & Pattern Engines",
        description: "Master Rotation, Prefix Sum, Two Pointers, Sliding Window, Kadane, and DNF.",
        requiredNodeIds: ["arr-rotation", "arr-prefix", "arr-tp", "arr-sw", "arr-kadane", "arr-dnf"],
        xpReward: 200,
      },
      {
        key: "arr_milestone_mastery",
        title: "Array Algorithms Mastery",
        description: "Finish the 8-group Comparison Workspace and 60-problem Practice Suite.",
        requiredNodeIds: ["arr-comparison", "arr-practice"],
        xpReward: 200,
      },
    ],
  },
  {
    id: "linked-list-algorithms",
    version: 1,
    title: "Linked List Algorithms Mastery",
    description:
      "Seven-stage structured curriculum covering nodes and references, heap memory layout, singly/doubly/circular topologies, core pointer mutations, Fast/Slow & Floyd cycle repair, multi-list identity, interview preparation, and 32 verified exercises.",
    subject: "Algorithms",
    difficulty: "Beginner",
    estimatedHours: 7,
    status: "published",
    objectives: [
      "Master stable NodeId identity, noncontiguous heap allocation, and theoretical pointer cost modeling",
      "Execute O(1) boundary rewires, delete-all, and iterative/recursive/sublist pointer reversals",
      "Prove Fast/Slow midpoint, Floyd rendezvous/entry math, and single-write cycle removal",
      "Solve sorted merges, N+1 fixed-gap removal, and Y-intersection cleanly in O(1) space",
    ],
    phases: [
      { id: "phase-ll-1", order: 1, title: "1. Getting Started", description: "Fundamentals, node identities, and simulated memory layout." },
      { id: "phase-ll-2", order: 2, title: "2. List Types", description: "Singly, doubly, and circular linked topologies." },
      { id: "phase-ll-3", order: 3, title: "3. Core Operations", description: "Traversal, insertion, deletion, and reversal." },
      { id: "phase-ll-4", order: 4, title: "4. Pointer Algorithms", description: "Middle node, Floyd cycle detection, and cycle removal." },
      { id: "phase-ll-5", order: 5, title: "5. Multiple Lists", description: "Merge sorted chains, remove Nth from end, Y-intersection." },
      { id: "phase-ll-6", order: 6, title: "6. Analysis", description: "Complexity, fair comparison workspace, and structure selection." },
      { id: "phase-ll-7", order: 7, title: "7. Preparation", description: "42 interview questions and 32 verified coding exercises." },
    ],
    nodes: [
      { id: "ll-fundamentals", phaseId: "phase-ll-1", articleKey: "cs.algorithms.linked-lists.fundamentals", articleHref: "/docs/algorithms/linked-lists/fundamentals", subjectKey: "algorithms", skillKey: "algorithms", title: "Fundamentals", description: "Dummy sentinels, boundary metadata, and 7 core pointer patterns.", difficulty: "Beginner", estimatedMinutes: 20, x: 40, y: 80 },
      { id: "ll-memory", phaseId: "phase-ll-1", articleKey: "cs.algorithms.linked-lists.memory-model", articleHref: "/docs/algorithms/linked-lists/memory-model", subjectKey: "algorithms", skillKey: "algorithms", title: "Memory Model", description: "Noncontiguous heap placement, aligned struct bytes, and cache locality.", difficulty: "Beginner", estimatedMinutes: 25, x: 40, y: 200 },
      { id: "ll-singly", phaseId: "phase-ll-2", articleKey: "cs.algorithms.linked-lists.singly-linked-list", articleHref: "/docs/algorithms/linked-lists/singly-linked-list", subjectKey: "algorithms", skillKey: "algorithms", title: "Singly Lists", description: "Forward next chains and tail.next === null terminator.", difficulty: "Beginner", estimatedMinutes: 20, x: 200, y: 60 },
      { id: "ll-doubly", phaseId: "phase-ll-2", articleKey: "cs.algorithms.linked-lists.doubly-linked-list", articleHref: "/docs/algorithms/linked-lists/doubly-linked-list", subjectKey: "algorithms", skillKey: "algorithms", title: "Doubly Lists", description: "Reciprocal next/prev links and O(1) known-node detachment.", difficulty: "Beginner", estimatedMinutes: 20, x: 200, y: 150 },
      { id: "ll-circular", phaseId: "phase-ll-2", articleKey: "cs.algorithms.linked-lists.circular-linked-list", articleHref: "/docs/algorithms/linked-lists/circular-linked-list", subjectKey: "algorithms", skillKey: "algorithms", title: "Circular Lists", description: "Closed-ring tail.next === head and entry-guarded traversal.", difficulty: "Beginner", estimatedMinutes: 20, x: 200, y: 240 },
      { id: "ll-traversal", phaseId: "phase-ll-3", articleKey: "cs.algorithms.linked-lists.linked-list-traversal", articleHref: "/docs/algorithms/linked-lists/linked-list-traversal", subjectKey: "algorithms", skillKey: "algorithms", title: "Traversal", description: "Forward, backward, bounded, aggregation, and target search.", difficulty: "Beginner", estimatedMinutes: 25, x: 360, y: 60 },
      { id: "ll-insertion", phaseId: "phase-ll-3", articleKey: "cs.algorithms.linked-lists.linked-list-insertion", articleHref: "/docs/algorithms/linked-lists/linked-list-insertion", subjectKey: "algorithms", skillKey: "algorithms", title: "Insertion", description: "Allocation lane, boundary splices, and sorted order stability.", difficulty: "Beginner", estimatedMinutes: 25, x: 360, y: 130 },
      { id: "ll-deletion", phaseId: "phase-ll-3", articleKey: "cs.algorithms.linked-lists.linked-list-deletion", articleHref: "/docs/algorithms/linked-lists/linked-list-deletion", subjectKey: "algorithms", skillKey: "algorithms", title: "Deletion", description: "Detachment, single-pass delete-all, and simulated release history.", difficulty: "Beginner", estimatedMinutes: 25, x: 360, y: 200 },
      { id: "ll-reversal", phaseId: "phase-ll-3", articleKey: "cs.algorithms.linked-lists.linked-list-reversal", articleHref: "/docs/algorithms/linked-lists/linked-list-reversal", subjectKey: "algorithms", skillKey: "algorithms", title: "Reversal", description: "Iterative 3-pointer, recursive stack, doubly, circular, sublist [s, e).", difficulty: "Intermediate", estimatedMinutes: 30, x: 360, y: 270 },
      { id: "ll-middle", phaseId: "phase-ll-4", articleKey: "cs.algorithms.linked-lists.find-middle-node", articleHref: "/docs/algorithms/linked-lists/find-middle-node", subjectKey: "algorithms", skillKey: "algorithms", title: "Find Middle Node", description: "Fast (2x) and Slow (1x) traversal with explicit even-length policy.", difficulty: "Beginner", estimatedMinutes: 25, x: 540, y: 70 },
      { id: "ll-cycle-detect", phaseId: "phase-ll-4", articleKey: "cs.algorithms.linked-lists.cycle-detection", articleHref: "/docs/algorithms/linked-lists/cycle-detection", subjectKey: "algorithms", skillKey: "algorithms", title: "Floyd Cycle Detection", description: "Rendezvous, modular entry resolution, and Visited NodeId comparison.", difficulty: "Intermediate", estimatedMinutes: 35, x: 540, y: 155 },
      { id: "ll-cycle-remove", phaseId: "phase-ll-4", articleKey: "cs.algorithms.linked-lists.cycle-removal", articleHref: "/docs/algorithms/linked-lists/cycle-removal", subjectKey: "algorithms", skillKey: "algorithms", title: "Cycle Removal", description: "Closing predecessor discovery and single-write repair.", difficulty: "Intermediate", estimatedMinutes: 35, x: 540, y: 240 },
      { id: "ll-merge", phaseId: "phase-ll-5", articleKey: "cs.algorithms.linked-lists.merge-sorted-linked-lists", articleHref: "/docs/algorithms/linked-lists/merge-sorted-linked-lists", subjectKey: "algorithms", skillKey: "algorithms", title: "Merge Sorted Lists", description: "Stable reference merge vs recursive unwinding vs copied list.", difficulty: "Beginner", estimatedMinutes: 30, x: 720, y: 70 },
      { id: "ll-remove-nth", phaseId: "phase-ll-5", articleKey: "cs.algorithms.linked-lists.remove-nth-node-from-end", articleHref: "/docs/algorithms/linked-lists/remove-nth-node-from-end", subjectKey: "algorithms", skillKey: "algorithms", title: "Remove Nth from End", description: "One-pass N+1 dummy fixed gap vs Two-Pass length alignment.", difficulty: "Intermediate", estimatedMinutes: 30, x: 720, y: 155 },
      { id: "ll-intersection", phaseId: "phase-ll-5", articleKey: "cs.algorithms.linked-lists.intersection-of-linked-lists", articleHref: "/docs/algorithms/linked-lists/intersection-of-linked-lists", subjectKey: "algorithms", skillKey: "algorithms", title: "Y-Intersection", description: "Pointer switching identity convergence vs length alignment & Hash Set.", difficulty: "Intermediate", estimatedMinutes: 35, x: 720, y: 240 },
      { id: "ll-comparison", phaseId: "phase-ll-6", articleKey: "cs.algorithms.linked-lists.comparison", articleHref: "/docs/algorithms/linked-lists/comparison", subjectKey: "algorithms", skillKey: "algorithms", title: "Complexity & Comparison", description: "Complexity reference, 8-scenario comparison workspace, and chooser.", difficulty: "Intermediate", estimatedMinutes: 30, x: 900, y: 100 },
      { id: "ll-practice", phaseId: "phase-ll-7", articleKey: "cs.algorithms.linked-lists.practice", articleHref: "/docs/algorithms/linked-lists/practice", subjectKey: "algorithms", skillKey: "algorithms", title: "Interviews & Practice", description: "42 interview questions, 32 coding exercises, and 56 checks.", difficulty: "Intermediate", estimatedMinutes: 45, x: 900, y: 220 },
    ],
    edges: [
      { id: "e-ll-1", fromNodeId: "ll-fundamentals", toNodeId: "ll-singly", required: true },
      { id: "e-ll-2", fromNodeId: "ll-memory", toNodeId: "ll-singly", required: false },
      { id: "e-ll-3", fromNodeId: "ll-singly", toNodeId: "ll-doubly", required: true },
      { id: "e-ll-4", fromNodeId: "ll-doubly", toNodeId: "ll-circular", required: false },
      { id: "e-ll-5", fromNodeId: "ll-singly", toNodeId: "ll-traversal", required: true },
      { id: "e-ll-6", fromNodeId: "ll-traversal", toNodeId: "ll-insertion", required: true },
      { id: "e-ll-7", fromNodeId: "ll-insertion", toNodeId: "ll-deletion", required: true },
      { id: "e-ll-8", fromNodeId: "ll-deletion", toNodeId: "ll-reversal", required: true },
      { id: "e-ll-9", fromNodeId: "ll-traversal", toNodeId: "ll-middle", required: true },
      { id: "e-ll-10", fromNodeId: "ll-middle", toNodeId: "ll-cycle-detect", required: true },
      { id: "e-ll-11", fromNodeId: "ll-cycle-detect", toNodeId: "ll-cycle-remove", required: true },
      { id: "e-ll-12", fromNodeId: "ll-reversal", toNodeId: "ll-merge", required: true },
      { id: "e-ll-13", fromNodeId: "ll-middle", toNodeId: "ll-remove-nth", required: true },
      { id: "e-ll-14", fromNodeId: "ll-cycle-detect", toNodeId: "ll-intersection", required: true },
      { id: "e-ll-15", fromNodeId: "ll-merge", toNodeId: "ll-comparison", required: true },
      { id: "e-ll-16", fromNodeId: "ll-intersection", toNodeId: "ll-comparison", required: true },
      { id: "e-ll-17", fromNodeId: "ll-comparison", toNodeId: "ll-practice", required: true },
    ],
    milestones: [
      {
        key: "ll_milestone_foundations",
        title: "Foundations & Core Operations",
        description: "Complete Fundamentals, Singly/Doubly/Circular types, Traversal, Insertion, Deletion, and Reversal.",
        requiredNodeIds: ["ll-fundamentals", "ll-singly", "ll-traversal", "ll-insertion", "ll-deletion", "ll-reversal"],
        xpReward: 150,
      },
      {
        key: "ll_milestone_pointers",
        title: "Pointer & Multi-List Fluency",
        description: "Complete Find Middle, Floyd Cycle Detection & Removal, Merge Sorted, Remove Nth, and Y-Intersection.",
        requiredNodeIds: ["ll-middle", "ll-cycle-detect", "ll-cycle-remove", "ll-merge", "ll-remove-nth", "ll-intersection"],
        xpReward: 200,
      },
      {
        key: "ll_milestone_mastery",
        title: "Linked List Mastery",
        description: "Finish the Comparison Workspace, Interview Guide, and 32 Practice Exercises.",
        requiredNodeIds: ["ll-comparison", "ll-practice"],
        xpReward: 200,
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
    if (
      !node.articleKey ||
      (!node.articleHref.startsWith("/docs/") &&
        !node.articleHref.startsWith("/aptitude/"))
    ) {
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
