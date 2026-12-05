import type { RendererFamily } from "../core/contracts"

export interface RendererRegistrationMeta {
  id: RendererFamily
  label: string
  description: string
  implemented: boolean
  supportsPanZoom: boolean
}

export const RENDERER_REGISTRY: Readonly<
  Record<RendererFamily, RendererRegistrationMeta>
> = {
  "array-bars": {
    id: "array-bars",
    label: "Array bars",
    description:
      "Vertical proportional bars with zero-baseline negative scaling, pointer arrows, and swap transforms.",
    implemented: true,
    supportsPanZoom: true,
  },
  "array-cells": {
    id: "array-cells",
    label: "Array cells",
    description:
      "Indexed contiguous memory cells with range brackets, swap transitions, and pointer markers.",
    implemented: true,
    supportsPanZoom: true,
  },
  "array-memory": {
    id: "array-memory",
    label: "Logical memory",
    description:
      "Educational contiguous slot layout showing zero-based indices, traversal state, and optional simulated addresses B + i * w.",
    implemented: true,
    supportsPanZoom: true,
  },
  "array-circular": {
    id: "array-circular",
    label: "Circular array",
    description:
      "Cyclic index topology mapping logical positions clockwise around a ring with fixed index anchors and modular transfer paths.",
    implemented: true,
    supportsPanZoom: true,
  },
  "partition-regions": {
    id: "partition-regions",
    label: "Partition regions",
    description:
      "Dynamic Lomuto partition brackets showing left <= pivot, right > pivot, unprocessed regions, and balance.",
    implemented: true,
    supportsPanZoom: true,
  },
  "pass-matrix": {
    id: "pass-matrix",
    label: "Pass matrix",
    description:
      "Pass-by-pass snapshot rows emitted at real completed pass checkpoints.",
    implemented: true,
    supportsPanZoom: false,
  },
  "candidate-history": {
    id: "candidate-history",
    label: "Candidate history",
    description:
      "Chronological timeline of minimum candidate selection, updates, confirmations, and swaps.",
    implemented: true,
    supportsPanZoom: false,
  },
  "insertion-history": {
    id: "insertion-history",
    label: "Insertion history",
    description:
      "Pass-by-pass timeline of extracted keys, shift counts, comparisons, and discovered insertion slots.",
    implemented: true,
    supportsPanZoom: false,
  },
  "merge-workspace": {
    id: "merge-workspace",
    label: "Merge workspace",
    description:
      "Left buffer, right buffer, dual pointers i/j/k, and stable merged output.",
    implemented: true,
    supportsPanZoom: false,
  },
  "level-overview": {
    id: "level-overview",
    label: "Level overview",
    description:
      "Structural grouping of completed merge stages across recursion depths.",
    implemented: true,
    supportsPanZoom: false,
  },
  "matrix-grid": {
    id: "matrix-grid",
    label: "Matrix grid",
    description:
      "2D tabular grid renderer showing original matrix cells, zero-padded prefix sums, and four-region inclusion-exclusion overlays.",
    implemented: true,
    supportsPanZoom: true,
  },
  "linked-list": {
    id: "linked-list",
    label: "Linked list",
    description:
      "Node chain, directional next/prev pointer lanes, circular return links, and simulated memory layout.",
    implemented: true,
    supportsPanZoom: true,
  },
  stack: {
    id: "stack",
    label: "Stack",
    description: "Vertical LIFO frame tower.",
    implemented: false,
    supportsPanZoom: false,
  },
  queue: {
    id: "queue",
    label: "Queue",
    description: "Horizontal FIFO head/tail buffer.",
    implemented: false,
    supportsPanZoom: false,
  },
  "binary-tree": {
    id: "binary-tree",
    label: "Binary heap tree",
    description: "Complete binary tree view synchronized with array heap indices.",
    implemented: true,
    supportsPanZoom: true,
  },
  "general-tree": {
    id: "general-tree",
    label: "General tree",
    description: "Arbitrary arity rooted hierarchy.",
    implemented: false,
    supportsPanZoom: true,
  },
  graph: {
    id: "graph",
    label: "Graph",
    description: "Weighted/directed node-edge canvas.",
    implemented: false,
    supportsPanZoom: true,
  },
  heap: {
    id: "heap",
    label: "Split tree & array",
    description: "Synchronized complete binary heap tree + contiguous array with dynamic heap boundary.",
    implemented: true,
    supportsPanZoom: true,
  },
  "counting-pipeline": {
    id: "counting-pipeline",
    label: "Full pipeline",
    description: "Synchronized input array, count/prefix buffer, frequency histogram, and stable output buffer.",
    implemented: true,
    supportsPanZoom: false,
  },
  "frequency-histogram": {
    id: "frequency-histogram",
    label: "Frequency histogram",
    description: "Interactive integer-key frequency distribution and offset index mapper.",
    implemented: true,
    supportsPanZoom: false,
  },
  "prefix-sum": {
    id: "prefix-sum",
    label: "Prefix sum",
    description: "In-place cumulative sum transformation and key output interval inspector.",
    implemented: true,
    supportsPanZoom: false,
  },
  "suffix-sum": {
    id: "suffix-sum",
    label: "Suffix sum",
    description: "Reverse cumulative suffix accumulation, bidirectional prefix-suffix splits, equilibrium pivots, partitions, and bounded BigInt Product Except Self.",
    implemented: true,
    supportsPanZoom: false,
  },
  "difference-array": {
    id: "difference-array",
    label: "Difference array",
    description: "Synchronized original array, discrete difference buffer, boundary update markers, deferred reconstruction, interval coverage, and 2D four-corner matrix view.",
    implemented: true,
    supportsPanZoom: false,
  },
  "two-pointers": {
    id: "two-pointers",
    label: "Two pointers",
    description: "Synchronized opposite/same-direction pointers, dual sorted merge arrays, water/rain terrain, candidate elimination grids, and Floyd successor graphs.",
    implemented: true,
    supportsPanZoom: false,
  },
  "sliding-window": {
    id: "sliding-window",
    label: "Sliding window",
    description: "Half-open active window overlay, incoming/outgoing boundary transitions, rolling formulas, frequency maps, and bounded circular monotonic deques.",
    implemented: true,
    supportsPanZoom: false,
  },
  "stable-placement": {
    id: "stable-placement",
    label: "Stable placement",
    description: "Right-to-left placement cursor traversal into immutable output identities.",
    implemented: true,
    supportsPanZoom: false,
  },
  "radix-pipeline": {
    id: "radix-pipeline",
    label: "Radix pipeline",
    description: "Full LSD Radix Sort pipeline with digit-aligned array, base buckets, count/prefix buffer, and output slots.",
    implemented: true,
    supportsPanZoom: false,
  },
  "digit-extraction": {
    id: "digit-extraction",
    label: "Digit extraction",
    description: "Positional digit column highlighting, leading zeros, and live floor(v / exp) % base trace.",
    implemented: true,
    supportsPanZoom: false,
  },
  "distribution-buckets": {
    id: "distribution-buckets",
    label: "Distribution buckets",
    description: "Base-b digit buckets with encounter-order stability chains and live count/cursor buffer.",
    implemented: true,
    supportsPanZoom: false,
  },
  "pass-history": {
    id: "pass-history",
    label: "Pass history",
    description: "Pass-by-pass LSD -> MSD positional progression and verified suffix invariants.",
    implemented: true,
    supportsPanZoom: false,
  },
  "bucket-pipeline": {
    id: "bucket-pipeline",
    label: "Full pipeline",
    description: "Range partitioning, distribution buckets, occupancy histogram, nested local Insertion Sort, and collection.",
    implemented: true,
    supportsPanZoom: false,
  },
  "range-partition": {
    id: "range-partition",
    label: "Range partition",
    description: "Inclusive numeric domain partitioning with bucket boundaries and mapping equation trace.",
    implemented: true,
    supportsPanZoom: false,
  },
  "bucket-distribution": {
    id: "bucket-distribution",
    label: "Bucket distribution",
    description: "Interactive bucket grid showing element transfers, occupancies, and range tags.",
    implemented: true,
    supportsPanZoom: false,
  },
  "bucket-density": {
    id: "bucket-density",
    label: "Density histogram",
    description: "Bucket occupancy distribution histogram with variance and quadratic risk indicators.",
    implemented: true,
    supportsPanZoom: false,
  },
  "local-sort": {
    id: "local-sort",
    label: "Local sorting",
    description: "Focused nested Insertion Sort stage with held key, logical hole, shifts, and local pass history.",
    implemented: true,
    supportsPanZoom: false,
  },
  "bucket-collection": {
    id: "bucket-collection",
    label: "Ordered collection",
    description: "Sequential B0 -> B(k-1) collection into finalized output slots preserving global stability.",
    implemented: true,
    supportsPanZoom: false,
  },
  "shell-pipeline": {
    id: "shell-pipeline",
    label: "Gap sorting canvas",
    description: "Gap-sequence timeline, SVG h-gap connection arcs, held-key extraction, and logical-hole shift stage.",
    implemented: true,
    supportsPanZoom: false,
  },
  "gap-connections": {
    id: "gap-connections",
    label: "Gap connection links",
    description: "Interleaved remainder group rings and dynamic j <-> j - gap arc view.",
    implemented: true,
    supportsPanZoom: false,
  },
  "interleaved-groups": {
    id: "interleaved-groups",
    label: "Interleaved groups",
    description: "Derived G_0..G_(h-1) modulo subarrays aligned by array index.",
    implemented: true,
    supportsPanZoom: false,
  },
  "cocktail-pipeline": {
    id: "cocktail-pipeline",
    label: "Bidirectional shaker canvas",
    description: "Alternating forward and backward sweeps, dual shrinking boundaries [left, right], and settled prefix/suffix.",
    implemented: true,
    supportsPanZoom: false,
  },
  "bidirectional-traversal": {
    id: "bidirectional-traversal",
    label: "Bidirectional traversal",
    description: "Directional traversal lane paired with adjacent element cells and movement tracking.",
    implemented: true,
    supportsPanZoom: false,
  },
  "sweep-matrix": {
    id: "sweep-matrix",
    label: "Sweep matrix",
    description: "Chronological forward and backward sweep matrix with active bounds and swap counts.",
    implemented: true,
    supportsPanZoom: false,
  },
  "comb-pipeline": {
    id: "comb-pipeline",
    label: "Comb gap canvas",
    description: "Dynamic gap reduction calculator, comparison bridge, distance ruler, long-distance swaps, and convergence inspector.",
    implemented: true,
    supportsPanZoom: false,
  },
  "gap-bridge": {
    id: "gap-bridge",
    label: "Gap bridge",
    description: "Focused SVG comparison bridge i -> i + gap with distance ruler and pass history.",
    implemented: true,
    supportsPanZoom: false,
  },
  "linear-search-pipeline": {
    id: "linear-search-pipeline",
    label: "Linear search canvas",
    description: "Sequential element traversal with active search pointer, rejected slots, match highlights, comparison inspector, and typed search result.",
    implemented: true,
    supportsPanZoom: false,
  },
  "binary-search-pipeline": {
    id: "binary-search-pipeline",
    label: "Binary search canvas",
    description: "Logarithmic range elimination canvas with synchronized low/mid/high pointers, midpoint inspector, boundary history, and optional call stack.",
    implemented: true,
    supportsPanZoom: false,
  },
  "jump-search-pipeline": {
    id: "jump-search-pipeline",
    label: "Jump search canvas",
    description: "Block-partitioned searching canvas with SVG endpoint jump arcs, eliminated blocks, candidate block outline, and sequential scan pointer.",
    implemented: true,
    supportsPanZoom: false,
  },
  "interpolation-search-pipeline": {
    id: "interpolation-search-pipeline",
    label: "Interpolation search canvas",
    description: "Value-estimated searching workspace with synchronized secant distribution graph, live KaTeX formula stages, and low/pos/high array pointers.",
    implemented: true,
    supportsPanZoom: false,
  },
  "exponential-search-pipeline": {
    id: "exponential-search-pipeline",
    label: "Exponential search canvas",
    description: "Doubling exponential range-discovery arcs (1->2->4->8) transitioning cleanly into bounded Binary Search.",
    implemented: true,
    supportsPanZoom: false,
  },
  "fibonacci-search-pipeline": {
    id: "fibonacci-search-pipeline",
    label: "Fibonacci search canvas",
    description: "Fibonacci sequence generator, proportional F(m-2)|F(m-1) partition window, offset tracking, and probe clamping.",
    implemented: true,
    supportsPanZoom: false,
  },
  "ternary-search-pipeline": {
    id: "ternary-search-pipeline",
    label: "Ternary search canvas",
    description: "Dual-midpoint exact-value search canvas with three-way partitioning, coinciding guard, and boundary contraction.",
    implemented: true,
    supportsPanZoom: false,
  },
  "hash-search-pipeline": {
    id: "hash-search-pipeline",
    label: "Hash-based search canvas",
    description: "Hash table bucket matrix showing hash computation h(k), construction vs lookup phases, load factor α = n/m, and collision resolution.",
    implemented: true,
    supportsPanZoom: false,
  },
  "recursion-tree": {
    id: "recursion-tree",
    label: "Recursion tree",
    description: "Divide-and-conquer binary call hierarchy with progressive and structural modes.",
    implemented: true,
    supportsPanZoom: true,
  },
  "call-stack": {
    id: "call-stack",
    label: "Call stack",
    description: "Live top-to-bottom stack frames and active subrange inspection.",
    implemented: true,
    supportsPanZoom: false,
  },
  memory: {
    id: "memory",
    label: "Memory inspector",
    description: "Active heap slots, finalized array suffix, and index pointer variables.",
    implemented: true,
    supportsPanZoom: false,
  },
  "string-sequence": {
    id: "string-sequence",
    label: "String sequence",
    description: "Character array and window pattern alignment.",
    implemented: false,
    supportsPanZoom: true,
  },
  "bit-grid": {
    id: "bit-grid",
    label: "Bit grid",
    description: "Binary register bit cells.",
    implemented: false,
    supportsPanZoom: false,
  },
  kadane: {
    id: "kadane",
    label: "Kadane subarray",
    description:
      "Signed subarray bars, restart vs extend transition inspector, DP state timeline, current vs global best chart, and circular complement ring.",
    implemented: true,
    supportsPanZoom: true,
  },
  "dutch-national-flag": {
    id: "dutch-national-flag",
    label: "Three-way partition",
    description:
      "Four-region partition canvas with low/mid/high pointers, collision badges, identity-preserving swaps, and loop-invariant verification.",
    implemented: true,
    supportsPanZoom: true,
  },
}

export function listImplementedRenderers(): RendererRegistrationMeta[] {
  return Object.values(RENDERER_REGISTRY).filter((entry) => entry.implemented)
}

export function isRendererImplemented(id: RendererFamily): boolean {
  return Boolean(RENDERER_REGISTRY[id]?.implemented)
}
