import type { ZodType } from "zod"
import type {
  ActiveMergeState,
  CompletedMergeLevelEntry,
} from "../structures/memory/merge-state"
import type {
  CompletedPartitionEntry,
  PartitionInvariantStatus,
  PivotStrategy,
  QuickSortPartitionState,
} from "../structures/partition/partition-state"
import type { HeapMode, HeapState } from "../structures/heap/heap-state"
import type { BucketSortState } from "../structures/bucket/bucket-state"
import type { CountingSortState } from "../structures/counting/counting-state"
import type { RadixSortState } from "../structures/radix/radix-state"
import type { ShellSortState } from "../structures/shell/shell-state"
import type { CocktailSortState } from "../structures/bidirectional/cocktail-state"
import type { CombSortState } from "../structures/gap/comb-state"
import type { SearchVisualizationState } from "../structures/search/search-state"
import type { BinarySearchVisualizationState } from "../structures/search/binary-search-state"
import type { JumpSearchVisualizationState } from "../structures/search/jump-search-state"
import type { InterpolationSearchVisualizationState } from "../structures/search/interpolation-search-state"
import type { ExponentialSearchVisualizationState } from "../structures/search/exponential-search-state"
import type { FibonacciSearchVisualizationState } from "../structures/search/fibonacci-search-state"
import type { TernarySearchVisualizationState } from "../structures/search/ternary-search-state"
import type { HashSearchVisualizationState } from "../structures/search/hash-search-state"
import type { ArrayTraversalVisualizationState } from "../structures/arrays/array-traversal-state"
import type { ArrayInsertionVisualizationState } from "../structures/arrays/array-insertion-state"
import type { ArrayDeletionVisualizationState } from "../structures/arrays/array-deletion-state"
import type { ArrayReversalVisualizationState } from "../structures/arrays/array-reversal-state"
import type { ArrayRotationVisualizationState } from "../structures/arrays/array-rotation-state"
import type { PrefixSumVisualizationState } from "../structures/arrays/prefix-sum-state"
import type { SuffixSumVisualizationState } from "../structures/arrays/suffix-sum-state"
import type { DifferenceArrayVisualizationState } from "../structures/arrays/difference-array-state"
import type { TwoPointersVisualizationState } from "../structures/arrays/two-pointers-state"
import type { SlidingWindowVisualizationState } from "../structures/arrays/sliding-window-state"
import type { KadaneVisualizationState } from "../structures/arrays/kadane-state"
import type { DNFVisualizationState } from "../structures/arrays/dnf-state"
import type { LinkedListVisualizationState } from "../structures/linked-list/types"
import type {
  RecursionFrame,
  RecursionNodeState,
} from "../structures/recursion/call-frame"

export const ALGORITHM_CATEGORY_IDS = [
  "sorting",
  "searching",
  "arrays",
  "linked-lists",
  "stacks",
  "queues",
  "trees",
  "graphs",
  "dynamic-programming",
  "recursion",
  "backtracking",
  "greedy",
  "strings",
  "mathematics",
  "bit-manipulation",
  "advanced-data-structures",
] as const

export type AlgorithmCategory = (typeof ALGORITHM_CATEGORY_IDS)[number]

export interface AlgorithmCategoryMeta {
  id: AlgorithmCategory
  slug: string
  label: string
  description: string
  order: number
}

export const ALGORITHM_CATEGORIES: Readonly<
  Record<AlgorithmCategory, AlgorithmCategoryMeta>
> = {
  sorting: {
    id: "sorting",
    slug: "sorting",
    label: "Sorting",
    description: "Comparison and non-comparison element ordering algorithms.",
    order: 1,
  },
  searching: {
    id: "searching",
    slug: "searching",
    label: "Searching",
    description: "Explore techniques for locating elements within collections.",
    order: 2,
  },
  arrays: {
    id: "arrays",
    slug: "arrays",
    label: "Arrays",
    description: "Contiguous linear sequence traversal, two-pointer, and window techniques.",
    order: 3,
  },
  "linked-lists": {
    id: "linked-lists",
    slug: "linked-lists",
    label: "Linked lists",
    description: "Node-pointer chains, cycle detection, and structural rewiring.",
    order: 4,
  },
  stacks: {
    id: "stacks",
    slug: "stacks",
    label: "Stacks",
    description: "Last-in, first-out evaluation, monotonic stacks, and frame tracing.",
    order: 5,
  },
  queues: {
    id: "queues",
    slug: "queues",
    label: "Queues",
    description: "First-in, first-out buffers, double-ended queues, and scheduling.",
    order: 6,
  },
  trees: {
    id: "trees",
    slug: "trees",
    label: "Trees",
    description: "Hierarchical branching structures, traversals, and balanced search trees.",
    order: 7,
  },
  graphs: {
    id: "graphs",
    slug: "graphs",
    label: "Graphs",
    description: "Vertices, weighted edges, shortest paths, spanning trees, and connectivity.",
    order: 8,
  },
  "dynamic-programming": {
    id: "dynamic-programming",
    slug: "dynamic-programming",
    label: "Dynamic programming",
    description: "Overlapping subproblems via memoization and bottom-up tabulation.",
    order: 9,
  },
  recursion: {
    id: "recursion",
    slug: "recursion",
    label: "Recursion",
    description: "Self-similar problem decomposition and call-stack unwinding.",
    order: 10,
  },
  backtracking: {
    id: "backtracking",
    slug: "backtracking",
    label: "Backtracking",
    description: "Constraint satisfaction through systematic branch exploration and pruning.",
    order: 11,
  },
  greedy: {
    id: "greedy",
    slug: "greedy",
    label: "Greedy",
    description: "Locally optimal choices with provable global structure properties.",
    order: 12,
  },
  strings: {
    id: "strings",
    slug: "strings",
    label: "Strings",
    description: "Pattern matching, prefix functions, and sequence transformations.",
    order: 13,
  },
  mathematics: {
    id: "mathematics",
    slug: "mathematics",
    label: "Mathematics",
    description: "Number theory, modular arithmetic, and combinatorial computation.",
    order: 14,
  },
  "bit-manipulation": {
    id: "bit-manipulation",
    slug: "bit-manipulation",
    label: "Bit manipulation",
    description: "Bitwise masks, parity checks, and register-level arithmetic.",
    order: 15,
  },
  "advanced-data-structures": {
    id: "advanced-data-structures",
    slug: "advanced-data-structures",
    label: "Advanced data structures",
    description: "Tries, segment trees, Fenwick trees, and disjoint-set unions.",
    order: 16,
  },
}

export type AlgorithmDifficulty = "beginner" | "intermediate" | "advanced"

export const SUPPORTED_LANGUAGES = [
  "pseudocode",
  "python",
  "javascript",
  "typescript",
  "c",
  "cpp",
  "java",
] as const

export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number]

export const RENDERER_FAMILIES = [
  "array-bars",
  "array-cells",
  "array-memory",
  "array-circular",
  "partition-regions",
  "pass-matrix",
  "candidate-history",
  "insertion-history",
  "recursion-tree",
  "merge-workspace",
  "call-stack",
  "level-overview",
  "matrix-grid",
  "linked-list",
  "stack",
  "queue",
  "binary-tree",
  "general-tree",
  "graph",
  "heap",
  "counting-pipeline",
  "frequency-histogram",
  "prefix-sum",
  "suffix-sum",
  "difference-array",
  "stable-placement",
  "radix-pipeline",
  "digit-extraction",
  "distribution-buckets",
  "pass-history",
  "bucket-pipeline",
  "range-partition",
  "bucket-distribution",
  "bucket-density",
  "local-sort",
  "bucket-collection",
  "shell-pipeline",
  "gap-connections",
  "interleaved-groups",
  "cocktail-pipeline",
  "bidirectional-traversal",
  "sweep-matrix",
  "comb-pipeline",
  "gap-bridge",
  "linear-search-pipeline",
  "binary-search-pipeline",
  "jump-search-pipeline",
  "interpolation-search-pipeline",
  "exponential-search-pipeline",
  "fibonacci-search-pipeline",
  "ternary-search-pipeline",
  "hash-search-pipeline",
  "bit-grid",
  "memory",
  "string-sequence",
  "two-pointers",
  "sliding-window",
  "kadane",
  "dutch-national-flag",
] as const

export type RendererFamily = (typeof RENDERER_FAMILIES)[number]

export const METRIC_KEYS = [
  "comparisons",
  "pivotComparisons",
  "reads",
  "writes",
  "auxiliaryWrites",
  "swaps",
  "pivotRelocations",
  "partitionPlacements",
  "shifts",
  "insertions",
  "completedMerges",
  "completedPartitions",
  "siftCalls",
  "siftLevelsDescended",
  "processedBuildNodes",
  "rootExtractions",
  "heapSize",
  "rangeComparisons",
  "maxScanComparisons",
  "digitExtractions",
  "frequencyIncrements",
  "countInitWrites",
  "prefixUpdates",
  "cursorDecrements",
  "outputWrites",
  "countBufferWrites",
  "bufferRoleExchanges",
  "completedDigitPasses",
  "bucketAllocations",
  "bucketMappings",
  "distributionWrites",
  "localComparisons",
  "localArrayWrites",
  "completedBuckets",
  "nonemptyBuckets",
  "maxBucketOccupancy",
  "completedGapPasses",
  "totalShiftDistance",
  "maxShiftDistance",
  "forwardSweeps",
  "backwardSweeps",
  "completedSweeps",
  "completedCycles",
  "directionReversals",
  "boundaryMovements",
  "gapReductions",
  "distinctExecutedGaps",
  "gapOnePasses",
  "adjacentSwaps",
  "nonAdjacentSwaps",
  "totalSwapDistance",
  "maxExecutedGap",
  "visitedElements",
  "rejectedElements",
  "matchesFound",
  "resultWrites",
  "earlyExit",
  "probes",
  "equalityComparisons",
  "orderingComparisons",
  "boundaryUpdates",
  "eliminatedElements",
  "midpointCalculations",
  "endpointProbes",
  "scanProbes",
  "blockAdvances",
  "eliminatedBlocks",
  "scanAdvances",
  "jumpSize",
  "boundaryReads",
  "targetRangeComparisons",
  "boundaryEqualityComparisons",
  "probeEqualityComparisons",
  "probeOrderingComparisons",
  "positionCalculations",
  "divisionOperations",
  "provisionalMatches",
  "initialProbes",
  "expansionProbes",
  "binaryProbes",
  "initialComparisons",
  "expansionComparisons",
  "binaryComparisons",
  "boundDoublings",
  "candidateRangeSize",
  "binaryIterations",
  "uniqueInspectedIndices",
  "fibonacciAdditions",
  "fibonacciInitIterations",
  "mainLoopProbes",
  "finalCandidateProbes",
  "windowReductions",
  "leftReductions",
  "rightReductions",
  "offsetUpdates",
  "probeClamps",
  "conceptualWindow",
  "thirdCalculations",
  "leftPartitions",
  "middlePartitions",
  "rightPartitions",
  "firstMidpointMatches",
  "secondMidpointMatches",
  "secondProbesSkipped",
  "coincidingMidpointStops",
  "hashEvaluations",
  "bucketInspections",
  "collisionProbes",
  "tableInsertions",
  "tableCapacity",
  "accumulatorAdditions",
  "countIncrements",
  "accumulatorAssignments",
  "pointerAdvances",
  "finalDivisions",
  "relocationCopies",
  "allocationCount",
  "allocatedSlotCount",
  "lengthUpdates",
  "capacityUpdates",
  "capacityChecks",
  "peakStorageSlots",
  "searchReads",
  "removedElementReads",
  "shiftReads",
  "compactionReads",
  "relocationReads",
  "shiftWrites",
  "compactionWrites",
  "relocationWrites",
  "slotClears",
  "removedElements",
  "conditionEvaluations",
  "pointerUpdates",
  "tempAssignments",
  "finalizedElements",
  "recursiveReturns",
  "outputCopies",
  "internalMovements",
  "wraparoundWrites",
  "indexMappings",
  "moduloEvaluations",
  "reversalPhases",
  "gcdRemainderOperations",
  "cycleNextCalculations",
  "cycleClosureChecks",
  "inputReads",
  "prefixReads",
  "additions",
  "subtractions",
  "divisions",
  "prefixWrites",
  "sentinelWrites",
  "initializationWrites",
  "rangeQueriesCompleted",
  "frequencyMatchLookups",
  "frequencyUpdateLookups",
  "frequencyWrites",
  "distinctPrefixKeys",
  "matchesCounted",
  "directInputReads",
  "directAdditions",
  "suffixReads",
  "suffixWrites",
  "multiplications",
  "prefixMultiplications",
  "suffixMultiplications",
  "combinationMultiplications",
  "outputReads",
  "prefixBufferWrites",
  "suffixBufferWrites",
  "bufferReads",
  "equilibriumIndicesFound",
  "partitionsEvaluated",
  "differenceReads",
  "differenceWrites",
  "boundaryWrites",
  "negations",
  "baseCases",
  "iterations",
  "passes",
  "currentPass",
  "completedPasses",
  "settledElements",
  "candidateUpdates",
  "skippedSwaps",
  "recursiveCalls",
  "maxRecursionDepth",
  "nodesVisited",
  "edgesInspected",
  "queueOperations",
  "stackOperations",
  "auxiliaryStorageUnits",
  "pointerMovements",
  "successorReads",
  "duplicateSkips",
  "bestUpdates",
  "transitionComparisons",
  "globalBestComparisons",
  "restartDecisions",
  "extensionDecisions",
  "dpWrites",
  "startTableWrites",
  "minimumPrefixUpdates",
  "circularEligibilityChecks",
  "finalCandidateComparisons",
  "physicalSwaps",
  "skippedSelfSwaps",
  "classificationReads",
  "swapReads",
  "lessComparisons",
  "pointerComparisons",
  "loopEvaluations",
  "lowIncrements",
  "midIncrements",
  "highDecrements",
  "nodeLookups",
  "valueReads",
  "nextReferenceReads",
  "prevReferenceReads",
  "referenceReads",
  "pointerAssignments",
  "nodeAllocations",
  "nodeReleases",
  "referenceWrites",
  "nextReferenceWrites",
  "prevReferenceWrites",
  "headAssignments",
  "tailAssignments",
  "sizeUpdates",
  "nodeInitializations",
  "nullChecks",
  "completedIterations",
  "slowPointerMoves",
  "fastPointerMoves",
  "mapLookups",
  "mapWrites",
  "maxVisitedMapSize",
  "valueComparisons",
  "identityComparisons",
  "headSwitches",
  "setInsertions",
  "setLookups",
  "maxSetSize",
] as const

export type MetricKey = (typeof METRIC_KEYS)[number]

export type MetricCounts = Record<MetricKey, number>

export interface SourceCodeRange {
  startLine: number
  endLine: number
  label?: string
}

export interface SourceCodeDefinition {
  language: SupportedLanguage
  version: number
  executionSupport: "canonical" | "synchronized-reference"
  source: string
  locations: Record<string, SourceCodeRange>
}

export interface ComplexityDefinition {
  bestTime?: string
  averageTime?: string
  worstTime?: string
  auxiliarySpace?: string
  stable?: boolean
  inPlace?: boolean
  adaptive?: boolean
  online?: boolean
  recursive?: boolean
  strategy?: string
  comparisonModel?: "comparison" | "non-comparison" | "hybrid"
  localSorter?: string
  assumptions?: string[]
  explanation?: string
}

export interface AlgorithmCapabilities {
  supportsCustomInput: boolean
  supportsRandomInput: boolean
  supportsReversePlayback: boolean
  supportsComparison: boolean
  supportsCodeSynchronization: boolean
  supportsMemoryInspection: boolean
  supportsCallStack: boolean
  supportsGraphInteraction: boolean
  supportsExport: boolean
}

export type InputPresetId =
  | "random"
  | "ascending"
  | "descending"
  | "nearly-sorted"
  | "almost-sorted"
  | "single-misplaced"
  | "stability-demo"
  | "balanced-8"
  | "uneven-7"
  | "duplicate-stability"
  | "interleaved-halves"
  | "ordered-halves"
  | "all-equal"
  | "few-unique"
  | "alternating"
  | "balanced-partition"
  | "unbalanced-partition"
  | "valid-max-heap"
  | "valid-min-heap"
  | "incomplete-level"
  | "small-range"
  | "high-duplicates"
  | "sparse-range"
  | "mixed-signed"
  | "negative"
  | "mixed"
  | "classic-radix"
  | "mixed-digits"
  | "all-zeros"
  | "power-of-base"
  | "binary-demo"
  | "hex-demo"
  | "classic-bucket"
  | "uniform"
  | "clustered"
  | "skewed"
  | "bimodal"
  | "single-bucket"
  | "shell-guided"
  | "single-inversion"
  | "cocktail-guided"
  | "smallest-last"
  | "largest-first"
  | "comb-guided"
  | "comb-instability"
  | "classic-sorted"
  | "classic-jump"
  | "uniform-arithmetic"
  | "seeded-uniform"
  | "skewed-tail"
  | "quadratic-growth"
  | "exponential-growth"
  | "clustered-values"
  | "large-gaps"
  | "duplicate-heavy"
  | "classic-unsorted"
  | "target-beginning"
  | "target-near-beginning"
  | "target-middle"
  | "target-end"
  | "target-at-endpoint"
  | "target-at-bound"
  | "target-between-bounds"
  | "target-absent"
  | "target-absent-between"
  | "target-below-min"
  | "target-above-max"
  | "multiple-occurrences"
  | "duplicates-across-blocks"
  | "partial-final-block"
  | "negative-values"
  | "already-sorted"
  | "reverse-sorted"
  | "sorted-random"
  | "empty-array"
  | "single-element"
  | "empty-input"
  | "classic-hash"
  | "collision-cluster"
  | "high-load-factor"
  | "duplicate-keys"
  | "traversal-basic"
  | "duplicates-array"
  | "insertion-basic"
  | "fixed-full"
  | "dynamic-full"
  | "empty-zero-cap"
  | "deletion-basic"
  | "deletion-duplicates"
  | "deletion-all-matching"
  | "deletion-no-matching"
  | "deletion-shrink-threshold"
  | "reversal-even"
  | "reversal-odd"
  | "reversal-partial"
  | "reversal-all-equal"
  | "reversal-palindrome"
  | "rotation-left-3"
  | "rotation-right-3"
  | "rotation-multiple-cycles"
  | "rotation-coprime"
  | "rotation-four-cycles"
  | "rotation-large-distance"
  | "rotation-negative-distance"
  | "rotation-duplicates"
  | "rotation-all-equal"
  | "rotation-noop"
  | "prefix-basic"
  | "prefix-signed"
  | "prefix-all-negative"
  | "prefix-all-zero"
  | "prefix-duplicates"
  | "prefix-repeated"
  | "prefix-subarray-target"
  | "prefix-matrix-classic"
  | "prefix-matrix-row"
  | "prefix-matrix-col"
  | "prefix-matrix-signed"
  | "suffix-basic"
  | "suffix-classic"
  | "suffix-signed"
  | "suffix-all-negative"
  | "suffix-all-zero"
  | "suffix-duplicates"
  | "suffix-equilibrium"
  | "suffix-multiple-equilibrium"
  | "suffix-equal-partition"
  | "suffix-min-difference"
  | "suffix-product"
  | "suffix-product-zero"
  | "suffix-product-two-zeroes"
  | "suffix-singleton"
  | "suffix-empty"
  | "diff-basic"
  | "diff-constant"
  | "diff-signed"
  | "diff-decreasing"
  | "diff-zero"
  | "diff-overlapping"
  | "diff-cancellation"
  | "diff-point"
  | "diff-full-range"
  | "diff-coverage"
  | "diff-singleton"
  | "diff-empty"
  | "diff-matrix-classic"
  | "diff-matrix-zero"
  | "diff-matrix-signed"
  | "diff-matrix-row"
  | "diff-matrix-col"
  | "diff-matrix-singleton"
  | "tp-pair-classic"
  | "tp-pair-movement"
  | "tp-pair-missing"
  | "tp-pair-duplicate"
  | "tp-triplet-classic"
  | "tp-triplet-zeroes"
  | "tp-reversal"
  | "tp-palindrome"
  | "tp-dedup"
  | "tp-remove-element"
  | "tp-move-zeroes"
  | "tp-merge"
  | "tp-intersection"
  | "tp-squares"
  | "tp-container"
  | "tp-rain-water"
  | "tp-cycle"
  | "tp-acyclic"
  | "tp-self-loop"
  | "tp-empty"
  | "tp-singleton"
  | "sw-fixed-classic"
  | "sw-fixed-negative"
  | "sw-min-fixed"
  | "sw-max-average"
  | "sw-first-negative"
  | "sw-distinct-count"
  | "sw-consecutive-ones"
  | "sw-unique-substring"
  | "sw-unique-abba"
  | "sw-at-most-k"
  | "sw-exactly-k"
  | "sw-min-subarray"
  | "sw-permutation"
  | "sw-anagrams"
  | "sw-min-window"
  | "sw-char-replacement"
  | "sw-sliding-max"
  | "sw-sliding-min"
  | "kadane-classic"
  | "kadane-all-negative"
  | "kadane-all-positive"
  | "kadane-mixed"
  | "kadane-equal-ties"
  | "kadane-zero-prefix"
  | "kadane-all-zero"
  | "kadane-singleton"
  | "kadane-empty"
  | "kadane-minimum"
  | "kadane-circular-classic"
  | "kadane-circular-complement"
  | "kadane-circular-ties"
  | "kadane-circular-negative"
  | "kadane-circular-singleton"
  | "kadane-max-size"
  | "dnf-classic"
  | "dnf-mixed"
  | "dnf-sorted"
  | "dnf-reverse"
  | "dnf-all-zero"
  | "dnf-all-one"
  | "dnf-all-two"
  | "dnf-missing-equal"
  | "dnf-mid-counterexample"
  | "dnf-instability"
  | "dnf-generalized-signed"
  | "dnf-duplicate-heavy"
  | "dnf-empty"
  | "dnf-singleton-greater"
  | "dnf-max-size"
  | "linked-list-basic"
  | "linked-list-doubly"
  | "linked-list-circular"
  | "linked-list-duplicates"
  | "linked-list-signed"
  | "linked-list-singleton"
  | "linked-list-insert-head"
  | "linked-list-insert-tail"
  | "linked-list-insert-index"
  | "linked-list-insert-empty"
  | "linked-list-insert-after-value"
  | "linked-list-insert-sorted"
  | "linked-list-delete-head"
  | "linked-list-delete-tail"
  | "linked-list-delete-index"
  | "linked-list-delete-first"
  | "linked-list-delete-all"
  | "linked-list-delete-all-empty"
  | "linked-list-delete-singleton"
  | "linked-list-delete-missing"
  | "linked-list-reverse-classic"
  | "linked-list-reverse-empty"
  | "linked-list-reverse-singleton"
  | "linked-list-reverse-duplicates"
  | "linked-list-reverse-sublist"
  | "linked-list-reverse-sublist-full"
  | "linked-list-reverse-sublist-noop"
  | "linked-list-middle-odd"
  | "linked-list-middle-even"
  | "linked-list-middle-empty"
  | "linked-list-middle-singleton"
  | "linked-list-middle-duplicates"
  | "linked-list-cycle-lasso"
  | "linked-list-cycle-head"
  | "linked-list-cycle-self-loop"
  | "linked-list-cycle-linear"
  | "linked-list-cycle-long-prefix"
  | "linked-list-cycle-short-prefix"
  | "linked-list-cycle-duplicates"
  | "linked-list-merge-classic"
  | "linked-list-merge-equal"
  | "linked-list-merge-disjoint-ranges"
  | "linked-list-merge-empty-left"
  | "linked-list-merge-both-empty"
  | "linked-list-merge-signed"
  | "linked-list-nth-classic"
  | "linked-list-nth-head"
  | "linked-list-nth-tail"
  | "linked-list-nth-singleton"
  | "linked-list-nth-duplicates"
  | "linked-list-nth-signed"
  | "linked-list-intersection-classic"
  | "linked-list-intersection-disjoint"
  | "linked-list-intersection-shared-head"
  | "linked-list-intersection-one-empty-prefix"
  | "linked-list-intersection-equal-values"
  | "linked-list-intersection-empty"

export interface ExecutionLimits {
  minArrayLength: number
  maxArrayLength: number
  maxGraphNodes: number
  maxGraphEdges: number
  maxMatrixRows: number
  maxMatrixCols: number
  maxTraceEvents: number
  maxTraceMemoryBytes: number
  generationTimeoutMs: number
}

export type InputFieldSchema =
  | {
      kind: "array"
      key: string
      label: string
      description?: string
      minLength: number
      maxLength: number
      minValue: number
      maxValue: number
    }
  | {
      kind: "integer"
      key: string
      label: string
      description?: string
      min: number
      max: number
    }
  | {
      kind: "decimal"
      key: string
      label: string
      description?: string
      min: number
      max: number
      step?: number
    }
  | {
      kind: "boolean"
      key: string
      label: string
      description?: string
    }
  | {
      kind: "string"
      key: string
      label: string
      description?: string
      maxLength: number
    }
  | {
      kind: "enum"
      key: string
      label: string
      description?: string
      options: readonly { value: string; label: string }[]
    }

export interface AlgorithmLearningMetadata {
  docArticleKeys: readonly string[]
  learningObjectives: readonly string[]
  relatedAlgorithmIds: readonly string[]
  roadmapNodeIds: readonly string[]
  practiceExerciseIds: readonly string[]
  /** Replay alone never awards XP; only explicit practice/assessment rules qualify. */
  passiveReplayAwardsXp: false
}

export interface ArrayItemState {
  /** Stable item identity across swaps and writes so animations track elements accurately. */
  id: string
  value: number
  initialIndex: number
}

export interface PointerState {
  name: string
  index: number
  role: "primary" | "secondary" | "pivot" | "boundary"
}

export interface RangeHighlight {
  id: string
  start: number
  end: number
  label: string
  tone: "active" | "completed" | "partition" | "sorted"
}

export interface VariableEntry {
  name: string
  value: unknown
  valueType: "number" | "string" | "boolean" | "array" | "object" | "null"
  scope: string
  previousValue?: unknown
  changedAtStep?: number
}

export interface CallStackFrame {
  frameId: string
  functionName: string
  args: Record<string, unknown>
  locals: Record<string, unknown>
  depth: number
  returnValue?: unknown
  locationKey?: string
}

export interface MemoryBlockEntry {
  blockId: string
  label: string
  category: "logical-auxiliary" | "conceptual-allocation"
  units: number
  description?: string
}

export interface PassMatrixRow {
  passNumber: number
  stepIndex: number
  values: number[]
  swapped: boolean | null
  sortedFromIndex: number
  sortedPrefixLength?: number
  selectedSwap?: [number, number] | null
  shiftsInPass?: number
  comparisonsInPass?: number
  insertedKey?: number
  insertionIndex?: number
  label: string
}

export interface InsertionHistoryEntry {
  stepIndex: number
  passNumber: number
  keyValue: number
  keyInitialIndex: number
  originalPassIndex: number
  insertionIndex: number
  comparisons: number
  shifts: number
  writes: number
  snapshot: number[]
}

export interface CandidateHistoryEntry {
  stepIndex: number
  passNumber: number
  targetIndex: number
  kind:
    | "initialized"
    | "updated"
    | "retained"
    | "selected"
    | "swapped"
    | "skipped"
  candidateIndex: number
  candidateValue: number
  previousIndex?: number
  previousValue?: number
  scannedIndex?: number
  scannedValue?: number
  note: string
}

export interface ComparisonOutcomeSummary {
  leftIndex: number
  rightIndex: number
  leftValue: number
  rightValue: number
  swapRequired: boolean
  mode?: "bubble" | "selection" | "insertion" | "shell" | "merge" | "quick" | "heap" | "search"
  selectedSource?: "left" | "right"
  isTie?: boolean
  searchTarget?: number
  searchMatched?: boolean
}

export interface AlgorithmVariantOption {
  id: string
  label: string
  description: string
}

export interface UniversalVisualizationState {
  items: ArrayItemState[]
  /** Conceptual array slots where `null` marks the active empty insertion hole while `heldKey !== null`. */
  slots: (ArrayItemState | null)[]
  heldKey: ArrayItemState | null
  holeIndex: number | null
  insertionIndex: number | null
  supportsKeyExtraction?: boolean
  pointers: Record<string, PointerState>
  ranges: Record<string, RangeHighlight>
  activeIndices: number[]
  readingIndex: number | null
  writingIndex: number | null
  comparingIndices: [number, number] | null
  swappingIndices: [number, number] | null
  activeShiftIndices: [number, number] | null
  completedIndices: number[]
  minIndex: number | null
  sortedPrefixLength: number
  skippedSwapsCount: number
  candidateUpdatesCount: number
  selectionConfirmed: boolean
  candidateHistory: CandidateHistoryEntry[]
  insertionHistory: InsertionHistoryEntry[]
  recursionFrames: RecursionFrame[]
  recursionNodes: Record<string, RecursionNodeState>
  recursionRootId: string | null
  activeRecursionFrameId: string | null
  mergeState: ActiveMergeState | null
  completedMergeLevels: CompletedMergeLevelEntry[]
  partitionState: QuickSortPartitionState | null
  completedPartitions: CompletedPartitionEntry[]
  lastPartitionInvariant: PartitionInvariantStatus | null
  lastPivotComparisonNote: string | null
  pivotStrategy: PivotStrategy | null
  heapMode: HeapMode | null
  heapState: HeapState | null
  countingState: CountingSortState | null
  radixState: RadixSortState | null
  bucketState: BucketSortState | null
  shellState: ShellSortState | null
  cocktailState: CocktailSortState | null
  combState: CombSortState | null
  searchState: SearchVisualizationState | null
  binarySearchState: BinarySearchVisualizationState | null
  jumpSearchState: JumpSearchVisualizationState | null
  interpolationSearchState: InterpolationSearchVisualizationState | null
  exponentialSearchState: ExponentialSearchVisualizationState | null
  fibonacciSearchState: FibonacciSearchVisualizationState | null
  ternarySearchState: TernarySearchVisualizationState | null
  hashSearchState: HashSearchVisualizationState | null
  arrayTraversalState: ArrayTraversalVisualizationState | null
  arrayInsertionState: ArrayInsertionVisualizationState | null
  arrayDeletionState: ArrayDeletionVisualizationState | null
  arrayReversalState: ArrayReversalVisualizationState | null
  arrayRotationState: ArrayRotationVisualizationState | null
  prefixSumState: PrefixSumVisualizationState | null
  suffixSumState: SuffixSumVisualizationState | null
  differenceArrayState: DifferenceArrayVisualizationState | null
  twoPointersState: TwoPointersVisualizationState | null
  slidingWindowState: SlidingWindowVisualizationState | null
  kadaneState: KadaneVisualizationState | null
  dnfState: DNFVisualizationState | null
  linkedListState: LinkedListVisualizationState | null
  currentAuxiliarySlots: number
  peakAuxiliarySlots: number
  cumulativeAuxiliarySlots: number
  activeRangeBounds: [number, number] | null
  activeMidpoint: number | null
  visitedNodeIds: string[]
  currentNodeId: string | null
  variables: Record<string, VariableEntry>
  callStack: CallStackFrame[]
  memoryBlocks: MemoryBlockEntry[]
  metrics: MetricCounts
  currentPass: number
  completedPasses: number
  totalPossiblePasses: number
  sortedFromIndex: number
  swappedInPass: boolean | null
  earlyExited: boolean
  variant?: string
  lastComparisonOutcome: ComparisonOutcomeSummary | null
  passMatrixRows: PassMatrixRow[]
  lastLocationKey?: string
  lastExplanation: string
  phase: "initial" | "running" | "completed" | "failed"
  errorMessage?: string
}

export interface ViewportState {
  zoom: number
  panX: number
  panY: number
  fullscreen: boolean
}

export interface VisualizationTheme {
  canvas: string
  grid: string
  element: string
  elementBorder: string
  active: string
  comparing: string
  swapping: string
  writing: string
  completed: string
  visited: string
  current: string
  pointer: string
  range: string
  error: string
  label: string
}

export type DistributiveOmit<T, K extends PropertyKey> = T extends unknown
  ? Omit<T, K>
  : never

export interface ExecutionContextInterface<TEvent> {
  readonly algorithmId: string
  readonly algorithmVersion: number
  readonly seed: number
  readonly limits: Readonly<ExecutionLimits>
  readonly stepCount: number
  nextId(prefix: string): string
  random(): number
  checkCancelled(): void
  record(
    draft: DistributiveOmit<TEvent, "id" | "stepIndex" | "explanation"> & {
      explanation?: { key: string; summary: string; detail?: string }
    },
  ): TEvent
}

export interface AlgorithmDefinition<
  TInput = unknown,
  TState extends UniversalVisualizationState = UniversalVisualizationState,
  TEvent = unknown,
> {
  id: string
  version: number
  isFixture?: boolean
  name: string
  category: AlgorithmCategory
  description: string
  difficulty: AlgorithmDifficulty
  inputSchema: ZodType<TInput>
  defaultInput: TInput
  inputFields: readonly InputFieldSchema[]
  supportedPresets?: readonly InputPresetId[]
  rendererId: RendererFamily
  supportedRenderers: readonly RendererFamily[]
  metricKeys: readonly MetricKey[]
  defaultVariant?: string
  variants?: readonly AlgorithmVariantOption[]
  limits?: Partial<ExecutionLimits>
  createInitialState(input: TInput, seed?: number, variant?: string): TState
  execute(
    input: TInput,
    context: ExecutionContextInterface<TEvent>,
    variant?: string,
  ): Generator<TEvent, void, void>
  reduce(state: TState, event: TEvent): TState
  complexity: ComplexityDefinition
  sourceCode: readonly SourceCodeDefinition[]
  capabilities: AlgorithmCapabilities
  learning?: AlgorithmLearningMetadata
}

export interface SavedExecutionSessionSnapshot {
  schemaVersion: 1
  algorithmId: string
  algorithmVersion: number
  input: unknown
  randomSeed: number
  currentStep: number
  rendererMode: RendererFamily
  createdAt: string
}
