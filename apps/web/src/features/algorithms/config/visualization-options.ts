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
  | "showEliminated"
  | "showIndices"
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
