import type {
  AlgorithmCategory,
  AlgorithmDifficulty,
  InputPresetId,
  SupportedLanguage,
} from "../core/contracts"
import type { AlgorithmRegistry, RegisteredAlgorithm } from "./algorithm-registry"

export interface AlgorithmDocumentationMapping {
  algorithmId: string
  category: AlgorithmCategory
  name: string
  difficulty: AlgorithmDifficulty
  strategy: string
  stable: boolean
  inPlace: boolean
  adaptive: boolean
  recursive: boolean
  comparisonBased: boolean
  documentationPath: string
  visualizationPath: string
  articleId: string
}

export function getAlgorithmPaths(
  algorithmId: string,
  category: string = "sorting",
  options?: { preset?: string; variant?: string },
): {
  documentationPath: string
  visualizationPath: string
  articleId: string
} {
  const documentationPath = `/docs/algorithms/${category}/${algorithmId}`
  const baseViz = `/algorithms/${category}/${algorithmId}`
  const params = new URLSearchParams()
  if (options?.preset) params.set("preset", options.preset)
  if (options?.variant) params.set("variant", options.variant)
  const qs = params.toString()
  return {
    documentationPath,
    visualizationPath: qs ? `${baseViz}?${qs}` : baseViz,
    articleId: `cs.algorithms.${category}.${algorithmId}`,
  }
}

const FALLBACK_STRATEGY_BY_ID: Readonly<Record<string, string>> = {
  "bubble-sort": "adjacent-exchange",
  "selection-sort": "minimum-selection",
  "insertion-sort": "incremental-insertion",
  "merge-sort": "divide-and-conquer-merge",
  "quick-sort": "lomuto-partitioning",
  "heap-sort": "binary-heap-extraction",
  "counting-sort": "frequency-prefix-sum",
  "radix-sort": "lsd-positional-digits",
  "bucket-sort": "uniform-scatter-gather",
  "shell-sort": "gap-based-insertion",
  "cocktail-shaker-sort": "bidirectional-adjacent-exchange",
  "comb-sort": "shrinking-gap-exchange",
  "linear-search": "sequential",
  "binary-search": "divide-and-conquer",
  "jump-search": "block-search",
  "interpolation-search": "value-estimation",
  "exponential-search": "exponential-range-expansion",
  "fibonacci-search": "fibonacci-partitioning",
  "ternary-search": "three-way-partitioning",
  "hash-based-search": "hash-table-lookup",
  "array-traversal": "sequential-stride-traversal",
  "array-insertion": "right-shift-capacity-insertion",
  "array-deletion": "left-shift-compaction-shrinking",
  "array-reversal": "bidirectional-pointer-reversal",
  "array-rotation": "cyclic-reversal-juggling-rotation",
  "prefix-sum": "cumulative-prefix-range-query",
  "suffix-sum": "reverse-cumulative-bidirectional-aggregation",
  "difference-array": "discrete-difference-boundary-range-updates",
  "two-pointers": "monotonic-dual-cursor-patterns",
  "sliding-window": "fixed-variable-frequency-and-monotonic-deque",
  kadane: "dynamic-programming-and-greedy-prefix-elimination",
  "dutch-national-flag": "three-way-in-place-partitioning",
  "linked-list-traversal": "pointer-following-sequential-traversal",
  "linked-list-insertion": "pointer-allocation-and-reference-rewiring",
  "linked-list-deletion": "pointer-detachment-and-neighbor-reconnection",
  "linked-list-reversal": "pointer-direction-reversal",
  "find-middle-node": "fast-slow-two-pointer-midpoint",
  "cycle-detection": "floyd-tortoise-and-hare-cycle-analysis",
  "cycle-removal": "floyd-cycle-closing-predecessor-repair",
  "merge-sorted-linked-lists": "two-pointer-stable-reference-merge",
  "remove-nth-node-from-end": "fixed-gap-two-pointer-nth-removal",
  "intersection-of-linked-lists": "null-to-head-pointer-switching-identity",
}

export function toAlgorithmDocumentationMapping(
  def: Pick<
    RegisteredAlgorithm,
    "id" | "category" | "name" | "difficulty" | "complexity"
  >,
): AlgorithmDocumentationMapping {
  const paths = getAlgorithmPaths(def.id, def.category)
  const comparisonBased =
    def.complexity.comparisonModel !== "non-comparison" &&
    def.complexity.comparisonModel !== "hybrid" &&
    def.id !== "counting-sort" &&
    def.id !== "radix-sort" &&
    def.id !== "bucket-sort"
  return {
    algorithmId: def.id,
    category: def.category,
    name: def.name,
    difficulty: def.difficulty,
    strategy: def.complexity.strategy ?? FALLBACK_STRATEGY_BY_ID[def.id] ?? def.category,
    stable: Boolean(def.complexity.stable),
    inPlace: Boolean(def.complexity.inPlace),
    adaptive: Boolean(def.complexity.adaptive),
    recursive: Boolean(def.complexity.recursive),
    comparisonBased,
    documentationPath: paths.documentationPath,
    visualizationPath: paths.visualizationPath,
    articleId: paths.articleId,
  }
}

export function buildAlgorithmDocMappings(
  registry: AlgorithmRegistry,
  category?: AlgorithmCategory,
): AlgorithmDocumentationMapping[] {
  const items = category
    ? registry.listProductionByCategory(category)
    : registry.listProduction()
  return items.map((def) => toAlgorithmDocumentationMapping(def))
}

export function findAlgorithmDocMapping(
  registry: AlgorithmRegistry,
  algorithmId: string,
): AlgorithmDocumentationMapping | undefined {
  const def = registry.getProduction(algorithmId)
  return def ? toAlgorithmDocumentationMapping(def) : undefined
}

export const SUPPORTED_ALGORITHM_EMBED_MODES = [
  "compact",
  "guided",
  "full",
  "comparison",
] as const
export type AlgorithmEmbedMode = (typeof SUPPORTED_ALGORITHM_EMBED_MODES)[number]

export function validateAlgorithmEmbedProps(
  registry: AlgorithmRegistry,
  props: {
    algorithmId: string
    preset?: string
    mode?: string
    variant?: string
    languages?: readonly string[]
  },
): RegisteredAlgorithm {
  const def = registry.getProduction(props.algorithmId)
  if (!def) {
    throw new Error(
      `Invalid algorithmId "${props.algorithmId}": not registered in production AlgorithmRegistry.`,
    )
  }
  if (
    props.mode !== undefined &&
    !SUPPORTED_ALGORITHM_EMBED_MODES.includes(props.mode as AlgorithmEmbedMode)
  ) {
    throw new Error(
      `Invalid AlgorithmEmbed mode "${props.mode}" for "${props.algorithmId}". Expected one of: ${SUPPORTED_ALGORITHM_EMBED_MODES.join(", ")}.`,
    )
  }
  if (props.preset !== undefined && props.preset !== "default") {
    const allowedPresets = new Set<string>(def.supportedPresets ?? [])
    if (!allowedPresets.has(props.preset as InputPresetId)) {
      throw new Error(
        `Invalid preset "${props.preset}" for algorithm "${props.algorithmId}". Supported presets: ${[...allowedPresets].join(", ")}.`,
      )
    }
  }
  if (props.variant !== undefined && def.variants && def.variants.length > 0) {
    const allowedVariants = new Set(def.variants.map((v) => v.id))
    if (!allowedVariants.has(props.variant)) {
      throw new Error(
        `Invalid variant "${props.variant}" for algorithm "${props.algorithmId}". Supported variants: ${[...allowedVariants].join(", ")}.`,
      )
    }
  }
  if (props.languages) {
    const availableLangs = new Set<string>(def.sourceCode.map((s) => s.language))
    for (const lang of props.languages) {
      if (!availableLangs.has(lang as SupportedLanguage)) {
        throw new Error(
          `Unsupported source language "${lang}" for "${props.algorithmId}". Available: ${[...availableLangs].join(", ")}.`,
        )
      }
    }
  }
  return def
}
