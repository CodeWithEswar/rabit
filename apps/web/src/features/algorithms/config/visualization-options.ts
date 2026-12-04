export type VisualizationOptionId =
  | "showBlocks"
  | "showJumpPaths"
  | "showDistributionGraph"
  | "showEstimationLines"
  | "showExpansionPaths"
  | "showDoublingSequence"
  | "showCandidateInterval"
  | "showBinaryPointers"
  | "showPhaseIndicator"
  | "showFibonacciSequence"
  | "showFibonacciPartition"
  | "showOffsetPointer"
  | "showProbeCalculation"
  | "showConceptualWindow"
  | "showPartitionHistory"
  | "showFirstMidpoint"
  | "showSecondMidpoint"
  | "showLowHighPointers"
  | "showPartitionBoundaries"
  | "showPartitionLabels"
  | "showComparisonPaths"
  | "showBuckets"
  | "showHashFormula"
  | "showLoadFactor"
  | "showCollisionPath"
  | "showEliminated"
  | "showIndices"
  | "showValues"
  | "showTraversalPath"
  | "showVisitedElements"
  | "showSkippedElements"
  | "showSimulatedAddresses"
  | "showEmptySlots"
  | "showShiftPaths"
  | "showLogicalBoundary"
  | "showCapacityBoundary"
  | "showRelocationDetails"
  | "showRemovedElements"
  | "showReadWritePointers"
  | "showRetainedPrefix"
  | "showLeftRightPointers"
  | "showFinalizedPairs"
  | "showTempRegister"
  | "showSwapArcs"
  | "showCallStack"
  | "showElementIds"
  | "showDirection"
  | "showCyclePaths"
  | "showMovementArrows"
  | "showWraparoundPaths"
  | "showReversalSegments"
  | "showGcdInspector"
  | "showOutputBuffer"
  | "showFinalizedElements"
  | "showCumulativeBars"
  | "showSelectedRange"
  | "showCancelledPrefix"
  | "showCancelledSuffix"
  | "showPrefixComparison"
  | "showPivot"
  | "showPartitionBoundary"
  | "showProductAccumulators"
  | "showFormulas"
  | "showSentinelEntries"
  | "showMatrixCoordinates"
  | "showOverlapRegions"
  | "showFrequencyMap"
  | "showOperationMetrics"
  | "showBoundaryMarkers"
  | "showStaleIndicator"
  | "showCandidateGrid"
  | "showInvariant"
  | "showBestWindow"
  | "showIncomingOutgoing"
  | "showDequeView"
  | "showZeroBaseline"
  | "showCurrentRange"
  | "showDpTable"
  | "showStartTable"
  | "showCurrentBestChart"
  | "showCircularRing"
  | "showUnknownProgress"
  | "showSelfSwapSkips"
  | "showClassificationDecision"
  | "showComparison"
  | "autoScroll"
  | "pauseAtCheckpoints"

export type VisualizationOptionGroup = "visualization" | "behavior"

export type VisualizationOptionScope = "shared" | "algorithm"

export interface VisualizationOptionDefinition {
  id: VisualizationOptionId
  label: string
  mobileLabel: string
  description: string
  group: VisualizationOptionGroup
  scope: VisualizationOptionScope
  defaultValue: boolean
  dependsOn?: readonly VisualizationOptionId[]
}

export const VISUALIZATION_OPTIONS_REGISTRY: Record<
  VisualizationOptionId,
  VisualizationOptionDefinition
> = {
  showBlocks: {
    id: "showBlocks",
    label: "Show blocks",
    mobileLabel: "Blocks",
    description: "Display fixed-width block frames around array partitions",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showJumpPaths: {
    id: "showJumpPaths",
    label: "Show jump paths",
    mobileLabel: "Jump paths",
    description: "Draw jump arcs across probed block endpoints",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
    dependsOn: ["showBlocks"],
  },
  showDistributionGraph: {
    id: "showDistributionGraph",
    label: "Distribution graph",
    mobileLabel: "Graph",
    description: "Plot index-to-value points with active search bounds",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showEstimationLines: {
    id: "showEstimationLines",
    label: "Estimation lines",
    mobileLabel: "Est. lines",
    description:
      "Overlay secant interpolation line, target line, and probe projection",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
    dependsOn: ["showDistributionGraph"],
  },
  showExpansionPaths: {
    id: "showExpansionPaths",
    label: "Show expansion paths",
    mobileLabel: "Expansion paths",
    description: "Render exponential doubling arcs across checked bounds",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showDoublingSequence: {
    id: "showDoublingSequence",
    label: "Show doubling sequence",
    mobileLabel: "Doubling seq",
    description:
      "Display 1 -> 2 -> 4 -> 8 doubling calculations and stopping bound",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showCandidateInterval: {
    id: "showCandidateInterval",
    label: "Show candidate interval",
    mobileLabel: "Candidate",
    description: "Outline discovered bounded Binary Search range [low, high]",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showBinaryPointers: {
    id: "showBinaryPointers",
    label: "Show binary pointers",
    mobileLabel: "Binary pointers",
    description: "Show bounded Binary Search low, mid, and high pointers",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
    dependsOn: ["showCandidateInterval"],
  },
  showPhaseIndicator: {
    id: "showPhaseIndicator",
    label: "Show phase indicator",
    mobileLabel: "Phase badge",
    description: "Display current Exponential Search stage banner",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showFibonacciSequence: {
    id: "showFibonacciSequence",
    label: "Show Fibonacci sequence",
    mobileLabel: "Sequence",
    description:
      "Display generated covering Fibonacci numbers and active addition step",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showFibonacciPartition: {
    id: "showFibonacciPartition",
    label: "Show Fibonacci partition",
    mobileLabel: "Partition",
    description:
      "Render proportional F(m-2) | F(m-1) conceptual window and triple",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showOffsetPointer: {
    id: "showOffsetPointer",
    label: "Show offset pointer",
    mobileLabel: "Offset",
    description: "Display excluded prefix offset marker including offset = -1",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showProbeCalculation: {
    id: "showProbeCalculation",
    label: "Show probe calculation",
    mobileLabel: "Probe math",
    description:
      "Show offset + F(m-2), raw index, max index, and safe clamping details",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showConceptualWindow: {
    id: "showConceptualWindow",
    label: "Show conceptual window",
    mobileLabel: "Virtual window",
    description:
      "Label virtual padding slots when Fibonacci window F(m) exceeds array length",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
    dependsOn: ["showFibonacciPartition"],
  },
  showPartitionHistory: {
    id: "showPartitionHistory",
    label: "Show partition history",
    mobileLabel: "History table",
    description: "Display interactive table of search partition steps",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showFirstMidpoint: {
    id: "showFirstMidpoint",
    label: "Show first midpoint (M1)",
    mobileLabel: "M1",
    description: "Highlight first midpoint pointer and cached value",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showSecondMidpoint: {
    id: "showSecondMidpoint",
    label: "Show second midpoint (M2)",
    mobileLabel: "M2",
    description: "Highlight second midpoint pointer and cached value",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showLowHighPointers: {
    id: "showLowHighPointers",
    label: "Show low & high pointers",
    mobileLabel: "Low / High",
    description: "Show inclusive search bounds and remaining element count",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showPartitionBoundaries: {
    id: "showPartitionBoundaries",
    label: "Show partition boundaries",
    mobileLabel: "Partitions",
    description: "Render proportional Left / Middle / Right candidate segments",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showPartitionLabels: {
    id: "showPartitionLabels",
    label: "Show partition labels",
    mobileLabel: "Part labels",
    description: "Label Left, Middle, and Right partition interval bounds",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
    dependsOn: ["showPartitionBoundaries"],
  },
  showComparisonPaths: {
    id: "showComparisonPaths",
    label: "Show comparison paths",
    mobileLabel: "Cmp paths",
    description: "Display chronological M1 and M2 target comparison pills",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showBuckets: {
    id: "showBuckets",
    label: "Show hash buckets",
    mobileLabel: "Buckets",
    description: "Display modulo hash table buckets and chain/slot entries",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showHashFormula: {
    id: "showHashFormula",
    label: "Show hash formula",
    mobileLabel: "Formula",
    description: "Render live KaTeX hash calculation h(k) and load factor",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showLoadFactor: {
    id: "showLoadFactor",
    label: "Show load factor (α)",
    mobileLabel: "Load α",
    description: "Display capacity m and ratio α = n / m",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showCollisionPath: {
    id: "showCollisionPath",
    label: "Show probe history",
    mobileLabel: "Probes",
    description: "Display build insertions and lookup collision probes table",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showEliminated: {
    id: "showEliminated",
    label: "Show eliminated",
    mobileLabel: "Eliminated",
    description: "Keep ruled-out elements or blocks dimmed on the track",
    group: "visualization",
    scope: "shared",
    defaultValue: true,
  },
  showIndices: {
    id: "showIndices",
    label: "Show indices",
    mobileLabel: "Indices",
    description: "Display 0-based index labels beneath array elements",
    group: "visualization",
    scope: "shared",
    defaultValue: true,
  },
  showValues: {
    id: "showValues",
    label: "Show values",
    mobileLabel: "Values",
    description: "Display element values inside array memory cells",
    group: "visualization",
    scope: "shared",
    defaultValue: true,
  },
  showTraversalPath: {
    id: "showTraversalPath",
    label: "Traversal path",
    mobileLabel: "Path",
    description: "Highlight directional step order and strided pointer jumps",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showVisitedElements: {
    id: "showVisitedElements",
    label: "Visited highlights",
    mobileLabel: "Visited",
    description: "Mark already-visited elements distinctly from unvisited elements",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showSkippedElements: {
    id: "showSkippedElements",
    label: "Skipped indicators",
    mobileLabel: "Skipped",
    description: "Visibly badge indices bypassed by stride > 1",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showSimulatedAddresses: {
    id: "showSimulatedAddresses",
    label: "Memory addresses",
    mobileLabel: "Addresses",
    description: "Display simulated linear addresses B + i × w beneath cells",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showEmptySlots: {
    id: "showEmptySlots",
    label: "Empty capacity slots",
    mobileLabel: "Empty slots",
    description: "Display unused backing slots [n, C) as distinct empty storage cells",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showShiftPaths: {
    id: "showShiftPaths",
    label: "Shift paths",
    mobileLabel: "Shift paths",
    description: "Display source-to-destination copy arrows during right shifting",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showLogicalBoundary: {
    id: "showLogicalBoundary",
    label: "Logical length boundary",
    mobileLabel: "Length bound",
    description: "Mark the committed boundary separating [0, n) from unused capacity",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showCapacityBoundary: {
    id: "showCapacityBoundary",
    label: "Capacity boundary",
    mobileLabel: "Cap bound",
    description: "Display total allocated capacity C and spare slot indicators",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showRelocationDetails: {
    id: "showRelocationDetails",
    label: "Relocation details",
    mobileLabel: "Relocation",
    description: "Display dual Old/New buffer details during dynamic expansion or shrinking",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showRemovedElements: {
    id: "showRemovedElements",
    label: "Removed elements",
    mobileLabel: "Removed",
    description: "Display removed values, original indices, and IDs separately from active storage",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showReadWritePointers: {
    id: "showReadWritePointers",
    label: "Read / write pointers",
    mobileLabel: "R/W ptrs",
    description: "Display R (read) and W (write) pointer badges during compaction",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showLeftRightPointers: {
    id: "showLeftRightPointers",
    label: "L / R pointers",
    mobileLabel: "L/R ptrs",
    description: "Highlight inward left and right index pointers during reversal",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showFinalizedPairs: {
    id: "showFinalizedPairs",
    label: "Finalized pairs",
    mobileLabel: "Finalized",
    description: "Shade symmetric outer pairs and center items that are finalized",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showTempRegister: {
    id: "showTempRegister",
    label: "Temp register",
    mobileLabel: "Temp",
    description: "Display the O(1) temporary register holding A[left] mid-swap",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showSwapArcs: {
    id: "showSwapArcs",
    label: "Swap arcs",
    mobileLabel: "Swap arcs",
    description: "Draw curved exchange arcs linking active symmetric swap indices",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showCallStack: {
    id: "showCallStack",
    label: "Call stack frames",
    mobileLabel: "Call stack",
    description: "Display active recursive reversal frames during recursive execution",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showRetainedPrefix: {
    id: "showRetainedPrefix",
    label: "Retained prefix",
    mobileLabel: "Retained",
    description: "Highlight compacted retained prefix [0, W) distinctly from unprocessed items",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showElementIds: {
    id: "showElementIds",
    label: "Element IDs",
    mobileLabel: "IDs",
    description: "Display stable element identity tags (e0, e1, ...) across rotations",
    group: "visualization",
    scope: "algorithm",
    defaultValue: false,
  },
  showDirection: {
    id: "showDirection",
    label: "Rotation direction",
    mobileLabel: "Direction",
    description: "Display counter-clockwise (left) or clockwise (right) orientation arcs",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showCyclePaths: {
    id: "showCyclePaths",
    label: "Cycle polygons",
    mobileLabel: "Cycles",
    description: "Overlay cyclic permutation orbits during GCD juggling execution",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showMovementArrows: {
    id: "showMovementArrows",
    label: "Movement arrows",
    mobileLabel: "Arrows",
    description: "Render index-to-index movement arrows on the circular and linear stages",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showWraparoundPaths: {
    id: "showWraparoundPaths",
    label: "Wraparound paths",
    mobileLabel: "Wraparound",
    description: "Highlight modulo boundary wraparound transitions (0 ↔ n-1)",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showReversalSegments: {
    id: "showReversalSegments",
    label: "Reversal phases",
    mobileLabel: "Phases",
    description: "Display the three-reversal phase breakdown card and active subrange",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showGcdInspector: {
    id: "showGcdInspector",
    label: "GCD & cycles",
    mobileLabel: "GCD",
    description: "Show the Euclidean GCD remainder trace and cycle count",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showOutputBuffer: {
    id: "showOutputBuffer",
    label: "Auxiliary buffer B",
    mobileLabel: "Buffer B",
    description: "Show out-of-place auxiliary destination buffer B alongside A",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showFinalizedElements: {
    id: "showFinalizedElements",
    label: "Finalized positions",
    mobileLabel: "Finalized",
    description: "Shade elements whose final rotated index has settled",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showCumulativeBars: {
    id: "showCumulativeBars",
    label: "Cumulative bars",
    mobileLabel: "Bars",
    description: "Render proportional cumulative magnitude bars inside prefix cells",
    group: "visualization",
    scope: "algorithm",
    defaultValue: false,
  },
  showSelectedRange: {
    id: "showSelectedRange",
    label: "Selected range [L, R]",
    mobileLabel: "Range",
    description: "Highlight the active query interval [L, R] inside the input array",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showCancelledPrefix: {
    id: "showCancelledPrefix",
    label: "Cancelled prefix",
    mobileLabel: "Cancelled",
    description: "Distinguish common prefix [0..L-1] cancelled out by subtracting P[L]",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showCancelledSuffix: {
    id: "showCancelledSuffix",
    label: "Cancelled trailing suffix",
    mobileLabel: "Cancelled",
    description: "Highlight trailing suffix [R+1..n-1] removed by subtracting S[R+1]",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showPrefixComparison: {
    id: "showPrefixComparison",
    label: "Prefix–suffix alignment",
    mobileLabel: "Prefix row",
    description: "Align exclusive prefix P[k] beside padded suffix S[k] to verify P[k] + S[k] = TotalSum",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showPivot: {
    id: "showPivot",
    label: "Equilibrium pivot",
    mobileLabel: "Pivot",
    description: "Distinguish excluded pivot cell A[i] from strictly left and right sums",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showPartitionBoundary: {
    id: "showPartitionBoundary",
    label: "Partition split & curve",
    mobileLabel: "Boundary",
    description: "Display split boundary marker and D(k) difference profile across nonempty boundaries",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showProductAccumulators: {
    id: "showProductAccumulators",
    label: "Product accumulators & L/R",
    mobileLabel: "Accumulators",
    description: "Show running prefix/suffix BigInt multipliers and exclusive buffers",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showFormulas: {
    id: "showFormulas",
    label: "Mathematical formulas",
    mobileLabel: "Formulas",
    description: "Show exact symbolic arithmetic expressions alongside array operations",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showSentinelEntries: {
    id: "showSentinelEntries",
    label: "Sentinel entries",
    mobileLabel: "Sentinels",
    description: "Show exclusive zero sentinel cell P[0] and 2D border row/column zeroes",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showMatrixCoordinates: {
    id: "showMatrixCoordinates",
    label: "Matrix coordinates",
    mobileLabel: "Coords",
    description: "Display row/column coordinate headers on 2D original and padded prefix grids",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showOverlapRegions: {
    id: "showOverlapRegions",
    label: "Overlap region [0..t-1][0..l-1]",
    mobileLabel: "Overlap",
    description: "Highlight the shared top-left region restored once during rectangle inclusion-exclusion",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showFrequencyMap: {
    id: "showFrequencyMap",
    label: "Frequency map",
    mobileLabel: "Freq map",
    description: "Display running prefix frequency map entries for Subarray Sum Equals K",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showOperationMetrics: {
    id: "showOperationMetrics",
    label: "Operation counters",
    mobileLabel: "Op stats",
    description: "Display separated construction and O(1) query read/arithmetic badges",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showBoundaryMarkers: {
    id: "showBoundaryMarkers",
    label: "Boundary & corner markers",
    mobileLabel: "Boundaries",
    description: "Highlight start (+delta) and cancellation (-delta) boundaries or 4 matrix corners",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showStaleIndicator: {
    id: "showStaleIndicator",
    label: "Stale-output status",
    mobileLabel: "Stale badge",
    description: "Show whether materialized output matches committed difference updates or is stale",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showCandidateGrid: {
    id: "showCandidateGrid",
    label: "Candidate checks",
    mobileLabel: "Candidates",
    description: "Show monotonic candidate pair/window evaluation history table",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showInvariant: {
    id: "showInvariant",
    label: "Invariant monitor",
    mobileLabel: "Invariant",
    description: "Display live correctness invariant explaining why excluded candidates cannot match",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showBestWindow: {
    id: "showBestWindow",
    label: "Best window highlight",
    mobileLabel: "Best range",
    description: "Highlight the best historical half-open range [start, endExclusive)",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showIncomingOutgoing: {
    id: "showIncomingOutgoing",
    label: "Incoming / outgoing markers",
    mobileLabel: "In / Out",
    description: "Annotate elements entering at right or leaving at left during window slides",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showDequeView: {
    id: "showDequeView",
    label: "Monotonic deque / queue",
    mobileLabel: "Deque",
    description: "Display bounded circular deque candidates and expiration/dominance removals",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showZeroBaseline: {
    id: "showZeroBaseline",
    label: "Zero baseline",
    mobileLabel: "Baseline",
    description: "Render horizontal y = 0 reference line distinguishing positive and negative bars",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showCurrentRange: {
    id: "showCurrentRange",
    label: "Current range",
    mobileLabel: "Current",
    description: "Outline the active contiguous subarray ending at index i",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showDpTable: {
    id: "showDpTable",
    label: "DP state table",
    mobileLabel: "DP table",
    description: "Show progressive dp[i] entries in the DP-table implementation",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showStartTable: {
    id: "showStartTable",
    label: "Start-index row",
    mobileLabel: "Starts",
    description: "Show starts[i] boundary tracking row beneath dp[i]",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showCurrentBestChart: {
    id: "showCurrentBestChart",
    label: "Current vs best chart",
    mobileLabel: "Sum chart",
    description: "Display synchronized step-by-step curve of current sum vs global optimum",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showCircularRing: {
    id: "showCircularRing",
    label: "Circular ring",
    mobileLabel: "Ring",
    description: "Render circular ring geometry beside linear array in circular mode",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showUnknownProgress: {
    id: "showUnknownProgress",
    label: "Unknown progress bar",
    mobileLabel: "Progress",
    description: "Display shrinking unknown region U = high - mid + 1 progress meter",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showSelfSwapSkips: {
    id: "showSelfSwapSkips",
    label: "Self-swap skips",
    mobileLabel: "Self skips",
    description: "Flag when low === mid or mid === high avoids a redundant physical write",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showClassificationDecision: {
    id: "showClassificationDecision",
    label: "Decision inspector",
    mobileLabel: "Decision",
    description: "Show active branch comparison against pivot and resulting pointer updates",
    group: "visualization",
    scope: "algorithm",
    defaultValue: true,
  },
  showComparison: {
    id: "showComparison",
    label: "Comparison indicator",
    mobileLabel: "Comparison",
    description: "Display active pair comparison state pill on the stage",
    group: "visualization",
    scope: "shared",
    defaultValue: true,
  },
  autoScroll: {
    id: "autoScroll",
    label: "Auto-scroll",
    mobileLabel: "Auto-scroll",
    description: "Scroll horizontal tracks to follow the active step",
    group: "behavior",
    scope: "shared",
    defaultValue: false,
  },
  pauseAtCheckpoints: {
    id: "pauseAtCheckpoints",
    label: "Pause on checkpoints",
    mobileLabel: "Checkpoints",
    description: "Pause automatic playback at major phase boundaries",
    group: "behavior",
    scope: "shared",
    defaultValue: false,
  },
}

const ALGORITHM_OPTION_IDS: Record<string, readonly VisualizationOptionId[]> = {
  "jump-search": [
    "showBlocks",
    "showJumpPaths",
    "showEliminated",
    "showIndices",
    "autoScroll",
  ],
  "interpolation-search": [
    "showDistributionGraph",
    "showEstimationLines",
    "showEliminated",
    "showIndices",
    "autoScroll",
  ],
  "exponential-search": [
    "showExpansionPaths",
    "showDoublingSequence",
    "showCandidateInterval",
    "showBinaryPointers",
    "showEliminated",
    "showIndices",
    "showPhaseIndicator",
    "autoScroll",
  ],
  "fibonacci-search": [
    "showFibonacciSequence",
    "showFibonacciPartition",
    "showOffsetPointer",
    "showProbeCalculation",
    "showConceptualWindow",
    "showPartitionHistory",
    "showEliminated",
    "showIndices",
    "autoScroll",
  ],
  "ternary-search": [
    "showFirstMidpoint",
    "showSecondMidpoint",
    "showLowHighPointers",
    "showPartitionBoundaries",
    "showPartitionLabels",
    "showEliminated",
    "showIndices",
    "showComparisonPaths",
    "showPartitionHistory",
    "autoScroll",
  ],
  "hash-based-search": [
    "showBuckets",
    "showHashFormula",
    "showLoadFactor",
    "showCollisionPath",
    "showIndices",
  ],
  "array-traversal": [
    "showIndices",
    "showValues",
    "showTraversalPath",
    "showVisitedElements",
    "showSkippedElements",
    "showSimulatedAddresses",
    "autoScroll",
  ],
  "array-insertion": [
    "showIndices",
    "showValues",
    "showEmptySlots",
    "showSimulatedAddresses",
    "showShiftPaths",
    "showLogicalBoundary",
    "showCapacityBoundary",
    "showRelocationDetails",
    "autoScroll",
  ],
  "array-deletion": [
    "showIndices",
    "showValues",
    "showEmptySlots",
    "showSimulatedAddresses",
    "showShiftPaths",
    "showRemovedElements",
    "showReadWritePointers",
    "showRetainedPrefix",
    "showLogicalBoundary",
    "showCapacityBoundary",
    "showRelocationDetails",
    "autoScroll",
  ],
  "array-reversal": [
    "showIndices",
    "showValues",
    "showEmptySlots",
    "showSimulatedAddresses",
    "showLeftRightPointers",
    "showFinalizedPairs",
    "showTempRegister",
    "showSwapArcs",
    "showCallStack",
    "showLogicalBoundary",
    "showCapacityBoundary",
    "autoScroll",
  ],
  "array-rotation": [
    "showIndices",
    "showValues",
    "showElementIds",
    "showDirection",
    "showCyclePaths",
    "showMovementArrows",
    "showWraparoundPaths",
    "showReversalSegments",
    "showTempRegister",
    "showGcdInspector",
    "showOutputBuffer",
    "showSimulatedAddresses",
    "showEmptySlots",
    "showFinalizedElements",
    "showLogicalBoundary",
    "showCapacityBoundary",
    "autoScroll",
  ],
  "prefix-sum": [
    "showIndices",
    "showValues",
    "showCumulativeBars",
    "showSelectedRange",
    "showCancelledPrefix",
    "showFormulas",
    "showSentinelEntries",
    "showMatrixCoordinates",
    "showOverlapRegions",
    "showFrequencyMap",
    "showOperationMetrics",
    "autoScroll",
  ],
  "suffix-sum": [
    "showIndices",
    "showValues",
    "showDirection",
    "showCumulativeBars",
    "showSentinelEntries",
    "showSelectedRange",
    "showCancelledSuffix",
    "showPrefixComparison",
    "showPivot",
    "showPartitionBoundary",
    "showProductAccumulators",
    "showFormulas",
    "showOperationMetrics",
    "autoScroll",
  ],
  "difference-array": [
    "showIndices",
    "showValues",
    "showSentinelEntries",
    "showSelectedRange",
    "showBoundaryMarkers",
    "showStaleIndicator",
    "showMatrixCoordinates",
    "showFormulas",
    "showOperationMetrics",
    "autoScroll",
  ],
  "two-pointers": [
    "showIndices",
    "showValues",
    "showEliminated",
    "showFormulas",
    "showOperationMetrics",
    "showCandidateGrid",
    "showInvariant",
    "autoScroll",
  ],
  "sliding-window": [
    "showIndices",
    "showBestWindow",
    "showIncomingOutgoing",
    "showFrequencyMap",
    "showDequeView",
    "showFormulas",
    "showOperationMetrics",
    "showInvariant",
    "autoScroll",
  ],
  kadane: [
    "showIndices",
    "showZeroBaseline",
    "showCurrentRange",
    "showSelectedRange",
    "showDpTable",
    "showStartTable",
    "showCurrentBestChart",
    "showCircularRing",
    "showOperationMetrics",
    "showInvariant",
    "autoScroll",
  ],
  "dutch-national-flag": [
    "showIndices",
    "showElementIds",
    "showBoundaryMarkers",
    "showUnknownProgress",
    "showSwapArcs",
    "showSelfSwapSkips",
    "showClassificationDecision",
    "showOperationMetrics",
    "showInvariant",
    "autoScroll",
  ],
  "binary-search": ["showIndices", "showEliminated", "autoScroll"],
  "linear-search": ["showIndices", "showComparison", "autoScroll"],
  "bubble-sort": ["showIndices", "showComparison", "autoScroll"],
  "selection-sort": ["showIndices", "showComparison", "autoScroll"],
  "insertion-sort": ["showIndices", "showComparison", "autoScroll"],
  "merge-sort": ["showIndices", "showComparison", "autoScroll"],
  "quick-sort": ["showIndices", "showComparison", "autoScroll"],
  "shell-sort": ["showIndices", "autoScroll"],
  "cocktail-shaker-sort": ["showIndices", "autoScroll"],
  "comb-sort": ["showIndices", "autoScroll"],
  "heap-sort": ["showIndices", "autoScroll"],
  "counting-sort": ["showIndices", "autoScroll"],
  "radix-sort": ["showIndices", "autoScroll"],
  "bucket-sort": ["showIndices", "autoScroll"],
}

const DEFAULT_FALLBACK_OPTIONS: readonly VisualizationOptionId[] = [
  "showIndices",
  "autoScroll",
]

export interface ResolveAlgorithmOptionsInput {
  algorithmId: string
  includePlaybackOptions?: boolean
}

export function getSupportedVisualizationOptionIds({
  algorithmId,
  includePlaybackOptions = false,
}: ResolveAlgorithmOptionsInput): readonly VisualizationOptionId[] {
  const base = ALGORITHM_OPTION_IDS[algorithmId] ?? DEFAULT_FALLBACK_OPTIONS
  if (!includePlaybackOptions) return base
  if (base.includes("pauseAtCheckpoints")) return base
  return [...base, "pauseAtCheckpoints"]
}

export function getSupportedVisualizationOptions(
  input: ResolveAlgorithmOptionsInput,
): VisualizationOptionDefinition[] {
  return getSupportedVisualizationOptionIds(input).map(
    (id) => VISUALIZATION_OPTIONS_REGISTRY[id],
  )
}

export function isVisualizationOptionDisabled(
  option: VisualizationOptionDefinition,
  values: Partial<Record<VisualizationOptionId, boolean>>,
): boolean {
  if (!option.dependsOn || option.dependsOn.length === 0) return false
  return option.dependsOn.some((depId) => values[depId] === false)
}
