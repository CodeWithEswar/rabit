"use client"

import {
  ALGORITHM_CATEGORIES,
  applyUniversalEvent,
  BINARY_SEARCH_CLASSIC_TARGET,
  BINARY_SEARCH_DUPLICATE_TARGET,
  BINARY_SEARCH_DUPLICATE_VALUES,
  BINARY_SEARCH_IMPLEMENTATIONS,
  BINARY_SEARCH_INPUT_LIMITS,
  BUBBLE_SORT_GUIDED_INPUT,
  BUBBLE_SORT_STABILITY_INPUT,
  BUCKET_MAX_VALUE,
  BUCKET_MIN_VALUE,
  createDefaultAlgorithmRegistry,
  DEFAULT_COUNTING_MAX_RANGE,
  ExecutionWorkerClient,
  generateGapSequence,
  generatePresetArray,
  getAlgorithmPaths,
  getBinarySearchPreset,
  getBinarySearchSourceCode,
  getBubbleSortSourceCode,
  getLinearSearchSourceCode,
  INSERTION_SORT_GUIDED_INPUT,
  INSERTION_SORT_NEARLY_SORTED_DEMO,
  INSERTION_SORT_STABILITY_DEMO,
  isSupportedBinarySearchCombination,
  JUMP_SEARCH_CLASSIC_TARGET,
  JUMP_SEARCH_INPUT_LIMITS,
  JUMP_SEARCH_SCENARIO_PRESETS,
  INTERPOLATION_SEARCH_CLASSIC_TARGET,
  INTERPOLATION_SEARCH_INPUT_LIMITS,
  INTERPOLATION_SEARCH_SCENARIO_PRESETS,
  normalizeInterpolationSearchMode,
  EXPONENTIAL_SEARCH_CLASSIC_TARGET,
  EXPONENTIAL_SEARCH_INPUT_LIMITS,
  EXPONENTIAL_SEARCH_SCENARIO_PRESETS,
  normalizeExponentialSearchMode,
  FIBONACCI_SEARCH_CLASSIC_TARGET,
  FIBONACCI_SEARCH_INPUT_LIMITS,
  FIBONACCI_SEARCH_SCENARIO_PRESETS,
  normalizeFibonacciSearchMode,
  TERNARY_SEARCH_CLASSIC_TARGET,
  TERNARY_SEARCH_INPUT_LIMITS,
  TERNARY_SEARCH_SCENARIO_PRESETS,
  normalizeTernarySearchMode,
  suggestTernarySearchTargetForPreset,
  HASH_SEARCH_CLASSIC_TARGET,
  HASH_SEARCH_INPUT_LIMITS,
  getHashSearchPreset,
  getHashSearchSourceCode,
  normalizeHashSearchStrategy,
  ARRAY_TRAVERSAL_INPUT_LIMITS,
  TRAVERSAL_DIRECTIONS,
  getArrayTraversalPreset,
  getArrayTraversalSourceCode,
  normalizeTraversalDirection,
  normalizeTraversalOperation,
  ARRAY_INSERTION_CLASSIC_CAPACITY,
  ARRAY_INSERTION_CLASSIC_INDEX,
  ARRAY_INSERTION_CLASSIC_VALUE,
  ARRAY_INSERTION_INPUT_LIMITS,
  getArrayInsertionPreset,
  getArrayInsertionSourceCode,
  normalizeStorageMode,
  ARRAY_DELETION_CLASSIC_CAPACITY,
  ARRAY_DELETION_CLASSIC_INDEX,
  ARRAY_DELETION_INPUT_LIMITS,
  getArrayDeletionPreset,
  normalizeDeletionStorageMode,
  normalizeShrinkPolicy,
  ARRAY_REVERSAL_CLASSIC_CAPACITY,
  ARRAY_REVERSAL_INPUT_LIMITS,
  getArrayReversalPreset,
  normalizeReversalStrategy,
  type ReversalRangeMode,
  type ReversalStrategy,
  ARRAY_ROTATION_CLASSIC_CAPACITY,
  ARRAY_ROTATION_CLASSIC_DISTANCE,
  ARRAY_ROTATION_INPUT_LIMITS,
  getArrayRotationPreset,
  normalizeRotationDirection,
  normalizeRotationStrategy,
  type RotationDirection,
  type RotationStrategy,
  PREFIX_SUM_CLASSIC_CAPACITY,
  PREFIX_SUM_CLASSIC_MATRIX,
  PREFIX_SUM_CLASSIC_QUERY,
  PREFIX_SUM_CLASSIC_QUERIES,
  PREFIX_SUM_CLASSIC_RECTANGLE,
  PREFIX_SUM_INPUT_LIMITS,
  computePrefixInputVersion,
  getPrefixSumPreset,
  normalizePrefixMode,
  normalizePrefixRepresentation,
  normalizeSubarrayStrategy,
  type MatrixPrefixSnapshot,
  type PrefixRepresentation,
  type PrefixSnapshot,
  type PrefixSubarrayStrategy,
  type PrefixSumMode,
  type RangeQuerySpec,
  type RectangleQuerySpec,
  SUFFIX_SUM_CLASSIC_CAPACITY,
  SUFFIX_SUM_CLASSIC_QUERIES,
  SUFFIX_SUM_CLASSIC_QUERY,
  SUFFIX_SUM_INPUT_LIMITS,
  computeSuffixInputVersion,
  getSuffixSumPreset,
  normalizeEquilibriumStrategy,
  normalizeEquilibriumTarget,
  normalizeProductStrategy,
  normalizeSuffixMode,
  normalizeSuffixRepresentation,
  type EquilibriumStrategy,
  type EquilibriumTarget,
  type ProductStrategy,
  type SuffixRepresentation,
  type SuffixSnapshot,
  type SuffixSumMode,
  DIFFERENCE_ARRAY_INPUT_LIMITS,
  DIFFERENCE_CLASSIC_CAPACITY,
  DIFFERENCE_CLASSIC_MATRIX,
  DIFFERENCE_CLASSIC_RECTANGLE,
  DIFFERENCE_CLASSIC_SINGLE_UPDATE,
  getDifferenceArrayPreset,
  normalizeDifferenceEndpointConvention,
  normalizeDifferenceMode,
  normalizeDifferenceRepresentation,
  type DifferenceArrayMode,
  type DifferenceRepresentation,
  type EndpointConvention,
  type RangeUpdateSpec,
  type RectangleUpdateSpec,
  getTwoPointersPresetInput,
  normalizeTwoPointerMode,
  parseNumericArrayText,
  TWO_POINTERS_CLASSIC_TARGET,
  TWO_POINTERS_INPUT_LIMITS,
  TWO_POINTERS_PRESET_SPECS,
  type TwoPointerMode,
  getSlidingWindowPresetInput,
  normalizeSlidingWindowMode,
  SLIDING_WINDOW_CLASSIC_K,
  SLIDING_WINDOW_INPUT_LIMITS,
  SLIDING_WINDOW_PRESET_SPECS,
  type SlidingWindowMode,
  type SlidingWindowVariant,
  getKadanePresetInput,
  KADANE_INPUT_LIMITS,
  KADANE_PRESET_SPECS,
  type KadaneMode,
  type KadaneVariant,
  type SubarrayPolicy,
  getDNFPresetInput,
  DNF_CLASSIC_VALUES,
  DNF_INPUT_LIMITS,
  type DNFMode,
  type DNFVariant,
  getLinkedListTraversalPreset,
  getLinkedListInsertionPreset,
  getLinkedListDeletionPreset,
  getLinkedListReversalPreset,
  getFindMiddleNodePreset,
  getCycleDetectionPreset,
  getCycleRemovalPreset,
  getMergeSortedPreset,
  getRemoveNthPreset,
  getIntersectionPreset,
  LINKED_LIST_TRAVERSAL_LIMITS,
  LINKED_LIST_INSERTION_LIMITS,
  LINKED_LIST_DELETION_LIMITS,
  LINKED_LIST_REVERSAL_LIMITS,
  CYCLE_DETECTION_LIMITS,
  CYCLE_REMOVAL_LIMITS,
  MERGE_SORTED_CLASSIC_A,
  MERGE_SORTED_CLASSIC_B,
  REMOVE_NTH_CLASSIC_VALUES,
  REMOVE_NTH_LIMITS,
  INTERSECTION_CLASSIC_PREFIX_A,
  INTERSECTION_CLASSIC_PREFIX_B,
  INTERSECTION_CLASSIC_SHARED,
  linkedListSupportsPrev,
  applyLinkedListMutationOnce,
  defaultReversalModeForKind,
  isReversalModeCompatibleWithKind,
  normalizeLinkedListDirection,
  normalizeLinkedListKind,
  normalizeLinkedListOperation,
  normalizeLinkedListInsertionMode,
  normalizeLinkedListDeletionMode,
  normalizeLinkedListReversalMode,
  normalizeFindMiddlePolicy,
  normalizeFindMiddleStrategy,
  normalizeCycleDetectionAnalysisMode,
  normalizeCycleDetectionStrategy,
  normalizeMergeStrategy,
  normalizeRemoveNthStrategy,
  normalizeIntersectionStrategy,
  type CycleDetectionAnalysisMode,
  type FindMiddleNodePolicy,
  type LinkedListKind,
  type LinkedListTraversalDirection,
  LINEAR_SEARCH_CLASSIC_TARGET,
  LINEAR_SEARCH_INPUT_LIMITS,
  MERGE_SORT_GUIDED_INPUT,
  MERGE_SORT_STABILITY_INPUT,
  MERGE_SORT_UNEVEN_INPUT,
  normalizeBinarySearchImplementation,
  normalizeBinarySearchMode,
  normalizeJumpStrategy,
  normalizeLinearSearchMode,
  PlaybackController,
  QUICK_SORT_DUPLICATE_INPUT,
  QUICK_SORT_GUIDED_INPUT,
  QUICK_SORT_STABILITY_INPUT,
  RADIX_MAX_SAFE_VALUE,
  RENDERER_REGISTRY,
  SELECTION_SORT_GUIDED_INPUT,
  SELECTION_SORT_INSTABILITY_INPUT,
  SHELL_SORT_INPUT_LIMITS,
  COCKTAIL_SORT_INPUT_LIMITS,
  COMB_SHRINK_PRESETS,
  COMB_SORT_INPUT_LIMITS,
  parseShrinkFactorVariant,
  validateGapSequence,
  type ArrayFixtureInput,
  type BinarySearchImplementation,
  type BinarySearchMode,
  type ExecutionStatus,
  type ArrayStorageMode,
  type ShrinkPolicy,
  type InsertionPositionPreset,
  type DeletionMode,
  type DeletionOperation,
  type DeletionPositionPreset,
  type TraversalDirection,
  type TraversalOperation,
  type ExecutionTrace,
  type GapSequenceStrategy,
  type InputPresetId,
  type LinearSearchMode,
  type PlaybackSnapshot,
  type RendererFamily,
  type UniversalVisualizationState,
  type ViewportState,
} from "@rabit/algorithm-engine"
import {
  Button,
  Drawer,
  SelectField,
  Tabs,
  TabsList,
  TabsTrigger,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import Link from "next/link"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { ErrorState, LoadingState } from "@/components/feedback"
import { useRabitReducedMotion } from "@/lib/landing/reduced-motion"
import { BubbleSortChallenge } from "../bubble-sort/components/bubble-sort-challenge"
import { BubbleSortExplanation } from "../bubble-sort/components/bubble-sort-explanation"
import { BubbleSortComplexityExplorer } from "../bubble-sort/components/complexity-explorer"
import { PassIndicator } from "../bubble-sort/components/pass-indicator"
import { BubbleSortVariantComparison } from "../bubble-sort/components/variant-comparison"
import { BucketDistributionExplorer } from "../bucket-sort/components/distribution-explorer"
import { BucketStatusPanel } from "../bucket-sort/components/bucket-inspectors"
import { BucketSortChallenge } from "../bucket-sort/components/bucket-sort-challenge"
import { BucketSortExplanation } from "../bucket-sort/components/bucket-sort-explanation"
import { CountingComplexityExplorer } from "../counting-sort/components/counting-complexity-explorer"
import { CountingStatusPanel } from "../counting-sort/components/counting-inspectors"
import { CountingSortChallenge } from "../counting-sort/components/counting-sort-challenge"
import { CountingSortExplanation } from "../counting-sort/components/counting-sort-explanation"
import { RadixComplexityExplorer } from "../radix-sort/components/radix-complexity-explorer"
import { RadixStatusPanel } from "../radix-sort/components/radix-inspectors"
import { RadixSortChallenge } from "../radix-sort/components/radix-sort-challenge"
import { RadixSortExplanation } from "../radix-sort/components/radix-sort-explanation"
import { HeapComplexityExplorer } from "../heap-sort/components/heap-complexity-explorer"
import {
  HeapPropertyInspector,
  HeapStatusPanel,
} from "../heap-sort/components/heap-inspectors"
import { HeapSortChallenge } from "../heap-sort/components/heap-sort-challenge"
import { HeapSortExplanation } from "../heap-sort/components/heap-sort-explanation"
import { InsertionSortComplexityExplorer } from "../insertion-sort/components/complexity-explorer"
import { InsertionSortChallenge } from "../insertion-sort/components/insertion-sort-challenge"
import { InsertionSortExplanation } from "../insertion-sort/components/insertion-sort-explanation"
import { InsertionProgressPanel } from "../insertion-sort/components/shift-indicator"
import { MergeStatusPanel } from "../merge-sort/components/memory-inspector"
import { MergeSortChallenge } from "../merge-sort/components/merge-sort-challenge"
import { MergeSortExplanation } from "../merge-sort/components/merge-sort-explanation"
import { MergeSortRecurrenceExplorer } from "../merge-sort/components/recurrence-explorer"
import { QuickSortStatusPanel } from "../quick-sort/components/partition-summary"
import { QuickSortComplexityExplorer } from "../quick-sort/components/pivot-strategy-comparison"
import { QuickSortChallenge } from "../quick-sort/components/quick-sort-challenge"
import { QuickSortExplanation } from "../quick-sort/components/quick-sort-explanation"
import { SelectionSortComplexityExplorer } from "../selection-sort/components/complexity-explorer"
import { CrossAlgorithmComparison } from "../selection-sort/components/cross-algorithm-comparison"
import { MinimumCandidatePanel } from "../selection-sort/components/minimum-candidate-panel"
import { SelectionSortChallenge } from "../selection-sort/components/selection-sort-challenge"
import { SelectionSortExplanation } from "../selection-sort/components/selection-sort-explanation"
import { GapSequenceComparisonPanel } from "../shell-sort/components/gap-sequence-comparison"
import { ShellComplexityExplorer } from "../shell-sort/components/shell-complexity-explorer"
import { ShellSortChallenge } from "../shell-sort/components/shell-sort-challenge"
import { ShellSortExplanation } from "../shell-sort/components/shell-sort-explanation"
import {
  ShellSortVisualization,
  ShellStatusPanel,
} from "../shell-sort/components/shell-sort-visualization"
import { CocktailSortChallenge } from "../cocktail-shaker-sort/components/cocktail-challenge"
import { CocktailComplexityExplorer } from "../cocktail-shaker-sort/components/cocktail-complexity-explorer"
import { CocktailSortExplanation } from "../cocktail-shaker-sort/components/cocktail-sort-explanation"
import {
  CocktailSortVisualization,
  CocktailStatusPanel,
} from "../cocktail-shaker-sort/components/cocktail-visualization"
import { CombSortChallenge } from "../comb-sort/components/comb-challenge"
import { CombComplexityExplorer } from "../comb-sort/components/comb-complexity-explorer"
import { CombSortExplanation } from "../comb-sort/components/comb-sort-explanation"
import {
  CombSortVisualization,
  CombStatusPanel,
} from "../comb-sort/components/comb-visualization"
import { ShrinkFactorComparisonPanel } from "../comb-sort/components/shrink-factor-comparison"
import { DuplicateOccurrenceExplorer } from "../linear-search/components/duplicate-occurrence-explorer"
import { LinearSearchChallenge } from "../linear-search/components/linear-search-challenge"
import { LinearSearchComplexityExplorer } from "../linear-search/components/linear-search-complexity-explorer"
import { LinearSearchExplanation } from "../linear-search/components/linear-search-explanation"
import { LinearSearchStatusPanel } from "../linear-search/components/linear-search-visualization"
import { BinarySearchChallenge } from "../binary-search/components/binary-search-challenge"
import { BinarySearchComplexityExplorer } from "../binary-search/components/binary-search-complexity-explorer"
import { BinarySearchExplanation } from "../binary-search/components/binary-search-explanation"
import { BinarySearchStatusPanel } from "../binary-search/components/binary-search-visualization"
import { LowerUpperBoundExplorer } from "../binary-search/components/lower-upper-bound-explorer"
import { SearchAlgorithmComparison } from "../binary-search/components/search-algorithm-comparison"
import { JumpSearchChallenge } from "../jump-search/components/jump-search-challenge"
import { JumpSearchComplexityExplorer } from "../jump-search/components/jump-search-complexity-explorer"
import { JumpSearchExplanation } from "../jump-search/components/jump-search-explanation"
import { JumpSearchStatusPanel } from "../jump-search/components/jump-search-visualization"
import { InterpolationSearchChallenge } from "../interpolation-search/components/interpolation-search-challenge"
import { InterpolationSearchComplexityExplorer } from "../interpolation-search/components/interpolation-search-complexity-explorer"
import { InterpolationSearchExplanation } from "../interpolation-search/components/interpolation-search-explanation"
import { InterpolationSearchStatusPanel } from "../interpolation-search/components/interpolation-search-visualization"
import { InterpolationFormulaExplorer } from "../interpolation-search/components/interpolation-formula-explorer"
import { ExponentialSearchChallenge } from "../exponential-search/components/exponential-search-challenge"
import { ExponentialSearchComplexityExplorer } from "../exponential-search/components/exponential-search-complexity-explorer"
import { ExponentialSearchExplanation } from "../exponential-search/components/exponential-search-explanation"
import { ExponentialSearchStatusPanel } from "../exponential-search/components/exponential-search-visualization"
import { FibonacciSearchChallenge } from "../fibonacci-search/components/fibonacci-search-challenge"
import { FibonacciSearchComplexityExplorer } from "../fibonacci-search/components/fibonacci-search-complexity-explorer"
import { FibonacciSearchExplanation } from "../fibonacci-search/components/fibonacci-search-explanation"
import { FibonacciSearchStatusPanel } from "../fibonacci-search/components/fibonacci-search-visualization"
import { TernarySearchChallenge } from "../ternary-search/components/ternary-search-challenge"
import { TernarySearchComplexityExplorer } from "../ternary-search/components/ternary-search-complexity-explorer"
import { TernarySearchExplanation } from "../ternary-search/components/ternary-search-explanation"
import { TernarySearchStatusPanel } from "../ternary-search/components/ternary-search-visualization"
import {
  HashSearchChallenge,
  HashSearchComplexityExplorer,
  HashSearchExplanation,
  HashSearchStatusPanel,
} from "../hash-based-search/components/hash-search-visualization"
import {
  ArrayTraversalChallenge,
  ArrayTraversalComplexityExplorer,
  ArrayTraversalExplanation,
  ArrayTraversalStatusPanel,
} from "../arrays/components/array-traversal-visualization"
import {
  LinkedListMultiAlgorithmChallenge,
  LinkedListMultiAlgorithmComplexityExplorer,
  LinkedListMultiAlgorithmExplanation,
  LinkedListMultiAlgorithmStatusPanel,
  LinkedListTraversalChallenge,
  LinkedListTraversalComplexityExplorer,
  LinkedListTraversalExplanation,
  LinkedListTraversalStatusPanel,
} from "../linked-lists/components/linked-list-traversal-visualization"
import {
  LinkedListMutationChallenge,
  LinkedListMutationComplexityExplorer,
  LinkedListMutationExplanation,
  LinkedListMutationStatusPanel,
} from "../linked-lists/components/linked-list-mutations-visualization"
import {
  LinkedListPointerAnalysisChallenge,
  LinkedListPointerAnalysisComplexityExplorer,
  LinkedListPointerAnalysisExplanation,
  LinkedListPointerMathStatusPanel,
} from "../linked-lists/components/linked-list-pointer-math-panel"
import {
  ArrayInsertionChallenge,
  ArrayInsertionComplexityExplorer,
  ArrayInsertionExplanation,
  ArrayInsertionStatusPanel,
} from "../arrays/components/array-insertion-visualization"
import {
  ArrayDeletionChallenge,
  ArrayDeletionComplexityExplorer,
  ArrayDeletionExplanation,
  ArrayDeletionStatusPanel,
} from "../arrays/components/array-deletion-visualization"
import {
  ArrayReversalChallenge,
  ArrayReversalComplexityExplorer,
  ArrayReversalExplanation,
  ArrayReversalStatusPanel,
} from "../arrays/components/array-reversal-visualization"
import {
  ArrayRotationChallenge,
  ArrayRotationComplexityExplorer,
  ArrayRotationExplanation,
  ArrayRotationStatusPanel,
} from "../arrays/components/array-rotation-visualization"
import {
  PrefixSumChallenge,
  PrefixSumComplexityExplorer,
  PrefixSumExplanation,
  PrefixSumStatusPanel,
} from "../arrays/components/prefix-sum-visualization"
import {
  SuffixSumChallenge,
  SuffixSumComplexityExplorer,
  SuffixSumExplanation,
  SuffixSumStatusPanel,
} from "../arrays/components/suffix-sum-visualization"
import {
  DifferenceArrayChallenge,
  DifferenceArrayComplexityExplorer,
  DifferenceArrayExplanation,
  DifferenceArrayStatusPanel,
} from "../arrays/components/difference-array-visualization"
import {
  TwoPointersChallenge,
  TwoPointersComplexityExplorer,
  TwoPointersExplanation,
  TwoPointersStatusPanel,
} from "../arrays/components/two-pointers-visualization"
import {
  SlidingWindowChallenge,
  SlidingWindowComplexityExplorer,
  SlidingWindowExplanation,
  SlidingWindowStatusPanel,
} from "../arrays/components/sliding-window-visualization"
import {
  KadaneChallenge,
  KadaneComplexityExplorer,
  KadaneExplanation,
  KadaneStatusPanel,
} from "../arrays/components/kadane-visualization"
import {
  DutchNationalFlagChallenge,
  DutchNationalFlagComplexityExplorer,
  DutchNationalFlagExplanation,
  DutchNationalFlagStatusPanel,
} from "../arrays/components/dutch-national-flag-visualization"
import { parsePrefixMatrixText } from "./input-config-panel"
import {
  useAlgorithmSessionStore,
  useVisualizationOption,
  type MobileWorkspaceTab,
  type WorkspaceViewMode,
} from "../stores/algorithm-session-store"
import { AlgorithmPlaybackToolbar } from "./algorithm-playback-toolbar"
import { AlgorithmShell } from "./algorithm-shell"
import { ExecutionInspector } from "./execution-inspector"
import { InputConfigPanel } from "./input-config-panel"
import { MetricsCards } from "./metrics-cards"
import { PlaybackControls } from "./playback-controls"
import { RendererHost } from "./renderers/renderer-host"
import { SourceCodePanel } from "./source-code-panel"
import { VisualizationCanvas } from "./visualization-canvas"

type BuilderSectionTab =
  "visualization" | "explanation" | "source" | "complexity" | "practice"

export function AlgorithmBuilderWorkspace({
  algorithmId,
  allowFixtures = false,
  initialSeed = 1337,
  initialPreset,
  initialVariant,
}: {
  algorithmId: string
  allowFixtures?: boolean
  initialSeed?: number
  initialPreset?: InputPresetId
  initialVariant?: string
}) {
  const reducedMotion = useRabitReducedMotion()
  const registry = useMemo(
    () => createDefaultAlgorithmRegistry({ includeDevFixtures: allowFixtures }),
    [allowFixtures],
  )
  const definition = useMemo(
    () => registry.resolve(algorithmId, { allowFixtures }),
    [registry, algorithmId, allowFixtures],
  )

  const {
    speed,
    preferredRendererByAlgorithm,
    selectedLanguage,
    viewMode,
    hydrateFromStorage,
    setSpeed,
    setPreferredRenderer,
    setSelectedLanguage,
    setViewMode,
  } = useAlgorithmSessionStore()

  const pauseAtCheckpoints = useVisualizationOption(
    definition?.id ?? algorithmId,
    "pauseAtCheckpoints",
  )

  useEffect(() => {
    hydrateFromStorage()
  }, [hydrateFromStorage])

  const defaultValues = useMemo(() => {
    const base = (definition?.defaultInput as ArrayFixtureInput | undefined)
      ?.values ?? [42, 78, 26, 65, 35]
    if (
      definition &&
      initialPreset &&
      definition.supportedPresets?.includes(initialPreset)
    ) {
      return generatePresetArray({
        preset: initialPreset,
        length: Math.max(4, Math.min(24, base.length || 8)),
        minValue: definition.id === "radix-sort" ? 0 : 5,
        maxValue: 95,
        seed: initialSeed,
      })
    }
    return base
  }, [definition, initialPreset, initialSeed])

  const [selectedVariant, setSelectedVariant] = useState<string>(
    () => initialVariant ?? definition?.defaultVariant ?? "optimized",
  )
  const [sectionTab, setSectionTab] =
    useState<BuilderSectionTab>("visualization")
  const [externalDraftVersion, setExternalDraftVersion] = useState(0)
  const [draftValues, setDraftValues] = useState<number[]>(defaultValues)
  const [draftTarget, setDraftTarget] = useState<number>(() =>
    definition?.id === "binary-search"
      ? BINARY_SEARCH_CLASSIC_TARGET
      : definition?.id === "jump-search"
        ? JUMP_SEARCH_CLASSIC_TARGET
        : definition?.id === "interpolation-search"
          ? INTERPOLATION_SEARCH_CLASSIC_TARGET
          : definition?.id === "exponential-search"
            ? EXPONENTIAL_SEARCH_CLASSIC_TARGET
            : definition?.id === "fibonacci-search"
              ? FIBONACCI_SEARCH_CLASSIC_TARGET
              : definition?.id === "ternary-search"
                ? TERNARY_SEARCH_CLASSIC_TARGET
                : definition?.id === "hash-based-search"
                  ? HASH_SEARCH_CLASSIC_TARGET
                  : definition?.id === "array-traversal"
                    ? ARRAY_TRAVERSAL_INPUT_LIMITS.defaultTarget
                    : definition?.id === "linked-list-traversal"
                      ? LINKED_LIST_TRAVERSAL_LIMITS.defaultTarget
                      : LINEAR_SEARCH_CLASSIC_TARGET,
  )
  const draftTargetRef = useRef<number>(
    definition?.id === "binary-search"
      ? BINARY_SEARCH_CLASSIC_TARGET
      : definition?.id === "jump-search"
        ? JUMP_SEARCH_CLASSIC_TARGET
        : definition?.id === "interpolation-search"
          ? INTERPOLATION_SEARCH_CLASSIC_TARGET
          : definition?.id === "exponential-search"
            ? EXPONENTIAL_SEARCH_CLASSIC_TARGET
            : definition?.id === "fibonacci-search"
              ? FIBONACCI_SEARCH_CLASSIC_TARGET
              : definition?.id === "ternary-search"
                ? TERNARY_SEARCH_CLASSIC_TARGET
                : definition?.id === "hash-based-search"
                  ? HASH_SEARCH_CLASSIC_TARGET
                  : definition?.id === "array-traversal"
                    ? ARRAY_TRAVERSAL_INPUT_LIMITS.defaultTarget
                    : definition?.id === "linked-list-traversal"
                      ? LINKED_LIST_TRAVERSAL_LIMITS.defaultTarget
                      : LINEAR_SEARCH_CLASSIC_TARGET,
  )
  const [traversalDirection, setTraversalDirection] =
    useState<TraversalDirection>("forward")
  const traversalDirectionRef = useRef<TraversalDirection>("forward")
  const [traversalStride, setTraversalStride] = useState<number>(1)
  const traversalStrideRef = useRef<number>(1)
  const [insertionConfig, setInsertionConfig] = useState<{
    capacity: number
    insertionIndex: number
    insertionValue: number
    positionPreset: InsertionPositionPreset
  }>({
    capacity: ARRAY_INSERTION_CLASSIC_CAPACITY,
    insertionIndex: ARRAY_INSERTION_CLASSIC_INDEX,
    insertionValue: ARRAY_INSERTION_CLASSIC_VALUE,
    positionPreset: "middle",
  })
  const insertionConfigRef = useRef(insertionConfig)
  const [deletionConfig, setDeletionConfig] = useState<{
    capacity: number
    deletionMode: DeletionMode
    deletionIndex: number
    targetValue: number
    shrinkPolicy: ShrinkPolicy
    positionPreset: DeletionPositionPreset
  }>({
    capacity: ARRAY_DELETION_CLASSIC_CAPACITY,
    deletionMode: "index",
    deletionIndex: ARRAY_DELETION_CLASSIC_INDEX,
    targetValue: ARRAY_DELETION_INPUT_LIMITS.defaultTargetValue,
    shrinkPolicy: "disabled",
    positionPreset: "middle",
  })
  const deletionConfigRef = useRef(deletionConfig)
  const [reversalConfig, setReversalConfig] = useState<{
    capacity: number
    strategy: ReversalStrategy
    rangeKind: "full" | "partial"
    rangeStart: number
    rangeEnd: number
  }>({
    capacity: ARRAY_REVERSAL_CLASSIC_CAPACITY,
    strategy: "iterative",
    rangeKind: "full",
    rangeStart: 0,
    rangeEnd: 7,
  })
  const reversalConfigRef = useRef(reversalConfig)
  const [rotationConfig, setRotationConfig] = useState<{
    capacity: number
    distance: number
    direction: RotationDirection
    strategy: RotationStrategy
  }>({
    capacity: ARRAY_ROTATION_CLASSIC_CAPACITY,
    distance: ARRAY_ROTATION_CLASSIC_DISTANCE,
    direction: "left",
    strategy: "reversal",
  })
  const rotationConfigRef = useRef(rotationConfig)
  const [prefixConfig, setPrefixConfig] = useState<{
    mode: PrefixSumMode
    representation: PrefixRepresentation
    capacity: number
    queryLeft: number
    queryRight: number
    queries: RangeQuerySpec[]
    frequencyTarget: number
    targetK: number
    subarrayStrategy: PrefixSubarrayStrategy
    matrixText: string
    rectTop: number
    rectLeft: number
    rectBottom: number
    rectRight: number
  }>({
    mode: "range-query",
    representation: "exclusive",
    capacity: PREFIX_SUM_CLASSIC_CAPACITY,
    queryLeft: PREFIX_SUM_CLASSIC_QUERY.left,
    queryRight: PREFIX_SUM_CLASSIC_QUERY.right,
    queries: PREFIX_SUM_CLASSIC_QUERIES.map((q) => ({ ...q })),
    frequencyTarget: 2,
    targetK: 3,
    subarrayStrategy: "optimized-map",
    matrixText: PREFIX_SUM_CLASSIC_MATRIX.map((r) => r.join(" ")).join("; "),
    rectTop: PREFIX_SUM_CLASSIC_RECTANGLE.top,
    rectLeft: PREFIX_SUM_CLASSIC_RECTANGLE.left,
    rectBottom: PREFIX_SUM_CLASSIC_RECTANGLE.bottom,
    rectRight: PREFIX_SUM_CLASSIC_RECTANGLE.right,
  })
  const prefixConfigRef = useRef(prefixConfig)
  const [prefixHasSnapshot, setPrefixHasSnapshot] = useState(false)
  const prefixSnapshotRef = useRef<PrefixSnapshot | null>(null)
  const prefixMatrixSnapshotRef = useRef<MatrixPrefixSnapshot | null>(null)
  const [suffixConfig, setSuffixConfig] = useState<{
    mode: SuffixSumMode
    representation: SuffixRepresentation
    equilibriumStrategy: EquilibriumStrategy
    equilibriumTarget: EquilibriumTarget
    productStrategy: ProductStrategy
    capacity: number
    queryLeft: number
    queryRight: number
    queries: RangeQuerySpec[]
    frequencyTarget: number
    splitBoundary: number
  }>({
    mode: "construction",
    representation: "padded-inclusive",
    equilibriumStrategy: "optimized",
    equilibriumTarget: "all",
    productStrategy: "optimized",
    capacity: SUFFIX_SUM_CLASSIC_CAPACITY,
    queryLeft: SUFFIX_SUM_CLASSIC_QUERY.left,
    queryRight: SUFFIX_SUM_CLASSIC_QUERY.right,
    queries: SUFFIX_SUM_CLASSIC_QUERIES.map((q) => ({ ...q })),
    frequencyTarget: 2,
    splitBoundary: 3,
  })
  const suffixConfigRef = useRef(suffixConfig)
  const [suffixHasSnapshot, setSuffixHasSnapshot] = useState(false)
  const suffixSnapshotRef = useRef<SuffixSnapshot | null>(null)
  const [differenceConfig, setDifferenceConfig] = useState<{
    mode: DifferenceArrayMode
    representation: DifferenceRepresentation
    endpointConvention: EndpointConvention
    capacity: number
    updates: RangeUpdateSpec[]
    deferredReconstruction: boolean
    reconstructAtEnd: boolean
    matrixText: string
    rectangles: RectangleUpdateSpec[]
  }>({
    mode: "single-update",
    representation: "padded",
    endpointConvention: "inclusive",
    capacity: DIFFERENCE_CLASSIC_CAPACITY,
    updates: [{ ...DIFFERENCE_CLASSIC_SINGLE_UPDATE }],
    deferredReconstruction: true,
    reconstructAtEnd: true,
    matrixText: DIFFERENCE_CLASSIC_MATRIX.map((r) => r.join(" ")).join("; "),
    rectangles: [{ ...DIFFERENCE_CLASSIC_RECTANGLE }],
  })
  const differenceConfigRef = useRef(differenceConfig)
  const [differenceRedoStack, setDifferenceRedoStack] = useState<RangeUpdateSpec[]>([])
  const [twoPointersConfig, setTwoPointersConfig] = useState<{
    mode: TwoPointerMode
    target: number
    removeTargetValue: number
    arrayBText: string
    textInput: string
    palindromeNormalize: boolean
    sortAndSearch: boolean
    findAllMatches: boolean
    uniqueTriplets: boolean
    reversalStrategy: "iterative" | "recursive"
    mergeDirection: "forward" | "backward"
    intersectionMode: "unique" | "multiset"
    nextIndicesText: string
    cycleStartIndex: number
  }>({
    mode: "pair-sum",
    target: TWO_POINTERS_CLASSIC_TARGET,
    removeTargetValue: 3,
    arrayBText: "2, 4, 6, 8",
    textInput: "A man, a plan, a canal: Panama",
    palindromeNormalize: true,
    sortAndSearch: false,
    findAllMatches: false,
    uniqueTriplets: true,
    reversalStrategy: "iterative",
    mergeDirection: "forward",
    intersectionMode: "unique",
    nextIndicesText: "1, 2, 3, 4, 5, 2",
    cycleStartIndex: 0,
  })
  const twoPointersConfigRef = useRef(twoPointersConfig)
  const [slidingWindowConfig, setSlidingWindowConfig] = useState<{
    mode: SlidingWindowMode
    variant: SlidingWindowVariant
    windowSize: number
    targetSum: number
    distinctLimit: number
    budgetK: number
    textInput: string
    patternInput: string
    normalizeCase: boolean
    nullDisplayAsZero: boolean
  }>({
    mode: "maximum-fixed-sum",
    variant: "canonical",
    windowSize: SLIDING_WINDOW_CLASSIC_K,
    targetSum: 7,
    distinctLimit: 2,
    budgetK: 2,
    textInput: "abcabcbb",
    patternInput: "abc",
    normalizeCase: false,
    nullDisplayAsZero: false,
  })
  const slidingWindowConfigRef = useRef(slidingWindowConfig)
  const [kadaneConfig, setKadaneConfig] = useState<{
    mode: KadaneMode
    variant: KadaneVariant
    subarrayPolicy: SubarrayPolicy
  }>({
    mode: "maximum-subarray",
    variant: "space-optimized",
    subarrayPolicy: "nonempty",
  })
  const kadaneConfigRef = useRef(kadaneConfig)
  const [dnfConfig, setDnfConfig] = useState<{
    mode: DNFMode
    variant: DNFVariant
    pivot: number
  }>({
    mode: "sort-three-values",
    variant: "canonical",
    pivot: 1,
  })
  const dnfConfigRef = useRef(dnfConfig)
  const [linkedListConfig, setLinkedListConfig] = useState<{
    kind: LinkedListKind
    direction: LinkedListTraversalDirection
    visitLimit: number
  }>({
    kind: "singly",
    direction: "forward",
    visitLimit: LINKED_LIST_TRAVERSAL_LIMITS.defaultVisitLimit,
  })
  const linkedListConfigRef = useRef(linkedListConfig)
  const [llMutationConfig, setLlMutationConfig] = useState<{
    kind: LinkedListKind
    insertValue: number
    insertIndex: number
    deleteIndex: number
    selectedNodeId: string | null
    sublistStart: number
    sublistEnd: number
  }>({
    kind: "singly",
    insertValue: LINKED_LIST_INSERTION_LIMITS.defaultInsertValue,
    insertIndex: LINKED_LIST_INSERTION_LIMITS.defaultInsertIndex,
    deleteIndex: LINKED_LIST_DELETION_LIMITS.defaultDeleteIndex,
    selectedNodeId: "N1",
    sublistStart: LINKED_LIST_REVERSAL_LIMITS.defaultSublistStart,
    sublistEnd: 4,
  })
  const llMutationConfigRef = useRef(llMutationConfig)
  const [llPointerConfig, setLlPointerConfig] = useState<{
    kind: LinkedListKind
    policy: FindMiddleNodePolicy
    analysisMode: CycleDetectionAnalysisMode
    cycleEnabled: boolean
    cycleEntryIndex: number | null
  }>({
    kind: "singly",
    policy: "second",
    analysisMode: "complete",
    cycleEnabled: true,
    cycleEntryIndex: CYCLE_DETECTION_LIMITS.defaultCycleEntryIndex,
  })
  const llPointerConfigRef = useRef(llPointerConfig)
  const [llMultiConfig, setLlMultiConfig] = useState<{
    kind: LinkedListKind
    valuesA: number[]
    valuesB: number[]
    sharedSuffix: number[]
    requestedN: number
  }>({
    kind: "singly",
    valuesA: [...MERGE_SORTED_CLASSIC_A],
    valuesB: [...MERGE_SORTED_CLASSIC_B],
    sharedSuffix: [...INTERSECTION_CLASSIC_SHARED],
    requestedN: REMOVE_NTH_LIMITS.defaultN,
  })
  const llMultiConfigRef = useRef(llMultiConfig)
  const [circularConfirm, setCircularConfirm] = useState(false)
  const circularConfirmRef = useRef(false)
  const [committedInputVersion, setCommittedInputVersion] = useState(1)
  const committedInputVersionRef = useRef(1)
  const [traceInputVersion, setTraceInputVersion] = useState(1)
  const [appliedTraceVersion, setAppliedTraceVersion] = useState<number | null>(null)
  const [jumpCustomSize, setJumpCustomSize] = useState<number>(4)
  const jumpCustomSizeRef = useRef<number>(4)
  const [binaryImplementation, setBinaryImplementation] =
    useState<BinarySearchImplementation>("iterative")
  const binaryImplementationRef =
    useRef<BinarySearchImplementation>("iterative")
  const [shellCustomGaps, setShellCustomGaps] = useState<number[] | undefined>(
    undefined,
  )
  const shellCustomGapsRef = useRef<number[] | undefined>(undefined)
  const combShrinkFactorRef = useRef<number | undefined>(undefined)
  const [seed, setSeed] = useState(initialSeed)
  const [mobileTab, setMobileTab] = useState<MobileWorkspaceTab>("visual")
  const [mobileInputSheetOpen, setMobileInputSheetOpen] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [generatingCount, setGeneratingCount] = useState<number | null>(null)
  const [viewport, setViewport] = useState<ViewportState>({
    zoom: 1,
    panX: 0,
    panY: 0,
    fullscreen: false,
  })

  const [controller] = useState(
    () =>
      new PlaybackController<ArrayFixtureInput, UniversalVisualizationState>({
        initialSpeed: 1,
      }),
  )

  const [workerClient] = useState(() => new ExecutionWorkerClient({ registry }))

  const [snapshot, setSnapshot] = useState<
    PlaybackSnapshot<ArrayFixtureInput, UniversalVisualizationState>
  >(() => controller.getSnapshot())

  useEffect(() => {
    const unsub = controller.subscribe((next) => setSnapshot(next))
    return () => {
      unsub()
    }
  }, [controller])

  useEffect(() => {
    controller.setSpeed(speed)
  }, [controller, speed])

  useEffect(() => {
    controller.setPauseAtCheckpoints(pauseAtCheckpoints)
  }, [controller, pauseAtCheckpoints])

  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden && controller.getSnapshot().status === "playing") {
        controller.pause()
      }
    }
    document.addEventListener("visibilitychange", handleVisibility)
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility)
    }
  }, [controller])

  useEffect(() => {
    return () => {
      controller.destroy()
      workerClient.destroy()
    }
  }, [controller, workerClient])

  const runTrace = useCallback(
    async (
      valuesToRun: number[],
      runSeed: number,
      variantOverride?: string,
      customGapsOverride?: number[],
      shrinkFactorOverride?: number,
      targetOverride?: number,
      implementationOverride?: BinarySearchImplementation,
      jumpSizeOverride?: number,
      directionOverride?: TraversalDirection,
      strideOverride?: number,
      insertionConfigOverride?: {
        capacity: number
        insertionIndex: number
        insertionValue: number
        positionPreset: InsertionPositionPreset
      },
      deletionConfigOverride?: {
        capacity: number
        deletionMode: DeletionMode
        deletionIndex: number
        targetValue: number
        shrinkPolicy: ShrinkPolicy
        positionPreset: DeletionPositionPreset
      },
      reversalConfigOverride?: {
        capacity: number
        strategy: ReversalStrategy
        rangeKind: "full" | "partial"
        rangeStart: number
        rangeEnd: number
      },
      rotationConfigOverride?: {
        capacity: number
        distance: number
        direction: RotationDirection
        strategy: RotationStrategy
      },
      prefixConfigOverride?: {
        mode: PrefixSumMode
        representation: PrefixRepresentation
        capacity: number
        queryLeft: number
        queryRight: number
        queries: RangeQuerySpec[]
        frequencyTarget: number
        targetK: number
        subarrayStrategy: PrefixSubarrayStrategy
        matrixText: string
        rectTop: number
        rectLeft: number
        rectBottom: number
        rectRight: number
        useCachedSnapshot?: boolean
      },
      suffixConfigOverride?: {
        mode: SuffixSumMode
        representation: SuffixRepresentation
        equilibriumStrategy: EquilibriumStrategy
        equilibriumTarget: EquilibriumTarget
        productStrategy: ProductStrategy
        capacity: number
        queryLeft: number
        queryRight: number
        queries: RangeQuerySpec[]
        frequencyTarget: number
        splitBoundary: number
        useCachedSnapshot?: boolean
      },
      differenceConfigOverride?: {
        mode: DifferenceArrayMode
        representation: DifferenceRepresentation
        endpointConvention: EndpointConvention
        capacity: number
        updates: RangeUpdateSpec[]
        deferredReconstruction: boolean
        reconstructAtEnd: boolean
        matrixText: string
        rectangles: RectangleUpdateSpec[]
      },
      twoPointersConfigOverride?: {
        mode: TwoPointerMode
        target: number
        removeTargetValue: number
        arrayBText: string
        textInput: string
        palindromeNormalize: boolean
        sortAndSearch: boolean
        findAllMatches: boolean
        uniqueTriplets: boolean
        reversalStrategy: "iterative" | "recursive"
        mergeDirection: "forward" | "backward"
        intersectionMode: "unique" | "multiset"
        nextIndicesText: string
        cycleStartIndex: number
      },
      slidingWindowConfigOverride?: {
        mode: SlidingWindowMode
        variant: SlidingWindowVariant
        windowSize: number
        targetSum: number
        distinctLimit: number
        budgetK: number
        textInput: string
        patternInput: string
        normalizeCase: boolean
        nullDisplayAsZero: boolean
      },
      kadaneConfigOverride?: {
        mode: KadaneMode
        variant: KadaneVariant
        subarrayPolicy: SubarrayPolicy
      },
      dnfConfigOverride?: {
        mode: DNFMode
        variant: DNFVariant
        pivot: number
      },
      linkedListConfigOverride?: {
        kind: LinkedListKind
        direction: LinkedListTraversalDirection
        visitLimit: number
      },
      llMutationConfigOverride?: typeof llMutationConfig,
      llPointerConfigOverride?: typeof llPointerConfig,
      llMultiConfigOverride?: typeof llMultiConfig,
    ) => {
      if (!definition) return
      const effectiveVariant = variantOverride ?? definition.defaultVariant
      setErrorMessage(null)
      setGeneratingCount(0)
      controller.clearTrace("validating")

      let shellGapsPayload: number[] | undefined
      if (definition.id === "shell-sort" && effectiveVariant === "custom") {
        const candidateGaps = customGapsOverride ?? shellCustomGapsRef.current
        if (
          candidateGaps &&
          validateGapSequence(candidateGaps, valuesToRun.length).ok
        ) {
          shellGapsPayload = candidateGaps
          shellCustomGapsRef.current = candidateGaps
        } else {
          shellGapsPayload = generateGapSequence(valuesToRun.length, "shell")
          shellCustomGapsRef.current = shellGapsPayload
          setShellCustomGaps(shellGapsPayload)
        }
      } else if (customGapsOverride !== undefined) {
        shellCustomGapsRef.current = customGapsOverride
      }

      let combShrinkPayload: number | undefined
      if (definition.id === "comb-sort") {
        if (shrinkFactorOverride !== undefined) {
          combShrinkFactorRef.current = shrinkFactorOverride
          combShrinkPayload = shrinkFactorOverride
        } else if (combShrinkFactorRef.current !== undefined) {
          combShrinkPayload = combShrinkFactorRef.current
        } else {
          combShrinkPayload = parseShrinkFactorVariant(effectiveVariant)
        }
      }

      let linearSearchTargetPayload: number | undefined
      if (definition.id === "linear-search") {
        linearSearchTargetPayload =
          targetOverride ??
          draftTargetRef.current ??
          LINEAR_SEARCH_CLASSIC_TARGET
        draftTargetRef.current = linearSearchTargetPayload
      }

      let binarySearchTargetPayload: number | undefined
      const binaryImplPayload: BinarySearchImplementation =
        implementationOverride ?? binaryImplementationRef.current
      if (definition.id === "binary-search") {
        binarySearchTargetPayload =
          targetOverride ??
          draftTargetRef.current ??
          BINARY_SEARCH_CLASSIC_TARGET
        draftTargetRef.current = binarySearchTargetPayload
        binaryImplementationRef.current = binaryImplPayload
        const bsMode = normalizeBinarySearchMode(effectiveVariant)
        if (!isSupportedBinarySearchCombination(bsMode, binaryImplPayload)) {
          setGeneratingCount(null)
          controller.clearTrace("idle")
          return
        }
      }

      let jumpSearchTargetPayload: number | undefined
      const jumpStrategyPayload = normalizeJumpStrategy(effectiveVariant)
      let jumpStepPayload: number | undefined
      if (definition.id === "jump-search") {
        jumpSearchTargetPayload =
          targetOverride ?? draftTargetRef.current ?? JUMP_SEARCH_CLASSIC_TARGET
        draftTargetRef.current = jumpSearchTargetPayload
        if (jumpStrategyPayload === "custom") {
          const requestedStep = jumpSizeOverride ?? jumpCustomSizeRef.current
          const maxAllowed = Math.max(1, valuesToRun.length)
          const safeStep =
            Number.isInteger(requestedStep) &&
            requestedStep >= 1 &&
            requestedStep <= maxAllowed
              ? requestedStep
              : Math.max(1, Math.floor(Math.sqrt(maxAllowed)))
          jumpCustomSizeRef.current = safeStep
          setJumpCustomSize(safeStep)
          jumpStepPayload = safeStep
        }
      }

      let interpolationTargetPayload: number | undefined
      if (definition.id === "interpolation-search") {
        interpolationTargetPayload =
          targetOverride ??
          draftTargetRef.current ??
          INTERPOLATION_SEARCH_CLASSIC_TARGET
        draftTargetRef.current = interpolationTargetPayload
      }

      let exponentialTargetPayload: number | undefined
      if (definition.id === "exponential-search") {
        exponentialTargetPayload =
          targetOverride ??
          draftTargetRef.current ??
          EXPONENTIAL_SEARCH_CLASSIC_TARGET
        draftTargetRef.current = exponentialTargetPayload
      }

      let fibonacciTargetPayload: number | undefined
      if (definition.id === "fibonacci-search") {
        fibonacciTargetPayload =
          targetOverride ??
          draftTargetRef.current ??
          FIBONACCI_SEARCH_CLASSIC_TARGET
        draftTargetRef.current = fibonacciTargetPayload
      }

      let ternaryTargetPayload: number | undefined
      if (definition.id === "ternary-search") {
        ternaryTargetPayload =
          targetOverride ??
          draftTargetRef.current ??
          TERNARY_SEARCH_CLASSIC_TARGET
        draftTargetRef.current = ternaryTargetPayload
      }

      let hashTargetPayload: number | undefined
      if (definition.id === "hash-based-search") {
        hashTargetPayload =
          targetOverride ??
          draftTargetRef.current ??
          HASH_SEARCH_CLASSIC_TARGET
        draftTargetRef.current = hashTargetPayload
      }

      let traversalDirectionPayload: TraversalDirection = "forward"
      let traversalStridePayload = 1
      let traversalOpPayload: TraversalOperation = "sum"
      let traversalTargetPayload: number | undefined
      if (definition.id === "array-traversal") {
        traversalDirectionPayload = normalizeTraversalDirection(
          directionOverride ?? traversalDirectionRef.current,
        )
        traversalDirectionRef.current = traversalDirectionPayload
        const reqStride = strideOverride ?? traversalStrideRef.current
        traversalStridePayload =
          Number.isInteger(reqStride) &&
          reqStride >= ARRAY_TRAVERSAL_INPUT_LIMITS.minStride &&
          reqStride <= ARRAY_TRAVERSAL_INPUT_LIMITS.maxStride
            ? reqStride
            : 1
        traversalStrideRef.current = traversalStridePayload
        traversalOpPayload = normalizeTraversalOperation(effectiveVariant)
        traversalTargetPayload =
          targetOverride ??
          draftTargetRef.current ??
          ARRAY_TRAVERSAL_INPUT_LIMITS.defaultTarget
        draftTargetRef.current = traversalTargetPayload
      }

      const insertionPayloadConfig = insertionConfigOverride ?? insertionConfigRef.current
      if (definition.id === "array-insertion") {
        insertionConfigRef.current = insertionPayloadConfig
      }

      const deletionPayloadConfig = deletionConfigOverride ?? deletionConfigRef.current
      if (definition.id === "array-deletion") {
        deletionConfigRef.current = deletionPayloadConfig
      }

      const reversalPayloadConfig = reversalConfigOverride ?? reversalConfigRef.current
      if (definition.id === "array-reversal") {
        reversalConfigRef.current = reversalPayloadConfig
      }

      const rotationPayloadConfig = rotationConfigOverride ?? rotationConfigRef.current
      if (definition.id === "array-rotation") {
        rotationConfigRef.current = rotationPayloadConfig
      }

      const prefixPayloadConfig: typeof prefixConfig & {
        useCachedSnapshot?: boolean
      } = prefixConfigOverride ?? prefixConfigRef.current
      const parsedPrefixMatrix = parsePrefixMatrixText(
        prefixPayloadConfig.matrixText,
      )
      const effectivePrefixMode = normalizePrefixMode(
        definition.id === "prefix-sum"
          ? effectiveVariant && effectiveVariant !== "default"
            ? effectiveVariant
            : prefixPayloadConfig.mode
          : prefixPayloadConfig.mode,
      )
      const desiredPrefixVersion =
        definition.id === "prefix-sum"
          ? computePrefixInputVersion({
              mode: effectivePrefixMode,
              representation: prefixPayloadConfig.representation,
              values: valuesToRun,
              frequencyTarget: prefixPayloadConfig.frequencyTarget,
              matrix: parsedPrefixMatrix.ok
                ? parsedPrefixMatrix.matrix
                : PREFIX_SUM_CLASSIC_MATRIX.map((r) => [...r]),
            })
          : ""
      const reusablePrefixSnapshot =
        definition.id === "prefix-sum" &&
        prefixPayloadConfig.useCachedSnapshot &&
        prefixSnapshotRef.current &&
        prefixSnapshotRef.current.inputVersion === desiredPrefixVersion
          ? prefixSnapshotRef.current
          : undefined
      const reusablePrefixMatrixSnapshot =
        definition.id === "prefix-sum" &&
        prefixPayloadConfig.useCachedSnapshot &&
        prefixMatrixSnapshotRef.current &&
        prefixMatrixSnapshotRef.current.inputVersion === desiredPrefixVersion
          ? prefixMatrixSnapshotRef.current
          : undefined
      if (definition.id === "prefix-sum") {
        prefixConfigRef.current = {
          mode: effectivePrefixMode,
          representation: prefixPayloadConfig.representation,
          capacity: prefixPayloadConfig.capacity,
          queryLeft: prefixPayloadConfig.queryLeft,
          queryRight: prefixPayloadConfig.queryRight,
          queries: prefixPayloadConfig.queries,
          frequencyTarget: prefixPayloadConfig.frequencyTarget,
          targetK: prefixPayloadConfig.targetK,
          subarrayStrategy: prefixPayloadConfig.subarrayStrategy,
          matrixText: prefixPayloadConfig.matrixText,
          rectTop: prefixPayloadConfig.rectTop,
          rectLeft: prefixPayloadConfig.rectLeft,
          rectBottom: prefixPayloadConfig.rectBottom,
          rectRight: prefixPayloadConfig.rectRight,
        }
      }

      const suffixPayloadConfig: typeof suffixConfig & {
        useCachedSnapshot?: boolean
      } = suffixConfigOverride ?? suffixConfigRef.current
      const effectiveSuffixMode = normalizeSuffixMode(
        definition.id === "suffix-sum"
          ? effectiveVariant && effectiveVariant !== "default"
            ? effectiveVariant
            : suffixPayloadConfig.mode
          : suffixPayloadConfig.mode,
      )
      const desiredSuffixVersion =
        definition.id === "suffix-sum"
          ? computeSuffixInputVersion({
              mode: effectiveSuffixMode,
              representation: suffixPayloadConfig.representation,
              values: valuesToRun,
              frequencyTarget: suffixPayloadConfig.frequencyTarget,
              equilibriumStrategy: suffixPayloadConfig.equilibriumStrategy,
              productStrategy: suffixPayloadConfig.productStrategy,
            })
          : ""
      const reusableSuffixSnapshot =
        definition.id === "suffix-sum" &&
        suffixPayloadConfig.useCachedSnapshot &&
        suffixSnapshotRef.current &&
        suffixSnapshotRef.current.inputVersion === desiredSuffixVersion
          ? suffixSnapshotRef.current
          : undefined
      if (definition.id === "suffix-sum") {
        suffixConfigRef.current = {
          mode: effectiveSuffixMode,
          representation: suffixPayloadConfig.representation,
          equilibriumStrategy: suffixPayloadConfig.equilibriumStrategy,
          equilibriumTarget: suffixPayloadConfig.equilibriumTarget,
          productStrategy: suffixPayloadConfig.productStrategy,
          capacity: suffixPayloadConfig.capacity,
          queryLeft: suffixPayloadConfig.queryLeft,
          queryRight: suffixPayloadConfig.queryRight,
          queries: suffixPayloadConfig.queries,
          frequencyTarget: suffixPayloadConfig.frequencyTarget,
          splitBoundary: suffixPayloadConfig.splitBoundary,
        }
      }

      const diffPayloadConfig =
        differenceConfigOverride ?? differenceConfigRef.current
      const effectiveDiffMode = normalizeDifferenceMode(
        definition.id === "difference-array"
          ? effectiveVariant && effectiveVariant !== "default"
            ? effectiveVariant
            : diffPayloadConfig.mode
          : diffPayloadConfig.mode,
      )
      const parsedDiffMatrix = parsePrefixMatrixText(diffPayloadConfig.matrixText)
      if (definition.id === "difference-array") {
        differenceConfigRef.current = {
          mode: effectiveDiffMode,
          representation: diffPayloadConfig.representation,
          endpointConvention: diffPayloadConfig.endpointConvention,
          capacity: diffPayloadConfig.capacity,
          updates: diffPayloadConfig.updates.map((u) => ({ ...u })),
          deferredReconstruction: diffPayloadConfig.deferredReconstruction,
          reconstructAtEnd: diffPayloadConfig.reconstructAtEnd,
          matrixText: diffPayloadConfig.matrixText,
          rectangles: diffPayloadConfig.rectangles.map((r) => ({ ...r })),
        }
      }

      const tpPayloadConfig =
        twoPointersConfigOverride ?? twoPointersConfigRef.current
      const effectiveTpMode = normalizeTwoPointerMode(
        definition.id === "two-pointers"
          ? effectiveVariant && effectiveVariant !== "default"
            ? effectiveVariant
            : tpPayloadConfig.mode
          : tpPayloadConfig.mode,
      )
      const parsedTpArrayB = parseNumericArrayText(tpPayloadConfig.arrayBText, {
        minLength: TWO_POINTERS_INPUT_LIMITS.minArrayLength,
        maxLength: TWO_POINTERS_INPUT_LIMITS.maxArrayLength,
        minValue: TWO_POINTERS_INPUT_LIMITS.minValue,
        maxValue: TWO_POINTERS_INPUT_LIMITS.maxValue,
        integerOnly: true,
      })
      const parsedTpNextIndices = parseNumericArrayText(
        tpPayloadConfig.nextIndicesText,
        {
          minLength: 0,
          maxLength: TWO_POINTERS_INPUT_LIMITS.maxCycleNodes,
          minValue: -1,
          maxValue: TWO_POINTERS_INPUT_LIMITS.maxCycleNodes - 1,
          integerOnly: true,
        },
      )
      if (definition.id === "two-pointers") {
        twoPointersConfigRef.current = {
          ...tpPayloadConfig,
          mode: effectiveTpMode,
        }
      }

      const swPayloadConfig =
        slidingWindowConfigOverride ?? slidingWindowConfigRef.current
      const effectiveSwMode = normalizeSlidingWindowMode(
        definition.id === "sliding-window"
          ? effectiveVariant && effectiveVariant !== "default"
            ? effectiveVariant
            : swPayloadConfig.mode
          : swPayloadConfig.mode,
      )
      if (definition.id === "sliding-window") {
        slidingWindowConfigRef.current = {
          ...swPayloadConfig,
          mode: effectiveSwMode,
        }
      }

      const kdPayloadConfig =
        kadaneConfigOverride ?? kadaneConfigRef.current
      const effectiveKdMode: KadaneMode =
        definition.id === "kadane"
          ? effectiveVariant === "minimum-subarray" ||
            effectiveVariant === "maximum-circular-subarray" ||
            effectiveVariant === "maximum-subarray"
            ? effectiveVariant
            : kdPayloadConfig.mode
          : kdPayloadConfig.mode
      if (definition.id === "kadane") {
        kadaneConfigRef.current = {
          ...kdPayloadConfig,
          mode: effectiveKdMode,
          variant:
            effectiveKdMode === "maximum-circular-subarray"
              ? "space-optimized"
              : effectiveKdMode === "minimum-subarray" &&
                  kdPayloadConfig.variant !== "dp-table"
                ? "space-optimized"
                : kdPayloadConfig.variant,
          subarrayPolicy:
            effectiveKdMode === "maximum-circular-subarray"
              ? "nonempty"
              : kdPayloadConfig.subarrayPolicy,
        }
      }

      const dnfPayloadConfig =
        dnfConfigOverride ?? dnfConfigRef.current
      if (definition.id === "dutch-national-flag") {
        const effDnfVariant = (
          effectiveVariant === "canonical" ||
          effectiveVariant === "counting-overwrite" ||
          effectiveVariant === "stable-buckets"
            ? effectiveVariant
            : dnfPayloadConfig.variant
        ) as DNFVariant
        const effDnfMode: DNFMode =
          effDnfVariant === "counting-overwrite"
            ? "sort-three-values"
            : dnfPayloadConfig.mode
        dnfConfigRef.current = {
          mode: effDnfMode,
          variant:
            effDnfMode === "partition-around-pivot" &&
            effDnfVariant === "counting-overwrite"
              ? "canonical"
              : effDnfVariant,
          pivot: effDnfMode === "sort-three-values" ? 1 : dnfPayloadConfig.pivot,
        }
      }

      const llPayloadConfig =
        linkedListConfigOverride ?? linkedListConfigRef.current
      let llTargetPayload: number | undefined
      if (definition.id === "linked-list-traversal") {
        const safeKind = normalizeLinkedListKind(llPayloadConfig.kind)
        const safeDir = normalizeLinkedListDirection(
          llPayloadConfig.direction,
          safeKind,
        )
        const safeLimit = Math.max(
          LINKED_LIST_TRAVERSAL_LIMITS.minVisitLimit,
          Math.min(
            LINKED_LIST_TRAVERSAL_LIMITS.maxVisitLimit,
            Math.trunc(llPayloadConfig.visitLimit),
          ),
        )
        linkedListConfigRef.current = {
          kind: safeKind,
          direction: safeDir,
          visitLimit: safeLimit,
        }
        llTargetPayload =
          targetOverride ??
          draftTargetRef.current ??
          LINKED_LIST_TRAVERSAL_LIMITS.defaultTarget
        draftTargetRef.current = llTargetPayload
      }

      if (
        definition.id === "linked-list-insertion" ||
        definition.id === "linked-list-deletion" ||
        definition.id === "linked-list-reversal"
      ) {
        const mutCfg = llMutationConfigOverride ?? llMutationConfigRef.current
        const safeKind = normalizeLinkedListKind(mutCfg.kind)
        llMutationConfigRef.current = { ...mutCfg, kind: safeKind }
        llTargetPayload =
          targetOverride ??
          draftTargetRef.current ??
          LINKED_LIST_TRAVERSAL_LIMITS.defaultTarget
        draftTargetRef.current = llTargetPayload
        setTraceInputVersion(committedInputVersionRef.current)
        setAppliedTraceVersion(null)
      }

      if (
        definition.id === "find-middle-node" ||
        definition.id === "cycle-detection" ||
        definition.id === "cycle-removal"
      ) {
        const ptrCfg = llPointerConfigOverride ?? llPointerConfigRef.current
        const safeKind = normalizeLinkedListKind(ptrCfg.kind)
        llPointerConfigRef.current = { ...ptrCfg, kind: safeKind }
        if (definition.id === "cycle-removal") {
          setTraceInputVersion(committedInputVersionRef.current)
          setAppliedTraceVersion(null)
        }
      }

      if (
        definition.id === "merge-sorted-linked-lists" ||
        definition.id === "remove-nth-node-from-end" ||
        definition.id === "intersection-of-linked-lists"
      ) {
        const multiCfg = llMultiConfigOverride ?? llMultiConfigRef.current
        llMultiConfigRef.current = multiCfg
        setTraceInputVersion(committedInputVersionRef.current)
        setAppliedTraceVersion(null)
      }

      const result = await workerClient.execute({
        algorithmId: definition.id,
        allowFixtures,
        variant:
          definition.id === "linked-list-reversal"
            ? isReversalModeCompatibleWithKind(
                normalizeLinkedListReversalMode(
                  effectiveVariant,
                  llMutationConfigRef.current.kind,
                ),
                llMutationConfigRef.current.kind,
              )
              ? normalizeLinkedListReversalMode(
                  effectiveVariant,
                  llMutationConfigRef.current.kind,
                )
              : defaultReversalModeForKind(llMutationConfigRef.current.kind)
            : effectiveVariant,
        input:
          definition.id === "linked-list-insertion"
            ? {
                values: valuesToRun,
                kind: llMutationConfigRef.current.kind,
                mode: normalizeLinkedListInsertionMode(effectiveVariant),
                insertValue: llMutationConfigRef.current.insertValue,
                insertIndex: Math.max(
                  0,
                  Math.min(valuesToRun.length, llMutationConfigRef.current.insertIndex),
                ),
                selectedNodeId: llMutationConfigRef.current.selectedNodeId,
                target: llTargetPayload,
                seed: runSeed,
              }
            : definition.id === "linked-list-deletion"
              ? {
                  values: valuesToRun,
                  kind: llMutationConfigRef.current.kind,
                  mode: normalizeLinkedListDeletionMode(effectiveVariant),
                  deleteIndex: Math.max(
                    0,
                    Math.min(
                      Math.max(0, valuesToRun.length - 1),
                      llMutationConfigRef.current.deleteIndex,
                    ),
                  ),
                  selectedNodeId: llMutationConfigRef.current.selectedNodeId,
                  target: llTargetPayload,
                  seed: runSeed,
                }
              : definition.id === "linked-list-reversal"
                ? {
                    values: valuesToRun,
                    kind: llMutationConfigRef.current.kind,
                    mode: isReversalModeCompatibleWithKind(
                      normalizeLinkedListReversalMode(
                        effectiveVariant,
                        llMutationConfigRef.current.kind,
                      ),
                      llMutationConfigRef.current.kind,
                    )
                      ? normalizeLinkedListReversalMode(
                          effectiveVariant,
                          llMutationConfigRef.current.kind,
                        )
                      : defaultReversalModeForKind(llMutationConfigRef.current.kind),
                    sublistStart: Math.max(
                      0,
                      Math.min(valuesToRun.length, llMutationConfigRef.current.sublistStart),
                    ),
                    sublistEnd: Math.max(
                      0,
                      Math.min(valuesToRun.length, llMutationConfigRef.current.sublistEnd),
                    ),
                    seed: runSeed,
                  }
                : definition.id === "find-middle-node"
                  ? {
                      values: valuesToRun,
                      kind: llPointerConfigRef.current.kind,
                      strategy: normalizeFindMiddleStrategy(effectiveVariant),
                      policy: normalizeFindMiddlePolicy(llPointerConfigRef.current.policy),
                      cycleEnabled: llPointerConfigRef.current.cycleEnabled,
                      seed: runSeed,
                    }
                  : definition.id === "cycle-detection"
                    ? {
                        values: valuesToRun,
                        kind: llPointerConfigRef.current.kind,
                        strategy: normalizeCycleDetectionStrategy(effectiveVariant),
                        analysisMode: normalizeCycleDetectionAnalysisMode(
                          llPointerConfigRef.current.analysisMode,
                        ),
                        cycleEnabled: llPointerConfigRef.current.cycleEnabled,
                        cycleEntryIndex: llPointerConfigRef.current.cycleEnabled
                          ? llPointerConfigRef.current.cycleEntryIndex
                          : null,
                        seed: runSeed,
                      }
                    : definition.id === "cycle-removal"
                      ? {
                          values: valuesToRun,
                          kind: llPointerConfigRef.current.kind,
                          cycleEnabled: llPointerConfigRef.current.cycleEnabled,
                          cycleEntryIndex: llPointerConfigRef.current.cycleEnabled
                            ? llPointerConfigRef.current.cycleEntryIndex
                            : null,
                          confirmLinearizeCircular: circularConfirmRef.current,
                          seed: runSeed,
                        }
                      : definition.id === "merge-sorted-linked-lists"
                        ? {
                            valuesA: llMultiConfigRef.current.valuesA,
                            valuesB: llMultiConfigRef.current.valuesB,
                            kind: llMultiConfigRef.current.kind,
                            strategy: normalizeMergeStrategy(effectiveVariant),
                            seed: runSeed,
                          }
                        : definition.id === "remove-nth-node-from-end"
                          ? {
                              values: valuesToRun,
                              kind: llMultiConfigRef.current.kind,
                              requestedN: llMultiConfigRef.current.requestedN,
                              strategy: normalizeRemoveNthStrategy(effectiveVariant),
                              seed: runSeed,
                            }
                          : definition.id === "intersection-of-linked-lists"
                            ? {
                                prefixA: llMultiConfigRef.current.valuesA,
                                prefixB: llMultiConfigRef.current.valuesB,
                                sharedSuffix: llMultiConfigRef.current.sharedSuffix,
                                kind: llMultiConfigRef.current.kind,
                                strategy: normalizeIntersectionStrategy(effectiveVariant),
                                seed: runSeed,
                              }
                            : definition.id === "linked-list-traversal"
            ? {
                values: valuesToRun,
                kind: linkedListConfigRef.current.kind,
                direction: linkedListConfigRef.current.direction,
                operation: normalizeLinkedListOperation(effectiveVariant),
                visitLimit: linkedListConfigRef.current.visitLimit,
                target: llTargetPayload,
                seed: runSeed,
              }
            : definition.id === "dutch-national-flag"
            ? {
                mode: dnfConfigRef.current.mode,
                variant: dnfConfigRef.current.variant,
                values: valuesToRun,
                pivot: dnfConfigRef.current.pivot,
              }
            : definition.id === "kadane"
            ? {
                mode: kadaneConfigRef.current.mode,
                variant: kadaneConfigRef.current.variant,
                subarrayPolicy: kadaneConfigRef.current.subarrayPolicy,
                values: valuesToRun,
              }
            : definition.id === "sliding-window"
            ? {
                mode: effectiveSwMode,
                variant: swPayloadConfig.variant,
                values: valuesToRun,
                windowSize: swPayloadConfig.windowSize,
                targetSum: swPayloadConfig.targetSum,
                distinctLimit: swPayloadConfig.distinctLimit,
                budgetK: swPayloadConfig.budgetK,
                textInput: swPayloadConfig.textInput,
                patternInput: swPayloadConfig.patternInput,
                normalizeCase: swPayloadConfig.normalizeCase,
                nullDisplayAsZero: swPayloadConfig.nullDisplayAsZero,
              }
            : definition.id === "two-pointers"
            ? {
                mode: effectiveTpMode,
                values: valuesToRun,
                arrayB: parsedTpArrayB.ok ? parsedTpArrayB.values : [2, 4, 6, 8],
                target: tpPayloadConfig.target,
                removeTargetValue: tpPayloadConfig.removeTargetValue,
                textInput: tpPayloadConfig.textInput,
                palindromeNormalize: tpPayloadConfig.palindromeNormalize,
                sortAndSearch: tpPayloadConfig.sortAndSearch,
                findAllMatches: tpPayloadConfig.findAllMatches,
                uniqueTriplets: tpPayloadConfig.uniqueTriplets,
                allowSelfPair: false,
                reversalStrategy: tpPayloadConfig.reversalStrategy,
                mergeDirection: tpPayloadConfig.mergeDirection,
                intersectionMode: tpPayloadConfig.intersectionMode,
                nextIndices: parsedTpNextIndices.ok
                  ? parsedTpNextIndices.values
                  : [1, 2, 3, 4, 5, 2],
                cycleStartIndex: tpPayloadConfig.cycleStartIndex,
              }
            : definition.id === "difference-array"
            ? {
                values: valuesToRun,
                capacity: Math.max(valuesToRun.length, diffPayloadConfig.capacity),
                mode: effectiveDiffMode,
                representation: normalizeDifferenceRepresentation(
                  diffPayloadConfig.representation,
                ),
                endpointConvention: normalizeDifferenceEndpointConvention(
                  diffPayloadConfig.endpointConvention,
                ),
                updates: diffPayloadConfig.updates.map((u) => ({ ...u })),
                deferredReconstruction: diffPayloadConfig.deferredReconstruction,
                reconstructAtEnd: diffPayloadConfig.reconstructAtEnd,
                rejectInvalidNonMutating: true,
                verifySentinelAfterReconstruction: false,
                undoLastApplied: false,
                redoLastUndone: false,
                matrix:
                  parsedDiffMatrix.ok && parsedDiffMatrix.matrix.length > 0
                    ? parsedDiffMatrix.matrix
                    : DIFFERENCE_CLASSIC_MATRIX.map((r) => [...r]),
                rectangles: diffPayloadConfig.rectangles.map((r) => ({ ...r })),
              }
            : definition.id === "suffix-sum"
            ? {
                values: valuesToRun,
                capacity: Math.max(
                  valuesToRun.length,
                  suffixPayloadConfig.capacity,
                ),
                mode: effectiveSuffixMode,
                representation: normalizeSuffixRepresentation(
                  suffixPayloadConfig.representation,
                ),
                equilibriumStrategy: normalizeEquilibriumStrategy(
                  suffixPayloadConfig.equilibriumStrategy,
                ),
                equilibriumTarget: normalizeEquilibriumTarget(
                  suffixPayloadConfig.equilibriumTarget,
                ),
                productStrategy: normalizeProductStrategy(
                  suffixPayloadConfig.productStrategy,
                ),
                query: {
                  id: "sq-primary",
                  left: suffixPayloadConfig.queryLeft,
                  right: suffixPayloadConfig.queryRight,
                },
                queries: suffixPayloadConfig.queries.map((q) => ({ ...q })),
                frequencyTarget: suffixPayloadConfig.frequencyTarget,
                splitBoundary: suffixPayloadConfig.splitBoundary,
                reusableSnapshot: reusableSuffixSnapshot,
              }
            : definition.id === "prefix-sum"
            ? {
                values: valuesToRun,
                capacity: Math.max(
                  valuesToRun.length,
                  prefixPayloadConfig.capacity,
                ),
                mode: effectivePrefixMode,
                representation: normalizePrefixRepresentation(
                  prefixPayloadConfig.representation,
                ),
                query: {
                  id: "q-primary",
                  left: prefixPayloadConfig.queryLeft,
                  right: prefixPayloadConfig.queryRight,
                },
                queries: prefixPayloadConfig.queries.map((q) => ({ ...q })),
                frequencyTarget: prefixPayloadConfig.frequencyTarget,
                targetK: prefixPayloadConfig.targetK,
                subarrayStrategy: normalizeSubarrayStrategy(
                  prefixPayloadConfig.subarrayStrategy,
                ),
                matrix: parsedPrefixMatrix.ok
                  ? parsedPrefixMatrix.matrix
                  : PREFIX_SUM_CLASSIC_MATRIX.map((r) => [...r]),
                rectangle: {
                  id: "rect-primary",
                  top: prefixPayloadConfig.rectTop,
                  left: prefixPayloadConfig.rectLeft,
                  bottom: prefixPayloadConfig.rectBottom,
                  right: prefixPayloadConfig.rectRight,
                },
                reusableSnapshot: reusablePrefixSnapshot,
                reusableMatrixSnapshot: reusablePrefixMatrixSnapshot,
              }
            : definition.id === "array-rotation"
            ? {
                values: valuesToRun,
                capacity: Math.max(valuesToRun.length, rotationPayloadConfig.capacity),
                distance: rotationPayloadConfig.distance,
                direction: normalizeRotationDirection(rotationPayloadConfig.direction),
                strategy: normalizeRotationStrategy(
                  effectiveVariant && effectiveVariant !== "default"
                    ? effectiveVariant
                    : rotationPayloadConfig.strategy,
                ),
              }
            : definition.id === "array-reversal"
            ? {
                values: valuesToRun,
                capacity: Math.max(valuesToRun.length, reversalPayloadConfig.capacity),
                strategy: normalizeReversalStrategy(
                  effectiveVariant && effectiveVariant !== "default"
                    ? effectiveVariant
                    : reversalPayloadConfig.strategy,
                ),
                rangeMode:
                  valuesToRun.length > 0 &&
                  reversalPayloadConfig.rangeKind === "partial"
                    ? {
                        kind: "partial",
                        start: reversalPayloadConfig.rangeStart,
                        end: reversalPayloadConfig.rangeEnd,
                      }
                    : { kind: "full" },
              }
            : definition.id === "array-deletion"
            ? {
                values: valuesToRun,
                capacity: deletionPayloadConfig.capacity,
                storageMode: normalizeDeletionStorageMode(effectiveVariant),
                shrinkPolicy:
                  normalizeDeletionStorageMode(effectiveVariant) === "dynamic"
                    ? deletionPayloadConfig.shrinkPolicy
                    : "disabled",
                operation:
                  deletionPayloadConfig.deletionMode === "index"
                    ? {
                        kind: "index",
                        index: deletionPayloadConfig.deletionIndex,
                      }
                    : {
                        kind: "value",
                        value: deletionPayloadConfig.targetValue,
                        occurrence:
                          deletionPayloadConfig.deletionMode === "first-occurrence"
                            ? "first"
                            : "all",
                      },
              }
            : definition.id === "array-insertion"
            ? {
                values: valuesToRun,
                capacity: insertionPayloadConfig.capacity,
                insertionIndex: insertionPayloadConfig.insertionIndex,
                insertionValue: insertionPayloadConfig.insertionValue,
                storageMode: normalizeStorageMode(effectiveVariant),
              }
            : definition.id === "array-traversal"
            ? {
                values: valuesToRun,
                direction: traversalDirectionPayload,
                stride: traversalStridePayload,
                operation: traversalOpPayload,
                ...(traversalOpPayload === "count-matching"
                  ? { target: traversalTargetPayload }
                  : {}),
              }
            : definition.id === "hash-based-search"
            ? {
                values: valuesToRun,
                target: hashTargetPayload,
                mode: normalizeHashSearchStrategy(effectiveVariant),
              }
            : definition.id === "ternary-search"
            ? {
                values: valuesToRun,
                target: ternaryTargetPayload,
                mode: normalizeTernarySearchMode(effectiveVariant),
              }
            : definition.id === "fibonacci-search"
              ? {
                  values: valuesToRun,
                  target: fibonacciTargetPayload,
                  mode: normalizeFibonacciSearchMode(effectiveVariant),
                }
              : definition.id === "exponential-search"
                ? {
                    values: valuesToRun,
                    target: exponentialTargetPayload,
                    mode: normalizeExponentialSearchMode(effectiveVariant),
                  }
                : definition.id === "interpolation-search"
                  ? {
                      values: valuesToRun,
                      target: interpolationTargetPayload,
                      mode: normalizeInterpolationSearchMode(effectiveVariant),
                    }
                  : definition.id === "jump-search"
                    ? {
                        values: valuesToRun,
                        target: jumpSearchTargetPayload,
                        strategy: jumpStrategyPayload,
                        ...(jumpStrategyPayload === "custom" &&
                        jumpStepPayload !== undefined
                          ? { customJumpSize: jumpStepPayload }
                          : {}),
                      }
                    : definition.id === "binary-search"
                      ? {
                          values: valuesToRun,
                          target: binarySearchTargetPayload,
                          mode: normalizeBinarySearchMode(effectiveVariant),
                          implementation: binaryImplPayload,
                        }
                      : definition.id === "linear-search"
                        ? {
                            values: valuesToRun,
                            target: linearSearchTargetPayload,
                            mode: normalizeLinearSearchMode(effectiveVariant),
                          }
                        : shellGapsPayload !== undefined
                          ? { values: valuesToRun, gaps: shellGapsPayload }
                          : combShrinkPayload !== undefined
                            ? {
                                values: valuesToRun,
                                shrinkFactor: combShrinkPayload,
                              }
                            : { values: valuesToRun },
        seed: runSeed,
        onProgress: (count) => setGeneratingCount(count),
      })

      setGeneratingCount(null)

      if (!result.ok) {
        if (result.stale) return
        if (result.code === "CANCELLED") {
          controller.clearTrace("cancelled")
          return
        }
        setErrorMessage(result.message)
        controller.clearTrace("error")
        return
      }

      controller.loadTrace(
        result.trace as ExecutionTrace<
          ArrayFixtureInput,
          UniversalVisualizationState
        >,
        applyUniversalEvent,
      )
      if (definition.id === "prefix-sum") {
        const finalPfx = (
          result.trace as ExecutionTrace<
            ArrayFixtureInput,
            UniversalVisualizationState
          >
        ).finalState?.prefixSumState
        prefixSnapshotRef.current = finalPfx?.builtSnapshot ?? null
        prefixMatrixSnapshotRef.current = finalPfx?.matrixSnapshot ?? null
        setPrefixHasSnapshot(
          Boolean(finalPfx?.builtSnapshot || finalPfx?.matrixSnapshot),
        )
      }
      if (definition.id === "suffix-sum") {
        const finalSfx = (
          result.trace as ExecutionTrace<
            ArrayFixtureInput,
            UniversalVisualizationState
          >
        ).finalState?.suffixSumState
        suffixSnapshotRef.current = finalSfx?.builtSnapshot ?? null
        setSuffixHasSnapshot(Boolean(finalSfx?.builtSnapshot))
      }
    },
    [allowFixtures, controller, definition, workerClient],
  )

  // Initial trace run on mount or algorithm switch
  useEffect(() => {
    if (!definition) return
    const nextDefault = defaultValues
    const initVariant =
      initialVariant ?? definition.defaultVariant ?? "optimized"
    const initTarget =
      definition.id === "binary-search"
        ? BINARY_SEARCH_CLASSIC_TARGET
        : definition.id === "jump-search"
          ? JUMP_SEARCH_CLASSIC_TARGET
          : definition.id === "interpolation-search"
            ? INTERPOLATION_SEARCH_CLASSIC_TARGET
            : definition.id === "exponential-search"
              ? EXPONENTIAL_SEARCH_CLASSIC_TARGET
              : definition.id === "fibonacci-search"
                ? FIBONACCI_SEARCH_CLASSIC_TARGET
                : definition.id === "ternary-search"
                  ? TERNARY_SEARCH_CLASSIC_TARGET
                  : definition.id === "hash-based-search"
                    ? HASH_SEARCH_CLASSIC_TARGET
                    : definition.id === "array-traversal"
                      ? ARRAY_TRAVERSAL_INPUT_LIMITS.defaultTarget
                      : definition.id === "linked-list-insertion"
                        ? (getLinkedListInsertionPreset(initialPreset ?? "")?.target ??
                          LINKED_LIST_INSERTION_LIMITS.defaultTarget)
                        : definition.id === "linked-list-deletion"
                          ? (getLinkedListDeletionPreset(initialPreset ?? "")?.target ??
                            LINKED_LIST_DELETION_LIMITS.defaultTarget)
                          : definition.id === "linked-list-traversal"
                            ? (getLinkedListTraversalPreset(initialPreset ?? "linked-list-basic")?.target ??
                              LINKED_LIST_TRAVERSAL_LIMITS.defaultTarget)
                            : LINEAR_SEARCH_CLASSIC_TARGET
    const initImpl: BinarySearchImplementation =
      definition.id === "binary-search"
        ? normalizeBinarySearchImplementation(initialVariant)
        : "iterative"
    const initJumpStep =
      nextDefault.length > 0
        ? Math.max(1, Math.floor(Math.sqrt(nextDefault.length)))
        : 1
    draftTargetRef.current = initTarget
    binaryImplementationRef.current = initImpl
    jumpCustomSizeRef.current = initJumpStep
    traversalDirectionRef.current = "forward"
    traversalStrideRef.current = 1
    const presetInsertion =
      definition.id === "array-insertion" && initialPreset
        ? getArrayInsertionPreset(initialPreset)
        : undefined
    const initInsConfig = {
      capacity:
        presetInsertion?.capacity ??
        Math.max(ARRAY_INSERTION_CLASSIC_CAPACITY, nextDefault.length),
      insertionIndex:
        presetInsertion?.insertionIndex ??
        Math.min(ARRAY_INSERTION_CLASSIC_INDEX, nextDefault.length),
      insertionValue:
        presetInsertion?.insertionValue ?? ARRAY_INSERTION_CLASSIC_VALUE,
      positionPreset: (presetInsertion?.insertionIndex === 0
        ? "beginning"
        : presetInsertion?.insertionIndex === nextDefault.length
          ? "end"
          : "middle") as InsertionPositionPreset,
    }
    const presetDeletion =
      definition.id === "array-deletion" && initialPreset
        ? getArrayDeletionPreset(initialPreset)
        : undefined
    const initDelOp = presetDeletion?.operation
    const initDelMode: DeletionMode = initDelOp
      ? initDelOp.kind === "index"
        ? "index"
        : initDelOp.occurrence === "first"
          ? "first-occurrence"
          : "all-occurrences"
      : nextDefault.length > 0
        ? "index"
        : "first-occurrence"
    const initDelIdx =
      initDelOp?.kind === "index"
        ? initDelOp.index
        : nextDefault.length > 0
          ? Math.min(ARRAY_DELETION_CLASSIC_INDEX, nextDefault.length - 1)
          : 0
    const initDelConfig = {
      capacity:
        presetDeletion?.capacity ??
        Math.max(ARRAY_DELETION_CLASSIC_CAPACITY, nextDefault.length),
      deletionMode: initDelMode,
      deletionIndex: initDelIdx,
      targetValue:
        initDelOp?.kind === "value"
          ? initDelOp.value
          : ARRAY_DELETION_INPUT_LIMITS.defaultTargetValue,
      shrinkPolicy: normalizeShrinkPolicy(presetDeletion?.shrinkPolicy),
      positionPreset: (initDelIdx === 0
        ? "beginning"
        : initDelIdx === Math.max(0, nextDefault.length - 1)
          ? "end"
          : "middle") as DeletionPositionPreset,
    }
    const presetReversal =
      definition.id === "array-reversal" && initialPreset
        ? getArrayReversalPreset(initialPreset)
        : undefined
    const initRevRange = presetReversal?.rangeMode ?? { kind: "full" as const }
    const initRevConfig = {
      capacity:
        presetReversal?.capacity ??
        Math.max(ARRAY_REVERSAL_CLASSIC_CAPACITY, nextDefault.length),
      strategy: normalizeReversalStrategy(
        presetReversal?.strategy ?? initVariant,
      ),
      rangeKind: initRevRange.kind,
      rangeStart:
        initRevRange.kind === "partial" ? initRevRange.start : 0,
      rangeEnd:
        initRevRange.kind === "partial"
          ? initRevRange.end
          : Math.max(0, nextDefault.length - 1),
    }
    const presetRotation =
      definition.id === "array-rotation" && initialPreset
        ? getArrayRotationPreset(initialPreset)
        : undefined
    const initRotConfig = {
      capacity:
        presetRotation?.capacity ??
        Math.max(ARRAY_ROTATION_CLASSIC_CAPACITY, nextDefault.length),
      distance: presetRotation?.distance ?? ARRAY_ROTATION_CLASSIC_DISTANCE,
      direction: normalizeRotationDirection(presetRotation?.direction ?? "left"),
      strategy: normalizeRotationStrategy(
        presetRotation?.strategy ?? initVariant,
      ),
    }
    const presetPrefix =
      definition.id === "prefix-sum" && initialPreset
        ? getPrefixSumPreset(initialPreset)
        : undefined
    const initPfxConfig = {
      mode: normalizePrefixMode(presetPrefix?.mode ?? initVariant),
      representation: normalizePrefixRepresentation(
        presetPrefix?.representation ?? "exclusive",
      ),
      capacity:
        presetPrefix?.capacity ??
        Math.max(PREFIX_SUM_CLASSIC_CAPACITY, nextDefault.length),
      queryLeft: presetPrefix?.query?.left ?? PREFIX_SUM_CLASSIC_QUERY.left,
      queryRight:
        presetPrefix?.query?.right ??
        Math.min(PREFIX_SUM_CLASSIC_QUERY.right, Math.max(0, nextDefault.length - 1)),
      queries: (presetPrefix?.queries ?? PREFIX_SUM_CLASSIC_QUERIES).map((q) => ({
        ...q,
      })),
      frequencyTarget: presetPrefix?.frequencyTarget ?? 2,
      targetK: presetPrefix?.targetK ?? 3,
      subarrayStrategy: normalizeSubarrayStrategy(
        presetPrefix?.subarrayStrategy ?? "optimized-map",
      ),
      matrixText: (presetPrefix?.matrix ?? PREFIX_SUM_CLASSIC_MATRIX)
        .map((row) => row.join(" "))
        .join("; "),
      rectTop: presetPrefix?.rectangle?.top ?? PREFIX_SUM_CLASSIC_RECTANGLE.top,
      rectLeft: presetPrefix?.rectangle?.left ?? PREFIX_SUM_CLASSIC_RECTANGLE.left,
      rectBottom:
        presetPrefix?.rectangle?.bottom ?? PREFIX_SUM_CLASSIC_RECTANGLE.bottom,
      rectRight:
        presetPrefix?.rectangle?.right ?? PREFIX_SUM_CLASSIC_RECTANGLE.right,
    }
    const presetSuffix =
      definition.id === "suffix-sum" && initialPreset
        ? getSuffixSumPreset(initialPreset)
        : undefined
    const initSfxConfig = {
      mode: normalizeSuffixMode(presetSuffix?.mode ?? initVariant),
      representation: normalizeSuffixRepresentation(
        presetSuffix?.representation ?? "padded-inclusive",
      ),
      equilibriumStrategy: normalizeEquilibriumStrategy(
        presetSuffix?.equilibriumStrategy ?? "optimized",
      ),
      equilibriumTarget: normalizeEquilibriumTarget(
        presetSuffix?.equilibriumTarget ?? "all",
      ),
      productStrategy: normalizeProductStrategy(
        presetSuffix?.productStrategy ?? "optimized",
      ),
      capacity:
        presetSuffix?.capacity ??
        Math.max(SUFFIX_SUM_CLASSIC_CAPACITY, nextDefault.length),
      queryLeft: presetSuffix?.query?.left ?? SUFFIX_SUM_CLASSIC_QUERY.left,
      queryRight:
        presetSuffix?.query?.right ??
        Math.min(
          SUFFIX_SUM_CLASSIC_QUERY.right,
          Math.max(0, nextDefault.length - 1),
        ),
      queries: (presetSuffix?.queries ?? SUFFIX_SUM_CLASSIC_QUERIES).map((q) => ({
        ...q,
      })),
      frequencyTarget: presetSuffix?.frequencyTarget ?? 2,
      splitBoundary:
        presetSuffix?.splitBoundary ?? Math.min(3, nextDefault.length),
    }
    const presetDifference =
      definition.id === "difference-array" && initialPreset
        ? getDifferenceArrayPreset(initialPreset)
        : undefined
    const initDiffConfig = {
      mode: normalizeDifferenceMode(presetDifference?.mode ?? initVariant),
      representation: normalizeDifferenceRepresentation(
        presetDifference?.representation ?? "padded",
      ),
      endpointConvention: normalizeDifferenceEndpointConvention(
        presetDifference?.endpointConvention ?? "inclusive",
      ),
      capacity:
        presetDifference?.capacity ??
        Math.max(DIFFERENCE_CLASSIC_CAPACITY, nextDefault.length),
      updates: (presetDifference?.updates ?? [DIFFERENCE_CLASSIC_SINGLE_UPDATE]).map(
        (u) => ({ ...u }),
      ),
      deferredReconstruction: true,
      reconstructAtEnd: true,
      matrixText: (presetDifference?.matrix ?? DIFFERENCE_CLASSIC_MATRIX)
        .map((r) => r.join(" "))
        .join("; "),
      rectangles: (presetDifference?.rectangles ?? [DIFFERENCE_CLASSIC_RECTANGLE]).map(
        (r) => ({ ...r }),
      ),
    }
    const presetTwoPointers =
      definition.id === "two-pointers" && initialPreset
        ? getTwoPointersPresetInput(initialPreset)
        : null
    const initTpConfig = {
      mode: normalizeTwoPointerMode(presetTwoPointers?.mode ?? initVariant),
      target: presetTwoPointers?.target ?? TWO_POINTERS_CLASSIC_TARGET,
      removeTargetValue: presetTwoPointers?.removeTargetValue ?? 3,
      arrayBText: (presetTwoPointers?.arrayB ?? [2, 4, 6, 8]).join(", "),
      textInput: presetTwoPointers?.textInput ?? "A man, a plan, a canal: Panama",
      palindromeNormalize: presetTwoPointers?.palindromeNormalize ?? true,
      sortAndSearch: presetTwoPointers?.sortAndSearch ?? false,
      findAllMatches: presetTwoPointers?.findAllMatches ?? false,
      uniqueTriplets: presetTwoPointers?.uniqueTriplets ?? true,
      reversalStrategy: presetTwoPointers?.reversalStrategy ?? ("iterative" as const),
      mergeDirection: presetTwoPointers?.mergeDirection ?? ("forward" as const),
      intersectionMode: presetTwoPointers?.intersectionMode ?? ("unique" as const),
      nextIndicesText: (presetTwoPointers?.nextIndices ?? [1, 2, 3, 4, 5, 2]).join(", "),
      cycleStartIndex: presetTwoPointers?.cycleStartIndex ?? 0,
    }
    const presetSlidingWindow =
      definition.id === "sliding-window" && initialPreset
        ? getSlidingWindowPresetInput(initialPreset)
        : null
    const initSwConfig = {
      mode: normalizeSlidingWindowMode(presetSlidingWindow?.mode ?? initVariant),
      variant: (presetSlidingWindow?.variant ?? "canonical") as SlidingWindowVariant,
      windowSize: presetSlidingWindow?.windowSize ?? SLIDING_WINDOW_CLASSIC_K,
      targetSum: presetSlidingWindow?.targetSum ?? 7,
      distinctLimit: presetSlidingWindow?.distinctLimit ?? 2,
      budgetK: presetSlidingWindow?.budgetK ?? 2,
      textInput: presetSlidingWindow?.textInput ?? "abcabcbb",
      patternInput: presetSlidingWindow?.patternInput ?? "abc",
      normalizeCase: presetSlidingWindow?.normalizeCase ?? false,
      nullDisplayAsZero: presetSlidingWindow?.nullDisplayAsZero ?? false,
    }
    const presetKadane =
      definition.id === "kadane" && initialPreset
        ? getKadanePresetInput(initialPreset)
        : null
    const initKdConfig = {
      mode: (presetKadane?.mode ??
        (initVariant === "minimum-subarray" ||
        initVariant === "maximum-circular-subarray"
          ? initVariant
          : "maximum-subarray")) as KadaneMode,
      variant: (presetKadane?.variant ?? "space-optimized") as KadaneVariant,
      subarrayPolicy: (presetKadane?.subarrayPolicy ?? "nonempty") as SubarrayPolicy,
    }
    kadaneConfigRef.current = initKdConfig
    const presetDnf =
      definition.id === "dutch-national-flag" && initialPreset
        ? getDNFPresetInput(initialPreset)
        : null
    const initDnfConfig = {
      mode: (presetDnf?.mode ?? "sort-three-values") as DNFMode,
      variant: (presetDnf?.variant ??
        (initVariant === "counting-overwrite" || initVariant === "stable-buckets"
          ? initVariant
          : "canonical")) as DNFVariant,
      pivot:
        presetDnf?.mode === "partition-around-pivot"
          ? (presetDnf.pivot ?? 0)
          : 1,
    }
    dnfConfigRef.current = initDnfConfig
    const presetLinkedList =
      definition.id === "linked-list-traversal" && initialPreset
        ? getLinkedListTraversalPreset(initialPreset)
        : null
    const presetLlIns =
      definition.id === "linked-list-insertion" && initialPreset
        ? getLinkedListInsertionPreset(initialPreset)
        : null
    const presetLlDel =
      definition.id === "linked-list-deletion" && initialPreset
        ? getLinkedListDeletionPreset(initialPreset)
        : null
    const presetLlRev =
      definition.id === "linked-list-reversal" && initialPreset
        ? getLinkedListReversalPreset(initialPreset)
        : null
    const presetLlMid =
      definition.id === "find-middle-node" && initialPreset
        ? getFindMiddleNodePreset(initialPreset)
        : null
    const presetLlCyc =
      definition.id === "cycle-detection" && initialPreset
        ? getCycleDetectionPreset(initialPreset)
        : null
    const presetLlRem =
      definition.id === "cycle-removal" && initialPreset
        ? getCycleRemovalPreset(initialPreset)
        : null
    const presetLlMerge =
      definition.id === "merge-sorted-linked-lists" && initialPreset
        ? getMergeSortedPreset(initialPreset)
        : null
    const presetLlNth =
      definition.id === "remove-nth-node-from-end" && initialPreset
        ? getRemoveNthPreset(initialPreset)
        : null
    const presetLlInt =
      definition.id === "intersection-of-linked-lists" && initialPreset
        ? getIntersectionPreset(initialPreset)
        : null
    const initLlMultiConfig = {
      kind: "singly" as LinkedListKind,
      valuesA:
        definition.id === "intersection-of-linked-lists"
          ? [...(presetLlInt?.prefixA ?? INTERSECTION_CLASSIC_PREFIX_A)]
          : definition.id === "remove-nth-node-from-end"
            ? [...(presetLlNth?.values ?? REMOVE_NTH_CLASSIC_VALUES)]
            : [...(presetLlMerge?.valuesA ?? MERGE_SORTED_CLASSIC_A)],
      valuesB:
        definition.id === "intersection-of-linked-lists"
          ? [...(presetLlInt?.prefixB ?? INTERSECTION_CLASSIC_PREFIX_B)]
          : [...(presetLlMerge?.valuesB ?? MERGE_SORTED_CLASSIC_B)],
      sharedSuffix: [...(presetLlInt?.sharedSuffix ?? INTERSECTION_CLASSIC_SHARED)],
      requestedN: presetLlNth?.requestedN ?? REMOVE_NTH_LIMITS.defaultN,
    }
    llMultiConfigRef.current = initLlMultiConfig
    const initLlPointerConfig = {
      kind: normalizeLinkedListKind(
        presetLlMid?.kind ?? presetLlCyc?.kind ?? presetLlRem?.kind ?? "singly",
      ),
      policy: normalizeFindMiddlePolicy(
        presetLlMid?.policy ?? "second",
      ),
      analysisMode: normalizeCycleDetectionAnalysisMode(
        presetLlCyc?.analysisMode ?? "complete",
      ),
      cycleEnabled:
        definition.id === "find-middle-node"
          ? false
          : definition.id === "cycle-detection"
            ? (presetLlCyc?.cycleEnabled ?? true)
            : definition.id === "cycle-removal"
              ? (presetLlRem?.cycleEnabled ?? true)
              : false,
      cycleEntryIndex:
        definition.id === "cycle-detection"
          ? (presetLlCyc?.cycleEntryIndex ?? CYCLE_DETECTION_LIMITS.defaultCycleEntryIndex)
          : definition.id === "cycle-removal"
            ? (presetLlRem?.cycleEntryIndex ?? CYCLE_REMOVAL_LIMITS.defaultCycleEntryIndex)
            : null,
    }
    llPointerConfigRef.current = initLlPointerConfig
    const initLlMutationConfig = {
      kind: normalizeLinkedListKind(
        presetLlIns?.kind ?? presetLlDel?.kind ?? presetLlRev?.kind ?? "singly",
      ),
      insertValue:
        presetLlIns?.insertValue ?? LINKED_LIST_INSERTION_LIMITS.defaultInsertValue,
      insertIndex:
        presetLlIns?.insertIndex ?? LINKED_LIST_INSERTION_LIMITS.defaultInsertIndex,
      deleteIndex:
        presetLlDel?.deleteIndex ?? LINKED_LIST_DELETION_LIMITS.defaultDeleteIndex,
      selectedNodeId: presetLlIns?.selectedNodeId ?? "N1",
      sublistStart:
        presetLlRev?.sublistStart ?? LINKED_LIST_REVERSAL_LIMITS.defaultSublistStart,
      sublistEnd: presetLlRev?.sublistEnd ?? nextDefault.length,
    }
    llMutationConfigRef.current = initLlMutationConfig
    const initLlConfig = {
      kind: normalizeLinkedListKind(presetLinkedList?.kind ?? "singly"),
      direction: normalizeLinkedListDirection(
        presetLinkedList?.direction ?? "forward",
        normalizeLinkedListKind(presetLinkedList?.kind ?? "singly"),
      ),
      visitLimit:
        presetLinkedList?.visitLimit ??
        LINKED_LIST_TRAVERSAL_LIMITS.defaultVisitLimit,
    }
    linkedListConfigRef.current = initLlConfig
    const effectiveInitVariant =
      definition.id === "find-middle-node" && presetLlMid?.strategy
        ? presetLlMid.strategy
        : definition.id === "cycle-detection" && presetLlCyc?.strategy
          ? presetLlCyc.strategy
          : definition.id === "linked-list-insertion" && presetLlIns?.mode
        ? presetLlIns.mode
        : definition.id === "linked-list-deletion" && presetLlDel?.mode
          ? presetLlDel.mode
          : definition.id === "linked-list-reversal" && presetLlRev?.mode
            ? presetLlRev.mode
            : definition.id === "linked-list-traversal" && presetLinkedList?.operation
              ? presetLinkedList.operation
              : definition.id === "dutch-national-flag"
        ? initDnfConfig.variant
        : definition.id === "kadane" && presetKadane?.mode
        ? presetKadane.mode
        : definition.id === "sliding-window" && presetSlidingWindow?.mode
        ? presetSlidingWindow.mode
        : definition.id === "two-pointers" && presetTwoPointers?.mode
        ? presetTwoPointers.mode
        : definition.id === "difference-array" && presetDifference?.mode
        ? presetDifference.mode
        : definition.id === "suffix-sum" && presetSuffix?.mode
        ? presetSuffix.mode
        : definition.id === "prefix-sum" && presetPrefix?.mode
        ? presetPrefix.mode
        : definition.id === "array-rotation" && presetRotation?.strategy
        ? presetRotation.strategy
        : definition.id === "array-reversal" && presetReversal?.strategy
        ? presetReversal.strategy
        : definition.id === "array-deletion" && presetDeletion?.storageMode
          ? presetDeletion.storageMode
          : definition.id === "array-insertion" && presetInsertion?.storageMode
            ? presetInsertion.storageMode
            : initVariant
    insertionConfigRef.current = initInsConfig
    deletionConfigRef.current = initDelConfig
    reversalConfigRef.current = initRevConfig
    rotationConfigRef.current = initRotConfig
    prefixConfigRef.current = initPfxConfig
    prefixSnapshotRef.current = null
    prefixMatrixSnapshotRef.current = null
    suffixConfigRef.current = initSfxConfig
    suffixSnapshotRef.current = null
    differenceConfigRef.current = initDiffConfig
    twoPointersConfigRef.current = initTpConfig
    slidingWindowConfigRef.current = initSwConfig
    combShrinkFactorRef.current =
      definition.id === "comb-sort"
        ? COMB_SORT_INPUT_LIMITS.defaultShrinkFactor
        : undefined
    const timer = window.setTimeout(() => {
      setDraftValues(nextDefault)
      setDraftTarget(initTarget)
      setSelectedVariant(effectiveInitVariant)
      setBinaryImplementation(initImpl)
      setJumpCustomSize(initJumpStep)
      setTraversalDirection("forward")
      setTraversalStride(1)
      setInsertionConfig(initInsConfig)
      setDeletionConfig(initDelConfig)
      setReversalConfig(initRevConfig)
      setRotationConfig(initRotConfig)
      setPrefixConfig(initPfxConfig)
      setPrefixHasSnapshot(false)
      setSuffixConfig(initSfxConfig)
      setSuffixHasSnapshot(false)
      setDifferenceConfig(initDiffConfig)
      setDifferenceRedoStack([])
      setTwoPointersConfig(initTpConfig)
      setSlidingWindowConfig(initSwConfig)
      setKadaneConfig(initKdConfig)
      setDnfConfig(initDnfConfig)
      setLinkedListConfig(initLlConfig)
      setLlMutationConfig(initLlMutationConfig)
      setLlPointerConfig(initLlPointerConfig)
      setLlMultiConfig(initLlMultiConfig)
      setCircularConfirm(false)
      circularConfirmRef.current = false
      committedInputVersionRef.current += 1
      setCommittedInputVersion(committedInputVersionRef.current)
      setAppliedTraceVersion(null)
      setExternalDraftVersion((v) => v + 1)
      void runTrace(
        nextDefault,
        initialSeed,
        effectiveInitVariant,
        undefined,
        undefined,
        initTarget,
        initImpl,
        initJumpStep,
        "forward",
        1,
        initInsConfig,
        initDelConfig,
        initRevConfig,
        initRotConfig,
        initPfxConfig,
        initSfxConfig,
        initDiffConfig,
        initTpConfig,
        initSwConfig,
        initKdConfig,
        initDnfConfig,
        initLlConfig,
        undefined,
        initLlPointerConfig,
        initLlMultiConfig,
      )
    }, 0)
    return () => window.clearTimeout(timer)
  }, [defaultValues, definition, initialPreset, initialSeed, initialVariant, runTrace])

  const handleDraftChange = useCallback(
    (nextValues: number[], nextSeed: number) => {
      controller.pause()
      workerClient.cancelActive("Input changed before generation completed.")
      controller.clearTrace("idle")
      setGeneratingCount(null)
      setErrorMessage(null)
      setDraftValues(nextValues)
      setSeed(nextSeed)
      committedInputVersionRef.current += 1
      setCommittedInputVersion(committedInputVersionRef.current)
      setAppliedTraceVersion(null)
      if (definition?.id === "prefix-sum") {
        prefixSnapshotRef.current = null
        prefixMatrixSnapshotRef.current = null
        setPrefixHasSnapshot(false)
      }
      if (definition?.id === "suffix-sum") {
        suffixSnapshotRef.current = null
        setSuffixHasSnapshot(false)
      }
    },
    [controller, definition?.id, workerClient],
  )

  const handleTargetDraftChange = useCallback(
    (nextTarget: number) => {
      controller.pause()
      workerClient.cancelActive("Target changed before generation completed.")
      controller.clearTrace("idle")
      setGeneratingCount(null)
      setErrorMessage(null)
      draftTargetRef.current = nextTarget
      setDraftTarget(nextTarget)
    },
    [controller, workerClient],
  )

  const handlePresetGenerated = useCallback(
    (presetId: InputPresetId, generated: number[]) => {
      if (definition?.id === "binary-search") {
        const bsPreset = getBinarySearchPreset(presetId)
        let nextTarget = bsPreset.target
        if (presetId === "target-beginning") {
          nextTarget = generated[0] ?? BINARY_SEARCH_CLASSIC_TARGET
        } else if (presetId === "target-middle") {
          nextTarget =
            generated[Math.floor((generated.length - 1) / 2)] ??
            BINARY_SEARCH_CLASSIC_TARGET
        } else if (presetId === "target-end") {
          nextTarget =
            generated[Math.max(0, generated.length - 1)] ??
            BINARY_SEARCH_CLASSIC_TARGET
        } else if (presetId === "sorted-random" && generated.length > 0) {
          nextTarget =
            generated[Math.floor((generated.length * 2) / 3)] ??
            BINARY_SEARCH_CLASSIC_TARGET
        }
        draftTargetRef.current = nextTarget
        setDraftTarget(nextTarget)
        return
      }
      if (definition?.id === "jump-search") {
        const matched = JUMP_SEARCH_SCENARIO_PRESETS.find(
          (p) => p.presetId === presetId,
        )
        let nextTarget = matched?.target ?? JUMP_SEARCH_CLASSIC_TARGET
        if (presetId === "target-beginning") {
          nextTarget = generated[0] ?? 1
        } else if (presetId === "target-middle") {
          nextTarget =
            generated[Math.floor((generated.length - 1) / 2)] ??
            JUMP_SEARCH_CLASSIC_TARGET
        } else if (presetId === "target-end") {
          nextTarget = generated[Math.max(0, generated.length - 1)] ?? 9
        } else if (presetId === "target-at-endpoint") {
          const step = Math.max(
            1,
            Math.floor(Math.sqrt(Math.max(1, generated.length))),
          )
          nextTarget = generated[Math.min(generated.length - 1, step - 1)] ?? 12
        } else if (presetId === "target-below-min") {
          nextTarget = (generated[0] ?? 1) - 1
        } else if (presetId === "target-above-max") {
          nextTarget = (generated[Math.max(0, generated.length - 1)] ?? 9) + 1
        } else if (presetId === "sorted-random" && generated.length > 0) {
          nextTarget =
            generated[Math.floor((generated.length * 2) / 3)] ??
            JUMP_SEARCH_CLASSIC_TARGET
        }
        draftTargetRef.current = nextTarget
        setDraftTarget(nextTarget)
        return
      }
      if (definition?.id === "interpolation-search") {
        const matched = INTERPOLATION_SEARCH_SCENARIO_PRESETS.find(
          (p) => p.presetId === presetId || p.distribution === presetId,
        )
        let nextTarget = matched?.target ?? INTERPOLATION_SEARCH_CLASSIC_TARGET
        if (presetId === "target-below-min") {
          nextTarget = (generated[0] ?? 10) - 5
        } else if (presetId === "target-above-max") {
          nextTarget = (generated[Math.max(0, generated.length - 1)] ?? 40) + 10
        } else if (presetId === "target-absent-between") {
          const midVal = generated[Math.floor(generated.length / 2)] ?? 30
          nextTarget = midVal + 5
        } else if (
          generated.length > 0 &&
          !matched &&
          !generated.includes(nextTarget)
        ) {
          nextTarget =
            generated[Math.floor((generated.length * 2) / 3)] ??
            INTERPOLATION_SEARCH_CLASSIC_TARGET
        }
        draftTargetRef.current = nextTarget
        setDraftTarget(nextTarget)
        return
      }
      if (definition?.id === "fibonacci-search") {
        const matched = FIBONACCI_SEARCH_SCENARIO_PRESETS.find(
          (p) => p.presetId === presetId || p.id === presetId,
        )
        let nextTarget = matched?.target ?? FIBONACCI_SEARCH_CLASSIC_TARGET
        if (presetId === "target-beginning") {
          nextTarget = generated[0] ?? 10
        } else if (presetId === "target-near-beginning") {
          nextTarget =
            generated[Math.min(1, Math.max(0, generated.length - 1))] ?? 20
        } else if (presetId === "target-below-min") {
          nextTarget = (generated[0] ?? 10) - 5
        } else if (presetId === "target-above-max") {
          nextTarget = (generated[Math.max(0, generated.length - 1)] ?? 60) + 40
        } else if (
          generated.length > 0 &&
          !matched &&
          !generated.includes(nextTarget)
        ) {
          nextTarget =
            generated[
              Math.min(
                generated.length - 1,
                Math.floor(generated.length * 0.65),
              )
            ] ?? FIBONACCI_SEARCH_CLASSIC_TARGET
        }
        draftTargetRef.current = nextTarget
        setDraftTarget(nextTarget)
        return
      }
      if (definition?.id === "ternary-search") {
        const matched = TERNARY_SEARCH_SCENARIO_PRESETS.find(
          (p) => p.presetId === presetId || p.id === presetId,
        )
        const nextTarget =
          matched?.target ??
          suggestTernarySearchTargetForPreset(presetId, generated)
        draftTargetRef.current = nextTarget
        setDraftTarget(nextTarget)
        return
      }
      if (definition?.id === "prefix-sum") {
        const matched = getPrefixSumPreset(presetId)
        const nextMode = normalizePrefixMode(matched?.mode ?? selectedVariant)
        const nextRep = normalizePrefixRepresentation(
          matched?.representation ?? prefixConfigRef.current.representation,
        )
        const maxIdx = Math.max(0, generated.length - 1)
        const nextMatrix = matched?.matrix ?? PREFIX_SUM_CLASSIC_MATRIX
        const nextRows = nextMatrix.length
        const nextCols = nextRows > 0 ? (nextMatrix[0]?.length ?? 1) : 1
        const nextCfg = {
          mode: nextMode,
          representation: nextRep,
          capacity:
            matched?.capacity ??
            Math.max(PREFIX_SUM_CLASSIC_CAPACITY, generated.length),
          queryLeft: Math.min(matched?.query?.left ?? 0, maxIdx),
          queryRight: Math.min(
            matched?.query?.right ?? Math.min(3, maxIdx),
            maxIdx,
          ),
          queries: (matched?.queries ?? prefixConfigRef.current.queries).map(
            (q) => ({
              ...q,
              left: Math.min(q.left, maxIdx),
              right: Math.min(q.right, maxIdx),
            }),
          ),
          frequencyTarget:
            matched?.frequencyTarget ??
            prefixConfigRef.current.frequencyTarget,
          targetK: matched?.targetK ?? prefixConfigRef.current.targetK,
          subarrayStrategy: normalizeSubarrayStrategy(
            matched?.subarrayStrategy ??
              prefixConfigRef.current.subarrayStrategy,
          ),
          matrixText: nextMatrix.map((row) => row.join(" ")).join("; "),
          rectTop: Math.min(
            matched?.rectangle?.top ?? 0,
            Math.max(0, nextRows - 1),
          ),
          rectLeft: Math.min(
            matched?.rectangle?.left ?? 0,
            Math.max(0, nextCols - 1),
          ),
          rectBottom: Math.min(
            matched?.rectangle?.bottom ?? Math.max(0, nextRows - 1),
            Math.max(0, nextRows - 1),
          ),
          rectRight: Math.min(
            matched?.rectangle?.right ?? Math.max(0, nextCols - 1),
            Math.max(0, nextCols - 1),
          ),
        }
        prefixSnapshotRef.current = null
        prefixMatrixSnapshotRef.current = null
        setPrefixHasSnapshot(false)
        prefixConfigRef.current = nextCfg
        setPrefixConfig(nextCfg)
        if (matched?.mode) {
          setSelectedVariant(nextMode)
        }
        return
      }
      if (definition?.id === "suffix-sum") {
        const matched = getSuffixSumPreset(presetId)
        const nextMode = normalizeSuffixMode(matched?.mode ?? selectedVariant)
        const nextRep = normalizeSuffixRepresentation(
          matched?.representation ?? suffixConfigRef.current.representation,
        )
        const maxIdx = Math.max(0, generated.length - 1)
        const nextCfg = {
          mode: nextMode,
          representation: nextRep,
          equilibriumStrategy: normalizeEquilibriumStrategy(
            matched?.equilibriumStrategy ??
              suffixConfigRef.current.equilibriumStrategy,
          ),
          equilibriumTarget: normalizeEquilibriumTarget(
            matched?.equilibriumTarget ??
              suffixConfigRef.current.equilibriumTarget,
          ),
          productStrategy: normalizeProductStrategy(
            matched?.productStrategy ?? suffixConfigRef.current.productStrategy,
          ),
          capacity:
            matched?.capacity ??
            Math.max(SUFFIX_SUM_CLASSIC_CAPACITY, generated.length),
          queryLeft: Math.min(matched?.query?.left ?? 0, maxIdx),
          queryRight: Math.min(
            matched?.query?.right ?? Math.min(3, maxIdx),
            maxIdx,
          ),
          queries: (matched?.queries ?? suffixConfigRef.current.queries).map(
            (q) => ({
              ...q,
              left: Math.min(q.left, maxIdx),
              right: Math.min(q.right, maxIdx),
            }),
          ),
          frequencyTarget:
            matched?.frequencyTarget ?? suffixConfigRef.current.frequencyTarget,
          splitBoundary: Math.min(
            matched?.splitBoundary ?? Math.min(3, generated.length),
            generated.length,
          ),
        }
        suffixSnapshotRef.current = null
        setSuffixHasSnapshot(false)
        suffixConfigRef.current = nextCfg
        setSuffixConfig(nextCfg)
        if (matched?.mode) {
          setSelectedVariant(nextMode)
        }
        return
      }
      if (definition?.id === "difference-array") {
        const matched = getDifferenceArrayPreset(presetId)
        const nextMode = normalizeDifferenceMode(matched?.mode ?? selectedVariant)
        const nextRep = normalizeDifferenceRepresentation(
          matched?.representation ?? differenceConfigRef.current.representation,
        )
        const nextConv = normalizeDifferenceEndpointConvention(
          matched?.endpointConvention ??
            differenceConfigRef.current.endpointConvention,
        )
        const maxIdx = Math.max(0, generated.length - 1)
        const nextUpdates = (matched?.updates ?? differenceConfigRef.current.updates).map(
          (u) => ({
            ...u,
            left: Math.min(u.left, maxIdx),
            right:
              nextConv === "half-open"
                ? Math.min(u.right, generated.length)
                : Math.min(u.right, maxIdx),
          }),
        )
        const nextMat = matched?.matrix ?? DIFFERENCE_CLASSIC_MATRIX
        const nextCfg = {
          mode: nextMode,
          representation: nextRep,
          endpointConvention: nextConv,
          capacity:
            matched?.capacity ??
            Math.max(DIFFERENCE_CLASSIC_CAPACITY, generated.length),
          updates: nextUpdates,
          deferredReconstruction: true,
          reconstructAtEnd: true,
          matrixText: matched?.matrix
            ? nextMat.map((r) => r.join(" ")).join("; ")
            : differenceConfigRef.current.matrixText,
          rectangles: (
            matched?.rectangles ?? differenceConfigRef.current.rectangles
          ).map((r) => ({ ...r })),
        }
        differenceConfigRef.current = nextCfg
        setDifferenceConfig(nextCfg)
        setDifferenceRedoStack([])
        if (matched?.mode) {
          setSelectedVariant(nextMode)
        }
        return
      }
      if (definition?.id === "two-pointers") {
        const matched = getTwoPointersPresetInput(presetId)
        const nextMode = normalizeTwoPointerMode(matched?.mode ?? selectedVariant)
        const nextCfg = {
          ...twoPointersConfigRef.current,
          mode: nextMode,
          target: matched?.target ?? twoPointersConfigRef.current.target,
          removeTargetValue:
            matched?.removeTargetValue ??
            twoPointersConfigRef.current.removeTargetValue,
          arrayBText: matched?.arrayB
            ? matched.arrayB.join(", ")
            : twoPointersConfigRef.current.arrayBText,
          textInput: matched?.textInput ?? twoPointersConfigRef.current.textInput,
          palindromeNormalize:
            matched?.palindromeNormalize ??
            twoPointersConfigRef.current.palindromeNormalize,
          sortAndSearch:
            matched?.sortAndSearch ?? twoPointersConfigRef.current.sortAndSearch,
          findAllMatches:
            matched?.findAllMatches ??
            twoPointersConfigRef.current.findAllMatches,
          uniqueTriplets:
            matched?.uniqueTriplets ??
            twoPointersConfigRef.current.uniqueTriplets,
          reversalStrategy:
            matched?.reversalStrategy ??
            twoPointersConfigRef.current.reversalStrategy,
          mergeDirection:
            matched?.mergeDirection ??
            twoPointersConfigRef.current.mergeDirection,
          intersectionMode:
            matched?.intersectionMode ??
            twoPointersConfigRef.current.intersectionMode,
          nextIndicesText: matched?.nextIndices
            ? matched.nextIndices.join(", ")
            : twoPointersConfigRef.current.nextIndicesText,
          cycleStartIndex:
            matched?.cycleStartIndex ??
            twoPointersConfigRef.current.cycleStartIndex,
        }
        twoPointersConfigRef.current = nextCfg
        setTwoPointersConfig(nextCfg)
        if (matched?.mode) {
          setSelectedVariant(nextMode)
        }
        return
      }
      if (definition?.id === "sliding-window") {
        const matched = getSlidingWindowPresetInput(presetId)
        const nextMode = normalizeSlidingWindowMode(matched?.mode ?? selectedVariant)
        const nextCfg = {
          ...slidingWindowConfigRef.current,
          mode: nextMode,
          variant: (matched?.variant ??
            slidingWindowConfigRef.current.variant) as SlidingWindowVariant,
          windowSize:
            matched?.windowSize ?? slidingWindowConfigRef.current.windowSize,
          targetSum:
            matched?.targetSum ?? slidingWindowConfigRef.current.targetSum,
          distinctLimit:
            matched?.distinctLimit ??
            slidingWindowConfigRef.current.distinctLimit,
          budgetK: matched?.budgetK ?? slidingWindowConfigRef.current.budgetK,
          textInput:
            matched?.textInput ?? slidingWindowConfigRef.current.textInput,
          patternInput:
            matched?.patternInput ??
            slidingWindowConfigRef.current.patternInput,
        }
        slidingWindowConfigRef.current = nextCfg
        setSlidingWindowConfig(nextCfg)
        if (matched?.mode) {
          setSelectedVariant(nextMode)
        }
        return
      }
      if (definition?.id === "kadane") {
        const matched = getKadanePresetInput(presetId)
        const nextMode = (matched?.mode ?? kadaneConfigRef.current.mode) as KadaneMode
        const nextCfg = {
          mode: nextMode,
          variant: (matched?.variant ??
            (nextMode === "maximum-circular-subarray"
              ? "space-optimized"
              : kadaneConfigRef.current.variant)) as KadaneVariant,
          subarrayPolicy: (matched?.subarrayPolicy ??
            (nextMode === "maximum-circular-subarray"
              ? "nonempty"
              : kadaneConfigRef.current.subarrayPolicy)) as SubarrayPolicy,
        }
        kadaneConfigRef.current = nextCfg
        setKadaneConfig(nextCfg)
        if (matched?.mode) {
          setSelectedVariant(nextMode)
        }
        return
      }
      if (definition?.id === "dutch-national-flag") {
        const matched = getDNFPresetInput(presetId)
        const nextMode = (matched?.mode ?? dnfConfigRef.current.mode) as DNFMode
        const nextVariant = (matched?.variant ??
          (nextMode === "partition-around-pivot" &&
          dnfConfigRef.current.variant === "counting-overwrite"
            ? "canonical"
            : dnfConfigRef.current.variant)) as DNFVariant
        const nextCfg = {
          mode: nextMode,
          variant: nextVariant,
          pivot: nextMode === "sort-three-values" ? 1 : (matched?.pivot ?? dnfConfigRef.current.pivot),
        }
        dnfConfigRef.current = nextCfg
        setDnfConfig(nextCfg)
        setSelectedVariant(nextVariant)
        return
      }
      if (definition?.id === "array-rotation") {
        const matched = getArrayRotationPreset(presetId)
        const nextCapacity =
          matched?.capacity ??
          Math.max(ARRAY_ROTATION_CLASSIC_CAPACITY, generated.length)
        const nextStrategy = normalizeRotationStrategy(
          matched?.strategy ?? selectedVariant,
        )
        const nextDirection = normalizeRotationDirection(
          matched?.direction ?? rotationConfigRef.current.direction,
        )
        const nextDistance =
          matched?.distance ?? rotationConfigRef.current.distance
        const nextCfg = {
          capacity: nextCapacity,
          distance: nextDistance,
          direction: nextDirection,
          strategy: nextStrategy,
        }
        rotationConfigRef.current = nextCfg
        setRotationConfig(nextCfg)
        if (matched?.strategy) {
          setSelectedVariant(nextStrategy)
        }
        return
      }
      if (definition?.id === "array-reversal") {
        const matched = getArrayReversalPreset(presetId)
        const nextCapacity =
          matched?.capacity ?? Math.max(8, generated.length)
        const nextStrategy = normalizeReversalStrategy(
          matched?.strategy ?? selectedVariant,
        )
        const matchedRange = matched?.rangeMode
        const nextRangeKind: "full" | "partial" =
          generated.length > 0 && matchedRange?.kind === "partial"
            ? "partial"
            : "full"
        const nextStart =
          nextRangeKind === "partial" && matchedRange?.kind === "partial"
            ? matchedRange.start
            : 0
        const nextEnd =
          nextRangeKind === "partial" && matchedRange?.kind === "partial"
            ? matchedRange.end
            : Math.max(0, generated.length - 1)
        const nextCfg = {
          capacity: nextCapacity,
          strategy: nextStrategy,
          rangeKind: nextRangeKind,
          rangeStart: nextStart,
          rangeEnd: nextEnd,
        }
        reversalConfigRef.current = nextCfg
        setReversalConfig(nextCfg)
        if (matched?.strategy) {
          setSelectedVariant(nextStrategy)
        }
        return
      }
      if (definition?.id === "array-deletion") {
        const matched = getArrayDeletionPreset(presetId)
        const nextCapacity =
          matched?.capacity ?? Math.max(8, generated.length)
        const matchedOp = matched?.operation
        const nextMode: DeletionMode = matchedOp
          ? matchedOp.kind === "index"
            ? "index"
            : matchedOp.occurrence === "first"
              ? "first-occurrence"
              : "all-occurrences"
          : generated.length > 0
            ? deletionConfigRef.current.deletionMode
            : "first-occurrence"
        const nextIdx =
          matchedOp?.kind === "index"
            ? matchedOp.index
            : generated.length > 0
              ? Math.floor(generated.length / 2)
              : 0
        const nextTarget =
          matchedOp?.kind === "value"
            ? matchedOp.value
            : generated[0] ?? ARRAY_DELETION_INPUT_LIMITS.defaultTargetValue
        const nextStorageMode =
          matched?.storageMode ?? normalizeDeletionStorageMode(selectedVariant)
        const nextShrink =
          nextStorageMode === "dynamic"
            ? normalizeShrinkPolicy(
                matched?.shrinkPolicy ?? deletionConfigRef.current.shrinkPolicy,
              )
            : "disabled"
        const nextPresetPos: DeletionPositionPreset =
          nextIdx === 0
            ? "beginning"
            : nextIdx === Math.max(0, generated.length - 1)
              ? "end"
              : nextIdx === Math.floor(generated.length / 2)
                ? "middle"
                : "custom"
        const nextCfg = {
          capacity: nextCapacity,
          deletionMode: nextMode,
          deletionIndex: nextIdx,
          targetValue: nextTarget,
          shrinkPolicy: nextShrink,
          positionPreset: nextPresetPos,
        }
        deletionConfigRef.current = nextCfg
        setDeletionConfig(nextCfg)
        if (matched?.storageMode) {
          setSelectedVariant(nextStorageMode)
        }
        return
      }
      if (definition?.id === "array-insertion") {
        const matched = getArrayInsertionPreset(presetId)
        const nextCapacity =
          matched?.capacity ?? Math.max(8, generated.length)
        const nextIndex =
          matched?.insertionIndex ?? Math.floor(generated.length / 2)
        const nextValue = matched?.insertionValue ?? ARRAY_INSERTION_CLASSIC_VALUE
        const nextMode = matched?.storageMode ?? normalizeStorageMode(selectedVariant)
        const nextPresetPos: InsertionPositionPreset =
          nextIndex === 0
            ? "beginning"
            : nextIndex === generated.length
              ? "end"
              : nextIndex === Math.floor(generated.length / 2)
                ? "middle"
                : "custom"
        const nextCfg = {
          capacity: nextCapacity,
          insertionIndex: nextIndex,
          insertionValue: nextValue,
          positionPreset: nextPresetPos,
        }
        insertionConfigRef.current = nextCfg
        setInsertionConfig(nextCfg)
        if (matched?.storageMode) {
          setSelectedVariant(nextMode)
        }
        return
      }
      if (definition?.id === "linked-list-traversal") {
        const matched = getLinkedListTraversalPreset(presetId)
        const nextKind = normalizeLinkedListKind(
          matched?.kind ?? linkedListConfigRef.current.kind,
        )
        const nextDir = normalizeLinkedListDirection(
          matched?.direction ?? linkedListConfigRef.current.direction,
          nextKind,
        )
        const nextLimit =
          matched?.visitLimit ?? linkedListConfigRef.current.visitLimit
        const nextCfg = {
          kind: nextKind,
          direction: nextDir,
          visitLimit: nextLimit,
        }
        linkedListConfigRef.current = nextCfg
        setLinkedListConfig(nextCfg)
        if (matched?.operation) {
          setSelectedVariant(matched.operation)
        }
        if (matched?.target !== undefined) {
          draftTargetRef.current = matched.target
          setDraftTarget(matched.target)
        }
        return
      }
      if (definition?.id === "linked-list-insertion") {
        const matched = getLinkedListInsertionPreset(presetId)
        const nextKind = normalizeLinkedListKind(
          matched?.kind ?? llMutationConfigRef.current.kind,
        )
        const nextCfg = {
          ...llMutationConfigRef.current,
          kind: nextKind,
          insertValue: matched?.insertValue ?? llMutationConfigRef.current.insertValue,
          insertIndex: matched?.insertIndex ?? llMutationConfigRef.current.insertIndex,
          selectedNodeId: matched?.selectedNodeId ?? llMutationConfigRef.current.selectedNodeId,
        }
        llMutationConfigRef.current = nextCfg
        setLlMutationConfig(nextCfg)
        if (matched?.mode) setSelectedVariant(matched.mode)
        if (matched?.target !== undefined) {
          draftTargetRef.current = matched.target
          setDraftTarget(matched.target)
        }
        return
      }
      if (definition?.id === "linked-list-deletion") {
        const matched = getLinkedListDeletionPreset(presetId)
        const nextKind = normalizeLinkedListKind(
          matched?.kind ?? llMutationConfigRef.current.kind,
        )
        const nextCfg = {
          ...llMutationConfigRef.current,
          kind: nextKind,
          deleteIndex: matched?.deleteIndex ?? llMutationConfigRef.current.deleteIndex,
        }
        llMutationConfigRef.current = nextCfg
        setLlMutationConfig(nextCfg)
        if (matched?.mode) setSelectedVariant(matched.mode)
        if (matched?.target !== undefined) {
          draftTargetRef.current = matched.target
          setDraftTarget(matched.target)
        }
        return
      }
      if (definition?.id === "linked-list-reversal") {
        const matched = getLinkedListReversalPreset(presetId)
        const nextKind = normalizeLinkedListKind(
          matched?.kind ?? llMutationConfigRef.current.kind,
        )
        const nextCfg = {
          ...llMutationConfigRef.current,
          kind: nextKind,
          sublistStart: matched?.sublistStart ?? 0,
          sublistEnd: matched?.sublistEnd ?? matched?.values.length ?? draftValues.length,
        }
        llMutationConfigRef.current = nextCfg
        setLlMutationConfig(nextCfg)
        if (matched?.mode) setSelectedVariant(matched.mode)
        return
      }
      if (definition?.id === "find-middle-node") {
        const matched = getFindMiddleNodePreset(presetId)
        const nextKind = normalizeLinkedListKind(
          matched?.kind ?? llPointerConfigRef.current.kind,
        )
        const nextCfg = {
          ...llPointerConfigRef.current,
          kind: nextKind,
          policy: normalizeFindMiddlePolicy(matched?.policy ?? llPointerConfigRef.current.policy),
          cycleEnabled: false,
          cycleEntryIndex: null,
        }
        llPointerConfigRef.current = nextCfg
        setLlPointerConfig(nextCfg)
        if (matched?.strategy) setSelectedVariant(matched.strategy)
        return
      }
      if (definition?.id === "cycle-detection") {
        const matched = getCycleDetectionPreset(presetId)
        const nextKind = normalizeLinkedListKind(
          matched?.kind ?? llPointerConfigRef.current.kind,
        )
        const nextCfg = {
          ...llPointerConfigRef.current,
          kind: nextKind,
          analysisMode: normalizeCycleDetectionAnalysisMode(
            matched?.analysisMode ?? llPointerConfigRef.current.analysisMode,
          ),
          cycleEnabled: matched?.cycleEnabled ?? false,
          cycleEntryIndex: matched?.cycleEntryIndex ?? null,
        }
        llPointerConfigRef.current = nextCfg
        setLlPointerConfig(nextCfg)
        if (matched?.strategy) setSelectedVariant(matched.strategy)
        return
      }
      if (definition?.id === "cycle-removal") {
        const matched = getCycleRemovalPreset(presetId)
        const nextKind = normalizeLinkedListKind(
          matched?.kind ?? llPointerConfigRef.current.kind,
        )
        const nextCfg = {
          ...llPointerConfigRef.current,
          kind: nextKind,
          cycleEnabled: matched?.cycleEnabled ?? false,
          cycleEntryIndex: matched?.cycleEntryIndex ?? null,
        }
        llPointerConfigRef.current = nextCfg
        setLlPointerConfig(nextCfg)
        setCircularConfirm(false)
        circularConfirmRef.current = false
        return
      }
      if (definition?.id === "merge-sorted-linked-lists") {
        const matched = getMergeSortedPreset(presetId)
        const nextCfg = {
          ...llMultiConfigRef.current,
          kind: "singly" as LinkedListKind,
          valuesA: [...(matched?.valuesA ?? MERGE_SORTED_CLASSIC_A)],
          valuesB: [...(matched?.valuesB ?? MERGE_SORTED_CLASSIC_B)],
        }
        llMultiConfigRef.current = nextCfg
        setLlMultiConfig(nextCfg)
        if (matched?.strategy) setSelectedVariant(matched.strategy)
        return
      }
      if (definition?.id === "remove-nth-node-from-end") {
        const matched = getRemoveNthPreset(presetId)
        const nextCfg = {
          ...llMultiConfigRef.current,
          kind: "singly" as LinkedListKind,
          valuesA: [...(matched?.values ?? REMOVE_NTH_CLASSIC_VALUES)],
          requestedN: matched?.requestedN ?? REMOVE_NTH_LIMITS.defaultN,
        }
        llMultiConfigRef.current = nextCfg
        setLlMultiConfig(nextCfg)
        if (matched?.strategy) setSelectedVariant(matched.strategy)
        return
      }
      if (definition?.id === "intersection-of-linked-lists") {
        const matched = getIntersectionPreset(presetId)
        const nextCfg = {
          ...llMultiConfigRef.current,
          kind: "singly" as LinkedListKind,
          valuesA: [...(matched?.prefixA ?? INTERSECTION_CLASSIC_PREFIX_A)],
          valuesB: [...(matched?.prefixB ?? INTERSECTION_CLASSIC_PREFIX_B)],
          sharedSuffix: [...(matched?.sharedSuffix ?? INTERSECTION_CLASSIC_SHARED)],
        }
        llMultiConfigRef.current = nextCfg
        setLlMultiConfig(nextCfg)
        if (matched?.strategy) setSelectedVariant(matched.strategy)
        return
      }
      if (definition?.id === "array-traversal") {
        const matched = getArrayTraversalPreset(presetId)
        if (matched?.direction) {
          traversalDirectionRef.current = matched.direction
          setTraversalDirection(matched.direction)
        }
        if (matched?.stride !== undefined) {
          traversalStrideRef.current = matched.stride
          setTraversalStride(matched.stride)
        }
        if (matched?.operation) {
          setSelectedVariant(matched.operation)
        }
        if (matched?.target !== undefined) {
          draftTargetRef.current = matched.target
          setDraftTarget(matched.target)
        }
        return
      }
      if (definition?.id === "hash-based-search") {
        const matched = getHashSearchPreset(presetId)
        let nextTarget = matched?.target ?? HASH_SEARCH_CLASSIC_TARGET
        if (!matched && generated.length > 0) {
          nextTarget =
            presetId === "target-absent"
              ? Math.max(...generated) + 7
              : (generated[Math.floor(generated.length / 2)] ?? HASH_SEARCH_CLASSIC_TARGET)
        }
        draftTargetRef.current = nextTarget
        setDraftTarget(nextTarget)
        return
      }
      if (definition?.id === "exponential-search") {
        const matched = EXPONENTIAL_SEARCH_SCENARIO_PRESETS.find(
          (p) => p.presetId === presetId || p.id === presetId,
        )
        let nextTarget = matched?.target ?? EXPONENTIAL_SEARCH_CLASSIC_TARGET
        if (presetId === "target-beginning") {
          nextTarget = generated[0] ?? 10
        } else if (presetId === "target-near-beginning") {
          nextTarget =
            generated[Math.min(2, Math.max(0, generated.length - 1))] ?? 30
        } else if (presetId === "target-at-bound") {
          nextTarget =
            generated[Math.min(4, Math.max(0, generated.length - 1))] ?? 50
        } else if (presetId === "target-between-bounds") {
          nextTarget =
            generated[Math.min(5, Math.max(0, generated.length - 1))] ?? 60
        } else if (presetId === "target-below-min") {
          nextTarget = (generated[0] ?? 10) - 5
        } else if (presetId === "target-above-max") {
          nextTarget = (generated[Math.max(0, generated.length - 1)] ?? 50) + 50
        } else if (
          generated.length > 0 &&
          !matched &&
          !generated.includes(nextTarget)
        ) {
          nextTarget =
            generated[Math.floor((generated.length * 2) / 3)] ??
            EXPONENTIAL_SEARCH_CLASSIC_TARGET
        }
        draftTargetRef.current = nextTarget
        setDraftTarget(nextTarget)
        return
      }
      if (definition?.id !== "linear-search") return
      let nextTarget = draftTargetRef.current
      if (presetId === "target-beginning") {
        nextTarget = generated[0] ?? LINEAR_SEARCH_CLASSIC_TARGET
      } else if (presetId === "target-middle") {
        nextTarget =
          generated[Math.floor(generated.length / 2)] ??
          LINEAR_SEARCH_CLASSIC_TARGET
      } else if (presetId === "target-end") {
        nextTarget =
          generated[Math.max(0, generated.length - 1)] ??
          LINEAR_SEARCH_CLASSIC_TARGET
      } else if (presetId === "target-absent") {
        const maxItem = generated.length > 0 ? Math.max(...generated) : 0
        nextTarget = Math.min(999, Math.max(999, maxItem + 1))
      } else if (presetId === "multiple-occurrences") {
        nextTarget = generated[1] ?? generated[0] ?? 5
      } else if (presetId === "classic-unsorted") {
        nextTarget = LINEAR_SEARCH_CLASSIC_TARGET
      } else if (generated.length > 0 && !generated.includes(nextTarget)) {
        nextTarget = generated[Math.floor(generated.length / 2)] ?? nextTarget
      }
      draftTargetRef.current = nextTarget
      setDraftTarget(nextTarget)
    },
    [definition, draftValues.length, selectedVariant],
  )

  const handleLoadBinarySearchScenario = useCallback(
    (
      values: number[],
      target: number,
      mode?: BinarySearchMode,
      implementation?: BinarySearchImplementation,
    ) => {
      controller.pause()
      workerClient.cancelActive("Scenario preset loaded.")
      const nextMode = mode ?? normalizeBinarySearchMode(selectedVariant)
      const nextImpl = implementation ?? binaryImplementationRef.current
      setSelectedVariant(nextMode)
      setBinaryImplementation(nextImpl)
      binaryImplementationRef.current = nextImpl
      setDraftValues(values)
      draftTargetRef.current = target
      setDraftTarget(target)
      setExternalDraftVersion((v) => v + 1)
      void runTrace(
        values,
        seed,
        nextMode,
        undefined,
        undefined,
        target,
        nextImpl,
      )
    },
    [controller, runTrace, seed, selectedVariant, workerClient],
  )

  const handleBinaryImplChange = useCallback(
    (nextImpl: BinarySearchImplementation) => {
      controller.pause()
      workerClient.cancelActive("Implementation mode changed.")
      binaryImplementationRef.current = nextImpl
      setBinaryImplementation(nextImpl)
      const bsMode = normalizeBinarySearchMode(selectedVariant)
      if (!isSupportedBinarySearchCombination(bsMode, nextImpl)) {
        controller.clearTrace("idle")
        setGeneratingCount(null)
        return
      }
      void runTrace(
        draftValues,
        seed,
        selectedVariant,
        undefined,
        undefined,
        draftTargetRef.current,
        nextImpl,
      )
    },
    [controller, draftValues, runTrace, seed, selectedVariant, workerClient],
  )

  const handleLoadJumpSearchScenario = useCallback(
    (
      values: number[],
      target: number,
      strategy?: "automatic" | "custom",
      customStep?: number,
    ) => {
      controller.pause()
      workerClient.cancelActive("Scenario preset loaded.")
      const nextStrategy = strategy ?? normalizeJumpStrategy(selectedVariant)
      const nextStep =
        customStep ??
        (values.length > 0
          ? Math.max(1, Math.floor(Math.sqrt(values.length)))
          : 1)
      setSelectedVariant(nextStrategy)
      setJumpCustomSize(nextStep)
      jumpCustomSizeRef.current = nextStep
      setDraftValues(values)
      draftTargetRef.current = target
      setDraftTarget(target)
      setExternalDraftVersion((v) => v + 1)
      void runTrace(
        values,
        seed,
        nextStrategy,
        undefined,
        undefined,
        target,
        undefined,
        nextStep,
      )
    },
    [controller, runTrace, seed, selectedVariant, workerClient],
  )

  const handleLoadInterpolationSearchScenario = useCallback(
    (
      values: number[],
      target: number,
      mode?: "any-match" | "first-occurrence",
    ) => {
      controller.pause()
      workerClient.cancelActive("Scenario preset loaded.")
      const nextMode = mode ?? normalizeInterpolationSearchMode(selectedVariant)
      setSelectedVariant(nextMode)
      setDraftValues(values)
      draftTargetRef.current = target
      setDraftTarget(target)
      setExternalDraftVersion((v) => v + 1)
      void runTrace(values, seed, nextMode, undefined, undefined, target)
    },
    [controller, runTrace, seed, selectedVariant, workerClient],
  )

  const handleLoadExponentialSearchScenario = useCallback(
    (
      values: number[],
      target: number,
      mode?: "any-match" | "first-occurrence",
    ) => {
      controller.pause()
      workerClient.cancelActive("Scenario preset loaded.")
      const nextMode = mode ?? normalizeExponentialSearchMode(selectedVariant)
      setSelectedVariant(nextMode)
      setDraftValues(values)
      draftTargetRef.current = target
      setDraftTarget(target)
      setExternalDraftVersion((v) => v + 1)
      void runTrace(values, seed, nextMode, undefined, undefined, target)
    },
    [controller, runTrace, seed, selectedVariant, workerClient],
  )

  const handleLoadFibonacciSearchScenario = useCallback(
    (
      values: number[],
      target: number,
      mode?: "any-match" | "first-occurrence",
    ) => {
      controller.pause()
      workerClient.cancelActive("Scenario preset loaded.")
      const nextMode = mode ?? normalizeFibonacciSearchMode(selectedVariant)
      setSelectedVariant(nextMode)
      setDraftValues(values)
      draftTargetRef.current = target
      setDraftTarget(target)
      setExternalDraftVersion((v) => v + 1)
      void runTrace(values, seed, nextMode, undefined, undefined, target)
    },
    [controller, runTrace, seed, selectedVariant, workerClient],
  )

  const handleLoadTernarySearchScenario = useCallback(
    (
      values: number[],
      target: number,
      mode?: "any-match" | "first-occurrence",
    ) => {
      controller.pause()
      workerClient.cancelActive("Scenario preset loaded.")
      const nextMode = mode ?? normalizeTernarySearchMode(selectedVariant)
      setSelectedVariant(nextMode)
      setDraftValues(values)
      draftTargetRef.current = target
      setDraftTarget(target)
      setExternalDraftVersion((v) => v + 1)
      void runTrace(values, seed, nextMode, undefined, undefined, target)
    },
    [controller, runTrace, seed, selectedVariant, workerClient],
  )

  const handleLoadHashSearchScenario = useCallback(
    (
      values: number[],
      target: number,
      strategy?: "separate-chaining" | "linear-probing",
    ) => {
      controller.pause()
      workerClient.cancelActive("Scenario preset loaded.")
      const nextStrategy =
        strategy ?? normalizeHashSearchStrategy(selectedVariant)
      setSelectedVariant(nextStrategy)
      setDraftValues(values)
      draftTargetRef.current = target
      setDraftTarget(target)
      setExternalDraftVersion((v) => v + 1)
      void runTrace(values, seed, nextStrategy, undefined, undefined, target)
    },
    [controller, runTrace, seed, selectedVariant, workerClient],
  )

  const handleDeletionConfigChange = useCallback(
    (nextCfg: {
      capacity: number
      deletionMode: DeletionMode
      deletionIndex: number
      targetValue: number
      shrinkPolicy: ShrinkPolicy
      positionPreset: DeletionPositionPreset
    }) => {
      deletionConfigRef.current = nextCfg
      setDeletionConfig(nextCfg)
    },
    [],
  )

  const handleReversalConfigChange = useCallback(
    (nextCfg: {
      capacity: number
      strategy: ReversalStrategy
      rangeKind: "full" | "partial"
      rangeStart: number
      rangeEnd: number
    }) => {
      reversalConfigRef.current = nextCfg
      setReversalConfig(nextCfg)
    },
    [],
  )

  const handleRotationConfigChange = useCallback(
    (nextCfg: {
      capacity: number
      distance: number
      direction: RotationDirection
      strategy: RotationStrategy
    }) => {
      rotationConfigRef.current = nextCfg
      setRotationConfig(nextCfg)
    },
    [],
  )

  const handlePrefixConfigChange = useCallback(
    (nextCfg: {
      mode: PrefixSumMode
      representation: PrefixRepresentation
      capacity: number
      queryLeft: number
      queryRight: number
      queries: RangeQuerySpec[]
      frequencyTarget: number
      targetK: number
      subarrayStrategy: PrefixSubarrayStrategy
      matrixText: string
      rectTop: number
      rectLeft: number
      rectBottom: number
      rectRight: number
    }) => {
      prefixConfigRef.current = nextCfg
      setPrefixConfig(nextCfg)
      const parsedMat = parsePrefixMatrixText(nextCfg.matrixText)
      const nextVersion = computePrefixInputVersion({
        mode: nextCfg.mode,
        representation: nextCfg.representation,
        values: draftValues,
        frequencyTarget: nextCfg.frequencyTarget,
        matrix: parsedMat.ok ? parsedMat.matrix : [],
      })
      if (
        prefixSnapshotRef.current &&
        prefixSnapshotRef.current.inputVersion !== nextVersion
      ) {
        prefixSnapshotRef.current = null
      }
      if (
        prefixMatrixSnapshotRef.current &&
        prefixMatrixSnapshotRef.current.inputVersion !== nextVersion
      ) {
        prefixMatrixSnapshotRef.current = null
      }
      setPrefixHasSnapshot(
        Boolean(
          (nextCfg.mode === "matrix-prefix" && prefixMatrixSnapshotRef.current) ||
            (nextCfg.mode !== "matrix-prefix" && prefixSnapshotRef.current),
        ),
      )
    },
    [draftValues],
  )

  const handleExecutePrefixQueryOnly = useCallback(() => {
    controller.pause()
    workerClient.cancelActive("Running prefix query on built snapshot.")
    const cfg = {
      ...prefixConfigRef.current,
      useCachedSnapshot: true,
    }
    void runTrace(
      draftValues,
      seed,
      cfg.mode,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      cfg,
    )
  }, [controller, draftValues, runTrace, seed, workerClient])

  const handleLoadPrefixSumScenario = useCallback(
    (params: {
      mode: PrefixSumMode
      representation: PrefixRepresentation
      values: number[]
      capacity: number
      query?: RangeQuerySpec
      frequencyTarget?: number
      targetK?: number
      matrix?: readonly (readonly number[])[]
      rectangle?: RectangleQuerySpec
    }) => {
      controller.pause()
      workerClient.cancelActive("Prefix Sum scenario loaded.")
      const nextMode = normalizePrefixMode(params.mode)
      const nextRep = normalizePrefixRepresentation(params.representation)
      setSelectedVariant(nextMode)
      const prev = prefixConfigRef.current
      const maxIdx = Math.max(0, params.values.length - 1)
      const nextCfg = {
        ...prev,
        mode: nextMode,
        representation: nextRep,
        capacity: Math.max(params.values.length, params.capacity),
        queryLeft: Math.min(params.query?.left ?? prev.queryLeft, maxIdx),
        queryRight: Math.min(params.query?.right ?? prev.queryRight, maxIdx),
        frequencyTarget: params.frequencyTarget ?? prev.frequencyTarget,
        targetK: params.targetK ?? prev.targetK,
        matrixText: params.matrix
          ? params.matrix.map((row) => row.join(" ")).join("; ")
          : prev.matrixText,
        rectTop: params.rectangle?.top ?? prev.rectTop,
        rectLeft: params.rectangle?.left ?? prev.rectLeft,
        rectBottom: params.rectangle?.bottom ?? prev.rectBottom,
        rectRight: params.rectangle?.right ?? prev.rectRight,
      }
      prefixSnapshotRef.current = null
      prefixMatrixSnapshotRef.current = null
      setPrefixHasSnapshot(false)
      prefixConfigRef.current = nextCfg
      setPrefixConfig(nextCfg)
      setDraftValues(params.values)
      setExternalDraftVersion((v) => v + 1)
      void runTrace(
        params.values,
        seed,
        nextMode,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        nextCfg,
      )
    },
    [controller, runTrace, seed, workerClient],
  )

  const handleSuffixConfigChange = useCallback(
    (nextCfg: {
      mode: SuffixSumMode
      representation: SuffixRepresentation
      equilibriumStrategy: EquilibriumStrategy
      equilibriumTarget: EquilibriumTarget
      productStrategy: ProductStrategy
      capacity: number
      queryLeft: number
      queryRight: number
      queries: RangeQuerySpec[]
      frequencyTarget: number
      splitBoundary: number
    }) => {
      suffixConfigRef.current = nextCfg
      setSuffixConfig(nextCfg)
      const nextVersion = computeSuffixInputVersion({
        mode: nextCfg.mode,
        representation: nextCfg.representation,
        values: draftValues,
        frequencyTarget: nextCfg.frequencyTarget,
        equilibriumStrategy: nextCfg.equilibriumStrategy,
        productStrategy: nextCfg.productStrategy,
      })
      if (
        suffixSnapshotRef.current &&
        suffixSnapshotRef.current.inputVersion !== nextVersion
      ) {
        suffixSnapshotRef.current = null
      }
      setSuffixHasSnapshot(Boolean(suffixSnapshotRef.current))
    },
    [draftValues],
  )

  const handleExecuteSuffixQueryOnly = useCallback(() => {
    controller.pause()
    workerClient.cancelActive("Running suffix query on built snapshot.")
    const cfg = {
      ...suffixConfigRef.current,
      useCachedSnapshot: true,
    }
    void runTrace(
      draftValues,
      seed,
      cfg.mode,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      cfg,
    )
  }, [controller, draftValues, runTrace, seed, workerClient])

  const handleLoadSuffixSumScenario = useCallback(
    (params: {
      mode: SuffixSumMode
      representation: SuffixRepresentation
      values: number[]
      capacity: number
      query?: RangeQuerySpec
      frequencyTarget?: number
      equilibriumStrategy?: EquilibriumStrategy
      equilibriumTarget?: EquilibriumTarget
      productStrategy?: ProductStrategy
    }) => {
      controller.pause()
      workerClient.cancelActive("Suffix Sum scenario loaded.")
      const nextMode = normalizeSuffixMode(params.mode)
      const nextRep = normalizeSuffixRepresentation(params.representation)
      setSelectedVariant(nextMode)
      const prev = suffixConfigRef.current
      const maxIdx = Math.max(0, params.values.length - 1)
      const nextCfg = {
        ...prev,
        mode: nextMode,
        representation: nextRep,
        capacity: Math.max(params.values.length, params.capacity),
        queryLeft: Math.min(params.query?.left ?? prev.queryLeft, maxIdx),
        queryRight: Math.min(params.query?.right ?? prev.queryRight, maxIdx),
        frequencyTarget: params.frequencyTarget ?? prev.frequencyTarget,
        equilibriumStrategy: normalizeEquilibriumStrategy(
          params.equilibriumStrategy ?? prev.equilibriumStrategy,
        ),
        equilibriumTarget: normalizeEquilibriumTarget(
          params.equilibriumTarget ?? prev.equilibriumTarget,
        ),
        productStrategy: normalizeProductStrategy(
          params.productStrategy ?? prev.productStrategy,
        ),
      }
      suffixSnapshotRef.current = null
      setSuffixHasSnapshot(false)
      suffixConfigRef.current = nextCfg
      setSuffixConfig(nextCfg)
      setDraftValues(params.values)
      setExternalDraftVersion((v) => v + 1)
      void runTrace(
        params.values,
        seed,
        nextMode,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        nextCfg,
      )
    },
    [controller, runTrace, seed, workerClient],
  )

  const handleDifferenceConfigChange = useCallback(
    (nextCfg: {
      mode: DifferenceArrayMode
      representation: DifferenceRepresentation
      endpointConvention: EndpointConvention
      capacity: number
      updates: RangeUpdateSpec[]
      deferredReconstruction: boolean
      reconstructAtEnd: boolean
      matrixText: string
      rectangles: RectangleUpdateSpec[]
    }) => {
      differenceConfigRef.current = nextCfg
      setDifferenceConfig(nextCfg)
      setDifferenceRedoStack([])
    },
    [],
  )

  const handleTwoPointersConfigChange = useCallback(
    (nextCfg: typeof twoPointersConfig) => {
      twoPointersConfigRef.current = nextCfg
      setTwoPointersConfig(nextCfg)
    },
    [],
  )

  const handleSlidingWindowConfigChange = useCallback(
    (nextCfg: typeof slidingWindowConfig) => {
      slidingWindowConfigRef.current = nextCfg
      setSlidingWindowConfig(nextCfg)
    },
    [],
  )

  const handleKadaneConfigChange = useCallback(
    (nextCfg: typeof kadaneConfig) => {
      kadaneConfigRef.current = nextCfg
      setKadaneConfig(nextCfg)
      void runTrace(
        draftValues,
        seed,
        selectedVariant,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        nextCfg,
      )
    },
    [draftValues, runTrace, seed, selectedVariant],
  )

  const handleDnfConfigChange = useCallback(
    (nextCfgInput: typeof dnfConfig) => {
      const nextCfg = { ...nextCfgInput }
      let nextVals = draftValues
      if (
        nextCfg.mode === "sort-three-values" &&
        nextVals.some((v) => v !== 0 && v !== 1 && v !== 2)
      ) {
        nextVals = [...DNF_CLASSIC_VALUES]
        setDraftValues(nextVals)
        setExternalDraftVersion((v) => v + 1)
      }
      if (nextCfg.mode === "sort-three-values") {
        nextCfg.pivot = 1
      }
      if (
        nextCfg.mode === "partition-around-pivot" &&
        nextCfg.variant === "counting-overwrite"
      ) {
        nextCfg.variant = "canonical"
        setSelectedVariant("canonical")
      }
      dnfConfigRef.current = nextCfg
      setDnfConfig(nextCfg)
      void runTrace(
        nextVals,
        seed,
        nextCfg.variant,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        nextCfg,
      )
    },
    [draftValues, runTrace, seed],
  )

  const handleLinkedListConfigChange = useCallback(
    (nextCfgInput: typeof linkedListConfig) => {
      const safeKind = normalizeLinkedListKind(nextCfgInput.kind)
      const safeDir = normalizeLinkedListDirection(
        nextCfgInput.direction,
        safeKind,
      )
      const nextCfg = {
        kind: safeKind,
        direction: safeDir,
        visitLimit: Math.max(
          LINKED_LIST_TRAVERSAL_LIMITS.minVisitLimit,
          Math.min(
            LINKED_LIST_TRAVERSAL_LIMITS.maxVisitLimit,
            Math.trunc(nextCfgInput.visitLimit),
          ),
        ),
      }
      controller.pause()
      workerClient.cancelActive("Linked list configuration changed.")
      linkedListConfigRef.current = nextCfg
      setLinkedListConfig(nextCfg)
      void runTrace(
        draftValues,
        seed,
        selectedVariant,
        undefined,
        undefined,
        draftTargetRef.current,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        nextCfg,
      )
    },
    [controller, draftValues, runTrace, seed, selectedVariant, workerClient],
  )

  const handleLinkedListMutationConfigChange = useCallback(
    (nextPartial: {
      kind: LinkedListKind
      insertValue?: number
      insertIndex?: number
      deleteIndex?: number
      target?: number
      selectedNodeId?: string | null
      sublistStart?: number
      sublistEnd?: number
    }) => {
      const safeKind = normalizeLinkedListKind(nextPartial.kind)
      const prev = llMutationConfigRef.current
      const nextCfg = {
        kind: safeKind,
        insertValue: nextPartial.insertValue ?? prev.insertValue,
        insertIndex: nextPartial.insertIndex ?? prev.insertIndex,
        deleteIndex: nextPartial.deleteIndex ?? prev.deleteIndex,
        selectedNodeId:
          nextPartial.selectedNodeId !== undefined
            ? nextPartial.selectedNodeId
            : prev.selectedNodeId,
        sublistStart: nextPartial.sublistStart ?? prev.sublistStart,
        sublistEnd: nextPartial.sublistEnd ?? prev.sublistEnd,
      }
      controller.pause()
      workerClient.cancelActive("Linked list mutation configuration changed.")
      llMutationConfigRef.current = nextCfg
      setLlMutationConfig(nextCfg)
      let nextVar = selectedVariant
      if (definition?.id === "linked-list-reversal") {
        const norm = normalizeLinkedListReversalMode(selectedVariant, safeKind)
        if (!isReversalModeCompatibleWithKind(norm, safeKind)) {
          nextVar = defaultReversalModeForKind(safeKind)
          setSelectedVariant(nextVar)
        }
      }
      committedInputVersionRef.current += 1
      setCommittedInputVersion(committedInputVersionRef.current)
      setAppliedTraceVersion(null)
      void runTrace(
        draftValues,
        seed,
        nextVar,
        undefined,
        undefined,
        draftTargetRef.current,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        nextCfg,
      )
    },
    [controller, definition?.id, draftValues, runTrace, seed, selectedVariant, workerClient],
  )

  const handleApplyLinkedListMutationResult = useCallback(() => {
    const ll = snapshot.state?.linkedListState
    if (
      !ll ||
      !ll.result ||
      !("operationKind" in ll.result) ||
      (ll.result.operationKind !== "insertion" &&
        ll.result.operationKind !== "deletion" &&
        ll.result.operationKind !== "reversal")
    ) {
      return
    }
    const outcome = applyLinkedListMutationOnce({
      currentInputVersion: committedInputVersionRef.current,
      traceInputVersion,
      alreadyAppliedVersion: appliedTraceVersion,
      resultStatus: ll.result.status,
      finalValues: ll.result.finalValues,
    })
    if (!outcome.applied) {
      setErrorMessage(outcome.reason ?? "Cannot apply stale or rejected result.")
      return
    }
    controller.pause()
    workerClient.cancelActive("Applied linked list mutation result.")
    committedInputVersionRef.current = outcome.committedVersion
    setCommittedInputVersion(outcome.committedVersion)
    setAppliedTraceVersion(traceInputVersion)
    setDraftValues(outcome.nextValues)
    const clampedCfg = {
      ...llMutationConfigRef.current,
      insertIndex: Math.min(outcome.nextValues.length, llMutationConfigRef.current.insertIndex),
      deleteIndex: Math.min(
        Math.max(0, outcome.nextValues.length - 1),
        llMutationConfigRef.current.deleteIndex,
      ),
      sublistStart: Math.min(outcome.nextValues.length, llMutationConfigRef.current.sublistStart),
      sublistEnd: Math.min(outcome.nextValues.length, outcome.nextValues.length),
    }
    llMutationConfigRef.current = clampedCfg
    setLlMutationConfig(clampedCfg)
    setExternalDraftVersion((v) => v + 1)
    controller.clearTrace("idle")
  }, [appliedTraceVersion, controller, snapshot.state, traceInputVersion, workerClient])

  const handleResetLinkedListMutation = useCallback(() => {
    controller.pause()
    workerClient.cancelActive("Reset linked list mutation.")
    setAppliedTraceVersion(null)
    setErrorMessage(null)
    void runTrace(
      draftValues,
      seed,
      selectedVariant,
      undefined,
      undefined,
      draftTargetRef.current,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      llMutationConfigRef.current,
    )
  }, [controller, draftValues, runTrace, seed, selectedVariant, workerClient])

  const handleLinkedListPointerConfigChange = useCallback(
    (nextPartial: {
      kind: LinkedListKind
      policy: FindMiddleNodePolicy
      analysisMode: CycleDetectionAnalysisMode
      cycleEnabled: boolean
      cycleEntryIndex: number | null
    }) => {
      const nextCfg = {
        kind: normalizeLinkedListKind(nextPartial.kind),
        policy: normalizeFindMiddlePolicy(nextPartial.policy),
        analysisMode: normalizeCycleDetectionAnalysisMode(nextPartial.analysisMode),
        cycleEnabled: nextPartial.cycleEnabled,
        cycleEntryIndex: nextPartial.cycleEnabled ? nextPartial.cycleEntryIndex : null,
      }
      controller.pause()
      workerClient.cancelActive("Linked list pointer configuration changed.")
      llPointerConfigRef.current = nextCfg
      setLlPointerConfig(nextCfg)
      setCircularConfirm(false)
      circularConfirmRef.current = false
      if (definition?.id === "cycle-removal") {
        committedInputVersionRef.current += 1
        setCommittedInputVersion(committedInputVersionRef.current)
        setAppliedTraceVersion(null)
      }
      void runTrace(
        draftValues,
        seed,
        selectedVariant,
        undefined,
        undefined,
        draftTargetRef.current,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        nextCfg,
      )
    },
    [controller, definition?.id, draftValues, runTrace, seed, selectedVariant, workerClient],
  )

  const handleApplyCycleRemovalResult = useCallback(() => {
    const ll = snapshot.state?.linkedListState
    if (
      !ll ||
      !ll.result ||
      !("operationKind" in ll.result) ||
      ll.result.operationKind !== "cycle-removal"
    ) {
      return
    }
    if (ll.intentionalCircular && !circularConfirmRef.current) {
      setErrorMessage(
        "Confirm circular-to-linear conversion before applying cycle removal.",
      )
      return
    }
    const outcome = applyLinkedListMutationOnce({
      currentInputVersion: committedInputVersionRef.current,
      traceInputVersion,
      alreadyAppliedVersion: appliedTraceVersion,
      resultStatus: ll.result.status,
      finalValues: ll.result.finalValues,
    })
    if (!outcome.applied) {
      setErrorMessage(outcome.reason ?? "Cannot apply stale or rejected result.")
      return
    }
    controller.pause()
    workerClient.cancelActive("Applied cycle removal repair.")
    committedInputVersionRef.current = outcome.committedVersion
    setCommittedInputVersion(outcome.committedVersion)
    setAppliedTraceVersion(traceInputVersion)
    setDraftValues(outcome.nextValues)
    const nextKind: LinkedListKind =
      llPointerConfigRef.current.kind === "circular-singly"
        ? "singly"
        : llPointerConfigRef.current.kind === "circular-doubly"
          ? "doubly"
          : llPointerConfigRef.current.kind
    const nextCfg = {
      ...llPointerConfigRef.current,
      kind: nextKind,
      cycleEnabled: false,
      cycleEntryIndex: null,
    }
    llPointerConfigRef.current = nextCfg
    setLlPointerConfig(nextCfg)
    setCircularConfirm(false)
    circularConfirmRef.current = false
    setExternalDraftVersion((v) => v + 1)
    controller.clearTrace("idle")
  }, [appliedTraceVersion, controller, snapshot.state, traceInputVersion, workerClient])

  const handleResetCycleRemoval = useCallback(() => {
    controller.pause()
    workerClient.cancelActive("Reset cycle removal preview.")
    setAppliedTraceVersion(null)
    setErrorMessage(null)
    void runTrace(
      draftValues,
      seed,
      selectedVariant,
      undefined,
      undefined,
      draftTargetRef.current,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      llPointerConfigRef.current,
    )
  }, [controller, draftValues, runTrace, seed, selectedVariant, workerClient])

  const handleLinkedListMultiConfigChange = useCallback(
    (nextPartial: {
      kind: LinkedListKind
      valuesA: number[]
      valuesB: number[]
      sharedSuffix: number[]
      requestedN: number
    }) => {
      const nextCfg = {
        kind: normalizeLinkedListKind(nextPartial.kind),
        valuesA: [...nextPartial.valuesA],
        valuesB: [...nextPartial.valuesB],
        sharedSuffix: [...nextPartial.sharedSuffix],
        requestedN: Math.trunc(nextPartial.requestedN),
      }
      controller.pause()
      workerClient.cancelActive("Multi-list configuration changed.")
      llMultiConfigRef.current = nextCfg
      setLlMultiConfig(nextCfg)
      committedInputVersionRef.current += 1
      setCommittedInputVersion(committedInputVersionRef.current)
      setAppliedTraceVersion(null)
      void runTrace(
        draftValues,
        seed,
        selectedVariant,
        undefined,
        undefined,
        draftTargetRef.current,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        nextCfg,
      )
    },
    [controller, draftValues, runTrace, seed, selectedVariant, workerClient],
  )

  const handleApplyMultiListResult = useCallback(() => {
    const ll = snapshot.state?.linkedListState
    if (!ll || !ll.result || !("operationKind" in ll.result)) return

    if (ll.result.operationKind === "merge-sorted-linked-lists") {
      const outcome = applyLinkedListMutationOnce({
        currentInputVersion: committedInputVersionRef.current,
        traceInputVersion,
        alreadyAppliedVersion: appliedTraceVersion,
        resultStatus: ll.result.status,
        finalValues: ll.result.finalValues,
      })
      if (!outcome.applied) {
        setErrorMessage(outcome.reason ?? "Cannot apply stale or rejected result.")
        return
      }
      controller.pause()
      workerClient.cancelActive("Applied merge result.")
      committedInputVersionRef.current = outcome.committedVersion
      setCommittedInputVersion(outcome.committedVersion)
      setAppliedTraceVersion(traceInputVersion)
      if (ll.result.strategy !== "copy") {
        // In-place merge consumed A and B into MERGED
        const nextCfg = {
          ...llMultiConfigRef.current,
          valuesA: outcome.nextValues,
          valuesB: [],
        }
        llMultiConfigRef.current = nextCfg
        setLlMultiConfig(nextCfg)
      }
      controller.clearTrace("idle")
      return
    }

    if (ll.result.operationKind === "remove-nth-node-from-end") {
      const outcome = applyLinkedListMutationOnce({
        currentInputVersion: committedInputVersionRef.current,
        traceInputVersion,
        alreadyAppliedVersion: appliedTraceVersion,
        resultStatus: ll.result.status,
        finalValues: ll.result.finalValues,
      })
      if (!outcome.applied) {
        setErrorMessage(outcome.reason ?? "Cannot apply stale or rejected result.")
        return
      }
      controller.pause()
      workerClient.cancelActive("Applied Remove Nth result.")
      committedInputVersionRef.current = outcome.committedVersion
      setCommittedInputVersion(outcome.committedVersion)
      setAppliedTraceVersion(traceInputVersion)
      setDraftValues(outcome.nextValues)
      const nextCfg = {
        ...llMultiConfigRef.current,
        valuesA: outcome.nextValues,
        requestedN:
          outcome.nextValues.length > 0
            ? Math.max(1, Math.min(outcome.nextValues.length, llMultiConfigRef.current.requestedN))
            : 1,
      }
      llMultiConfigRef.current = nextCfg
      setLlMultiConfig(nextCfg)
      setExternalDraftVersion((v) => v + 1)
      controller.clearTrace("idle")
    }
  }, [appliedTraceVersion, controller, snapshot.state, traceInputVersion, workerClient])

  const handleResetMultiListResult = useCallback(() => {
    controller.pause()
    workerClient.cancelActive("Re-run multi-list trace.")
    setAppliedTraceVersion(null)
    setErrorMessage(null)
    void runTrace(
      draftValues,
      seed,
      selectedVariant,
      undefined,
      undefined,
      draftTargetRef.current,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      llMultiConfigRef.current,
    )
  }, [controller, draftValues, runTrace, seed, selectedVariant, workerClient])

  const handleDifferenceAction = useCallback(
    (action: "apply-update" | "reconstruct" | "undo" | "redo" | "reset-updates") => {
      controller.pause()
      workerClient.cancelActive(`Difference Array action: ${action}.`)
      const prev = differenceConfigRef.current
      let nextCfg = {
        ...prev,
        updates: prev.updates.map((u) => ({ ...u })),
        rectangles: prev.rectangles.map((r) => ({ ...r })),
      }

      if (action === "apply-update") {
        nextCfg = {
          ...nextCfg,
          deferredReconstruction: true,
          reconstructAtEnd: false,
        }
        setDifferenceRedoStack([])
      } else if (action === "reconstruct") {
        nextCfg = {
          ...nextCfg,
          deferredReconstruction: false,
          reconstructAtEnd: true,
        }
      } else if (action === "undo") {
        const last = nextCfg.updates[nextCfg.updates.length - 1]
        if (!last) return
        nextCfg = {
          ...nextCfg,
          updates: nextCfg.updates.slice(0, -1),
          reconstructAtEnd: true,
        }
        setDifferenceRedoStack((stack) => [...stack, last])
      } else if (action === "redo") {
        const top = differenceRedoStack[differenceRedoStack.length - 1]
        if (!top) return
        nextCfg = {
          ...nextCfg,
          updates: [...nextCfg.updates, top],
          reconstructAtEnd: true,
        }
        setDifferenceRedoStack((stack) => stack.slice(0, -1))
      } else if (action === "reset-updates") {
        nextCfg = {
          ...nextCfg,
          updates: [],
          reconstructAtEnd: true,
        }
        setDifferenceRedoStack([])
      }

      differenceConfigRef.current = nextCfg
      setDifferenceConfig(nextCfg)
      void runTrace(
        draftValues,
        seed,
        nextCfg.mode,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        nextCfg,
      )
    },
    [controller, differenceRedoStack, draftValues, runTrace, seed, workerClient],
  )

  const handleLoadArrayReversalScenario = useCallback(
    (params: {
      values: number[]
      capacity: number
      strategy: ReversalStrategy
      rangeMode: ReversalRangeMode
    }) => {
      controller.pause()
      workerClient.cancelActive("Array Reversal scenario loaded.")
      const nextStrategy = normalizeReversalStrategy(params.strategy)
      setSelectedVariant(nextStrategy)
      const rangeKind: "full" | "partial" =
        params.values.length > 0 && params.rangeMode.kind === "partial"
          ? "partial"
          : "full"
      const nextCfg = {
        capacity: Math.max(params.values.length, params.capacity),
        strategy: nextStrategy,
        rangeKind,
        rangeStart:
          rangeKind === "partial" && params.rangeMode.kind === "partial"
            ? params.rangeMode.start
            : 0,
        rangeEnd:
          rangeKind === "partial" && params.rangeMode.kind === "partial"
            ? params.rangeMode.end
            : Math.max(0, params.values.length - 1),
      }
      reversalConfigRef.current = nextCfg
      setReversalConfig(nextCfg)
      setDraftValues(params.values)
      setExternalDraftVersion((v) => v + 1)
      void runTrace(
        params.values,
        seed,
        nextStrategy,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        nextCfg,
      )
    },
    [controller, runTrace, seed, workerClient],
  )

  const handleLoadArrayRotationScenario = useCallback(
    (params: {
      values: number[]
      capacity: number
      distance: number
      direction: RotationDirection
      strategy: RotationStrategy
    }) => {
      controller.pause()
      workerClient.cancelActive("Array Rotation scenario loaded.")
      const nextStrategy = normalizeRotationStrategy(params.strategy)
      const nextDirection = normalizeRotationDirection(params.direction)
      setSelectedVariant(nextStrategy)
      const nextCfg = {
        capacity: Math.max(params.values.length, params.capacity),
        distance: params.distance,
        direction: nextDirection,
        strategy: nextStrategy,
      }
      rotationConfigRef.current = nextCfg
      setRotationConfig(nextCfg)
      setDraftValues(params.values)
      setExternalDraftVersion((v) => v + 1)
      void runTrace(
        params.values,
        seed,
        nextStrategy,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        nextCfg,
      )
    },
    [controller, runTrace, seed, workerClient],
  )

  const handleLoadArrayDeletionScenario = useCallback(
    (params: {
      values: number[]
      capacity: number
      operation: DeletionOperation
      storageMode: ArrayStorageMode
      shrinkPolicy: ShrinkPolicy
    }) => {
      controller.pause()
      workerClient.cancelActive("Array Deletion scenario loaded.")
      setSelectedVariant(params.storageMode)
      const nextMode: DeletionMode =
        params.operation.kind === "index"
          ? "index"
          : params.operation.occurrence === "first"
            ? "first-occurrence"
            : "all-occurrences"
      const nextIdx =
        params.operation.kind === "index"
          ? params.operation.index
          : Math.max(0, Math.floor(params.values.length / 2))
      const nextTarget =
        params.operation.kind === "value"
          ? params.operation.value
          : ARRAY_DELETION_INPUT_LIMITS.defaultTargetValue
      const nextCfg = {
        capacity: params.capacity,
        deletionMode: nextMode,
        deletionIndex: nextIdx,
        targetValue: nextTarget,
        shrinkPolicy:
          params.storageMode === "dynamic" ? params.shrinkPolicy : "disabled",
        positionPreset: (nextIdx === 0
          ? "beginning"
          : nextIdx === Math.max(0, params.values.length - 1)
            ? "end"
            : nextIdx === Math.floor(params.values.length / 2)
              ? "middle"
              : "custom") as DeletionPositionPreset,
      }
      deletionConfigRef.current = nextCfg
      setDeletionConfig(nextCfg)
      setDraftValues(params.values)
      setExternalDraftVersion((v) => v + 1)
      void runTrace(
        params.values,
        seed,
        params.storageMode,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        nextCfg,
      )
    },
    [controller, runTrace, seed, workerClient],
  )

  const handleInsertionConfigChange = useCallback(
    (nextCfg: {
      capacity: number
      insertionIndex: number
      insertionValue: number
      positionPreset: InsertionPositionPreset
    }) => {
      insertionConfigRef.current = nextCfg
      setInsertionConfig(nextCfg)
    },
    [],
  )

  const handleLoadArrayInsertionScenario = useCallback(
    (params: {
      values: number[]
      capacity: number
      insertionIndex: number
      insertionValue: number
      storageMode: ArrayStorageMode
    }) => {
      controller.pause()
      workerClient.cancelActive("Array Insertion scenario loaded.")
      setSelectedVariant(params.storageMode)
      const nextCfg = {
        capacity: params.capacity,
        insertionIndex: params.insertionIndex,
        insertionValue: params.insertionValue,
        positionPreset: (params.insertionIndex === 0
          ? "beginning"
          : params.insertionIndex === params.values.length
            ? "end"
            : params.insertionIndex === Math.floor(params.values.length / 2)
              ? "middle"
              : "custom") as InsertionPositionPreset,
      }
      insertionConfigRef.current = nextCfg
      setInsertionConfig(nextCfg)
      setDraftValues(params.values)
      setExternalDraftVersion((v) => v + 1)
      void runTrace(
        params.values,
        seed,
        params.storageMode,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        nextCfg,
      )
    },
    [controller, runTrace, seed, workerClient],
  )

  const handleLoadArrayTraversalScenario = useCallback(
    (params: {
      values: number[]
      direction: TraversalDirection
      stride: number
      operation: TraversalOperation
      target?: number
    }) => {
      controller.pause()
      workerClient.cancelActive("Array Traversal scenario loaded.")
      setSelectedVariant(params.operation)
      traversalDirectionRef.current = params.direction
      setTraversalDirection(params.direction)
      traversalStrideRef.current = params.stride
      setTraversalStride(params.stride)
      setDraftValues(params.values)
      const resolvedTarget =
        params.target ??
        draftTargetRef.current ??
        ARRAY_TRAVERSAL_INPUT_LIMITS.defaultTarget
      draftTargetRef.current = resolvedTarget
      setDraftTarget(resolvedTarget)
      setExternalDraftVersion((v) => v + 1)
      void runTrace(
        params.values,
        seed,
        params.operation,
        undefined,
        undefined,
        resolvedTarget,
        undefined,
        undefined,
        params.direction,
        params.stride,
      )
    },
    [controller, runTrace, seed, workerClient],
  )

  const handleTraversalDirectionChange = useCallback(
    (nextRaw: string) => {
      const nextDir = normalizeTraversalDirection(nextRaw)
      controller.pause()
      workerClient.cancelActive("Traversal direction switched.")
      traversalDirectionRef.current = nextDir
      setTraversalDirection(nextDir)
      void runTrace(
        draftValues,
        seed,
        selectedVariant,
        undefined,
        undefined,
        draftTargetRef.current,
        undefined,
        undefined,
        nextDir,
        traversalStrideRef.current,
      )
    },
    [controller, draftValues, runTrace, seed, selectedVariant, workerClient],
  )

  const handleTraversalStrideChange = useCallback(
    (nextStride: number) => {
      if (
        !Number.isInteger(nextStride) ||
        nextStride < ARRAY_TRAVERSAL_INPUT_LIMITS.minStride ||
        nextStride > ARRAY_TRAVERSAL_INPUT_LIMITS.maxStride
      ) {
        return
      }
      controller.pause()
      workerClient.cancelActive("Traversal stride updated.")
      traversalStrideRef.current = nextStride
      setTraversalStride(nextStride)
      void runTrace(
        draftValues,
        seed,
        selectedVariant,
        undefined,
        undefined,
        draftTargetRef.current,
        undefined,
        undefined,
        traversalDirectionRef.current,
        nextStride,
      )
    },
    [controller, draftValues, runTrace, seed, selectedVariant, workerClient],
  )

  const handleLoadLinearSearchScenario = useCallback(
    (values: number[], target: number, mode?: LinearSearchMode) => {
      controller.pause()
      workerClient.cancelActive("Scenario preset loaded.")
      const nextMode = mode ?? normalizeLinearSearchMode(selectedVariant)
      setSelectedVariant(nextMode)
      setDraftValues(values)
      draftTargetRef.current = target
      setDraftTarget(target)
      setExternalDraftVersion((v) => v + 1)
      void runTrace(values, seed, nextMode, undefined, undefined, target)
    },
    [controller, runTrace, seed, selectedVariant, workerClient],
  )

  const handleVariantChange = useCallback(
    (nextVariant: string, nextCustomGaps?: number[]) => {
      controller.pause()
      workerClient.cancelActive("Algorithm variant switched.")
      setSelectedVariant(nextVariant)
      if (nextCustomGaps !== undefined) {
        shellCustomGapsRef.current = nextCustomGaps
        setShellCustomGaps(nextCustomGaps)
      }
      const parsedShrink =
        definition?.id === "comb-sort"
          ? parseShrinkFactorVariant(nextVariant)
          : undefined
      if (parsedShrink !== undefined) {
        combShrinkFactorRef.current = parsedShrink
      }
      if (
        definition?.id === "binary-search" &&
        !isSupportedBinarySearchCombination(
          normalizeBinarySearchMode(nextVariant),
          binaryImplementationRef.current,
        )
      ) {
        controller.clearTrace("idle")
        setGeneratingCount(null)
        return
      }
      if (
        definition?.id === "array-deletion" &&
        normalizeDeletionStorageMode(nextVariant) === "fixed" &&
        deletionConfigRef.current.shrinkPolicy !== "disabled"
      ) {
        const nextCfg = {
          ...deletionConfigRef.current,
          shrinkPolicy: "disabled" as const,
        }
        deletionConfigRef.current = nextCfg
        setDeletionConfig(nextCfg)
      }
      if (definition?.id === "array-reversal") {
        const nextCfg = {
          ...reversalConfigRef.current,
          strategy: normalizeReversalStrategy(nextVariant),
        }
        reversalConfigRef.current = nextCfg
        setReversalConfig(nextCfg)
      }
      if (definition?.id === "prefix-sum") {
        const nextMode = normalizePrefixMode(nextVariant)
        const nextCfg = {
          ...prefixConfigRef.current,
          mode: nextMode,
        }
        prefixSnapshotRef.current = null
        prefixMatrixSnapshotRef.current = null
        setPrefixHasSnapshot(false)
        prefixConfigRef.current = nextCfg
        setPrefixConfig(nextCfg)
      }
      if (definition?.id === "suffix-sum") {
        const nextMode = normalizeSuffixMode(nextVariant)
        const nextCfg = {
          ...suffixConfigRef.current,
          mode: nextMode,
        }
        suffixSnapshotRef.current = null
        setSuffixHasSnapshot(false)
        suffixConfigRef.current = nextCfg
        setSuffixConfig(nextCfg)
      }
      if (definition?.id === "difference-array") {
        const nextMode = normalizeDifferenceMode(nextVariant)
        const nextCfg = {
          ...differenceConfigRef.current,
          mode: nextMode,
        }
        differenceConfigRef.current = nextCfg
        setDifferenceConfig(nextCfg)
      }
      if (definition?.id === "two-pointers") {
        const nextMode = normalizeTwoPointerMode(nextVariant)
        const modePreset = TWO_POINTERS_PRESET_SPECS.find(
          (p) => p.input.mode === nextMode,
        )?.input
        const nextCfg = {
          ...twoPointersConfigRef.current,
          mode: nextMode,
          ...(modePreset?.target !== undefined ? { target: modePreset.target } : {}),
          ...(modePreset?.removeTargetValue !== undefined
            ? { removeTargetValue: modePreset.removeTargetValue }
            : {}),
          ...(modePreset?.textInput !== undefined
            ? { textInput: modePreset.textInput }
            : {}),
          ...(modePreset?.arrayB !== undefined
            ? { arrayBText: modePreset.arrayB.join(", ") }
            : {}),
          ...(modePreset?.nextIndices !== undefined
            ? { nextIndicesText: modePreset.nextIndices.join(", ") }
            : {}),
        }
        const nextVals = modePreset?.values ? [...modePreset.values] : draftValues
        twoPointersConfigRef.current = nextCfg
        setTwoPointersConfig(nextCfg)
        if (modePreset?.values) {
          setDraftValues(nextVals)
          setExternalDraftVersion((v) => v + 1)
          void runTrace(
            nextVals,
            seed,
            nextMode,
            undefined,
            undefined,
            undefined,
            undefined,
            undefined,
            undefined,
            undefined,
            undefined,
            undefined,
            undefined,
            undefined,
            undefined,
            undefined,
            undefined,
            nextCfg,
          )
          return
        }
      }
      if (definition?.id === "sliding-window") {
        const nextMode = normalizeSlidingWindowMode(nextVariant)
        const modePreset = SLIDING_WINDOW_PRESET_SPECS.find(
          (p) => p.input.mode === nextMode,
        )?.input
        const nextCfg = {
          ...slidingWindowConfigRef.current,
          mode: nextMode,
          variant: (modePreset?.variant ?? "canonical") as SlidingWindowVariant,
          ...(modePreset?.windowSize !== undefined
            ? { windowSize: modePreset.windowSize }
            : {}),
          ...(modePreset?.targetSum !== undefined
            ? { targetSum: modePreset.targetSum }
            : {}),
          ...(modePreset?.distinctLimit !== undefined
            ? { distinctLimit: modePreset.distinctLimit }
            : {}),
          ...(modePreset?.budgetK !== undefined
            ? { budgetK: modePreset.budgetK }
            : {}),
          ...(modePreset?.textInput !== undefined
            ? { textInput: modePreset.textInput }
            : {}),
          ...(modePreset?.patternInput !== undefined
            ? { patternInput: modePreset.patternInput }
            : {}),
        }
        const nextVals = modePreset?.values ? [...modePreset.values] : draftValues
        slidingWindowConfigRef.current = nextCfg
        setSlidingWindowConfig(nextCfg)
        setDraftValues(nextVals)
        setExternalDraftVersion((v) => v + 1)
        void runTrace(
          nextVals,
          seed,
          nextMode,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          nextCfg,
        )
        return
      }
      if (definition?.id === "kadane") {
        const nextMode = (
          nextVariant === "minimum-subarray" ||
          nextVariant === "maximum-circular-subarray"
            ? nextVariant
            : "maximum-subarray"
        ) as KadaneMode
        const modePreset = KADANE_PRESET_SPECS.find((p) => p.input.mode === nextMode)?.input
        const nextCfg = {
          mode: nextMode,
          variant: (
            nextMode === "maximum-circular-subarray"
              ? "space-optimized"
              : nextMode === "minimum-subarray" &&
                  kadaneConfigRef.current.variant !== "dp-table"
                ? "space-optimized"
                : kadaneConfigRef.current.variant
          ) as KadaneVariant,
          subarrayPolicy: (
            nextMode === "maximum-circular-subarray"
              ? "nonempty"
              : kadaneConfigRef.current.subarrayPolicy
          ) as SubarrayPolicy,
        }
        const nextVals = modePreset?.values ? [...modePreset.values] : draftValues
        kadaneConfigRef.current = nextCfg
        setKadaneConfig(nextCfg)
        setDraftValues(nextVals)
        setExternalDraftVersion((v) => v + 1)
        void runTrace(
          nextVals,
          seed,
          nextMode,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          nextCfg,
        )
        return
      }
      if (definition?.id === "dutch-national-flag") {
        const nextVariantTyped = (
          nextVariant === "counting-overwrite" || nextVariant === "stable-buckets"
            ? nextVariant
            : "canonical"
        ) as DNFVariant
        const nextMode: DNFMode =
          nextVariantTyped === "counting-overwrite"
            ? "sort-three-values"
            : dnfConfigRef.current.mode
        let nextVals = draftValues
        if (
          nextMode === "sort-three-values" &&
          nextVals.some((v) => v !== 0 && v !== 1 && v !== 2)
        ) {
          nextVals = [...DNF_CLASSIC_VALUES]
          setDraftValues(nextVals)
          setExternalDraftVersion((v) => v + 1)
        }
        const nextCfg = {
          mode: nextMode,
          variant: nextVariantTyped,
          pivot: nextMode === "sort-three-values" ? 1 : dnfConfigRef.current.pivot,
        }
        dnfConfigRef.current = nextCfg
        setDnfConfig(nextCfg)
        void runTrace(
          nextVals,
          seed,
          nextVariantTyped,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          nextCfg,
        )
        return
      }
      if (definition?.id === "array-rotation") {
        const nextCfg = {
          ...rotationConfigRef.current,
          strategy: normalizeRotationStrategy(nextVariant),
        }
        rotationConfigRef.current = nextCfg
        setRotationConfig(nextCfg)
      }
      if (definition?.id === "linked-list-reversal") {
        const nextMode = normalizeLinkedListReversalMode(
          nextVariant,
          llMutationConfigRef.current.kind,
        )
        const targetKind: LinkedListKind =
          nextMode === "iterative-doubly"
            ? "doubly"
            : nextMode === "circular-singly"
              ? "circular-singly"
              : nextMode === "circular-doubly"
                ? "circular-doubly"
                : "singly"
        const nextCfg = {
          ...llMutationConfigRef.current,
          kind: targetKind,
        }
        llMutationConfigRef.current = nextCfg
        setLlMutationConfig(nextCfg)
      }
      void runTrace(
        draftValues,
        seed,
        nextVariant,
        nextCustomGaps,
        parsedShrink,
      )
    },
    [controller, definition, draftValues, runTrace, seed, workerClient],
  )

  const handleShellStrategyChange = useCallback(
    (strategy: GapSequenceStrategy, customGaps?: number[]) => {
      handleVariantChange(strategy, customGaps)
    },
    [handleVariantChange],
  )

  const handleApplyShellCustomGaps = useCallback(
    (gaps: number[]) => {
      handleVariantChange("custom", gaps)
    },
    [handleVariantChange],
  )

  const handleCombShrinkFactorChange = useCallback(
    (factor: number, targetValues?: number[]) => {
      controller.pause()
      workerClient.cancelActive("Comb Sort shrink factor changed.")
      const matchingPreset = COMB_SHRINK_PRESETS.find(
        (preset) => Math.abs(preset.factor - factor) < 1e-6,
      )
      const nextVariant = matchingPreset ? matchingPreset.id : selectedVariant
      if (matchingPreset) {
        setSelectedVariant(matchingPreset.id)
      }
      combShrinkFactorRef.current = factor
      const nextValues = targetValues ?? draftValues
      if (targetValues) {
        setDraftValues(targetValues)
        setExternalDraftVersion((v) => v + 1)
      }
      void runTrace(nextValues, seed, nextVariant, undefined, factor)
    },
    [controller, draftValues, runTrace, seed, selectedVariant, workerClient],
  )

  if (!definition) {
    return (
      <AlgorithmShell
        title="Unknown algorithm"
        showDevFixturesLink={allowFixtures}
      >
        <ErrorState
          error="404"
          title="Algorithm not found"
          description="The requested algorithm identifier is not registered in this environment."
        />
      </AlgorithmShell>
    )
  }

  const isBubbleSort = definition.id === "bubble-sort"
  const isSelectionSort = definition.id === "selection-sort"
  const isInsertionSort = definition.id === "insertion-sort"
  const isMergeSort = definition.id === "merge-sort"
  const isQuickSort = definition.id === "quick-sort"
  const isHeapSort = definition.id === "heap-sort"
  const isCountingSort = definition.id === "counting-sort"
  const isRadixSort = definition.id === "radix-sort"
  const isBucketSort = definition.id === "bucket-sort"
  const isShellSort = definition.id === "shell-sort"
  const isCocktailSort = definition.id === "cocktail-shaker-sort"
  const isCombSort = definition.id === "comb-sort"
  const isLinearSearch = definition.id === "linear-search"
  const isBinarySearch = definition.id === "binary-search"
  const isJumpSearch = definition.id === "jump-search"
  const isInterpolationSearch = definition.id === "interpolation-search"
  const isExponentialSearch = definition.id === "exponential-search"
  const isFibonacciSearch = definition.id === "fibonacci-search"
  const isTernarySearch = definition.id === "ternary-search"
  const isHashSearch = definition.id === "hash-based-search"
  const isArrayTraversal = definition.id === "array-traversal"
  const isArrayInsertion = definition.id === "array-insertion"
  const isArrayDeletion = definition.id === "array-deletion"
  const isArrayReversal = definition.id === "array-reversal"
  const isArrayRotation = definition.id === "array-rotation"
  const isPrefixSum = definition.id === "prefix-sum"
  const isSuffixSum = definition.id === "suffix-sum"
  const isDifferenceArray = definition.id === "difference-array"
  const isTwoPointers = definition.id === "two-pointers"
  const isSlidingWindow = definition.id === "sliding-window"
  const isKadane = definition.id === "kadane"
  const isDNF = definition.id === "dutch-national-flag"
  const isLinkedListTraversal = definition.id === "linked-list-traversal"
  const isLinkedListInsertion = definition.id === "linked-list-insertion"
  const isLinkedListDeletion = definition.id === "linked-list-deletion"
  const isLinkedListReversal = definition.id === "linked-list-reversal"
  const isLinkedListMutation =
    isLinkedListInsertion || isLinkedListDeletion || isLinkedListReversal
  const isFindMiddleNode = definition.id === "find-middle-node"
  const isCycleDetection = definition.id === "cycle-detection"
  const isCycleRemoval = definition.id === "cycle-removal"
  const isLinkedListPointerAnalysis =
    isFindMiddleNode || isCycleDetection || isCycleRemoval
  const isMergeSorted = definition.id === "merge-sorted-linked-lists"
  const isRemoveNth = definition.id === "remove-nth-node-from-end"
  const isIntersection = definition.id === "intersection-of-linked-lists"
  const isLinkedListMultiAlgorithm =
    isMergeSorted || isRemoveNth || isIntersection
  const hasRichWorkspace =
    isBubbleSort ||
    isSelectionSort ||
    isInsertionSort ||
    isMergeSort ||
    isQuickSort ||
    isHeapSort ||
    isCountingSort ||
    isRadixSort ||
    isBucketSort ||
    isShellSort ||
    isCocktailSort ||
    isCombSort ||
    isLinearSearch ||
    isBinarySearch ||
    isJumpSearch ||
    isInterpolationSearch ||
    isExponentialSearch ||
    isFibonacciSearch ||
    isTernarySearch ||
    isHashSearch ||
    isArrayTraversal ||
    isArrayInsertion ||
    isArrayDeletion ||
    isArrayReversal ||
    isArrayRotation ||
    isPrefixSum ||
    isSuffixSum ||
    isDifferenceArray ||
    isTwoPointers ||
    isSlidingWindow ||
    isKadane ||
    isDNF ||
    isLinkedListTraversal ||
    isLinkedListMutation ||
    isLinkedListPointerAnalysis ||
    isLinkedListMultiAlgorithm
  const savedRenderer = preferredRendererByAlgorithm[definition.id]
  const activeRenderer: RendererFamily =
    savedRenderer && definition.supportedRenderers.includes(savedRenderer)
      ? savedRenderer
      : definition.rendererId

  const rendererMeta = RENDERER_REGISTRY[activeRenderer]
  const currentState =
    snapshot.state ??
    definition.createInitialState(
      isDNF
        ? ({
            values: draftValues,
            mode: dnfConfig.mode,
            variant: (
              selectedVariant === "counting-overwrite" ||
              selectedVariant === "stable-buckets"
                ? selectedVariant
                : dnfConfig.variant
            ) as DNFVariant,
            pivot: dnfConfig.mode === "sort-three-values" ? 1 : dnfConfig.pivot,
          } as unknown as ArrayFixtureInput)
        : isKadane
        ? ({
            values: draftValues,
            mode: (
              selectedVariant === "minimum-subarray" ||
              selectedVariant === "maximum-circular-subarray"
                ? selectedVariant
                : kadaneConfig.mode
            ) as KadaneMode,
            variant: kadaneConfig.variant,
            subarrayPolicy: kadaneConfig.subarrayPolicy,
          } as unknown as ArrayFixtureInput)
        : isSlidingWindow
        ? ({
            values: draftValues,
            mode: normalizeSlidingWindowMode(
              selectedVariant && selectedVariant !== "default"
                ? selectedVariant
                : slidingWindowConfig.mode,
            ),
            variant: slidingWindowConfig.variant,
            windowSize: slidingWindowConfig.windowSize,
            targetSum: slidingWindowConfig.targetSum,
            distinctLimit: slidingWindowConfig.distinctLimit,
            budgetK: slidingWindowConfig.budgetK,
            textInput: slidingWindowConfig.textInput,
            patternInput: slidingWindowConfig.patternInput,
            normalizeCase: slidingWindowConfig.normalizeCase,
            nullDisplayAsZero: slidingWindowConfig.nullDisplayAsZero,
          } as unknown as ArrayFixtureInput)
        : isTwoPointers
        ? ({
            values: draftValues,
            mode: normalizeTwoPointerMode(
              selectedVariant && selectedVariant !== "default"
                ? selectedVariant
                : twoPointersConfig.mode,
            ),
            target: twoPointersConfig.target,
            removeTargetValue: twoPointersConfig.removeTargetValue,
            textInput: twoPointersConfig.textInput,
            palindromeNormalize: twoPointersConfig.palindromeNormalize,
            sortAndSearch: twoPointersConfig.sortAndSearch,
            findAllMatches: twoPointersConfig.findAllMatches,
            uniqueTriplets: twoPointersConfig.uniqueTriplets,
            reversalStrategy: twoPointersConfig.reversalStrategy,
            mergeDirection: twoPointersConfig.mergeDirection,
            intersectionMode: twoPointersConfig.intersectionMode,
            cycleStartIndex: twoPointersConfig.cycleStartIndex,
          } as unknown as ArrayFixtureInput)
        : isDifferenceArray
        ? ({
            values: draftValues,
            capacity: Math.max(draftValues.length, differenceConfig.capacity),
            mode: normalizeDifferenceMode(
              selectedVariant && selectedVariant !== "default"
                ? selectedVariant
                : differenceConfig.mode,
            ),
            representation: normalizeDifferenceRepresentation(
              differenceConfig.representation,
            ),
            endpointConvention: normalizeDifferenceEndpointConvention(
              differenceConfig.endpointConvention,
            ),
            updates: differenceConfig.updates,
            deferredReconstruction: differenceConfig.deferredReconstruction,
            reconstructAtEnd: differenceConfig.reconstructAtEnd,
            rejectInvalidNonMutating: true,
            verifySentinelAfterReconstruction: false,
            undoLastApplied: false,
            redoLastUndone: false,
            matrix: (() => {
              const m = parsePrefixMatrixText(differenceConfig.matrixText)
              return m.ok && m.matrix.length > 0
                ? m.matrix
                : DIFFERENCE_CLASSIC_MATRIX.map((r) => [...r])
            })(),
            rectangles: differenceConfig.rectangles,
          } as unknown as ArrayFixtureInput)
        : isSuffixSum
        ? ({
            values: draftValues,
            capacity: Math.max(draftValues.length, suffixConfig.capacity),
            mode: normalizeSuffixMode(
              selectedVariant && selectedVariant !== "default"
                ? selectedVariant
                : suffixConfig.mode,
            ),
            representation: normalizeSuffixRepresentation(
              suffixConfig.representation,
            ),
            equilibriumStrategy: normalizeEquilibriumStrategy(
              suffixConfig.equilibriumStrategy,
            ),
            equilibriumTarget: normalizeEquilibriumTarget(
              suffixConfig.equilibriumTarget,
            ),
            productStrategy: normalizeProductStrategy(
              suffixConfig.productStrategy,
            ),
            query: {
              id: "sq-primary",
              left: suffixConfig.queryLeft,
              right: suffixConfig.queryRight,
            },
            queries: suffixConfig.queries,
            frequencyTarget: suffixConfig.frequencyTarget,
            splitBoundary: suffixConfig.splitBoundary,
          } as unknown as ArrayFixtureInput)
        : isPrefixSum
        ? ({
            values: draftValues,
            capacity: Math.max(draftValues.length, prefixConfig.capacity),
            mode: normalizePrefixMode(
              selectedVariant && selectedVariant !== "default"
                ? selectedVariant
                : prefixConfig.mode,
            ),
            representation: normalizePrefixRepresentation(
              prefixConfig.representation,
            ),
            query: {
              id: "q-primary",
              left: prefixConfig.queryLeft,
              right: prefixConfig.queryRight,
            },
            queries: prefixConfig.queries,
            frequencyTarget: prefixConfig.frequencyTarget,
            targetK: prefixConfig.targetK,
            subarrayStrategy: normalizeSubarrayStrategy(
              prefixConfig.subarrayStrategy,
            ),
            matrix: (() => {
              const m = parsePrefixMatrixText(prefixConfig.matrixText)
              return m.ok
                ? m.matrix
                : PREFIX_SUM_CLASSIC_MATRIX.map((r) => [...r])
            })(),
            rectangle: {
              id: "rect-primary",
              top: prefixConfig.rectTop,
              left: prefixConfig.rectLeft,
              bottom: prefixConfig.rectBottom,
              right: prefixConfig.rectRight,
            },
          } as unknown as ArrayFixtureInput)
        : isArrayRotation
        ? ({
            values: draftValues,
            capacity: Math.max(draftValues.length, rotationConfig.capacity),
            distance: rotationConfig.distance,
            direction: normalizeRotationDirection(rotationConfig.direction),
            strategy: normalizeRotationStrategy(
              selectedVariant && selectedVariant !== "default"
                ? selectedVariant
                : rotationConfig.strategy,
            ),
          } as unknown as ArrayFixtureInput)
        : isArrayReversal
        ? ({
            values: draftValues,
            capacity: Math.max(draftValues.length, reversalConfig.capacity),
            strategy: normalizeReversalStrategy(
              selectedVariant && selectedVariant !== "default"
                ? selectedVariant
                : reversalConfig.strategy,
            ),
            rangeMode:
              draftValues.length > 0 && reversalConfig.rangeKind === "partial"
                ? {
                    kind: "partial",
                    start: reversalConfig.rangeStart,
                    end: reversalConfig.rangeEnd,
                  }
                : { kind: "full" },
          } as unknown as ArrayFixtureInput)
        : isArrayDeletion
        ? ({
            values: draftValues,
            capacity: deletionConfig.capacity,
            storageMode: normalizeDeletionStorageMode(selectedVariant),
            shrinkPolicy:
              normalizeDeletionStorageMode(selectedVariant) === "dynamic"
                ? deletionConfig.shrinkPolicy
                : "disabled",
            operation:
              deletionConfig.deletionMode === "index"
                ? { kind: "index", index: deletionConfig.deletionIndex }
                : {
                    kind: "value",
                    value: deletionConfig.targetValue,
                    occurrence:
                      deletionConfig.deletionMode === "first-occurrence"
                        ? "first"
                        : "all",
                  },
          } as unknown as ArrayFixtureInput)
        : isArrayInsertion
        ? ({
            values: draftValues,
            capacity: insertionConfig.capacity,
            insertionIndex: insertionConfig.insertionIndex,
            insertionValue: insertionConfig.insertionValue,
            storageMode: normalizeStorageMode(selectedVariant),
          } as unknown as ArrayFixtureInput)
        : isLinkedListInsertion
        ? ({
            values: draftValues,
            kind: llMutationConfig.kind,
            mode: normalizeLinkedListInsertionMode(selectedVariant),
            insertValue: llMutationConfig.insertValue,
            insertIndex: Math.max(0, Math.min(draftValues.length, llMutationConfig.insertIndex)),
            selectedNodeId: llMutationConfig.selectedNodeId,
            target: draftTarget,
            seed,
          } as unknown as ArrayFixtureInput)
        : isLinkedListDeletion
        ? ({
            values: draftValues,
            kind: llMutationConfig.kind,
            mode: normalizeLinkedListDeletionMode(selectedVariant),
            deleteIndex: Math.max(
              0,
              Math.min(Math.max(0, draftValues.length - 1), llMutationConfig.deleteIndex),
            ),
            selectedNodeId: llMutationConfig.selectedNodeId,
            target: draftTarget,
            seed,
          } as unknown as ArrayFixtureInput)
        : isLinkedListReversal
        ? ({
            values: draftValues,
            kind: llMutationConfig.kind,
            mode: normalizeLinkedListReversalMode(selectedVariant, llMutationConfig.kind),
            sublistStart: Math.max(0, Math.min(draftValues.length, llMutationConfig.sublistStart)),
            sublistEnd: Math.max(0, Math.min(draftValues.length, llMutationConfig.sublistEnd)),
            seed,
          } as unknown as ArrayFixtureInput)
        : isFindMiddleNode
        ? ({
            values: draftValues,
            kind: llPointerConfig.kind,
            strategy: normalizeFindMiddleStrategy(selectedVariant),
            policy: llPointerConfig.policy,
            cycleEnabled: llPointerConfig.cycleEnabled,
            seed,
          } as unknown as ArrayFixtureInput)
        : isCycleDetection
        ? ({
            values: draftValues,
            kind: llPointerConfig.kind,
            strategy: normalizeCycleDetectionStrategy(selectedVariant),
            analysisMode: llPointerConfig.analysisMode,
            cycleEnabled: llPointerConfig.cycleEnabled,
            cycleEntryIndex: llPointerConfig.cycleEnabled ? llPointerConfig.cycleEntryIndex : null,
            seed,
          } as unknown as ArrayFixtureInput)
        : isCycleRemoval
        ? ({
            values: draftValues,
            kind: llPointerConfig.kind,
            cycleEnabled: llPointerConfig.cycleEnabled,
            cycleEntryIndex: llPointerConfig.cycleEnabled ? llPointerConfig.cycleEntryIndex : null,
            confirmLinearizeCircular: circularConfirm,
            seed,
          } as unknown as ArrayFixtureInput)
        : isMergeSorted
        ? ({
            valuesA: llMultiConfig.valuesA,
            valuesB: llMultiConfig.valuesB,
            kind: llMultiConfig.kind,
            strategy: normalizeMergeStrategy(selectedVariant),
            seed,
          } as unknown as ArrayFixtureInput)
        : isRemoveNth
        ? ({
            values: draftValues,
            kind: llMultiConfig.kind,
            requestedN: llMultiConfig.requestedN,
            strategy: normalizeRemoveNthStrategy(selectedVariant),
            seed,
          } as unknown as ArrayFixtureInput)
        : isIntersection
        ? ({
            prefixA: llMultiConfig.valuesA,
            prefixB: llMultiConfig.valuesB,
            sharedSuffix: llMultiConfig.sharedSuffix,
            kind: llMultiConfig.kind,
            strategy: normalizeIntersectionStrategy(selectedVariant),
            seed,
          } as unknown as ArrayFixtureInput)
        : isLinkedListTraversal
        ? ({
            values: draftValues,
            kind: linkedListConfig.kind,
            direction: linkedListConfig.direction,
            operation: normalizeLinkedListOperation(selectedVariant),
            visitLimit: linkedListConfig.visitLimit,
            target: draftTarget,
            seed,
          } as unknown as ArrayFixtureInput)
        : isArrayTraversal
        ? ({
            values: draftValues,
            direction: traversalDirection,
            stride: traversalStride,
            operation: normalizeTraversalOperation(selectedVariant),
            ...(normalizeTraversalOperation(selectedVariant) === "count-matching"
              ? { target: draftTarget }
              : {}),
          } as unknown as ArrayFixtureInput)
        : isHashSearch
        ? ({
            values: draftValues,
            target: draftTarget,
            mode: normalizeHashSearchStrategy(selectedVariant),
          } as unknown as ArrayFixtureInput)
        : isTernarySearch
        ? ({
            values: draftValues,
            target: draftTarget,
            mode: normalizeTernarySearchMode(selectedVariant),
          } as unknown as ArrayFixtureInput)
        : isFibonacciSearch
          ? ({
              values: draftValues,
              target: draftTarget,
              mode: normalizeFibonacciSearchMode(selectedVariant),
            } as unknown as ArrayFixtureInput)
          : isExponentialSearch
            ? ({
                values: draftValues,
                target: draftTarget,
                mode: normalizeExponentialSearchMode(selectedVariant),
              } as unknown as ArrayFixtureInput)
            : isInterpolationSearch
              ? ({
                  values: draftValues,
                  target: draftTarget,
                  mode: normalizeInterpolationSearchMode(selectedVariant),
                } as unknown as ArrayFixtureInput)
              : isJumpSearch
                ? ({
                    values: draftValues,
                    target: draftTarget,
                    strategy: normalizeJumpStrategy(selectedVariant),
                    customJumpSize:
                      normalizeJumpStrategy(selectedVariant) === "custom"
                        ? jumpCustomSize
                        : undefined,
                  } as unknown as ArrayFixtureInput)
                : isBinarySearch
                  ? ({
                      values: draftValues,
                      target: draftTarget,
                      mode: normalizeBinarySearchMode(selectedVariant),
                      implementation: binaryImplementation,
                    } as unknown as ArrayFixtureInput)
                  : isLinearSearch
                    ? ({
                        values: draftValues,
                        target: draftTarget,
                        mode: normalizeLinearSearchMode(selectedVariant),
                      } as unknown as ArrayFixtureInput)
                    : isShellSort &&
                        selectedVariant === "custom" &&
                        shellCustomGaps
                      ? ({
                          values: draftValues,
                          gaps: shellCustomGaps,
                        } as unknown as ArrayFixtureInput)
                      : { values: draftValues },
      seed,
      selectedVariant,
    )

  const resolvedSourceDefs = isBubbleSort
    ? getBubbleSortSourceCode(
        selectedVariant === "standard" ? "standard" : "optimized",
      )
    : isLinearSearch
      ? getLinearSearchSourceCode(normalizeLinearSearchMode(selectedVariant))
      : isBinarySearch
        ? getBinarySearchSourceCode(
            normalizeBinarySearchMode(selectedVariant),
            binaryImplementation,
          )
        : isArrayInsertion
          ? getArrayInsertionSourceCode(normalizeStorageMode(selectedVariant))
          : isArrayTraversal
          ? getArrayTraversalSourceCode(
              normalizeTraversalOperation(selectedVariant),
              traversalDirection,
            )
          : isHashSearch
            ? getHashSearchSourceCode(normalizeHashSearchStrategy(selectedVariant))
            : definition.sourceCode

  const displayedStep = Math.max(0, snapshot.currentStep + 1)
  const stepLabel = `Step ${displayedStep} / ${snapshot.totalSteps}`
  const isGenerating =
    snapshot.status === "validating" ||
    snapshot.status === "generating" ||
    generatingCount !== null

  const minLength = definition.limits?.minArrayLength ?? 2
  const maxLength = definition.limits?.maxArrayLength ?? 128

  const slotText =
    currentState.slots.length > 0
      ? currentState.slots.map((s) => (s ? s.value : "_")).join(", ")
      : currentState.items.map((x) => x.value).join(", ")
  const textualSummary = currentState.linkedListState
    ? `Linked list (${currentState.linkedListState.list.kind}, size=${currentState.linkedListState.list.size}, dir=${currentState.linkedListState.direction}, current=${currentState.linkedListState.currentNodeId ?? "null"}, visited=${currentState.linkedListState.visitedNodeIds.length}) · ${currentState.lastExplanation}`
    : currentState.hashSearchState
    ? `Input [${slotText}] · Target ${currentState.hashSearchState.target} (${currentState.hashSearchState.strategy}, m = ${currentState.hashSearchState.capacity}, α = ${currentState.hashSearchState.loadFactor.toFixed(2)}) · ${currentState.lastExplanation}`
    : currentState.binarySearchState
    ? `Sorted [${slotText}] · Target ${currentState.binarySearchState.target} (${currentState.binarySearchState.mode}, ${currentState.binarySearchState.implementation}) · Range [${currentState.binarySearchState.low}, ${currentState.binarySearchState.high}${currentState.binarySearchState.convention === "half-open" ? ")" : "]"} · ${currentState.lastExplanation}`
    : currentState.searchState
      ? `Values [${slotText}] · Target ${currentState.searchState.target} (${currentState.searchState.mode}) · Checked ${currentState.searchState.visitedIndices.length} · ${currentState.lastExplanation}`
      : currentState.heldKey
        ? `Slots [${slotText}] · Held key ${currentState.heldKey.value} (hole [${currentState.holeIndex ?? "—"}]) · Sorted prefix ${currentState.sortedPrefixLength} · ${currentState.lastExplanation}`
        : currentState.partitionState
          ? `Values [${slotText}] · Partition [${currentState.partitionState.lo}, ${currentState.partitionState.hi}) pivot=${currentState.partitionState.pivotValue} · i=${currentState.partitionState.i}, j=${currentState.partitionState.scanExhausted ? "done" : (currentState.partitionState.j ?? "—")} · ${currentState.lastExplanation}`
          : isQuickSort
            ? `Values [${slotText}] · Stack depth ${currentState.recursionFrames.length} · Completed partitions ${currentState.metrics.completedPartitions} · ${currentState.lastExplanation}`
            : currentState.mergeState
              ? `Values [${slotText}] · Merging [${currentState.mergeState.lo}, ${currentState.mergeState.mid}) + [${currentState.mergeState.mid}, ${currentState.mergeState.hi}) · Stack depth ${currentState.recursionFrames.length} · ${currentState.lastExplanation}`
              : isMergeSort
                ? `Values [${slotText}] · Active stack depth ${currentState.recursionFrames.length} · Completed merges ${currentState.metrics.completedMerges} · ${currentState.lastExplanation}`
                : `Values [${slotText}] · ${currentState.sortedPrefixLength > 0 ? `Sorted prefix length ${currentState.sortedPrefixLength}` : `Sorted suffix starts at index ${currentState.sortedFromIndex}`} · ${currentState.lastExplanation}`

  const actionsBar = (
    <div className="rabit-algo-header-controls">
      {definition.supportedRenderers.length > 1 && (
        <SelectField
          size="sm"
          label="Visualization renderer"
          value={activeRenderer}
          valueLabel={RENDERER_REGISTRY[activeRenderer].label}
          onValueChange={(value) =>
            setPreferredRenderer(value as RendererFamily, definition.id)
          }
          options={definition.supportedRenderers.map((r) => ({
            value: r,
            label: RENDERER_REGISTRY[r].label,
          }))}
        />
      )}

      <SelectField
        size="sm"
        label="Workspace layout view mode"
        value={viewMode}
        valueLabel={
          viewMode === "balanced"
            ? "Balanced"
            : viewMode === "visualization"
              ? "Visualization focus"
              : viewMode === "code"
                ? "Code focus"
                : "Execution inspector"
        }
        onValueChange={(value) => setViewMode(value as WorkspaceViewMode)}
        options={[
          { value: "balanced", label: "Balanced" },
          { value: "visualization", label: "Visualization focus" },
          { value: "code", label: "Code focus" },
          { value: "inspector", label: "Execution inspector" },
        ]}
      />
    </div>
  )

  return (
    <AlgorithmShell
      title={definition.name}
      breadcrumb={[
        { label: "Algorithm Lab", href: "/algorithms" },
        ...(definition.isFixture
          ? [{ label: "Dev fixtures" }]
          : [
              {
                label: ALGORITHM_CATEGORIES[definition.category].label,
                href: `/algorithms/${definition.category}`,
              },
              { label: definition.name },
            ]),
      ]}
      actions={actionsBar}
      showDevFixturesLink={allowFixtures}
    >
      <div
        className="rabit-algo-shell"
        data-status={snapshot.status satisfies ExecutionStatus}
      >
        {definition.isFixture && (
          <div
            role="status"
            style={{
              padding: "0.6rem 0.9rem",
              borderRadius: "10px",
              border: "1px solid var(--border-strong)",
              background: "var(--surface)",
              fontSize: "0.8125rem",
              color: "var(--text-secondary)",
            }}
          >
            <strong>Development Engine Fixture</strong> — Exercises
            deterministic execution events, checkpoints, worker cancellation,
            and renderers. Not a published sorting algorithm.
          </div>
        )}

        {/* Header metadata & contextual learning navigation */}
        {hasRichWorkspace && (
          <div className="rabit-algo-frame">
            <div
              className="rabit-algo-surface"
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.75rem",
              }}
            >
              <div className="rabit-algo-header-top">
                <span className="rabit-algo-kicker">
                  {ALGORITHM_CATEGORIES[definition.category].label} /{" "}
                  {definition.name}
                </span>
                <Button
                  asChild
                  size="sm"
                  variant="outline"
                  style={{ flexShrink: 0, whiteSpace: "nowrap" }}
                >
                  <Link
                    href={
                      getAlgorithmPaths(definition.id, definition.category)
                        .documentationPath
                    }
                    aria-label={`${definition.name} docs`}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.35rem",
                      whiteSpace: "nowrap",
                    }}
                  >
                    <Icon name="book" size={16} />
                    <span>Docs</span>
                  </Link>
                </Button>
              </div>

              <div>
                <h1 className="rabit-algo-title">{definition.name}</h1>
                <p
                  style={{
                    margin: "0.25rem 0 0",
                    fontSize: "0.86rem",
                    color: "var(--text-secondary)",
                  }}
                >
                  {definition.description}
                </p>
              </div>

              <div className="rabit-algo-meta-pills">
                <span className="rabit-algo-meta-chip">
                  {definition.difficulty === "intermediate"
                    ? "Intermediate"
                    : definition.difficulty === "advanced"
                      ? "Advanced"
                      : "Beginner"}
                </span>
                <span className="rabit-algo-meta-chip">
                  {isBinarySearch ||
                  isJumpSearch ||
                  isInterpolationSearch ||
                  isExponentialSearch ||
                  isFibonacciSearch ||
                  isTernarySearch
                    ? "Sorted input required"
                    : isLinearSearch || isHashSearch || isArrayTraversal || isLinkedListTraversal
                      ? isArrayTraversal || isLinkedListTraversal
                        ? "Read-only scan · 0 writes"
                        : "Unsorted input supported"
                      : definition.complexity.stable
                        ? "Stable"
                        : "Unstable"}
                </span>
                <span className="rabit-algo-meta-chip">
                  {isQuickSort
                    ? "In-place partition (O(log n)–O(n) stack)"
                    : isHeapSort
                      ? "In-place · O(1) aux space"
                      : isCountingSort
                        ? "Out-of-place · Θ(n + k) aux"
                        : isRadixSort
                          ? "Out-of-place · Θ(n + b) aux"
                          : isBucketSort
                            ? "Out-of-place · Θ(n + k) aux"
                            : isShellSort
                              ? "In-place · Θ(1) aux"
                              : isCocktailSort
                                ? "In-place · O(1) aux"
                                : isCombSort
                                  ? "In-place · Θ(1) aux"
                                  : isHashSearch
                                    ? "Out-of-place table · Θ(n + m) aux"
                                    : isPrefixSum
                                      ? normalizePrefixMode(selectedVariant) ===
                                        "matrix-prefix"
                                        ? "2D Prefix P · Θ(r·c) aux · Query Θ(1)"
                                        : normalizePrefixMode(selectedVariant) ===
                                              "subarray-sum" &&
                                            prefixConfig.subarrayStrategy ===
                                              "optimized-map"
                                          ? "Hash map · Θ(n) time & aux"
                                          : `${prefixConfig.representation === "inclusive" ? "Inclusive n" : "Exclusive n+1"} · Build Θ(n) · Query Θ(1)`
                                      : isSuffixSum
                                        ? normalizeSuffixMode(selectedVariant) ===
                                            "equilibrium-index" ||
                                          normalizeSuffixMode(selectedVariant) ===
                                            "equal-partition" ||
                                          normalizeSuffixMode(selectedVariant) ===
                                            "minimum-partition-difference"
                                          ? suffixConfig.equilibriumStrategy ===
                                              "precomputed" &&
                                            normalizeSuffixMode(selectedVariant) ===
                                              "equilibrium-index"
                                            ? "Precomputed P+S · Θ(n) aux"
                                            : "Running sum · Θ(1) aux"
                                          : normalizeSuffixMode(selectedVariant) ===
                                              "product-except-self"
                                            ? suffixConfig.productStrategy ===
                                              "two-buffer"
                                              ? "L & R buffers · Θ(n) aux"
                                              : "Output reuse · Θ(1) aux"
                                            : `${suffixConfig.representation} · Build Θ(n) · Query Θ(1)`
                                    : isArrayRotation
                                      ? normalizeRotationStrategy(selectedVariant) ===
                                        "auxiliary-buffer"
                                        ? "Out-of-place · Θ(n) buffer B"
                                        : normalizeRotationStrategy(selectedVariant) ===
                                            "juggling"
                                          ? "In-place · Θ(1) GCD juggling"
                                          : normalizeRotationStrategy(selectedVariant) ===
                                              "repeated-shift"
                                            ? "In-place · Θ(1) aux"
                                            : "Three-reversal · Θ(1) aux"
                                    : isArrayReversal
                                      ? normalizeReversalStrategy(selectedVariant) ===
                                        "iterative"
                                        ? "In-place · Θ(1) aux"
                                        : normalizeReversalStrategy(selectedVariant) ===
                                            "recursive"
                                          ? "In-place · Θ(n) stack"
                                          : "Out-of-place · Θ(n) buffer B"
                                    : isArrayDeletion
                                      ? "Kernel Θ(1) · Resize Θ(C')"
                                      : isArrayInsertion
                                      ? "Spare Θ(1) · Resize Θ(C')"
                                      : isLinkedListInsertion || isLinkedListDeletion
                                        ? "Θ(1) aux · O(n) node storage"
                                        : isLinkedListReversal
                                          ? normalizeLinkedListReversalMode(selectedVariant, llMutationConfig.kind) === "recursive-singly"
                                            ? "Call stack · O(n) frames"
                                            : "In-place · Θ(1) aux"
                                          : isLinkedListTraversal
                                        ? "Θ(1) aux · O(n) node storage"
                                        : isArrayTraversal
                                      ? "Sequential · Θ(1) aux space"
                                    : isJumpSearch ||
                                      isInterpolationSearch ||
                                      isExponentialSearch ||
                                      isFibonacciSearch ||
                                      isTernarySearch
                                    ? "In-place · Θ(1) aux"
                                    : isBinarySearch
                                      ? binaryImplementation === "recursive"
                                        ? "Call stack · O(log n) aux"
                                        : selectedVariant === "all"
                                          ? "O(1) working · O(k) output"
                                          : "In-place · Θ(1) aux"
                                      : isLinearSearch
                                        ? selectedVariant === "all"
                                          ? "Output matches: O(k)"
                                          : "In-place · O(1) aux"
                                        : definition.complexity.inPlace
                                          ? "In-place"
                                          : "Out-of-place (O(n) aux)"}
                </span>
                <span className="rabit-algo-meta-chip">
                  {isCountingSort
                    ? "Non-comparison · Distribution"
                    : isRadixSort
                      ? "Non-comparison · Radix digits"
                      : isBucketSort
                        ? "Hybrid · Distribution + Insertion Sort"
                        : isShellSort
                          ? "Comparison · Diminishing gaps"
                          : isCocktailSort
                            ? "Comparison · Bidirectional"
                            : isCombSort
                              ? "Comparison · Shrinking gaps"
                              : isJumpSearch
                                ? "Block jumps · O(√n)"
                                : isInterpolationSearch
                                  ? "Value estimation · O(log log n) uniform*"
                                  : isExponentialSearch
                                    ? "Doubling expansion + Binary · O(log(p+2))"
                                    : isFibonacciSearch
                                      ? "Fibonacci partitioning · Offset + clamping"
                                      : isTernarySearch
                                        ? "Three-way partitioning · Dual midpoints"
                                        : isHashSearch
                                          ? "Non-comparison · Hash bucket lookup"
                                          : isPrefixSum
                                            ? "Preprocessing · Cumulative Range Queries"
                                            : isSuffixSum
                                              ? "Reverse Accumulation · Bidirectional Aggregation"
                                          : isArrayRotation
                                            ? normalizeRotationStrategy(selectedVariant) ===
                                              "repeated-shift"
                                              ? "Repeated shift · Θ(n·k)"
                                              : "Cyclic shift · Θ(n)"
                                          : isArrayReversal
                                            ? "Bidirectional · Θ(n)"
                                          : isArrayDeletion
                                            ? "Left-shift & Compaction · Θ(n)"
                                            : isArrayInsertion
                                            ? "Copy-shift · Θ(n - p + 1)"
                                            : isLinkedListInsertion || isLinkedListDeletion || isLinkedListReversal
                                              ? "Non-comparison · Pointer links"
                                              : isLinkedListTraversal
                                              ? "Pointer-following · Θ(n + 1)"
                                              : isArrayTraversal
                                            ? "Sequential / Strided · O(ceil(n/s))"
                                          : isBinarySearch
                                          ? "Divide & conquer · Interval halving"
                                          : isLinearSearch
                                            ? "Sequential · No sort required"
                                            : "Comparison-based"}
                </span>
                <span className="rabit-algo-meta-chip">
                  {isBubbleSort
                    ? selectedVariant === "standard"
                      ? "Non-adaptive (standard)"
                      : "Adaptive (early exit)"
                    : isJumpSearch
                      ? "First occurrence · Strict < endpoint"
                      : isInterpolationSearch
                        ? normalizeInterpolationSearchMode(selectedVariant) ===
                          "first-occurrence"
                          ? "First occurrence · Shrinks high = pos - 1"
                          : "Any match · Linear formula probe"
                        : isExponentialSearch
                          ? normalizeExponentialSearchMode(selectedVariant) ===
                            "first-occurrence"
                            ? "First occurrence · Bounded leftmost scan"
                            : "Any match · Early bounded exit"
                          : isFibonacciSearch
                            ? normalizeFibonacciSearchMode(selectedVariant) ===
                              "first-occurrence"
                              ? "First occurrence · Reduces left with provisional match"
                              : "Any match · Offset −1 sentinel"
                            : isTernarySearch
                              ? normalizeTernarySearchMode(selectedVariant) ===
                                "first-occurrence"
                                ? "First occurrence · Retains preceding candidates"
                                : "Any match · Dual midpoint early exit"
                              : isHashSearch
                                ? normalizeHashSearchStrategy(
                                    selectedVariant,
                                  ) === "linear-probing"
                                  ? "Open addressing · Linear probe step +1"
                                  : "Separate chaining · Bucket linked chains"
                                : isPrefixSum
                                  ? `${normalizePrefixMode(selectedVariant)} · ${prefixConfig.representation === "inclusive" ? "Inclusive P[i]" : "Exclusive P[0]=0"} · cap ${prefixConfig.capacity}`
                                  : isSuffixSum
                                    ? `${normalizeSuffixMode(selectedVariant)} · ${suffixConfig.representation} · cap ${suffixConfig.capacity}`
                                  : isDifferenceArray
                                    ? `${normalizeDifferenceMode(selectedVariant)} · ${differenceConfig.representation} · ${differenceConfig.endpointConvention}`
                                    : isTwoPointers
                                      ? `${normalizeTwoPointerMode(selectedVariant)} · ${draftValues.length} items`
                                      : isSlidingWindow
                                        ? `${normalizeSlidingWindowMode(selectedVariant)} · K=${slidingWindowConfig.windowSize}`
                                        : isKadane
                                          ? `${kadaneConfig.mode} · ${kadaneConfig.variant} · ${kadaneConfig.subarrayPolicy}`
                                          : isDNF
                                            ? `${dnfConfig.mode} · pivot=${dnfConfig.mode === "sort-three-values" ? 1 : dnfConfig.pivot} · ${dnfConfig.variant}`
                                : isArrayRotation
                                  ? `${rotationConfig.direction} ${rotationConfig.distance} · cap ${rotationConfig.capacity} · ${normalizeRotationStrategy(selectedVariant)}`
                                : isArrayReversal
                                  ? `${
                                      reversalConfig.rangeKind === "partial" &&
                                      draftValues.length > 0
                                        ? `Partial [${reversalConfig.rangeStart}..${reversalConfig.rangeEnd}]`
                                        : "Full range"
                                    } · ${normalizeReversalStrategy(selectedVariant)}`
                                : isArrayDeletion
                                  ? deletionConfig.deletionMode === "all-occurrences"
                                    ? "Read/Write stable compaction"
                                    : deletionConfig.deletionMode === "first-occurrence"
                                      ? "Linear search + left shift"
                                      : normalizeDeletionStorageMode(selectedVariant) ===
                                          "dynamic"
                                        ? `Dynamic · shrink ${deletionConfig.shrinkPolicy}`
                                        : "Fixed capacity · left shift"
                                  : isArrayInsertion
                                  ? normalizeStorageMode(selectedVariant) === "dynamic"
                                    ? "Dynamic 2x relocation"
                                    : "Fixed capacity guard"
                                  : isLinkedListInsertion || isLinkedListDeletion || isLinkedListReversal
                                    ? `${llMutationConfig.kind} · ${selectedVariant}`
                                    : isLinkedListTraversal
                                    ? `${linkedListConfig.kind} · ${linkedListConfig.direction}`
                                  : isArrayTraversal
                                  ? `${traversalDirection === "reverse" ? "Reverse (n-1 -> 0)" : "Forward (0 -> n-1)"} · stride ${traversalStride}`
                                : isBinarySearch
                                ? normalizeBinarySearchMode(selectedVariant) ===
                                    "lower-bound" ||
                                  normalizeBinarySearchMode(selectedVariant) ===
                                    "upper-bound"
                                  ? "Half-open [low, high)"
                                  : "Inclusive [low, high]"
                                : isLinearSearch
                                  ? selectedVariant === "first"
                                    ? "Early exit on first match"
                                    : "Full array scan"
                                  : definition.complexity.adaptive
                                    ? "Adaptive"
                                    : "Non-adaptive"}
                </span>
                {definition.complexity.recursive && (
                  <span className="rabit-algo-meta-chip">
                    Recursive · Divide & conquer
                  </span>
                )}
                {definition.complexity.online && (
                  <span className="rabit-algo-meta-chip">Online</span>
                )}
              </div>

              <div className="hidden md:block">
                <Tabs
                  value={sectionTab}
                  onValueChange={(v) => setSectionTab(v as BuilderSectionTab)}
                >
                  <TabsList>
                    <TabsTrigger value="visualization">
                      Visualization
                    </TabsTrigger>
                    <TabsTrigger value="explanation">Explanation</TabsTrigger>
                    <TabsTrigger value="source">Source Code</TabsTrigger>
                    <TabsTrigger value="complexity">Complexity</TabsTrigger>
                    <TabsTrigger value="practice">
                      Practice & Compare
                    </TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>
            </div>
          </div>
        )}

        {/* Mobile segmented navigation + full-width input drawer trigger */}
        <div className="rabit-algo-mobile-tabs">
          <Tabs
            value={mobileTab}
            onValueChange={(v) => setMobileTab(v as MobileWorkspaceTab)}
          >
            <TabsList>
              <TabsTrigger value="visual">Visual</TabsTrigger>
              {isShellSort && <TabsTrigger value="groups">Groups</TabsTrigger>}
              {isCocktailSort && (
                <TabsTrigger value="sweeps">Sweeps</TabsTrigger>
              )}
              {isCombSort && <TabsTrigger value="gaps">Gaps</TabsTrigger>}
              <TabsTrigger value="code">Code</TabsTrigger>
              <TabsTrigger value="inspect">Inspect</TabsTrigger>
              {hasRichWorkspace && (
                <TabsTrigger value="learn">Learn</TabsTrigger>
              )}
            </TabsList>
          </Tabs>

          <Button
            size="sm"
            variant="outline"
            className="rabit-algo-mobile-config-btn"
            leading={<Icon name="settings" size={16} />}
            onClick={() => setMobileInputSheetOpen(true)}
          >
            Configure input
          </Button>
        </div>

        {/* Dedicated Desktop Tabs: Explanation / Full Source / Complexity / Practice & Compare */}
        {isBubbleSort && sectionTab === "explanation" && (
          <div className="hidden md:block">
            <BubbleSortExplanation
              onLoadStabilityDemo={() => {
                const demo = [...BUBBLE_SORT_STABILITY_INPUT]
                setDraftValues(demo)
                setExternalDraftVersion((v) => v + 1)
                setSectionTab("visualization")
                void runTrace(demo, seed, selectedVariant)
              }}
              onLoadGuidedWalkthrough={() => {
                const guided = [...BUBBLE_SORT_GUIDED_INPUT]
                setDraftValues(guided)
                setSelectedVariant("optimized")
                setExternalDraftVersion((v) => v + 1)
                setSectionTab("visualization")
                void runTrace(guided, seed, "optimized")
              }}
            />
          </div>
        )}

        {isSelectionSort && sectionTab === "explanation" && (
          <div className="hidden md:block">
            <SelectionSortExplanation
              onLoadInstabilityDemo={() => {
                const demo = [...SELECTION_SORT_INSTABILITY_INPUT]
                setDraftValues(demo)
                setExternalDraftVersion((v) => v + 1)
                setSectionTab("visualization")
                void runTrace(demo, seed)
              }}
              onLoadGuidedWalkthrough={() => {
                const guided = [...SELECTION_SORT_GUIDED_INPUT]
                setDraftValues(guided)
                setExternalDraftVersion((v) => v + 1)
                setSectionTab("visualization")
                void runTrace(guided, seed)
              }}
            />
          </div>
        )}

        {isInsertionSort && sectionTab === "explanation" && (
          <div className="hidden md:block">
            <InsertionSortExplanation
              onLoadGuidedWalkthrough={() => {
                const guided = [...INSERTION_SORT_GUIDED_INPUT]
                setDraftValues(guided)
                setExternalDraftVersion((v) => v + 1)
                setSectionTab("visualization")
                void runTrace(guided, seed)
              }}
              onLoadNearlySortedDemo={() => {
                const demo = [...INSERTION_SORT_NEARLY_SORTED_DEMO]
                setDraftValues(demo)
                setExternalDraftVersion((v) => v + 1)
                setSectionTab("visualization")
                void runTrace(demo, seed)
              }}
              onLoadStabilityDemo={() => {
                const demo = [...INSERTION_SORT_STABILITY_DEMO]
                setDraftValues(demo)
                setExternalDraftVersion((v) => v + 1)
                setSectionTab("visualization")
                void runTrace(demo, seed)
              }}
            />
          </div>
        )}

        {isMergeSort && sectionTab === "explanation" && (
          <div className="hidden md:block">
            <MergeSortExplanation
              onLoadGuidedWalkthrough={() => {
                const guided = [...MERGE_SORT_GUIDED_INPUT]
                setDraftValues(guided)
                setExternalDraftVersion((v) => v + 1)
                setSectionTab("visualization")
                void runTrace(guided, seed)
              }}
              onLoadUnevenSplitDemo={() => {
                const demo = [...MERGE_SORT_UNEVEN_INPUT]
                setDraftValues(demo)
                setExternalDraftVersion((v) => v + 1)
                setSectionTab("visualization")
                void runTrace(demo, seed)
              }}
              onLoadStabilityDemo={() => {
                const demo = [...MERGE_SORT_STABILITY_INPUT]
                setDraftValues(demo)
                setExternalDraftVersion((v) => v + 1)
                setSectionTab("visualization")
                void runTrace(demo, seed)
              }}
            />
          </div>
        )}

        {isQuickSort && sectionTab === "explanation" && (
          <div className="hidden md:block">
            <QuickSortExplanation
              onLoadGuidedWalkthrough={() => {
                const guided = [...QUICK_SORT_GUIDED_INPUT]
                setDraftValues(guided)
                setSelectedVariant("last")
                setExternalDraftVersion((v) => v + 1)
                setSectionTab("visualization")
                void runTrace(guided, seed, "last")
              }}
              onLoadMedianOfThreeDemo={() => {
                const guided = [...QUICK_SORT_GUIDED_INPUT]
                setDraftValues(guided)
                setSelectedVariant("median-of-three")
                setExternalDraftVersion((v) => v + 1)
                setSectionTab("visualization")
                void runTrace(guided, seed, "median-of-three")
              }}
              onLoadAllEqualDemo={() => {
                const demo = [...QUICK_SORT_DUPLICATE_INPUT]
                setDraftValues(demo)
                setSelectedVariant("last")
                setExternalDraftVersion((v) => v + 1)
                setSectionTab("visualization")
                void runTrace(demo, seed, "last")
              }}
              onLoadStabilityDemo={() => {
                const demo = [...QUICK_SORT_STABILITY_INPUT]
                setDraftValues(demo)
                setSelectedVariant("last")
                setExternalDraftVersion((v) => v + 1)
                setSectionTab("visualization")
                void runTrace(demo, seed, "last")
              }}
              onLoadWorstCaseDemo={() => {
                const demo = [1, 2, 3, 4, 5, 6, 7, 8]
                setDraftValues(demo)
                setSelectedVariant("last")
                setExternalDraftVersion((v) => v + 1)
                setSectionTab("visualization")
                void runTrace(demo, seed, "last")
              }}
            />
          </div>
        )}

        {isHeapSort && sectionTab === "explanation" && (
          <div className="hidden md:block">
            <HeapSortExplanation
              onLoadGuidedInput={(values, variant) => {
                const targetVariant = variant ?? "max"
                setDraftValues(values)
                setSelectedVariant(targetVariant)
                setExternalDraftVersion((v) => v + 1)
                setSectionTab("visualization")
                void runTrace(values, seed, targetVariant)
              }}
            />
          </div>
        )}

        {isCountingSort && sectionTab === "explanation" && (
          <div className="hidden md:block">
            <CountingSortExplanation
              onLoadPresetInput={(values) => {
                setDraftValues(values)
                setExternalDraftVersion((v) => v + 1)
                setSectionTab("visualization")
                void runTrace(values, seed, selectedVariant)
              }}
            />
          </div>
        )}

        {isRadixSort && sectionTab === "explanation" && (
          <div className="hidden md:block">
            <RadixSortExplanation
              onLoadScenario={(_presetId, values, variant) => {
                const targetVariant = variant ?? selectedVariant
                setDraftValues(values)
                if (variant) setSelectedVariant(variant)
                setExternalDraftVersion((v) => v + 1)
                setSectionTab("visualization")
                void runTrace(values, seed, targetVariant)
              }}
            />
          </div>
        )}

        {isBucketSort && sectionTab === "explanation" && (
          <div className="hidden md:block">
            <BucketSortExplanation
              onLoadScenario={(_presetId, values, variant) => {
                const targetVariant = variant ?? selectedVariant
                setDraftValues(values)
                if (variant) setSelectedVariant(variant)
                setExternalDraftVersion((v) => v + 1)
                setSectionTab("visualization")
                void runTrace(values, seed, targetVariant)
              }}
            />
          </div>
        )}

        {isShellSort && sectionTab === "explanation" && (
          <div className="hidden md:block">
            <ShellSortExplanation
              onLoadScenario={(values, strategy, customGaps) => {
                setDraftValues(values)
                setSelectedVariant(strategy)
                if (customGaps) {
                  shellCustomGapsRef.current = customGaps
                  setShellCustomGaps(customGaps)
                }
                setExternalDraftVersion((v) => v + 1)
                setSectionTab("visualization")
                void runTrace(values, seed, strategy, customGaps)
              }}
            />
          </div>
        )}

        {isCocktailSort && sectionTab === "explanation" && (
          <div className="hidden md:block">
            <CocktailSortExplanation
              onLoadScenario={(values) => {
                setDraftValues(values)
                setExternalDraftVersion((v) => v + 1)
                setSectionTab("visualization")
                void runTrace(values, seed)
              }}
            />
          </div>
        )}

        {isCombSort && sectionTab === "explanation" && (
          <div className="hidden md:block">
            <CombSortExplanation
              onLoadScenario={(values, factor) => {
                setSectionTab("visualization")
                handleCombShrinkFactorChange(
                  factor ?? COMB_SORT_INPUT_LIMITS.defaultShrinkFactor,
                  values,
                )
              }}
            />
          </div>
        )}

        {isLinearSearch && sectionTab === "explanation" && (
          <div className="hidden md:block">
            <LinearSearchExplanation
              onLoadScenario={(values, target, mode) => {
                setSectionTab("visualization")
                handleLoadLinearSearchScenario(values, target, mode)
              }}
            />
          </div>
        )}

        {isBinarySearch && sectionTab === "explanation" && (
          <div className="hidden md:block">
            <BinarySearchExplanation
              onLoadScenario={(values, target, mode) => {
                setSectionTab("visualization")
                handleLoadBinarySearchScenario(values, target, mode)
              }}
            />
          </div>
        )}

        {isJumpSearch && sectionTab === "explanation" && (
          <div className="hidden md:block">
            <JumpSearchExplanation state={currentState} />
          </div>
        )}

        {isInterpolationSearch && sectionTab === "explanation" && (
          <div className="hidden md:block">
            <InterpolationSearchExplanation state={currentState} />
          </div>
        )}

        {isExponentialSearch && sectionTab === "explanation" && (
          <div className="hidden md:block">
            <ExponentialSearchExplanation state={currentState} />
          </div>
        )}

        {isFibonacciSearch && sectionTab === "explanation" && (
          <div className="hidden md:block">
            <FibonacciSearchExplanation
              onSelectScenario={(values, target, mode) =>
                handleLoadFibonacciSearchScenario(values, target, mode)
              }
            />
          </div>
        )}

        {isTernarySearch && sectionTab === "explanation" && (
          <div className="hidden md:block">
            <TernarySearchExplanation
              onSelectScenario={(values, target, mode) =>
                handleLoadTernarySearchScenario(values, target, mode)
              }
            />
          </div>
        )}

        {isHashSearch && sectionTab === "explanation" && (
          <div className="hidden md:block">
            <HashSearchExplanation
              onLoadScenario={(values, target, strategy) => {
                setSectionTab("visualization")
                handleLoadHashSearchScenario(values, target, strategy)
              }}
            />
          </div>
        )}

        {isLinkedListTraversal && sectionTab === "explanation" && (
          <div className="hidden md:block">
            <LinkedListTraversalExplanation state={currentState} />
          </div>
        )}
        {isLinkedListMutation && sectionTab === "explanation" && (
          <div className="hidden md:block">
            <LinkedListMutationExplanation
              algorithmKind={
                isLinkedListInsertion
                  ? "insertion"
                  : isLinkedListDeletion
                    ? "deletion"
                    : "reversal"
              }
              state={currentState}
            />
          </div>
        )}
        {isLinkedListPointerAnalysis && sectionTab === "explanation" && (
          <div className="hidden md:block">
            <LinkedListPointerAnalysisExplanation
              algorithmKind={
                isFindMiddleNode
                  ? "find-middle-node"
                  : isCycleDetection
                    ? "cycle-detection"
                    : "cycle-removal"
              }
              state={currentState}
            />
          </div>
        )}
        {isLinkedListMultiAlgorithm && sectionTab === "explanation" && (
          <div className="hidden md:block">
            <LinkedListMultiAlgorithmExplanation
              algorithmKind={
                isMergeSorted
                  ? "merge-sorted-linked-lists"
                  : isRemoveNth
                    ? "remove-nth-node-from-end"
                    : "intersection-of-linked-lists"
              }
            />
          </div>
        )}

        {isArrayTraversal && sectionTab === "explanation" && (
          <div className="hidden md:block">
            <ArrayTraversalExplanation
              onLoadScenario={(params) => {
                setSectionTab("visualization")
                handleLoadArrayTraversalScenario(params)
              }}
            />
          </div>
        )}

        {isArrayInsertion && sectionTab === "explanation" && (
          <div className="hidden md:block">
            <ArrayInsertionExplanation
              onLoadScenario={(params) => {
                setSectionTab("visualization")
                handleLoadArrayInsertionScenario(params)
              }}
            />
          </div>
        )}

        {isArrayDeletion && sectionTab === "explanation" && (
          <div className="hidden md:block">
            <ArrayDeletionExplanation
              onLoadScenario={(params) => {
                setSectionTab("visualization")
                handleLoadArrayDeletionScenario(params)
              }}
            />
          </div>
        )}

        {isArrayReversal && sectionTab === "explanation" && (
          <div className="hidden md:block">
            <ArrayReversalExplanation
              onLoadScenario={(params) => {
                setSectionTab("visualization")
                handleLoadArrayReversalScenario(params)
              }}
            />
          </div>
        )}

        {isArrayRotation && sectionTab === "explanation" && (
          <div className="hidden md:block">
            <ArrayRotationExplanation
              onLoadScenario={(params) => {
                setSectionTab("visualization")
                handleLoadArrayRotationScenario(params)
              }}
            />
          </div>
        )}

        {isPrefixSum && sectionTab === "explanation" && (
          <div className="hidden md:block">
            <PrefixSumExplanation
              onLoadScenario={(params) => {
                setSectionTab("visualization")
                handleLoadPrefixSumScenario(params)
              }}
            />
          </div>
        )}

        {isSuffixSum && sectionTab === "explanation" && (
          <div className="hidden md:block">
            <SuffixSumExplanation
              onLoadScenario={(params) => {
                setSectionTab("visualization")
                handleLoadSuffixSumScenario(params)
              }}
            />
          </div>
        )}

        {isDifferenceArray && sectionTab === "explanation" && (
          <div className="hidden md:block">
            <DifferenceArrayExplanation state={currentState} />
          </div>
        )}

        {isTwoPointers && sectionTab === "explanation" && (
          <div className="hidden md:block">
            <TwoPointersExplanation />
          </div>
        )}

        {isSlidingWindow && sectionTab === "explanation" && (
          <div className="hidden md:block">
            <SlidingWindowExplanation />
          </div>
        )}

        {isKadane && sectionTab === "explanation" && (
          <div className="hidden md:block">
            <KadaneExplanation />
          </div>
        )}

        {isDNF && sectionTab === "explanation" && (
          <div className="hidden md:block">
            <DutchNationalFlagExplanation />
          </div>
        )}

        {hasRichWorkspace && sectionTab === "source" && (
          <div className="hidden md:block">
            <SourceCodePanel
              definitions={resolvedSourceDefs}
              selectedLanguage={selectedLanguage}
              activeLocationKey={currentState.lastLocationKey}
              onChangeLanguage={setSelectedLanguage}
            />
          </div>
        )}

        {isBubbleSort && sectionTab === "complexity" && (
          <div className="hidden md:block">
            <BubbleSortComplexityExplorer
              initialSize={Math.max(2, draftValues.length || 16)}
            />
          </div>
        )}

        {isSelectionSort && sectionTab === "complexity" && (
          <div className="hidden md:block">
            <SelectionSortComplexityExplorer
              initialSize={Math.max(2, draftValues.length || 16)}
            />
          </div>
        )}

        {isInsertionSort && sectionTab === "complexity" && (
          <div className="hidden md:block">
            <InsertionSortComplexityExplorer
              initialSize={Math.max(2, draftValues.length || 16)}
              workspaceValues={draftValues}
            />
          </div>
        )}

        {isMergeSort && sectionTab === "complexity" && (
          <div className="hidden md:block">
            <MergeSortRecurrenceExplorer
              initialSize={Math.max(2, draftValues.length || 16)}
            />
          </div>
        )}

        {isQuickSort && sectionTab === "complexity" && (
          <div className="hidden md:block">
            <QuickSortComplexityExplorer
              initialSize={Math.max(4, draftValues.length || 16)}
            />
          </div>
        )}

        {isHeapSort && sectionTab === "complexity" && (
          <div className="hidden md:block">
            <HeapComplexityExplorer />
          </div>
        )}

        {isCountingSort && sectionTab === "complexity" && (
          <div className="hidden md:block">
            <CountingComplexityExplorer />
          </div>
        )}

        {isRadixSort && sectionTab === "complexity" && (
          <div className="hidden md:block">
            <RadixComplexityExplorer />
          </div>
        )}

        {isBucketSort && sectionTab === "complexity" && (
          <div className="hidden md:block">
            <BucketDistributionExplorer />
          </div>
        )}

        {isShellSort && sectionTab === "complexity" && (
          <div className="hidden md:block">
            <ShellComplexityExplorer
              initialSize={Math.max(8, draftValues.length || 16)}
            />
          </div>
        )}

        {isCocktailSort && sectionTab === "complexity" && (
          <div className="hidden md:block">
            <CocktailComplexityExplorer
              initialSize={Math.max(2, draftValues.length || 16)}
            />
          </div>
        )}

        {isCombSort && sectionTab === "complexity" && (
          <div className="hidden md:block">
            <CombComplexityExplorer
              initialSize={Math.max(4, draftValues.length || 16)}
            />
          </div>
        )}

        {isLinearSearch && sectionTab === "complexity" && (
          <div className="hidden md:block">
            <LinearSearchComplexityExplorer
              initialSize={Math.max(1, draftValues.length || 10)}
            />
          </div>
        )}

        {isBinarySearch && sectionTab === "complexity" && (
          <div className="hidden md:block">
            <BinarySearchComplexityExplorer
              initialSize={Math.max(4, draftValues.length || 10)}
            />
          </div>
        )}

        {isJumpSearch && sectionTab === "complexity" && (
          <div className="hidden md:block">
            <JumpSearchComplexityExplorer />
          </div>
        )}

        {isInterpolationSearch && sectionTab === "complexity" && (
          <div className="hidden md:block">
            <InterpolationSearchComplexityExplorer />
          </div>
        )}

        {isExponentialSearch && sectionTab === "complexity" && (
          <div className="hidden md:block">
            <ExponentialSearchComplexityExplorer
              initialSize={Math.max(4, draftValues.length || 32)}
            />
          </div>
        )}

        {isFibonacciSearch && sectionTab === "complexity" && (
          <div className="hidden md:block">
            <FibonacciSearchComplexityExplorer
              initialSize={Math.max(4, draftValues.length || 32)}
            />
          </div>
        )}

        {isTernarySearch && sectionTab === "complexity" && (
          <div className="hidden md:block">
            <TernarySearchComplexityExplorer
              initialSize={Math.max(4, draftValues.length || 64)}
            />
          </div>
        )}

        {isHashSearch && sectionTab === "complexity" && (
          <div className="hidden md:block">
            <HashSearchComplexityExplorer
              arrayLength={draftValues.length}
            />
          </div>
        )}

        {isLinkedListTraversal && sectionTab === "complexity" && (
          <div className="hidden md:block">
            <LinkedListTraversalComplexityExplorer />
          </div>
        )}
        {isLinkedListMutation && sectionTab === "complexity" && (
          <div className="hidden md:block">
            <LinkedListMutationComplexityExplorer />
          </div>
        )}
        {isLinkedListPointerAnalysis && sectionTab === "complexity" && (
          <div className="hidden md:block">
            <LinkedListPointerAnalysisComplexityExplorer />
          </div>
        )}
        {isLinkedListMultiAlgorithm && sectionTab === "complexity" && (
          <div className="hidden md:block">
            <LinkedListMultiAlgorithmComplexityExplorer />
          </div>
        )}

        {isArrayTraversal && sectionTab === "complexity" && (
          <div className="hidden md:block">
            <ArrayTraversalComplexityExplorer
              arrayLength={draftValues.length}
            />
          </div>
        )}

        {isArrayInsertion && sectionTab === "complexity" && (
          <div className="hidden md:block">
            <ArrayInsertionComplexityExplorer
              arrayLength={draftValues.length}
            />
          </div>
        )}

        {isArrayDeletion && sectionTab === "complexity" && (
          <div className="hidden md:block">
            <ArrayDeletionComplexityExplorer
              arrayLength={draftValues.length}
            />
          </div>
        )}

        {isArrayReversal && sectionTab === "complexity" && (
          <div className="hidden md:block">
            <ArrayReversalComplexityExplorer
              arrayLength={draftValues.length}
            />
          </div>
        )}

        {isArrayRotation && sectionTab === "complexity" && (
          <div className="hidden md:block">
            <ArrayRotationComplexityExplorer
              arrayLength={draftValues.length}
            />
          </div>
        )}

        {isPrefixSum && sectionTab === "complexity" && (
          <div className="hidden md:block">
            <PrefixSumComplexityExplorer
              arrayLength={draftValues.length}
            />
          </div>
        )}

        {isSuffixSum && sectionTab === "complexity" && (
          <div className="hidden md:block">
            <SuffixSumComplexityExplorer
              arrayLength={draftValues.length}
            />
          </div>
        )}

        {isDifferenceArray && sectionTab === "complexity" && (
          <div className="hidden md:block">
            <DifferenceArrayComplexityExplorer />
          </div>
        )}

        {isTwoPointers && sectionTab === "complexity" && (
          <div className="hidden md:block">
            <TwoPointersComplexityExplorer />
          </div>
        )}

        {isSlidingWindow && sectionTab === "complexity" && (
          <div className="hidden md:block">
            <SlidingWindowComplexityExplorer />
          </div>
        )}

        {isKadane && sectionTab === "complexity" && (
          <div className="hidden md:block">
            <KadaneComplexityExplorer />
          </div>
        )}

        {isDNF && sectionTab === "complexity" && (
          <div className="hidden md:block">
            <DutchNationalFlagComplexityExplorer />
          </div>
        )}

        {isBubbleSort && sectionTab === "practice" && (
          <div
            className="hidden md:flex"
            style={{ flexDirection: "column", gap: "1rem" }}
          >
            <BubbleSortVariantComparison values={draftValues} />
            <BubbleSortChallenge />
          </div>
        )}

        {isSelectionSort && sectionTab === "practice" && (
          <div
            className="hidden md:flex"
            style={{ flexDirection: "column", gap: "1rem" }}
          >
            <CrossAlgorithmComparison
              key={draftValues.join(",")}
              values={draftValues}
            />
            <SelectionSortChallenge />
          </div>
        )}

        {isInsertionSort && sectionTab === "practice" && (
          <div
            className="hidden md:flex"
            style={{ flexDirection: "column", gap: "1rem" }}
          >
            <CrossAlgorithmComparison
              key={draftValues.join(",")}
              values={draftValues}
              defaultLeftAlgorithm="insertion-sort"
              defaultRightAlgorithm="selection-sort"
            />
            <InsertionSortChallenge />
          </div>
        )}

        {isMergeSort && sectionTab === "practice" && (
          <div
            className="hidden md:flex"
            style={{ flexDirection: "column", gap: "1rem" }}
          >
            <CrossAlgorithmComparison
              key={draftValues.join(",")}
              values={draftValues}
              defaultLeftAlgorithm="merge-sort"
              defaultRightAlgorithm="insertion-sort"
            />
            <MergeSortChallenge />
          </div>
        )}

        {isQuickSort && sectionTab === "practice" && (
          <div
            className="hidden md:flex"
            style={{ flexDirection: "column", gap: "1rem" }}
          >
            <CrossAlgorithmComparison
              key={draftValues.join(",")}
              values={draftValues}
              defaultLeftAlgorithm="quick-last"
              defaultRightAlgorithm="merge-sort"
            />
            <QuickSortChallenge />
          </div>
        )}

        {isHeapSort && mobileTab === "learn" && (
          <div className="flex flex-col gap-4 md:hidden">
            <HeapSortExplanation
              onLoadGuidedInput={(values, variant) => {
                const targetVariant = variant ?? "max"
                setDraftValues(values)
                setSelectedVariant(targetVariant)
                setExternalDraftVersion((v) => v + 1)
                setMobileTab("visual")
                void runTrace(values, seed, targetVariant)
              }}
            />
            <HeapComplexityExplorer />
            <CrossAlgorithmComparison
              key={draftValues.join(",")}
              values={draftValues}
              defaultLeftAlgorithm="heap-max"
              defaultRightAlgorithm="quick-last"
            />
            <HeapSortChallenge />
          </div>
        )}

        {isCountingSort && mobileTab === "learn" && (
          <div className="flex flex-col gap-4 md:hidden">
            <CountingSortExplanation
              onLoadPresetInput={(values) => {
                setDraftValues(values)
                setExternalDraftVersion((v) => v + 1)
                setMobileTab("visual")
                void runTrace(values, seed, selectedVariant)
              }}
            />
            <CountingComplexityExplorer />
            <CrossAlgorithmComparison
              key={draftValues.join(",")}
              values={draftValues}
              defaultLeftAlgorithm="counting-sort"
              defaultRightAlgorithm="merge-sort"
            />
            <CountingSortChallenge />
          </div>
        )}

        {isRadixSort && mobileTab === "learn" && (
          <div className="flex flex-col gap-4 md:hidden">
            <RadixSortExplanation
              onLoadScenario={(_presetId, values, variant) => {
                const targetVariant = variant ?? selectedVariant
                setDraftValues(values)
                if (variant) setSelectedVariant(variant)
                setExternalDraftVersion((v) => v + 1)
                setMobileTab("visual")
                void runTrace(values, seed, targetVariant)
              }}
            />
            <RadixComplexityExplorer />
            <CrossAlgorithmComparison
              key={draftValues.join(",")}
              values={draftValues}
              defaultLeftAlgorithm="radix-sort"
              defaultRightAlgorithm="counting-sort"
            />
            <RadixSortChallenge />
          </div>
        )}

        {isBucketSort && mobileTab === "learn" && (
          <div className="flex flex-col gap-4 md:hidden">
            <BucketSortExplanation
              onLoadScenario={(_presetId, values, variant) => {
                const targetVariant = variant ?? selectedVariant
                setDraftValues(values)
                if (variant) setSelectedVariant(variant)
                setExternalDraftVersion((v) => v + 1)
                setMobileTab("visual")
                void runTrace(values, seed, targetVariant)
              }}
            />
            <BucketDistributionExplorer />
            <CrossAlgorithmComparison
              key={draftValues.join(",")}
              values={draftValues}
              defaultLeftAlgorithm="bucket-sort"
              defaultRightAlgorithm="counting-sort"
            />
            <BucketSortChallenge />
          </div>
        )}

        {isHeapSort && sectionTab === "practice" && (
          <div
            className="hidden md:flex"
            style={{ flexDirection: "column", gap: "1rem" }}
          >
            <CrossAlgorithmComparison
              key={draftValues.join(",")}
              values={draftValues}
              defaultLeftAlgorithm="heap-max"
              defaultRightAlgorithm="quick-last"
            />
            <HeapSortChallenge />
          </div>
        )}

        {isCountingSort && sectionTab === "practice" && (
          <div
            className="hidden md:flex"
            style={{ flexDirection: "column", gap: "1rem" }}
          >
            <CrossAlgorithmComparison
              key={draftValues.join(",")}
              values={draftValues}
              defaultLeftAlgorithm="counting-sort"
              defaultRightAlgorithm="merge-sort"
            />
            <CountingSortChallenge />
          </div>
        )}

        {isRadixSort && sectionTab === "practice" && (
          <div
            className="hidden md:flex"
            style={{ flexDirection: "column", gap: "1rem" }}
          >
            <CrossAlgorithmComparison
              key={draftValues.join(",")}
              values={draftValues}
              defaultLeftAlgorithm="radix-sort"
              defaultRightAlgorithm="counting-sort"
            />
            <RadixSortChallenge />
          </div>
        )}

        {isBucketSort && sectionTab === "practice" && (
          <div
            className="hidden md:flex"
            style={{ flexDirection: "column", gap: "1rem" }}
          >
            <CrossAlgorithmComparison
              key={draftValues.join(",")}
              values={draftValues}
              defaultLeftAlgorithm="bucket-sort"
              defaultRightAlgorithm="counting-sort"
            />
            <BucketSortChallenge />
          </div>
        )}

        {isShellSort && sectionTab === "practice" && (
          <div
            className="hidden md:flex"
            style={{ flexDirection: "column", gap: "1rem" }}
          >
            <GapSequenceComparisonPanel
              values={draftValues}
              customGaps={shellCustomGaps}
              onSelectStrategy={(strategy, gaps) => {
                setSelectedVariant(strategy)
                if (gaps) setShellCustomGaps(gaps)
                setSectionTab("visualization")
                void runTrace(draftValues, seed, strategy, gaps)
              }}
            />
            <CrossAlgorithmComparison
              key={draftValues.join(",")}
              values={draftValues}
              defaultLeftAlgorithm="shell-sort"
              defaultRightAlgorithm="insertion-sort"
            />
            <ShellSortChallenge />
          </div>
        )}

        {isShellSort && mobileTab === "groups" && (
          <div className="flex flex-col gap-4 md:hidden">
            <ShellSortVisualization
              state={currentState}
              mode="groups"
              selectedVariant={selectedVariant}
              customGaps={shellCustomGaps}
              onSelectStrategy={handleShellStrategyChange}
              onApplyCustomGaps={handleApplyShellCustomGaps}
              onSeekStep={(step) => controller.seek(step)}
            />
          </div>
        )}

        {isShellSort && mobileTab === "learn" && (
          <div className="flex flex-col gap-4 md:hidden">
            <ShellSortExplanation
              onLoadScenario={(values, strategy, customGaps) => {
                setDraftValues(values)
                setSelectedVariant(strategy)
                if (customGaps) {
                  shellCustomGapsRef.current = customGaps
                  setShellCustomGaps(customGaps)
                }
                setExternalDraftVersion((v) => v + 1)
                setMobileTab("visual")
                void runTrace(values, seed, strategy, customGaps)
              }}
            />
            <GapSequenceComparisonPanel
              values={draftValues}
              customGaps={shellCustomGaps}
              onSelectStrategy={(strategy, gaps) => {
                setSelectedVariant(strategy)
                if (gaps) {
                  shellCustomGapsRef.current = gaps
                  setShellCustomGaps(gaps)
                }
                setMobileTab("visual")
                void runTrace(draftValues, seed, strategy, gaps)
              }}
            />
            <ShellComplexityExplorer
              initialSize={Math.max(8, draftValues.length || 16)}
            />
            <CrossAlgorithmComparison
              key={draftValues.join(",")}
              values={draftValues}
              defaultLeftAlgorithm="shell-sort"
              defaultRightAlgorithm="insertion-sort"
            />
            <ShellSortChallenge />
          </div>
        )}

        {isCocktailSort && sectionTab === "practice" && (
          <div
            className="hidden md:flex"
            style={{ flexDirection: "column", gap: "1rem" }}
          >
            <CrossAlgorithmComparison
              key={draftValues.join(",")}
              values={draftValues}
              defaultLeftAlgorithm="cocktail-shaker-sort"
              defaultRightAlgorithm="bubble-optimized"
            />
            <CocktailSortChallenge />
          </div>
        )}

        {isCocktailSort && mobileTab === "sweeps" && (
          <div className="flex flex-col gap-4 md:hidden">
            <CocktailSortVisualization
              state={currentState}
              mode="sweeps-only"
              onSeekStep={(step) => controller.seek(step)}
            />
          </div>
        )}

        {isCocktailSort && mobileTab === "learn" && (
          <div className="flex flex-col gap-4 md:hidden">
            <CocktailSortExplanation
              onLoadScenario={(values) => {
                setDraftValues(values)
                setExternalDraftVersion((v) => v + 1)
                setMobileTab("visual")
                void runTrace(values, seed)
              }}
            />
            <CocktailComplexityExplorer
              initialSize={Math.max(2, draftValues.length || 16)}
            />
            <CrossAlgorithmComparison
              key={draftValues.join(",")}
              values={draftValues}
              defaultLeftAlgorithm="cocktail-shaker-sort"
              defaultRightAlgorithm="bubble-optimized"
            />
            <CocktailSortChallenge />
          </div>
        )}

        {isCombSort && sectionTab === "practice" && (
          <div
            className="hidden md:flex"
            style={{ flexDirection: "column", gap: "1rem" }}
          >
            <ShrinkFactorComparisonPanel
              values={draftValues}
              onSelectFactor={(factor, targetValues) => {
                setSectionTab("visualization")
                handleCombShrinkFactorChange(factor, targetValues)
              }}
            />
            <CrossAlgorithmComparison
              key={draftValues.join(",")}
              values={draftValues}
              defaultLeftAlgorithm="comb-sort"
              defaultRightAlgorithm="cocktail-shaker-sort"
            />
            <CombSortChallenge />
          </div>
        )}

        {isLinearSearch && sectionTab === "practice" && (
          <div
            className="hidden md:flex"
            style={{ flexDirection: "column", gap: "1rem" }}
          >
            <DuplicateOccurrenceExplorer
              onLoadScenario={(values, target, mode) => {
                setSectionTab("visualization")
                handleLoadLinearSearchScenario(values, target, mode)
              }}
            />
            <LinearSearchChallenge />
          </div>
        )}

        {isBinarySearch && sectionTab === "practice" && (
          <div
            className="hidden md:flex"
            style={{ flexDirection: "column", gap: "1rem" }}
          >
            <SearchAlgorithmComparison
              initialValues={draftValues}
              initialTarget={draftTarget}
            />
            <LowerUpperBoundExplorer
              onLoadScenario={(values, target, mode) => {
                setSectionTab("visualization")
                handleLoadBinarySearchScenario(
                  values,
                  target,
                  mode,
                  "iterative",
                )
              }}
            />
            <BinarySearchChallenge />
          </div>
        )}

        {isJumpSearch && sectionTab === "practice" && (
          <div
            className="hidden md:flex"
            style={{ flexDirection: "column", gap: "1rem" }}
          >
            <SearchAlgorithmComparison
              initialValues={draftValues}
              initialTarget={draftTarget}
            />
            <JumpSearchChallenge />
          </div>
        )}

        {isInterpolationSearch && sectionTab === "practice" && (
          <div
            className="hidden md:flex"
            style={{ flexDirection: "column", gap: "1rem" }}
          >
            <InterpolationFormulaExplorer
              initialValues={draftValues}
              initialTarget={draftTarget}
            />
            <SearchAlgorithmComparison
              initialValues={draftValues}
              initialTarget={draftTarget}
            />
            <InterpolationSearchChallenge />
          </div>
        )}

        {isExponentialSearch && sectionTab === "practice" && (
          <div
            className="hidden md:flex"
            style={{ flexDirection: "column", gap: "1rem" }}
          >
            <SearchAlgorithmComparison
              initialValues={draftValues}
              initialTarget={draftTarget}
            />
            <ExponentialSearchChallenge />
          </div>
        )}

        {isFibonacciSearch && sectionTab === "practice" && (
          <div
            className="hidden md:flex"
            style={{ flexDirection: "column", gap: "1rem" }}
          >
            <SearchAlgorithmComparison
              initialValues={draftValues}
              initialTarget={draftTarget}
            />
            <FibonacciSearchChallenge />
          </div>
        )}

        {isTernarySearch && sectionTab === "practice" && (
          <div
            className="hidden md:flex"
            style={{ flexDirection: "column", gap: "1rem" }}
          >
            <SearchAlgorithmComparison
              initialValues={draftValues}
              initialTarget={draftTarget}
            />
            <TernarySearchChallenge />
          </div>
        )}

        {isHashSearch && sectionTab === "practice" && (
          <div
            className="hidden md:flex"
            style={{ flexDirection: "column", gap: "1rem" }}
          >
            <SearchAlgorithmComparison
              initialValues={draftValues}
              initialTarget={draftTarget}
            />
            <HashSearchChallenge
              onLoadScenario={(values, target) => {
                setSectionTab("visualization")
                handleLoadHashSearchScenario(values, target)
              }}
            />
          </div>
        )}

        {isLinkedListTraversal && sectionTab === "practice" && (
          <div
            className="hidden md:flex"
            style={{ flexDirection: "column", gap: "1rem" }}
          >
            <LinkedListTraversalChallenge />
          </div>
        )}
        {isLinkedListMutation && sectionTab === "practice" && (
          <div
            className="hidden md:flex"
            style={{ flexDirection: "column", gap: "1rem" }}
          >
            <LinkedListMutationChallenge
              algorithmKind={
                isLinkedListInsertion
                  ? "insertion"
                  : isLinkedListDeletion
                    ? "deletion"
                    : "reversal"
              }
            />
          </div>
        )}
        {isLinkedListPointerAnalysis && sectionTab === "practice" && (
          <div
            className="hidden md:flex"
            style={{ flexDirection: "column", gap: "1rem" }}
          >
            <LinkedListPointerAnalysisChallenge
              algorithmKind={
                isFindMiddleNode
                  ? "find-middle-node"
                  : isCycleDetection
                    ? "cycle-detection"
                    : "cycle-removal"
              }
            />
          </div>
        )}
        {isLinkedListMultiAlgorithm && sectionTab === "practice" && (
          <div
            className="hidden md:flex"
            style={{ flexDirection: "column", gap: "1rem" }}
          >
            <LinkedListMultiAlgorithmChallenge
              algorithmKind={
                isMergeSorted
                  ? "merge-sorted-linked-lists"
                  : isRemoveNth
                    ? "remove-nth-node-from-end"
                    : "intersection-of-linked-lists"
              }
            />
          </div>
        )}

        {isArrayTraversal && sectionTab === "practice" && (
          <div
            className="hidden md:flex"
            style={{ flexDirection: "column", gap: "1rem" }}
          >
            <ArrayTraversalChallenge />
          </div>
        )}

        {isArrayInsertion && sectionTab === "practice" && (
          <div
            className="hidden md:flex"
            style={{ flexDirection: "column", gap: "1rem" }}
          >
            <ArrayInsertionChallenge />
          </div>
        )}

        {isArrayDeletion && sectionTab === "practice" && (
          <div
            className="hidden md:flex"
            style={{ flexDirection: "column", gap: "1rem" }}
          >
            <ArrayDeletionChallenge />
          </div>
        )}

        {isArrayReversal && sectionTab === "practice" && (
          <div
            className="hidden md:flex"
            style={{ flexDirection: "column", gap: "1rem" }}
          >
            <ArrayReversalChallenge />
          </div>
        )}

        {isArrayRotation && sectionTab === "practice" && (
          <div
            className="hidden md:flex"
            style={{ flexDirection: "column", gap: "1rem" }}
          >
            <ArrayRotationChallenge />
          </div>
        )}

        {isPrefixSum && sectionTab === "practice" && (
          <div
            className="hidden md:flex"
            style={{ flexDirection: "column", gap: "1rem" }}
          >
            <PrefixSumChallenge />
          </div>
        )}

        {isSuffixSum && sectionTab === "practice" && (
          <div
            className="hidden md:flex"
            style={{ flexDirection: "column", gap: "1rem" }}
          >
            <SuffixSumChallenge />
          </div>
        )}

        {isDifferenceArray && sectionTab === "practice" && (
          <div
            className="hidden md:flex"
            style={{ flexDirection: "column", gap: "1rem" }}
          >
            <DifferenceArrayChallenge />
          </div>
        )}

        {isTwoPointers && sectionTab === "practice" && (
          <div
            className="hidden md:flex"
            style={{ flexDirection: "column", gap: "1rem" }}
          >
            <TwoPointersChallenge />
          </div>
        )}

        {isSlidingWindow && sectionTab === "practice" && (
          <div
            className="hidden md:flex"
            style={{ flexDirection: "column", gap: "1rem" }}
          >
            <SlidingWindowChallenge />
          </div>
        )}

        {isKadane && sectionTab === "practice" && (
          <div
            className="hidden md:flex"
            style={{ flexDirection: "column", gap: "1rem" }}
          >
            <KadaneChallenge />
          </div>
        )}

        {isDNF && sectionTab === "practice" && (
          <div
            className="hidden md:flex"
            style={{ flexDirection: "column", gap: "1rem" }}
          >
            <DutchNationalFlagChallenge />
          </div>
        )}

        {isCombSort && mobileTab === "gaps" && (
          <div className="flex flex-col gap-4 md:hidden">
            <CombSortVisualization
              state={currentState}
              mode="gaps-only"
              onChangeShrinkFactor={(factor) =>
                handleCombShrinkFactorChange(factor)
              }
              onSeekStep={(step) => controller.seek(step)}
            />
          </div>
        )}

        {isCombSort && mobileTab === "learn" && (
          <div className="flex flex-col gap-4 md:hidden">
            <CombSortExplanation
              onLoadScenario={(values, factor) => {
                setMobileTab("visual")
                handleCombShrinkFactorChange(
                  factor ?? COMB_SORT_INPUT_LIMITS.defaultShrinkFactor,
                  values,
                )
              }}
            />
            <ShrinkFactorComparisonPanel
              values={draftValues}
              onSelectFactor={(factor, targetValues) => {
                setMobileTab("visual")
                handleCombShrinkFactorChange(factor, targetValues)
              }}
            />
            <CombComplexityExplorer
              initialSize={Math.max(4, draftValues.length || 16)}
            />
            <CrossAlgorithmComparison
              key={draftValues.join(",")}
              values={draftValues}
              defaultLeftAlgorithm="comb-sort"
              defaultRightAlgorithm="cocktail-shaker-sort"
            />
            <CombSortChallenge />
          </div>
        )}

        {isLinearSearch && mobileTab === "learn" && (
          <div className="flex flex-col gap-4 md:hidden">
            <LinearSearchExplanation
              onLoadScenario={(values, target, mode) => {
                setMobileTab("visual")
                handleLoadLinearSearchScenario(values, target, mode)
              }}
            />
            <DuplicateOccurrenceExplorer
              onLoadScenario={(values, target, mode) => {
                setMobileTab("visual")
                handleLoadLinearSearchScenario(values, target, mode)
              }}
            />
            <LinearSearchComplexityExplorer
              initialSize={Math.max(1, draftValues.length || 10)}
            />
            <LinearSearchChallenge />
          </div>
        )}

        {isBinarySearch && mobileTab === "learn" && (
          <div className="flex flex-col gap-4 md:hidden">
            <BinarySearchExplanation
              onLoadScenario={(values, target, mode) => {
                setMobileTab("visual")
                handleLoadBinarySearchScenario(values, target, mode)
              }}
            />
            <SearchAlgorithmComparison
              initialValues={draftValues}
              initialTarget={draftTarget}
            />
            <LowerUpperBoundExplorer
              onLoadScenario={(values, target, mode) => {
                setMobileTab("visual")
                handleLoadBinarySearchScenario(
                  values,
                  target,
                  mode,
                  "iterative",
                )
              }}
            />
            <BinarySearchComplexityExplorer
              initialSize={Math.max(4, draftValues.length || 10)}
            />
            <BinarySearchChallenge />
          </div>
        )}

        {isJumpSearch && mobileTab === "learn" && (
          <div className="flex flex-col gap-4 md:hidden">
            <JumpSearchExplanation state={currentState} />
            <SearchAlgorithmComparison
              initialValues={draftValues}
              initialTarget={draftTarget}
            />
            <JumpSearchComplexityExplorer />
            <JumpSearchChallenge />
          </div>
        )}

        {isInterpolationSearch && mobileTab === "learn" && (
          <div className="flex flex-col gap-4 md:hidden">
            <InterpolationSearchExplanation state={currentState} />
            <InterpolationFormulaExplorer
              initialValues={draftValues}
              initialTarget={draftTarget}
            />
            <SearchAlgorithmComparison
              initialValues={draftValues}
              initialTarget={draftTarget}
            />
            <InterpolationSearchComplexityExplorer />
            <InterpolationSearchChallenge />
          </div>
        )}

        {isExponentialSearch && mobileTab === "learn" && (
          <div className="flex flex-col gap-4 md:hidden">
            <ExponentialSearchExplanation state={currentState} />
            <ExponentialSearchComplexityExplorer
              initialSize={Math.max(4, draftValues.length || 32)}
            />
            <SearchAlgorithmComparison
              initialValues={draftValues}
              initialTarget={draftTarget}
            />
            <ExponentialSearchChallenge />
          </div>
        )}

        {isFibonacciSearch && mobileTab === "learn" && (
          <div className="flex flex-col gap-4 md:hidden">
            <FibonacciSearchExplanation
              onSelectScenario={(values, target, mode) => {
                setMobileTab("visual")
                handleLoadFibonacciSearchScenario(values, target, mode)
              }}
            />
            <FibonacciSearchComplexityExplorer
              initialSize={Math.max(4, draftValues.length || 32)}
            />
            <SearchAlgorithmComparison
              initialValues={draftValues}
              initialTarget={draftTarget}
            />
            <FibonacciSearchChallenge />
          </div>
        )}

        {isTernarySearch && mobileTab === "learn" && (
          <div className="flex flex-col gap-4 md:hidden">
            <TernarySearchExplanation
              onSelectScenario={(values, target, mode) => {
                setMobileTab("visual")
                handleLoadTernarySearchScenario(values, target, mode)
              }}
            />
            <TernarySearchComplexityExplorer
              initialSize={Math.max(4, draftValues.length || 64)}
            />
            <SearchAlgorithmComparison
              initialValues={draftValues}
              initialTarget={draftTarget}
            />
            <TernarySearchChallenge />
          </div>
        )}

        {isHashSearch && mobileTab === "learn" && (
          <div className="flex flex-col gap-4 md:hidden">
            <HashSearchExplanation
              onLoadScenario={(values, target, strategy) => {
                setMobileTab("visual")
                handleLoadHashSearchScenario(values, target, strategy)
              }}
            />
            <HashSearchComplexityExplorer
              arrayLength={draftValues.length}
            />
            <SearchAlgorithmComparison
              initialValues={draftValues}
              initialTarget={draftTarget}
            />
            <HashSearchChallenge
              onLoadScenario={(values, target) => {
                setMobileTab("visual")
                handleLoadHashSearchScenario(values, target)
              }}
            />
          </div>
        )}

        {isLinkedListTraversal && mobileTab === "learn" && (
          <div className="flex flex-col gap-4 md:hidden">
            <LinkedListTraversalExplanation state={currentState} />
            <LinkedListTraversalComplexityExplorer />
            <LinkedListTraversalChallenge />
          </div>
        )}
        {isLinkedListMutation && mobileTab === "learn" && (
          <div className="flex flex-col gap-4 md:hidden">
            <LinkedListMutationExplanation
              algorithmKind={
                isLinkedListInsertion
                  ? "insertion"
                  : isLinkedListDeletion
                    ? "deletion"
                    : "reversal"
              }
              state={currentState}
            />
            <LinkedListMutationComplexityExplorer />
            <LinkedListMutationChallenge
              algorithmKind={
                isLinkedListInsertion
                  ? "insertion"
                  : isLinkedListDeletion
                    ? "deletion"
                    : "reversal"
              }
            />
          </div>
        )}
        {isLinkedListPointerAnalysis && mobileTab === "learn" && (
          <div className="flex flex-col gap-4 md:hidden">
            <LinkedListPointerAnalysisExplanation
              algorithmKind={
                isFindMiddleNode
                  ? "find-middle-node"
                  : isCycleDetection
                    ? "cycle-detection"
                    : "cycle-removal"
              }
              state={currentState}
            />
            <LinkedListPointerAnalysisComplexityExplorer />
            <LinkedListPointerAnalysisChallenge
              algorithmKind={
                isFindMiddleNode
                  ? "find-middle-node"
                  : isCycleDetection
                    ? "cycle-detection"
                    : "cycle-removal"
              }
            />
          </div>
        )}
        {isLinkedListMultiAlgorithm && mobileTab === "learn" && (
          <div className="flex flex-col gap-4 md:hidden">
            <LinkedListMultiAlgorithmExplanation
              algorithmKind={
                isMergeSorted
                  ? "merge-sorted-linked-lists"
                  : isRemoveNth
                    ? "remove-nth-node-from-end"
                    : "intersection-of-linked-lists"
              }
            />
            <LinkedListMultiAlgorithmComplexityExplorer />
            <LinkedListMultiAlgorithmChallenge
              algorithmKind={
                isMergeSorted
                  ? "merge-sorted-linked-lists"
                  : isRemoveNth
                    ? "remove-nth-node-from-end"
                    : "intersection-of-linked-lists"
              }
            />
          </div>
        )}

        {isArrayTraversal && mobileTab === "learn" && (
          <div className="flex flex-col gap-4 md:hidden">
            <ArrayTraversalExplanation
              onLoadScenario={(params) => {
                setMobileTab("visual")
                handleLoadArrayTraversalScenario(params)
              }}
            />
            <ArrayTraversalComplexityExplorer
              arrayLength={draftValues.length}
            />
            <ArrayTraversalChallenge />
          </div>
        )}

        {isArrayInsertion && mobileTab === "learn" && (
          <div className="flex flex-col gap-4 md:hidden">
            <ArrayInsertionExplanation
              onLoadScenario={(params) => {
                setMobileTab("visual")
                handleLoadArrayInsertionScenario(params)
              }}
            />
            <ArrayInsertionComplexityExplorer
              arrayLength={draftValues.length}
            />
            <ArrayInsertionChallenge />
          </div>
        )}

        {isArrayDeletion && mobileTab === "learn" && (
          <div className="flex flex-col gap-4 md:hidden">
            <ArrayDeletionExplanation
              onLoadScenario={(params) => {
                setMobileTab("visual")
                handleLoadArrayDeletionScenario(params)
              }}
            />
            <ArrayDeletionComplexityExplorer
              arrayLength={draftValues.length}
            />
            <ArrayDeletionChallenge />
          </div>
        )}

        {isArrayReversal && mobileTab === "learn" && (
          <div className="flex flex-col gap-4 md:hidden">
            <ArrayReversalExplanation
              onLoadScenario={(params) => {
                setMobileTab("visual")
                handleLoadArrayReversalScenario(params)
              }}
            />
            <ArrayReversalComplexityExplorer
              arrayLength={draftValues.length}
            />
            <ArrayReversalChallenge />
          </div>
        )}

        {isArrayRotation && mobileTab === "learn" && (
          <div className="flex flex-col gap-4 md:hidden">
            <ArrayRotationExplanation
              onLoadScenario={(params) => {
                setMobileTab("visual")
                handleLoadArrayRotationScenario(params)
              }}
            />
            <ArrayRotationComplexityExplorer
              arrayLength={draftValues.length}
            />
            <ArrayRotationChallenge />
          </div>
        )}

        {isPrefixSum && mobileTab === "learn" && (
          <div className="flex flex-col gap-4 md:hidden">
            <PrefixSumExplanation
              onLoadScenario={(params) => {
                setMobileTab("visual")
                handleLoadPrefixSumScenario(params)
              }}
            />
            <PrefixSumComplexityExplorer
              arrayLength={draftValues.length}
            />
            <PrefixSumChallenge />
          </div>
        )}

        {isSuffixSum && mobileTab === "learn" && (
          <div className="flex flex-col gap-4 md:hidden">
            <SuffixSumExplanation
              onLoadScenario={(params) => {
                setMobileTab("visual")
                handleLoadSuffixSumScenario(params)
              }}
            />
            <SuffixSumComplexityExplorer
              arrayLength={draftValues.length}
            />
            <SuffixSumChallenge />
          </div>
        )}

        {isDifferenceArray && mobileTab === "learn" && (
          <div className="flex flex-col gap-4 md:hidden">
            <DifferenceArrayExplanation state={currentState} />
            <DifferenceArrayComplexityExplorer />
            <DifferenceArrayChallenge />
          </div>
        )}

        {isTwoPointers && mobileTab === "learn" && (
          <div className="flex flex-col gap-4 md:hidden">
            <TwoPointersExplanation />
            <TwoPointersComplexityExplorer />
            <TwoPointersChallenge />
          </div>
        )}

        {isSlidingWindow && mobileTab === "learn" && (
          <div className="flex flex-col gap-4 md:hidden">
            <SlidingWindowExplanation />
            <SlidingWindowComplexityExplorer />
            <SlidingWindowChallenge />
          </div>
        )}

        {isKadane && mobileTab === "learn" && (
          <div className="flex flex-col gap-4 md:hidden">
            <KadaneExplanation />
            <KadaneComplexityExplorer />
            <KadaneChallenge />
          </div>
        )}

        {isDNF && mobileTab === "learn" && (
          <div className="flex flex-col gap-4 md:hidden">
            <DutchNationalFlagExplanation />
            <DutchNationalFlagComplexityExplorer />
            <DutchNationalFlagChallenge />
          </div>
        )}

        {/* Mobile "Learn" tab renders explanation, complexity, comparison & challenge cleanly */}
        {isBubbleSort && mobileTab === "learn" && (
          <div className="flex flex-col gap-4 md:hidden">
            <BubbleSortExplanation
              onLoadStabilityDemo={() => {
                const demo = [...BUBBLE_SORT_STABILITY_INPUT]
                setDraftValues(demo)
                setExternalDraftVersion((v) => v + 1)
                setMobileTab("visual")
                void runTrace(demo, seed, selectedVariant)
              }}
              onLoadGuidedWalkthrough={() => {
                const guided = [...BUBBLE_SORT_GUIDED_INPUT]
                setDraftValues(guided)
                setSelectedVariant("optimized")
                setExternalDraftVersion((v) => v + 1)
                setMobileTab("visual")
                void runTrace(guided, seed, "optimized")
              }}
            />
            <BubbleSortComplexityExplorer
              initialSize={Math.max(2, draftValues.length || 16)}
            />
            <BubbleSortVariantComparison values={draftValues} />
            <BubbleSortChallenge />
          </div>
        )}

        {isSelectionSort && mobileTab === "learn" && (
          <div className="flex flex-col gap-4 md:hidden">
            <SelectionSortExplanation
              onLoadInstabilityDemo={() => {
                const demo = [...SELECTION_SORT_INSTABILITY_INPUT]
                setDraftValues(demo)
                setExternalDraftVersion((v) => v + 1)
                setMobileTab("visual")
                void runTrace(demo, seed)
              }}
              onLoadGuidedWalkthrough={() => {
                const guided = [...SELECTION_SORT_GUIDED_INPUT]
                setDraftValues(guided)
                setExternalDraftVersion((v) => v + 1)
                setMobileTab("visual")
                void runTrace(guided, seed)
              }}
            />
            <SelectionSortComplexityExplorer
              initialSize={Math.max(2, draftValues.length || 16)}
            />
            <CrossAlgorithmComparison
              key={draftValues.join(",")}
              values={draftValues}
            />
            <SelectionSortChallenge />
          </div>
        )}

        {isInsertionSort && mobileTab === "learn" && (
          <div className="flex flex-col gap-4 md:hidden">
            <InsertionSortExplanation
              onLoadGuidedWalkthrough={() => {
                const guided = [...INSERTION_SORT_GUIDED_INPUT]
                setDraftValues(guided)
                setExternalDraftVersion((v) => v + 1)
                setMobileTab("visual")
                void runTrace(guided, seed)
              }}
              onLoadNearlySortedDemo={() => {
                const demo = [...INSERTION_SORT_NEARLY_SORTED_DEMO]
                setDraftValues(demo)
                setExternalDraftVersion((v) => v + 1)
                setMobileTab("visual")
                void runTrace(demo, seed)
              }}
              onLoadStabilityDemo={() => {
                const demo = [...INSERTION_SORT_STABILITY_DEMO]
                setDraftValues(demo)
                setExternalDraftVersion((v) => v + 1)
                setMobileTab("visual")
                void runTrace(demo, seed)
              }}
            />
            <InsertionSortComplexityExplorer
              initialSize={Math.max(2, draftValues.length || 16)}
              workspaceValues={draftValues}
            />
            <CrossAlgorithmComparison
              key={draftValues.join(",")}
              values={draftValues}
              defaultLeftAlgorithm="insertion-sort"
              defaultRightAlgorithm="selection-sort"
            />
            <InsertionSortChallenge />
          </div>
        )}

        {isMergeSort && mobileTab === "learn" && (
          <div className="flex flex-col gap-4 md:hidden">
            <MergeSortExplanation
              onLoadGuidedWalkthrough={() => {
                const guided = [...MERGE_SORT_GUIDED_INPUT]
                setDraftValues(guided)
                setExternalDraftVersion((v) => v + 1)
                setMobileTab("visual")
                void runTrace(guided, seed)
              }}
              onLoadUnevenSplitDemo={() => {
                const demo = [...MERGE_SORT_UNEVEN_INPUT]
                setDraftValues(demo)
                setExternalDraftVersion((v) => v + 1)
                setMobileTab("visual")
                void runTrace(demo, seed)
              }}
              onLoadStabilityDemo={() => {
                const demo = [...MERGE_SORT_STABILITY_INPUT]
                setDraftValues(demo)
                setExternalDraftVersion((v) => v + 1)
                setMobileTab("visual")
                void runTrace(demo, seed)
              }}
            />
            <MergeSortRecurrenceExplorer
              initialSize={Math.max(2, draftValues.length || 16)}
            />
            <CrossAlgorithmComparison
              key={draftValues.join(",")}
              values={draftValues}
              defaultLeftAlgorithm="merge-sort"
              defaultRightAlgorithm="insertion-sort"
            />
            <MergeSortChallenge />
          </div>
        )}

        {isQuickSort && mobileTab === "learn" && (
          <div className="flex flex-col gap-4 md:hidden">
            <QuickSortExplanation
              onLoadGuidedWalkthrough={() => {
                const guided = [...QUICK_SORT_GUIDED_INPUT]
                setDraftValues(guided)
                setSelectedVariant("last")
                setExternalDraftVersion((v) => v + 1)
                setMobileTab("visual")
                void runTrace(guided, seed, "last")
              }}
              onLoadMedianOfThreeDemo={() => {
                const guided = [...QUICK_SORT_GUIDED_INPUT]
                setDraftValues(guided)
                setSelectedVariant("median-of-three")
                setExternalDraftVersion((v) => v + 1)
                setMobileTab("visual")
                void runTrace(guided, seed, "median-of-three")
              }}
              onLoadAllEqualDemo={() => {
                const demo = [...QUICK_SORT_DUPLICATE_INPUT]
                setDraftValues(demo)
                setSelectedVariant("last")
                setExternalDraftVersion((v) => v + 1)
                setMobileTab("visual")
                void runTrace(demo, seed, "last")
              }}
              onLoadStabilityDemo={() => {
                const demo = [...QUICK_SORT_STABILITY_INPUT]
                setDraftValues(demo)
                setSelectedVariant("last")
                setExternalDraftVersion((v) => v + 1)
                setMobileTab("visual")
                void runTrace(demo, seed, "last")
              }}
              onLoadWorstCaseDemo={() => {
                const demo = [1, 2, 3, 4, 5, 6, 7, 8]
                setDraftValues(demo)
                setSelectedVariant("last")
                setExternalDraftVersion((v) => v + 1)
                setMobileTab("visual")
                void runTrace(demo, seed, "last")
              }}
            />
            <QuickSortComplexityExplorer
              initialSize={Math.max(4, draftValues.length || 16)}
            />
            <CrossAlgorithmComparison
              key={draftValues.join(",")}
              values={draftValues}
              defaultLeftAlgorithm="quick-last"
              defaultRightAlgorithm="merge-sort"
            />
            <QuickSortChallenge />
          </div>
        )}

        {/* Visualization Workbench (always mounted on desktop visualization tab & mobile visual/code/inspect tabs) */}
        <div
          className={
            hasRichWorkspace && sectionTab !== "visualization"
              ? "md:hidden"
              : "block"
          }
        >
          <div className="rabit-algo-shell">
            {/* Desktop inline input configuration */}
            <div className="hidden md:block">
              <InputConfigPanel
                key={`${definition.id}:${externalDraftVersion}`}
                values={draftValues}
                defaultValues={defaultValues}
                seed={seed}
                variants={definition.variants}
                selectedVariant={selectedVariant}
                variantLabel={
                  isJumpSearch
                    ? "Jump strategy"
                    : isHashSearch
                      ? "Collision strategy"
                      : isArrayInsertion || isArrayDeletion
                        ? "Storage mode"
                        : isArrayReversal || isArrayRotation
                          ? "Strategy"
                          : isPrefixSum || isSuffixSum || isDifferenceArray || isTwoPointers || isSlidingWindow || isKadane
                            ? "Learning mode"
                            : isLinkedListReversal
                              ? "Strategy"
                              : isLinkedListInsertion || isLinkedListDeletion || isLinkedListTraversal || isArrayTraversal
                              ? "Operation"
                        : isLinearSearch ||
                            isBinarySearch ||
                            isInterpolationSearch ||
                            isExponentialSearch ||
                            isFibonacciSearch ||
                            isTernarySearch
                          ? "Search mode"
                          : "Algorithm variant"
                }
                targetValue={
                  isLinearSearch ||
                  isBinarySearch ||
                  isJumpSearch ||
                  isInterpolationSearch ||
                  isExponentialSearch ||
                  isFibonacciSearch ||
                  isTernarySearch ||
                  isHashSearch ||
                  (isArrayTraversal &&
                    normalizeTraversalOperation(selectedVariant) ===
                      "count-matching") ||
                  (isLinkedListTraversal &&
                    (normalizeLinkedListOperation(selectedVariant) ===
                      "frequency" ||
                      normalizeLinkedListOperation(selectedVariant) ===
                        "first-occurrence")) ||
                  (isLinkedListInsertion &&
                    (normalizeLinkedListInsertionMode(selectedVariant) ===
                      "before-value" ||
                      normalizeLinkedListInsertionMode(selectedVariant) ===
                        "after-value")) ||
                  (isLinkedListDeletion &&
                    (normalizeLinkedListDeletionMode(selectedVariant) ===
                      "first-value" ||
                      normalizeLinkedListDeletionMode(selectedVariant) ===
                        "all-values"))
                    ? draftTarget
                    : undefined
                }
                defaultTargetValue={
                  isLinkedListTraversal || isLinkedListInsertion || isLinkedListDeletion
                    ? LINKED_LIST_TRAVERSAL_LIMITS.defaultTarget
                    : isArrayTraversal
                    ? ARRAY_TRAVERSAL_INPUT_LIMITS.defaultTarget
                    : isHashSearch
                      ? HASH_SEARCH_CLASSIC_TARGET
                    : isTernarySearch
                      ? TERNARY_SEARCH_CLASSIC_TARGET
                      : isFibonacciSearch
                        ? FIBONACCI_SEARCH_CLASSIC_TARGET
                        : isExponentialSearch
                          ? EXPONENTIAL_SEARCH_CLASSIC_TARGET
                          : isInterpolationSearch
                            ? INTERPOLATION_SEARCH_CLASSIC_TARGET
                            : isJumpSearch
                              ? JUMP_SEARCH_CLASSIC_TARGET
                              : isBinarySearch
                                ? BINARY_SEARCH_CLASSIC_TARGET
                                : isLinearSearch
                                  ? LINEAR_SEARCH_CLASSIC_TARGET
                                  : undefined
                }
                requireSorted={
                  isBinarySearch ||
                  isJumpSearch ||
                  isInterpolationSearch ||
                  isExponentialSearch ||
                  isFibonacciSearch ||
                  isTernarySearch
                }
                linearSearchHref={
                  isBinarySearch ||
                  isJumpSearch ||
                  isInterpolationSearch ||
                  isExponentialSearch ||
                  isFibonacciSearch ||
                  isTernarySearch
                    ? "/algorithms/searching/linear-search"
                    : undefined
                }
                jumpStrategy={
                  isJumpSearch
                    ? normalizeJumpStrategy(selectedVariant)
                    : undefined
                }
                jumpSizeValue={isJumpSearch ? jumpCustomSize : undefined}
                implementation={
                  isBinarySearch ? binaryImplementation : undefined
                }
                implementationOptions={
                  isBinarySearch
                    ? BINARY_SEARCH_IMPLEMENTATIONS.map((item) => ({
                        value: item.id,
                        label: item.label,
                      }))
                    : undefined
                }
                direction={isArrayTraversal ? traversalDirection : undefined}
                directionOptions={
                  isArrayTraversal
                    ? TRAVERSAL_DIRECTIONS.map((d) => ({
                        value: d.id,
                        label: d.label,
                      }))
                    : undefined
                }
                strideValue={isArrayTraversal ? traversalStride : undefined}
                minStride={ARRAY_TRAVERSAL_INPUT_LIMITS.minStride}
                maxStride={ARRAY_TRAVERSAL_INPUT_LIMITS.maxStride}
                insertionConfig={
                  isArrayInsertion
                    ? {
                        ...insertionConfig,
                        maxCapacity: ARRAY_INSERTION_INPUT_LIMITS.maxCapacity,
                      }
                    : undefined
                }
                onChangeInsertionConfig={
                  isArrayInsertion ? handleInsertionConfigChange : undefined
                }
                deletionConfig={
                  isArrayDeletion
                    ? {
                        ...deletionConfig,
                        maxCapacity: ARRAY_DELETION_INPUT_LIMITS.maxCapacity,
                      }
                    : undefined
                }
                onChangeDeletionConfig={
                  isArrayDeletion ? handleDeletionConfigChange : undefined
                }
                reversalConfig={
                  isArrayReversal
                    ? {
                        ...reversalConfig,
                        strategy: normalizeReversalStrategy(selectedVariant),
                        maxCapacity: ARRAY_REVERSAL_INPUT_LIMITS.maxCapacity,
                      }
                    : undefined
                }
                onChangeReversalConfig={
                  isArrayReversal ? handleReversalConfigChange : undefined
                }
                rotationConfig={
                  isArrayRotation
                    ? {
                        ...rotationConfig,
                        strategy: normalizeRotationStrategy(selectedVariant),
                        minDistance: ARRAY_ROTATION_INPUT_LIMITS.minDistance,
                        maxDistance: ARRAY_ROTATION_INPUT_LIMITS.maxDistance,
                        maxCapacity: ARRAY_ROTATION_INPUT_LIMITS.maxCapacity,
                      }
                    : undefined
                }
                onChangeRotationConfig={
                  isArrayRotation ? handleRotationConfigChange : undefined
                }
                prefixConfig={
                  isPrefixSum
                    ? {
                        ...prefixConfig,
                        mode: normalizePrefixMode(selectedVariant),
                        maxCapacity: PREFIX_SUM_INPUT_LIMITS.maxCapacity,
                        hasBuiltSnapshot: prefixHasSnapshot,
                      }
                    : undefined
                }
                onChangePrefixConfig={
                  isPrefixSum ? handlePrefixConfigChange : undefined
                }
                onExecutePrefixQueryOnly={
                  isPrefixSum ? handleExecutePrefixQueryOnly : undefined
                }
                suffixConfig={
                  isSuffixSum
                    ? {
                        ...suffixConfig,
                        mode: normalizeSuffixMode(selectedVariant),
                        maxCapacity: SUFFIX_SUM_INPUT_LIMITS.maxCapacity,
                        hasBuiltSnapshot: suffixHasSnapshot,
                      }
                    : undefined
                }
                onChangeSuffixConfig={
                  isSuffixSum ? handleSuffixConfigChange : undefined
                }
                onExecuteSuffixQueryOnly={
                  isSuffixSum ? handleExecuteSuffixQueryOnly : undefined
                }
                differenceConfig={
                  isDifferenceArray
                    ? {
                        ...differenceConfig,
                        mode: normalizeDifferenceMode(selectedVariant),
                        maxCapacity: DIFFERENCE_ARRAY_INPUT_LIMITS.maxCapacity,
                        canUndo: differenceConfig.updates.length > 0,
                        canRedo: differenceRedoStack.length > 0,
                      }
                    : undefined
                }
                onChangeDifferenceConfig={
                  isDifferenceArray ? handleDifferenceConfigChange : undefined
                }
                onDifferenceAction={
                  isDifferenceArray ? handleDifferenceAction : undefined
                }
                twoPointersConfig={
                  isTwoPointers
                    ? {
                        ...twoPointersConfig,
                        mode: normalizeTwoPointerMode(selectedVariant),
                      }
                    : undefined
                }
                onChangeTwoPointersConfig={
                  isTwoPointers ? handleTwoPointersConfigChange : undefined
                }
                slidingWindowConfig={
                  isSlidingWindow
                    ? {
                        ...slidingWindowConfig,
                        mode: normalizeSlidingWindowMode(selectedVariant),
                      }
                    : undefined
                }
                onChangeSlidingWindowConfig={
                  isSlidingWindow ? handleSlidingWindowConfigChange : undefined
                }
                kadaneConfig={
                  isKadane
                    ? {
                        ...kadaneConfig,
                        mode: (
                          selectedVariant === "minimum-subarray" ||
                          selectedVariant === "maximum-circular-subarray"
                            ? selectedVariant
                            : "maximum-subarray"
                        ) as KadaneMode,
                      }
                    : undefined
                }
                onChangeKadaneConfig={
                  isKadane ? handleKadaneConfigChange : undefined
                }
                dnfConfig={isDNF ? dnfConfig : undefined}
                onChangeDnfConfig={
                  isDNF ? handleDnfConfigChange : undefined
                }
                secondaryActions={
                  isBinarySearch
                    ? [
                        {
                          id: "sort-asc",
                          label: "Sort input ascending",
                          onSelect: () => {
                            const sorted = [...draftValues].sort(
                              (a, b) => a - b,
                            )
                            handleLoadBinarySearchScenario(
                              sorted,
                              draftTargetRef.current,
                            )
                          },
                        },
                        {
                          id: "load-dup",
                          label: "Load duplicate fixture",
                          onSelect: () =>
                            handleLoadBinarySearchScenario(
                              [...BINARY_SEARCH_DUPLICATE_VALUES],
                              BINARY_SEARCH_DUPLICATE_TARGET,
                              "first",
                              "iterative",
                            ),
                        },
                        {
                          id: "toggle-impl",
                          label:
                            binaryImplementation === "recursive"
                              ? "Use Iterative loop"
                              : "Use Recursive call stack",
                          onSelect: () =>
                            handleLoadBinarySearchScenario(
                              draftValues,
                              draftTargetRef.current,
                              "standard",
                              binaryImplementation === "recursive"
                                ? "iterative"
                                : "recursive",
                            ),
                        },
                      ]
                    : isJumpSearch
                      ? [
                          {
                            id: "sort-asc",
                            label: "Sort input ascending",
                            onSelect: () => {
                              const sorted = [...draftValues].sort(
                                (a, b) => a - b,
                              )
                              handleLoadJumpSearchScenario(
                                sorted,
                                draftTargetRef.current,
                              )
                            },
                          },
                          {
                            id: "load-dup",
                            label: "Load duplicate fixture",
                            onSelect: () =>
                              handleLoadJumpSearchScenario(
                                [1, 2, 4, 4, 4, 4, 7, 9],
                                4,
                                "custom",
                                3,
                              ),
                          },
                          {
                            id: "load-partial",
                            label: "Load partial final block",
                            onSelect: () =>
                              handleLoadJumpSearchScenario(
                                [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
                                10,
                                "custom",
                                3,
                              ),
                          },
                        ]
                      : isInterpolationSearch
                        ? [
                            {
                              id: "sort-asc",
                              label: "Sort input ascending",
                              onSelect: () => {
                                const sorted = [...draftValues].sort(
                                  (a, b) => a - b,
                                )
                                handleLoadInterpolationSearchScenario(
                                  sorted,
                                  draftTargetRef.current,
                                )
                              },
                            },
                            {
                              id: "load-skewed",
                              label: "Load skewed O(n) tail",
                              onSelect: () =>
                                handleLoadInterpolationSearchScenario(
                                  [1, 2, 3, 4, 5, 6, 7, 8, 9, 1000],
                                  9,
                                  "any-match",
                                ),
                            },
                            {
                              id: "load-equal",
                              label: "Load equal-boundary [7,7,7,7]",
                              onSelect: () =>
                                handleLoadInterpolationSearchScenario(
                                  [7, 7, 7, 7],
                                  7,
                                  "any-match",
                                ),
                            },
                            {
                              id: "load-duplicates",
                              label: "Load first-occurrence duplicates",
                              onSelect: () =>
                                handleLoadInterpolationSearchScenario(
                                  [1, 2, 4, 4, 4, 4, 7, 9],
                                  4,
                                  "first-occurrence",
                                ),
                            },
                          ]
                        : isExponentialSearch
                          ? [
                              {
                                id: "sort-asc",
                                label: "Sort input ascending",
                                onSelect: () => {
                                  const sorted = [...draftValues].sort(
                                    (a, b) => a - b,
                                  )
                                  handleLoadExponentialSearchScenario(
                                    sorted,
                                    draftTargetRef.current,
                                  )
                                },
                              },
                              {
                                id: "load-oob",
                                label: "Load out-of-bounds expansion",
                                onSelect: () =>
                                  handleLoadExponentialSearchScenario(
                                    [10, 20, 30, 40, 50, 60, 70, 80, 90, 100],
                                    100,
                                    "any-match",
                                  ),
                              },
                              {
                                id: "load-duplicates",
                                label: "Load first-occurrence duplicates",
                                onSelect: () =>
                                  handleLoadExponentialSearchScenario(
                                    [1, 2, 3, 4, 7, 7, 7, 7, 7, 9],
                                    7,
                                    "first-occurrence",
                                  ),
                              },
                            ]
                          : isFibonacciSearch
                            ? [
                                {
                                  id: "sort-asc",
                                  label: "Sort input ascending",
                                  onSelect: () => {
                                    const sorted = [...draftValues].sort(
                                      (a, b) => a - b,
                                    )
                                    handleLoadFibonacciSearchScenario(
                                      sorted,
                                      draftTargetRef.current,
                                    )
                                  },
                                },
                                {
                                  id: "load-clamped",
                                  label: "Load clamped probe scenario",
                                  onSelect: () =>
                                    handleLoadFibonacciSearchScenario(
                                      [10, 20, 30, 40, 50, 60],
                                      100,
                                      "any-match",
                                    ),
                                },
                                {
                                  id: "load-final-cand",
                                  label: "Load final candidate [10,20]",
                                  onSelect: () =>
                                    handleLoadFibonacciSearchScenario(
                                      [10, 20],
                                      20,
                                      "any-match",
                                    ),
                                },
                                {
                                  id: "load-duplicates",
                                  label: "Load first-occurrence duplicates",
                                  onSelect: () =>
                                    handleLoadFibonacciSearchScenario(
                                      [1, 2, 4, 4, 4, 4, 7, 9],
                                      4,
                                      "first-occurrence",
                                    ),
                                },
                              ]
                            : isTernarySearch
                              ? [
                                  {
                                    id: "sort-asc",
                                    label: "Sort input ascending",
                                    onSelect: () => {
                                      const sorted = [...draftValues].sort(
                                        (a, b) => a - b,
                                      )
                                      handleLoadTernarySearchScenario(
                                        sorted,
                                        draftTargetRef.current,
                                      )
                                    },
                                  },
                                  {
                                    id: "load-middle",
                                    label: "Load middle partition (50)",
                                    onSelect: () =>
                                      handleLoadTernarySearchScenario(
                                        [
                                          10, 20, 30, 40, 50, 60, 70, 80, 90,
                                          100,
                                        ],
                                        50,
                                        "any-match",
                                      ),
                                  },
                                  {
                                    id: "load-coincide",
                                    label: "Load singleton coinciding miss",
                                    onSelect: () =>
                                      handleLoadTernarySearchScenario(
                                        [42],
                                        50,
                                        "any-match",
                                      ),
                                  },
                                  {
                                    id: "load-duplicates",
                                    label: "Load first-occurrence duplicates",
                                    onSelect: () =>
                                      handleLoadTernarySearchScenario(
                                        [1, 2, 4, 4, 4, 4, 7, 9],
                                        4,
                                        "first-occurrence",
                                      ),
                                  },
                                ]
                              : undefined
                }
                supportedPresets={definition.supportedPresets ?? []}
                minLength={minLength}
                maxLength={maxLength}
                minValue={
                  isRadixSort
                    ? 0
                    : isBucketSort
                      ? BUCKET_MIN_VALUE
                      : isShellSort
                        ? SHELL_SORT_INPUT_LIMITS.minValue
                        : isCocktailSort
                          ? COCKTAIL_SORT_INPUT_LIMITS.minValue
                          : isCombSort
                            ? COMB_SORT_INPUT_LIMITS.minValue
                            : isLinearSearch
                              ? LINEAR_SEARCH_INPUT_LIMITS.minValue
                              : isBinarySearch
                                ? BINARY_SEARCH_INPUT_LIMITS.minValue
                                : isJumpSearch
                                  ? JUMP_SEARCH_INPUT_LIMITS.minValue
                                  : isInterpolationSearch
                                    ? INTERPOLATION_SEARCH_INPUT_LIMITS.minValue
                                    : isExponentialSearch
                                      ? EXPONENTIAL_SEARCH_INPUT_LIMITS.minValue
                                      : isFibonacciSearch
                                        ? FIBONACCI_SEARCH_INPUT_LIMITS.minValue
                                        : isTernarySearch
                                          ? TERNARY_SEARCH_INPUT_LIMITS.minValue
                                          : isHashSearch
                                            ? HASH_SEARCH_INPUT_LIMITS.minValue
                                            : isLinkedListInsertion ||
                                                isLinkedListDeletion ||
                                                isLinkedListReversal ||
                                                isLinkedListTraversal
                                              ? LINKED_LIST_TRAVERSAL_LIMITS.minValue
                                              : isArrayTraversal
                                                ? ARRAY_TRAVERSAL_INPUT_LIMITS.minValue
                                              : isArrayInsertion
                                                ? ARRAY_INSERTION_INPUT_LIMITS.minValue
                                                : isArrayDeletion
                                                  ? ARRAY_DELETION_INPUT_LIMITS.minValue
                                                  : isArrayReversal
                                                    ? ARRAY_REVERSAL_INPUT_LIMITS.minValue
                                                    : isArrayRotation
                                                      ? ARRAY_ROTATION_INPUT_LIMITS.minValue
                                                      : isPrefixSum
                                                        ? PREFIX_SUM_INPUT_LIMITS.minValue
                                                        : isSuffixSum
                                                          ? normalizeSuffixMode(selectedVariant) === "product-except-self"
                                                            ? SUFFIX_SUM_INPUT_LIMITS.productMinValue
                                                            : SUFFIX_SUM_INPUT_LIMITS.minValue
                                                          : isDifferenceArray
                                                            ? DIFFERENCE_ARRAY_INPUT_LIMITS.minValue
                                                            : isTwoPointers
                                                              ? TWO_POINTERS_INPUT_LIMITS.minValue
                                                              : isSlidingWindow
                                                                ? SLIDING_WINDOW_INPUT_LIMITS.minValue
                                                                : isKadane
                                                                  ? KADANE_INPUT_LIMITS.minValue
                                                                  : isDNF
                                                                    ? dnfConfig.mode === "sort-three-values"
                                                                      ? 0
                                                                      : DNF_INPUT_LIMITS.minValue
                                                : isCountingSort
                                                ? -1_000_000
                                                : -999
                }
                maxValue={
                  isRadixSort
                    ? RADIX_MAX_SAFE_VALUE
                    : isBucketSort
                      ? BUCKET_MAX_VALUE
                      : isShellSort
                        ? SHELL_SORT_INPUT_LIMITS.maxValue
                        : isCocktailSort
                          ? COCKTAIL_SORT_INPUT_LIMITS.maxValue
                          : isCombSort
                            ? COMB_SORT_INPUT_LIMITS.maxValue
                            : isLinearSearch
                              ? LINEAR_SEARCH_INPUT_LIMITS.maxValue
                              : isBinarySearch
                                ? BINARY_SEARCH_INPUT_LIMITS.maxValue
                                : isJumpSearch
                                  ? JUMP_SEARCH_INPUT_LIMITS.maxValue
                                  : isInterpolationSearch
                                    ? INTERPOLATION_SEARCH_INPUT_LIMITS.maxValue
                                    : isExponentialSearch
                                      ? EXPONENTIAL_SEARCH_INPUT_LIMITS.maxValue
                                      : isFibonacciSearch
                                        ? FIBONACCI_SEARCH_INPUT_LIMITS.maxValue
                                        : isTernarySearch
                                          ? TERNARY_SEARCH_INPUT_LIMITS.maxValue
                                          : isHashSearch
                                            ? HASH_SEARCH_INPUT_LIMITS.maxValue
                                            : isLinkedListInsertion ||
                                                isLinkedListDeletion ||
                                                isLinkedListReversal ||
                                                isLinkedListTraversal
                                              ? LINKED_LIST_TRAVERSAL_LIMITS.maxValue
                                              : isArrayTraversal
                                                ? ARRAY_TRAVERSAL_INPUT_LIMITS.maxValue
                                              : isArrayInsertion
                                                ? ARRAY_INSERTION_INPUT_LIMITS.maxValue
                                                : isArrayDeletion
                                                  ? ARRAY_DELETION_INPUT_LIMITS.maxValue
                                                  : isArrayReversal
                                                    ? ARRAY_REVERSAL_INPUT_LIMITS.maxValue
                                                    : isArrayRotation
                                                      ? ARRAY_ROTATION_INPUT_LIMITS.maxValue
                                                      : isPrefixSum
                                                        ? PREFIX_SUM_INPUT_LIMITS.maxValue
                                                        : isSuffixSum
                                                          ? normalizeSuffixMode(selectedVariant) === "product-except-self"
                                                            ? SUFFIX_SUM_INPUT_LIMITS.productMaxValue
                                                            : SUFFIX_SUM_INPUT_LIMITS.maxValue
                                                          : isDifferenceArray
                                                            ? DIFFERENCE_ARRAY_INPUT_LIMITS.maxValue
                                                            : isTwoPointers
                                                              ? TWO_POINTERS_INPUT_LIMITS.maxValue
                                                              : isSlidingWindow
                                                                ? SLIDING_WINDOW_INPUT_LIMITS.maxValue
                                                                : isKadane
                                                                  ? KADANE_INPUT_LIMITS.maxValue
                                                                  : isDNF
                                                                    ? dnfConfig.mode === "sort-three-values"
                                                                      ? 2
                                                                      : DNF_INPUT_LIMITS.maxValue
                                                : isCountingSort
                                                ? 1_000_000
                                                : 999
                }
                maxRange={
                  isCountingSort ? DEFAULT_COUNTING_MAX_RANGE : undefined
                }
                integerOnly={
                  isBubbleSort ||
                  isSelectionSort ||
                  isInsertionSort ||
                  isMergeSort ||
                  isQuickSort ||
                  isHeapSort ||
                  isCountingSort ||
                  isRadixSort ||
                  isBucketSort ||
                  isShellSort ||
                  isCocktailSort ||
                  isCombSort ||
                  isLinearSearch ||
                  isBinarySearch ||
                  isJumpSearch ||
                  isInterpolationSearch ||
                  isExponentialSearch ||
                  isFibonacciSearch ||
                  isTernarySearch ||
                  isHashSearch ||
                  isArrayTraversal ||
                  isArrayInsertion ||
                  isArrayDeletion ||
                  isArrayReversal ||
                  isArrayRotation ||
                  isPrefixSum ||
                  isSuffixSum ||
                  isDifferenceArray ||
                  isTwoPointers ||
                  isSlidingWindow ||
                  isKadane ||
                  isDNF ||
                  isLinkedListTraversal ||
                  isLinkedListMutation
                }
                linkedListConfig={
                  isLinkedListTraversal
                    ? {
                        kind: linkedListConfig.kind,
                        direction: linkedListConfig.direction,
                        operation:
                          normalizeLinkedListOperation(selectedVariant),
                        visitLimit: linkedListConfig.visitLimit,
                      }
                    : undefined
                }
                onChangeLinkedListConfig={
                  isLinkedListTraversal
                    ? handleLinkedListConfigChange
                    : undefined
                }
                linkedListMutationConfig={
                  isLinkedListMutation
                    ? {
                        algorithmKind: isLinkedListInsertion
                          ? "insertion"
                          : isLinkedListDeletion
                            ? "deletion"
                            : "reversal",
                        kind: llMutationConfig.kind,
                        operation: selectedVariant,
                        insertValue: llMutationConfig.insertValue,
                        insertIndex: llMutationConfig.insertIndex,
                        deleteIndex: llMutationConfig.deleteIndex,
                        target: draftTarget,
                        selectedNodeId: llMutationConfig.selectedNodeId,
                        sublistStart: llMutationConfig.sublistStart,
                        sublistEnd: llMutationConfig.sublistEnd,
                      }
                    : undefined
                }
                onChangeLinkedListMutationConfig={
                  isLinkedListMutation
                    ? handleLinkedListMutationConfigChange
                    : undefined
                }
                linkedListPointerConfig={
                  isLinkedListPointerAnalysis
                    ? {
                        algorithmKind: isFindMiddleNode
                          ? "find-middle-node"
                          : isCycleDetection
                            ? "cycle-detection"
                            : "cycle-removal",
                        kind: llPointerConfig.kind,
                        policy: llPointerConfig.policy,
                        analysisMode: llPointerConfig.analysisMode,
                        cycleEnabled: llPointerConfig.cycleEnabled,
                        cycleEntryIndex: llPointerConfig.cycleEntryIndex,
                      }
                    : undefined
                }
                onChangeLinkedListPointerConfig={
                  isLinkedListPointerAnalysis
                    ? handleLinkedListPointerConfigChange
                    : undefined
                }
                linkedListMultiConfig={
                  isLinkedListMultiAlgorithm
                    ? {
                        algorithmKind: isMergeSorted
                          ? "merge-sorted-linked-lists"
                          : isRemoveNth
                            ? "remove-nth-node-from-end"
                            : "intersection-of-linked-lists",
                        kind: llMultiConfig.kind,
                        valuesA: llMultiConfig.valuesA,
                        valuesB: llMultiConfig.valuesB,
                        sharedSuffix: llMultiConfig.sharedSuffix,
                        requestedN: llMultiConfig.requestedN,
                      }
                    : undefined
                }
                onChangeLinkedListMultiConfig={
                  isLinkedListMultiAlgorithm
                    ? handleLinkedListMultiConfigChange
                    : undefined
                }
                generating={isGenerating}
                onChangeVariant={handleVariantChange}
                onChangeDirection={
                  isArrayTraversal ? handleTraversalDirectionChange : undefined
                }
                onChangeStride={
                  isArrayTraversal ? handleTraversalStrideChange : undefined
                }
                onChangeImplementation={
                  isBinarySearch ? handleBinaryImplChange : undefined
                }
                onChangeJumpSize={
                  isJumpSearch
                    ? (nextStep) => {
                        jumpCustomSizeRef.current = nextStep
                        setJumpCustomSize(nextStep)
                      }
                    : undefined
                }
                onSortInput={
                  isBinarySearch
                    ? (sorted) =>
                        handleLoadBinarySearchScenario(
                          sorted,
                          draftTargetRef.current,
                        )
                    : isJumpSearch
                      ? (sorted) =>
                          handleLoadJumpSearchScenario(
                            sorted,
                            draftTargetRef.current,
                          )
                      : isInterpolationSearch
                        ? (sorted) =>
                            handleLoadInterpolationSearchScenario(
                              sorted,
                              draftTargetRef.current,
                            )
                        : isExponentialSearch
                          ? (sorted) =>
                              handleLoadExponentialSearchScenario(
                                sorted,
                                draftTargetRef.current,
                              )
                          : isFibonacciSearch
                            ? (sorted) =>
                                handleLoadFibonacciSearchScenario(
                                  sorted,
                                  draftTargetRef.current,
                                )
                            : isTernarySearch
                              ? (sorted) =>
                                  handleLoadTernarySearchScenario(
                                    sorted,
                                    draftTargetRef.current,
                                  )
                              : isTwoPointers
                                ? (sorted) => {
                                    setDraftValues(sorted)
                                    setExternalDraftVersion((v) => v + 1)
                                    void runTrace(sorted, seed, selectedVariant)
                                  }
                                : undefined
                }
                onDraftChange={handleDraftChange}
                onTargetDraftChange={
                  isLinearSearch ||
                  isBinarySearch ||
                  isJumpSearch ||
                  isInterpolationSearch ||
                  isExponentialSearch ||
                  isFibonacciSearch ||
                  isTernarySearch ||
                  isHashSearch ||
                  isArrayTraversal ||
                  isLinkedListTraversal ||
                  isLinkedListInsertion ||
                  isLinkedListDeletion
                    ? handleTargetDraftChange
                    : undefined
                }
                onPresetGenerated={
                  isLinearSearch ||
                  isBinarySearch ||
                  isJumpSearch ||
                  isInterpolationSearch ||
                  isExponentialSearch ||
                  isFibonacciSearch ||
                  isTernarySearch ||
                  isHashSearch ||
                  isArrayTraversal ||
                  isArrayInsertion ||
                  isArrayDeletion ||
                  isArrayReversal ||
                  isArrayRotation ||
                  isPrefixSum ||
                  isSuffixSum ||
                  isTwoPointers ||
                  isSlidingWindow ||
                  isKadane ||
                  isDNF ||
                  isLinkedListTraversal ||
                  isLinkedListMutation
                    ? handlePresetGenerated
                    : undefined
                }
                onGenerateTrace={(vals, nextSeed, nextTarget, nextJumpSize) =>
                  void runTrace(
                    vals,
                    nextSeed,
                    selectedVariant,
                    undefined,
                    undefined,
                    nextTarget,
                    undefined,
                    nextJumpSize,
                  )
                }
                onCancelGeneration={() => {
                  workerClient.cancelActive("Cancelled by user.")
                  controller.clearTrace("cancelled")
                  setGeneratingCount(null)
                }}
              />
            </div>

            <Drawer
              title="Configure algorithm input"
              description="Edit values or generate a reproducible dataset."
              className="rabit-algo-input-drawer"
              open={mobileInputSheetOpen}
              onOpenChange={setMobileInputSheetOpen}
            >
              <InputConfigPanel
                key={`mobile:${definition.id}:${externalDraftVersion}`}
                embedded
                values={draftValues}
                defaultValues={defaultValues}
                seed={seed}
                variants={definition.variants}
                selectedVariant={selectedVariant}
                variantLabel={
                  isJumpSearch
                    ? "Jump strategy"
                    : isHashSearch
                      ? "Collision strategy"
                      : isArrayInsertion || isArrayDeletion
                        ? "Storage mode"
                        : isArrayReversal || isArrayRotation
                          ? "Strategy"
                          : isPrefixSum || isSuffixSum || isDifferenceArray || isTwoPointers || isSlidingWindow || isKadane
                            ? "Learning mode"
                            : isLinkedListReversal
                              ? "Strategy"
                              : isLinkedListInsertion || isLinkedListDeletion || isLinkedListTraversal || isArrayTraversal
                              ? "Operation"
                        : isLinearSearch ||
                            isBinarySearch ||
                            isInterpolationSearch ||
                            isExponentialSearch ||
                            isFibonacciSearch ||
                            isTernarySearch
                          ? "Search mode"
                          : "Algorithm variant"
                }
                targetValue={
                  isLinearSearch ||
                  isBinarySearch ||
                  isJumpSearch ||
                  isInterpolationSearch ||
                  isExponentialSearch ||
                  isFibonacciSearch ||
                  isTernarySearch ||
                  isHashSearch ||
                  (isArrayTraversal &&
                    normalizeTraversalOperation(selectedVariant) ===
                      "count-matching") ||
                  (isLinkedListTraversal &&
                    (normalizeLinkedListOperation(selectedVariant) ===
                      "frequency" ||
                      normalizeLinkedListOperation(selectedVariant) ===
                        "first-occurrence")) ||
                  (isLinkedListInsertion &&
                    (normalizeLinkedListInsertionMode(selectedVariant) ===
                      "before-value" ||
                      normalizeLinkedListInsertionMode(selectedVariant) ===
                        "after-value")) ||
                  (isLinkedListDeletion &&
                    (normalizeLinkedListDeletionMode(selectedVariant) ===
                      "first-value" ||
                      normalizeLinkedListDeletionMode(selectedVariant) ===
                        "all-values"))
                    ? draftTarget
                    : undefined
                }
                defaultTargetValue={
                  isLinkedListTraversal || isLinkedListInsertion || isLinkedListDeletion
                    ? LINKED_LIST_TRAVERSAL_LIMITS.defaultTarget
                    : isArrayTraversal
                    ? ARRAY_TRAVERSAL_INPUT_LIMITS.defaultTarget
                    : isHashSearch
                      ? HASH_SEARCH_CLASSIC_TARGET
                    : isTernarySearch
                      ? TERNARY_SEARCH_CLASSIC_TARGET
                      : isFibonacciSearch
                        ? FIBONACCI_SEARCH_CLASSIC_TARGET
                        : isExponentialSearch
                          ? EXPONENTIAL_SEARCH_CLASSIC_TARGET
                          : isInterpolationSearch
                            ? INTERPOLATION_SEARCH_CLASSIC_TARGET
                            : isJumpSearch
                              ? JUMP_SEARCH_CLASSIC_TARGET
                              : isBinarySearch
                                ? BINARY_SEARCH_CLASSIC_TARGET
                                : isLinearSearch
                                  ? LINEAR_SEARCH_CLASSIC_TARGET
                                  : undefined
                }
                requireSorted={
                  isBinarySearch ||
                  isJumpSearch ||
                  isInterpolationSearch ||
                  isExponentialSearch ||
                  isFibonacciSearch ||
                  isTernarySearch
                }
                linearSearchHref={
                  isBinarySearch ||
                  isJumpSearch ||
                  isInterpolationSearch ||
                  isExponentialSearch ||
                  isFibonacciSearch ||
                  isTernarySearch
                    ? "/algorithms/searching/linear-search"
                    : undefined
                }
                jumpStrategy={
                  isJumpSearch
                    ? normalizeJumpStrategy(selectedVariant)
                    : undefined
                }
                jumpSizeValue={isJumpSearch ? jumpCustomSize : undefined}
                implementation={
                  isBinarySearch ? binaryImplementation : undefined
                }
                implementationOptions={
                  isBinarySearch
                    ? BINARY_SEARCH_IMPLEMENTATIONS.map((item) => ({
                        value: item.id,
                        label: item.label,
                      }))
                    : undefined
                }
                direction={isArrayTraversal ? traversalDirection : undefined}
                directionOptions={
                  isArrayTraversal
                    ? TRAVERSAL_DIRECTIONS.map((d) => ({
                        value: d.id,
                        label: d.label,
                      }))
                    : undefined
                }
                strideValue={isArrayTraversal ? traversalStride : undefined}
                minStride={ARRAY_TRAVERSAL_INPUT_LIMITS.minStride}
                maxStride={ARRAY_TRAVERSAL_INPUT_LIMITS.maxStride}
                insertionConfig={
                  isArrayInsertion
                    ? {
                        ...insertionConfig,
                        maxCapacity: ARRAY_INSERTION_INPUT_LIMITS.maxCapacity,
                      }
                    : undefined
                }
                onChangeInsertionConfig={
                  isArrayInsertion ? handleInsertionConfigChange : undefined
                }
                deletionConfig={
                  isArrayDeletion
                    ? {
                        ...deletionConfig,
                        maxCapacity: ARRAY_DELETION_INPUT_LIMITS.maxCapacity,
                      }
                    : undefined
                }
                onChangeDeletionConfig={
                  isArrayDeletion ? handleDeletionConfigChange : undefined
                }
                reversalConfig={
                  isArrayReversal
                    ? {
                        ...reversalConfig,
                        strategy: normalizeReversalStrategy(selectedVariant),
                        maxCapacity: ARRAY_REVERSAL_INPUT_LIMITS.maxCapacity,
                      }
                    : undefined
                }
                onChangeReversalConfig={
                  isArrayReversal ? handleReversalConfigChange : undefined
                }
                rotationConfig={
                  isArrayRotation
                    ? {
                        ...rotationConfig,
                        strategy: normalizeRotationStrategy(selectedVariant),
                        minDistance: ARRAY_ROTATION_INPUT_LIMITS.minDistance,
                        maxDistance: ARRAY_ROTATION_INPUT_LIMITS.maxDistance,
                        maxCapacity: ARRAY_ROTATION_INPUT_LIMITS.maxCapacity,
                      }
                    : undefined
                }
                onChangeRotationConfig={
                  isArrayRotation ? handleRotationConfigChange : undefined
                }
                prefixConfig={
                  isPrefixSum
                    ? {
                        ...prefixConfig,
                        mode: normalizePrefixMode(selectedVariant),
                        maxCapacity: PREFIX_SUM_INPUT_LIMITS.maxCapacity,
                        hasBuiltSnapshot: prefixHasSnapshot,
                      }
                    : undefined
                }
                onChangePrefixConfig={
                  isPrefixSum ? handlePrefixConfigChange : undefined
                }
                onExecutePrefixQueryOnly={
                  isPrefixSum ? handleExecutePrefixQueryOnly : undefined
                }
                suffixConfig={
                  isSuffixSum
                    ? {
                        ...suffixConfig,
                        mode: normalizeSuffixMode(selectedVariant),
                        maxCapacity: SUFFIX_SUM_INPUT_LIMITS.maxCapacity,
                        hasBuiltSnapshot: suffixHasSnapshot,
                      }
                    : undefined
                }
                onChangeSuffixConfig={
                  isSuffixSum ? handleSuffixConfigChange : undefined
                }
                onExecuteSuffixQueryOnly={
                  isSuffixSum ? handleExecuteSuffixQueryOnly : undefined
                }
                differenceConfig={
                  isDifferenceArray
                    ? {
                        ...differenceConfig,
                        mode: normalizeDifferenceMode(selectedVariant),
                        maxCapacity: DIFFERENCE_ARRAY_INPUT_LIMITS.maxCapacity,
                        canUndo: differenceConfig.updates.length > 0,
                        canRedo: differenceRedoStack.length > 0,
                      }
                    : undefined
                }
                onChangeDifferenceConfig={
                  isDifferenceArray ? handleDifferenceConfigChange : undefined
                }
                onDifferenceAction={
                  isDifferenceArray ? handleDifferenceAction : undefined
                }
                twoPointersConfig={
                  isTwoPointers
                    ? {
                        ...twoPointersConfig,
                        mode: normalizeTwoPointerMode(selectedVariant),
                      }
                    : undefined
                }
                onChangeTwoPointersConfig={
                  isTwoPointers ? handleTwoPointersConfigChange : undefined
                }
                slidingWindowConfig={
                  isSlidingWindow
                    ? {
                        ...slidingWindowConfig,
                        mode: normalizeSlidingWindowMode(selectedVariant),
                      }
                    : undefined
                }
                onChangeSlidingWindowConfig={
                  isSlidingWindow ? handleSlidingWindowConfigChange : undefined
                }
                kadaneConfig={
                  isKadane
                    ? {
                        ...kadaneConfig,
                        mode: (
                          selectedVariant === "minimum-subarray" ||
                          selectedVariant === "maximum-circular-subarray"
                            ? selectedVariant
                            : "maximum-subarray"
                        ) as KadaneMode,
                      }
                    : undefined
                }
                onChangeKadaneConfig={
                  isKadane ? handleKadaneConfigChange : undefined
                }
                dnfConfig={isDNF ? dnfConfig : undefined}
                onChangeDnfConfig={
                  isDNF ? handleDnfConfigChange : undefined
                }
                supportedPresets={definition.supportedPresets ?? []}
                minLength={minLength}
                maxLength={maxLength}
                minValue={
                  isRadixSort
                    ? 0
                    : isBucketSort
                      ? BUCKET_MIN_VALUE
                      : isShellSort
                        ? SHELL_SORT_INPUT_LIMITS.minValue
                        : isCocktailSort
                          ? COCKTAIL_SORT_INPUT_LIMITS.minValue
                          : isCombSort
                            ? COMB_SORT_INPUT_LIMITS.minValue
                            : isLinearSearch
                              ? LINEAR_SEARCH_INPUT_LIMITS.minValue
                              : isBinarySearch
                                ? BINARY_SEARCH_INPUT_LIMITS.minValue
                                : isJumpSearch
                                  ? JUMP_SEARCH_INPUT_LIMITS.minValue
                                  : isInterpolationSearch
                                    ? INTERPOLATION_SEARCH_INPUT_LIMITS.minValue
                                    : isExponentialSearch
                                      ? EXPONENTIAL_SEARCH_INPUT_LIMITS.minValue
                                      : isFibonacciSearch
                                        ? FIBONACCI_SEARCH_INPUT_LIMITS.minValue
                                        : isTernarySearch
                                          ? TERNARY_SEARCH_INPUT_LIMITS.minValue
                                          : isHashSearch
                                            ? HASH_SEARCH_INPUT_LIMITS.minValue
                                            : isLinkedListInsertion ||
                                                isLinkedListDeletion ||
                                                isLinkedListReversal ||
                                                isLinkedListTraversal
                                              ? LINKED_LIST_TRAVERSAL_LIMITS.minValue
                                              : isArrayTraversal
                                                ? ARRAY_TRAVERSAL_INPUT_LIMITS.minValue
                                              : isArrayInsertion
                                                ? ARRAY_INSERTION_INPUT_LIMITS.minValue
                                                : isArrayDeletion
                                                  ? ARRAY_DELETION_INPUT_LIMITS.minValue
                                                  : isArrayReversal
                                                    ? ARRAY_REVERSAL_INPUT_LIMITS.minValue
                                                    : isArrayRotation
                                                      ? ARRAY_ROTATION_INPUT_LIMITS.minValue
                                                      : isPrefixSum
                                                        ? PREFIX_SUM_INPUT_LIMITS.minValue
                                                        : isSuffixSum
                                                          ? normalizeSuffixMode(selectedVariant) === "product-except-self"
                                                            ? SUFFIX_SUM_INPUT_LIMITS.productMinValue
                                                            : SUFFIX_SUM_INPUT_LIMITS.minValue
                                                          : isDifferenceArray
                                                            ? DIFFERENCE_ARRAY_INPUT_LIMITS.minValue
                                                            : isTwoPointers
                                                              ? TWO_POINTERS_INPUT_LIMITS.minValue
                                                              : isSlidingWindow
                                                                ? SLIDING_WINDOW_INPUT_LIMITS.minValue
                                                                : isKadane
                                                                  ? KADANE_INPUT_LIMITS.minValue
                                                                  : isDNF
                                                                    ? dnfConfig.mode === "sort-three-values"
                                                                      ? 0
                                                                      : DNF_INPUT_LIMITS.minValue
                                                : isCountingSort
                                                ? -1_000_000
                                                : -999
                }
                maxValue={
                  isRadixSort
                    ? RADIX_MAX_SAFE_VALUE
                    : isBucketSort
                      ? BUCKET_MAX_VALUE
                      : isShellSort
                        ? SHELL_SORT_INPUT_LIMITS.maxValue
                        : isCocktailSort
                          ? COCKTAIL_SORT_INPUT_LIMITS.maxValue
                          : isCombSort
                            ? COMB_SORT_INPUT_LIMITS.maxValue
                            : isLinearSearch
                              ? LINEAR_SEARCH_INPUT_LIMITS.maxValue
                              : isBinarySearch
                                ? BINARY_SEARCH_INPUT_LIMITS.maxValue
                                : isJumpSearch
                                  ? JUMP_SEARCH_INPUT_LIMITS.maxValue
                                  : isInterpolationSearch
                                    ? INTERPOLATION_SEARCH_INPUT_LIMITS.maxValue
                                    : isExponentialSearch
                                      ? EXPONENTIAL_SEARCH_INPUT_LIMITS.maxValue
                                      : isFibonacciSearch
                                        ? FIBONACCI_SEARCH_INPUT_LIMITS.maxValue
                                        : isTernarySearch
                                          ? TERNARY_SEARCH_INPUT_LIMITS.maxValue
                                          : isHashSearch
                                            ? HASH_SEARCH_INPUT_LIMITS.maxValue
                                            : isLinkedListInsertion ||
                                                isLinkedListDeletion ||
                                                isLinkedListReversal ||
                                                isLinkedListTraversal
                                              ? LINKED_LIST_TRAVERSAL_LIMITS.maxValue
                                              : isArrayTraversal
                                                ? ARRAY_TRAVERSAL_INPUT_LIMITS.maxValue
                                              : isArrayInsertion
                                                ? ARRAY_INSERTION_INPUT_LIMITS.maxValue
                                                : isArrayDeletion
                                                  ? ARRAY_DELETION_INPUT_LIMITS.maxValue
                                                  : isArrayReversal
                                                    ? ARRAY_REVERSAL_INPUT_LIMITS.maxValue
                                                    : isArrayRotation
                                                      ? ARRAY_ROTATION_INPUT_LIMITS.maxValue
                                                      : isPrefixSum
                                                        ? PREFIX_SUM_INPUT_LIMITS.maxValue
                                                        : isSuffixSum
                                                          ? normalizeSuffixMode(selectedVariant) === "product-except-self"
                                                            ? SUFFIX_SUM_INPUT_LIMITS.productMaxValue
                                                            : SUFFIX_SUM_INPUT_LIMITS.maxValue
                                                          : isDifferenceArray
                                                            ? DIFFERENCE_ARRAY_INPUT_LIMITS.maxValue
                                                            : isTwoPointers
                                                              ? TWO_POINTERS_INPUT_LIMITS.maxValue
                                                              : isSlidingWindow
                                                                ? SLIDING_WINDOW_INPUT_LIMITS.maxValue
                                                                : isKadane
                                                                  ? KADANE_INPUT_LIMITS.maxValue
                                                                  : isDNF
                                                                    ? dnfConfig.mode === "sort-three-values"
                                                                      ? 2
                                                                      : DNF_INPUT_LIMITS.maxValue
                                                : isCountingSort
                                                ? 1_000_000
                                                : 999
                }
                maxRange={
                  isCountingSort ? DEFAULT_COUNTING_MAX_RANGE : undefined
                }
                integerOnly={
                  isBubbleSort ||
                  isSelectionSort ||
                  isInsertionSort ||
                  isMergeSort ||
                  isQuickSort ||
                  isHeapSort ||
                  isCountingSort ||
                  isRadixSort ||
                  isBucketSort ||
                  isShellSort ||
                  isCocktailSort ||
                  isCombSort ||
                  isLinearSearch ||
                  isBinarySearch ||
                  isJumpSearch ||
                  isInterpolationSearch ||
                  isExponentialSearch ||
                  isFibonacciSearch ||
                  isTernarySearch ||
                  isHashSearch ||
                  isArrayTraversal ||
                  isArrayInsertion ||
                  isArrayDeletion ||
                  isArrayReversal ||
                  isArrayRotation ||
                  isPrefixSum ||
                  isSuffixSum ||
                  isDifferenceArray ||
                  isTwoPointers ||
                  isSlidingWindow ||
                  isKadane ||
                  isDNF ||
                  isLinkedListTraversal ||
                  isLinkedListMutation
                }
                linkedListConfig={
                  isLinkedListTraversal
                    ? {
                        kind: linkedListConfig.kind,
                        direction: linkedListConfig.direction,
                        operation:
                          normalizeLinkedListOperation(selectedVariant),
                        visitLimit: linkedListConfig.visitLimit,
                      }
                    : undefined
                }
                onChangeLinkedListConfig={
                  isLinkedListTraversal
                    ? handleLinkedListConfigChange
                    : undefined
                }
                linkedListMutationConfig={
                  isLinkedListMutation
                    ? {
                        algorithmKind: isLinkedListInsertion
                          ? "insertion"
                          : isLinkedListDeletion
                            ? "deletion"
                            : "reversal",
                        kind: llMutationConfig.kind,
                        operation: selectedVariant,
                        insertValue: llMutationConfig.insertValue,
                        insertIndex: llMutationConfig.insertIndex,
                        deleteIndex: llMutationConfig.deleteIndex,
                        target: draftTarget,
                        selectedNodeId: llMutationConfig.selectedNodeId,
                        sublistStart: llMutationConfig.sublistStart,
                        sublistEnd: llMutationConfig.sublistEnd,
                      }
                    : undefined
                }
                onChangeLinkedListMutationConfig={
                  isLinkedListMutation
                    ? handleLinkedListMutationConfigChange
                    : undefined
                }
                linkedListPointerConfig={
                  isLinkedListPointerAnalysis
                    ? {
                        algorithmKind: isFindMiddleNode
                          ? "find-middle-node"
                          : isCycleDetection
                            ? "cycle-detection"
                            : "cycle-removal",
                        kind: llPointerConfig.kind,
                        policy: llPointerConfig.policy,
                        analysisMode: llPointerConfig.analysisMode,
                        cycleEnabled: llPointerConfig.cycleEnabled,
                        cycleEntryIndex: llPointerConfig.cycleEntryIndex,
                      }
                    : undefined
                }
                onChangeLinkedListPointerConfig={
                  isLinkedListPointerAnalysis
                    ? handleLinkedListPointerConfigChange
                    : undefined
                }
                linkedListMultiConfig={
                  isLinkedListMultiAlgorithm
                    ? {
                        algorithmKind: isMergeSorted
                          ? "merge-sorted-linked-lists"
                          : isRemoveNth
                            ? "remove-nth-node-from-end"
                            : "intersection-of-linked-lists",
                        kind: llMultiConfig.kind,
                        valuesA: llMultiConfig.valuesA,
                        valuesB: llMultiConfig.valuesB,
                        sharedSuffix: llMultiConfig.sharedSuffix,
                        requestedN: llMultiConfig.requestedN,
                      }
                    : undefined
                }
                onChangeLinkedListMultiConfig={
                  isLinkedListMultiAlgorithm
                    ? handleLinkedListMultiConfigChange
                    : undefined
                }
                generating={isGenerating}
                onChangeVariant={handleVariantChange}
                onChangeDirection={
                  isArrayTraversal ? handleTraversalDirectionChange : undefined
                }
                onChangeStride={
                  isArrayTraversal ? handleTraversalStrideChange : undefined
                }
                onChangeImplementation={
                  isBinarySearch ? handleBinaryImplChange : undefined
                }
                onChangeJumpSize={
                  isJumpSearch
                    ? (nextStep) => {
                        jumpCustomSizeRef.current = nextStep
                        setJumpCustomSize(nextStep)
                      }
                    : undefined
                }
                onSortInput={
                  isBinarySearch
                    ? (sorted) =>
                        handleLoadBinarySearchScenario(
                          sorted,
                          draftTargetRef.current,
                        )
                    : isJumpSearch
                      ? (sorted) =>
                          handleLoadJumpSearchScenario(
                            sorted,
                            draftTargetRef.current,
                          )
                      : isInterpolationSearch
                        ? (sorted) =>
                            handleLoadInterpolationSearchScenario(
                              sorted,
                              draftTargetRef.current,
                            )
                        : isExponentialSearch
                          ? (sorted) =>
                              handleLoadExponentialSearchScenario(
                                sorted,
                                draftTargetRef.current,
                              )
                          : isFibonacciSearch
                            ? (sorted) =>
                                handleLoadFibonacciSearchScenario(
                                  sorted,
                                  draftTargetRef.current,
                                )
                            : isTernarySearch
                              ? (sorted) =>
                                  handleLoadTernarySearchScenario(
                                    sorted,
                                    draftTargetRef.current,
                                  )
                              : isTwoPointers
                                ? (sorted) => {
                                    setDraftValues(sorted)
                                    setExternalDraftVersion((v) => v + 1)
                                    void runTrace(sorted, seed, selectedVariant)
                                  }
                                : undefined
                }
                onDraftChange={handleDraftChange}
                onTargetDraftChange={
                  isLinearSearch ||
                  isBinarySearch ||
                  isJumpSearch ||
                  isInterpolationSearch ||
                  isExponentialSearch ||
                  isFibonacciSearch ||
                  isTernarySearch ||
                  isHashSearch ||
                  isArrayTraversal ||
                  isLinkedListTraversal ||
                  isLinkedListInsertion ||
                  isLinkedListDeletion
                    ? handleTargetDraftChange
                    : undefined
                }
                onPresetGenerated={
                  isLinearSearch ||
                  isBinarySearch ||
                  isJumpSearch ||
                  isInterpolationSearch ||
                  isExponentialSearch ||
                  isFibonacciSearch ||
                  isTernarySearch ||
                  isHashSearch ||
                  isArrayTraversal ||
                  isArrayInsertion ||
                  isArrayDeletion ||
                  isArrayReversal ||
                  isArrayRotation ||
                  isPrefixSum ||
                  isSuffixSum ||
                  isTwoPointers ||
                  isSlidingWindow ||
                  isKadane ||
                  isDNF ||
                  isLinkedListTraversal ||
                  isLinkedListMutation
                    ? handlePresetGenerated
                    : undefined
                }
                onGenerateTrace={(vals, nextSeed, nextTarget, nextJumpSize) => {
                  setMobileInputSheetOpen(false)
                  void runTrace(
                    vals,
                    nextSeed,
                    selectedVariant,
                    undefined,
                    undefined,
                    nextTarget,
                    undefined,
                    nextJumpSize,
                  )
                }}
                onCancelGeneration={() => {
                  workerClient.cancelActive("Cancelled by user.")
                  controller.clearTrace("cancelled")
                  setGeneratingCount(null)
                }}
              />
            </Drawer>

            {errorMessage && (
              <ErrorState
                error="500"
                title="Execution error"
                description={errorMessage}
                action={{
                  label: "Retry trace",
                  onClick: () =>
                    void runTrace(draftValues, seed, selectedVariant),
                }}
              />
            )}

            {isGenerating && (
              <LoadingState
                title="Generating deterministic execution trace…"
                description={
                  generatingCount && generatingCount > 0
                    ? `${generatingCount.toLocaleString()} execution events processed`
                    : "Running validated TypeScript execution in isolated worker"
                }
              />
            )}

            {/* Main workspace split grid */}
            <div
              className="rabit-algo-workspace-grid"
              data-view-mode={viewMode}
            >
              {/* Visualization Column */}
              <div
                className={mobileTab === "visual" ? "block" : "hidden md:block"}
              >
                <VisualizationCanvas
                  title={definition.name}
                  algorithmId={definition.id}
                  includePlaybackOptions
                  hiddenOptionIds={
                    isLinkedListTraversal &&
                    !linkedListSupportsPrev(linkedListConfig.kind)
                      ? ["showPrevReferences"]
                      : isLinkedListMutation
                        ? ([
                            ...(!linkedListSupportsPrev(llMutationConfig.kind)
                              ? (["showPrevReferences"] as const)
                              : []),
                            ...(isLinkedListReversal &&
                            selectedVariant !== "recursive-singly"
                              ? (["showRecursionStack"] as const)
                              : []),
                          ])
                        : undefined
                  }
                  rendererLabel={rendererMeta.label}
                  supportsPanZoom={rendererMeta.supportsPanZoom}
                  activeEvent={snapshot.activeEvent}
                  stepLabel={stepLabel}
                  speed={snapshot.speed}
                  reducedMotion={reducedMotion}
                  viewport={viewport}
                  onChangeViewport={setViewport}
                  onToggleFullscreen={() =>
                    setViewport((v) => ({ ...v, fullscreen: !v.fullscreen }))
                  }
                  textualSummary={textualSummary}
                  fullscreenControls={
                    <AlgorithmPlaybackToolbar
                      status={snapshot.status}
                      currentStep={snapshot.currentStep}
                      totalSteps={snapshot.totalSteps}
                      speed={snapshot.speed}
                      hasTrace={snapshot.totalSteps > 0}
                      supportsReverse={
                        definition.capabilities.supportsReversePlayback
                      }
                      fullscreen={viewport.fullscreen}
                      enableGlobalShortcuts={viewport.fullscreen}
                      onPlayPause={() => controller.togglePlayPause()}
                      onRestart={() => controller.restart()}
                      onStepBackward={() => controller.stepBackward()}
                      onStepForward={() => controller.stepForward()}
                      onSeek={(step) => controller.seek(step)}
                      onJumpToStart={() => controller.jumpToStart()}
                      onJumpToEnd={() => controller.jumpToEnd()}
                      onChangeSpeed={(nextSpeed) => setSpeed(nextSpeed)}
                      onToggleFullscreen={() =>
                        setViewport((v) => ({
                          ...v,
                          fullscreen: !v.fullscreen,
                        }))
                      }
                      onExitFullscreen={() =>
                        setViewport((v) => ({ ...v, fullscreen: false }))
                      }
                    />
                  }
                >
                  <RendererHost
                    rendererId={activeRenderer}
                    algorithmId={definition.id}
                    state={currentState}
                    selectedVariant={selectedVariant}
                    customGaps={shellCustomGaps}
                    onSeekStep={(step) => controller.seek(step)}
                    onSelectLinkedListNodeId={
                      isLinkedListMutation
                        ? (nodeId) => {
                            if (!nodeId) return
                            const nextCfg = {
                              ...llMutationConfigRef.current,
                              selectedNodeId: nodeId,
                            }
                            llMutationConfigRef.current = nextCfg
                            setLlMutationConfig(nextCfg)
                          }
                        : undefined
                    }
                    onSelectShellStrategy={
                      isShellSort ? handleShellStrategyChange : undefined
                    }
                    onApplyCustomGaps={
                      isShellSort ? handleApplyShellCustomGaps : undefined
                    }
                    onChangeCombShrinkFactor={
                      isCombSort
                        ? (factor) => handleCombShrinkFactorChange(factor)
                        : undefined
                    }
                    onSelectVariant={
                      isRadixSort || isBucketSort
                        ? handleVariantChange
                        : undefined
                    }
                    onLoadDataset={
                      isRadixSort || isBucketSort
                        ? (
                            _presetId: InputPresetId,
                            values: number[],
                            variantId?: string,
                          ) => {
                            const nextVar = variantId ?? selectedVariant
                            setDraftValues(values)
                            if (variantId) setSelectedVariant(variantId)
                            setExternalDraftVersion((v) => v + 1)
                            void runTrace(values, seed, nextVar)
                          }
                        : undefined
                    }
                  />
                </VisualizationCanvas>
              </div>

              {/* Code + Inspector Column */}
              {viewMode !== "visualization" && (
                <div className="rabit-algo-side-col">
                  {viewMode !== "inspector" && (
                    <div
                      className={
                        mobileTab === "code" ? "block" : "hidden md:block"
                      }
                    >
                      <SourceCodePanel
                        definitions={resolvedSourceDefs}
                        selectedLanguage={selectedLanguage}
                        activeLocationKey={currentState.lastLocationKey}
                        onChangeLanguage={setSelectedLanguage}
                      />
                    </div>
                  )}

                  {viewMode !== "code" && (
                    <div
                      className={
                        mobileTab === "inspect" ? "block" : "hidden md:block"
                      }
                    >
                      <ExecutionInspector
                        state={currentState}
                        events={snapshot.trace?.events ?? []}
                        currentStep={snapshot.currentStep}
                        capabilities={definition.capabilities}
                        complexity={definition.complexity}
                        onSeekStep={(step) => controller.seek(step)}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Pass / candidate indicator & completion summary */}
            {isBubbleSort && (
              <PassIndicator state={currentState} initialValues={draftValues} />
            )}
            {isSelectionSort && (
              <MinimumCandidatePanel
                state={currentState}
                onSeekStep={(step) => controller.seek(step)}
              />
            )}
            {isInsertionSort && (
              <InsertionProgressPanel
                state={currentState}
                initialValues={draftValues}
                onSeekStep={(step) => controller.seek(step)}
              />
            )}
            {isMergeSort && (
              <MergeStatusPanel
                state={currentState}
                initialValues={draftValues}
              />
            )}
            {isQuickSort && (
              <QuickSortStatusPanel
                state={currentState}
                initialValues={draftValues}
              />
            )}
            {isHeapSort && (
              <>
                <HeapStatusPanel state={currentState} />
                <HeapPropertyInspector state={currentState} />
              </>
            )}
            {isCountingSort && <CountingStatusPanel state={currentState} />}
            {isRadixSort && <RadixStatusPanel state={currentState} />}
            {isBucketSort && <BucketStatusPanel state={currentState} />}
            {isShellSort && <ShellStatusPanel state={currentState} />}
            {isCocktailSort && <CocktailStatusPanel state={currentState} />}
            {isCombSort && <CombStatusPanel state={currentState} />}
            {isLinearSearch && <LinearSearchStatusPanel state={currentState} />}
            {isBinarySearch && <BinarySearchStatusPanel state={currentState} />}
            {isJumpSearch && <JumpSearchStatusPanel state={currentState} />}
            {isInterpolationSearch && (
              <InterpolationSearchStatusPanel
                state={currentState}
                onSeekStep={(step) => controller.seek(step)}
              />
            )}
            {isExponentialSearch && (
              <ExponentialSearchStatusPanel
                state={currentState}
                onSeekStep={(step) => controller.seek(step)}
              />
            )}
            {isFibonacciSearch && (
              <FibonacciSearchStatusPanel
                state={currentState}
                onSeekStep={(step) => controller.seek(step)}
              />
            )}
            {isTernarySearch && (
              <TernarySearchStatusPanel
                state={currentState}
                onSeekStep={(step) => controller.seek(step)}
              />
            )}
            {isHashSearch && (
              <HashSearchStatusPanel state={currentState} />
            )}
            {isLinkedListTraversal && (
              <LinkedListTraversalStatusPanel state={currentState} />
            )}
            {isLinkedListMutation && (
              <LinkedListMutationStatusPanel
                state={currentState}
                canApplyResult={
                  committedInputVersion === traceInputVersion &&
                  Boolean(
                    currentState.linkedListState?.result &&
                      "operationKind" in currentState.linkedListState.result &&
                      currentState.linkedListState.result.status !== "rejected",
                  )
                }
                alreadyApplied={appliedTraceVersion === traceInputVersion}
                onApplyResult={handleApplyLinkedListMutationResult}
                onResetCommitted={handleResetLinkedListMutation}
              />
            )}
            {isLinkedListPointerAnalysis && (
              <LinkedListPointerMathStatusPanel
                state={currentState}
                canApplyResult={
                  isCycleRemoval &&
                  committedInputVersion === traceInputVersion &&
                  Boolean(
                    currentState.linkedListState?.result &&
                      "operationKind" in currentState.linkedListState.result &&
                      currentState.linkedListState.result.status !== "rejected",
                  )
                }
                alreadyApplied={isCycleRemoval && appliedTraceVersion === traceInputVersion}
                circularConfirmed={circularConfirm}
                onChangeCircularConfirmed={(confirmed) => {
                  circularConfirmRef.current = confirmed
                  setCircularConfirm(confirmed)
                }}
                onApplyResult={isCycleRemoval ? handleApplyCycleRemovalResult : undefined}
                onResetCommitted={isCycleRemoval ? handleResetCycleRemoval : undefined}
              />
            )}
            {isLinkedListMultiAlgorithm && (
              <LinkedListMultiAlgorithmStatusPanel
                state={currentState}
                canApplyResult={
                  (isMergeSorted || isRemoveNth) &&
                  committedInputVersion === traceInputVersion &&
                  Boolean(
                    currentState.linkedListState?.result &&
                      "operationKind" in currentState.linkedListState.result &&
                      currentState.linkedListState.result.status !== "rejected",
                  )
                }
                alreadyApplied={
                  (isMergeSorted || isRemoveNth) &&
                  appliedTraceVersion === traceInputVersion
                }
                onApplyResult={
                  isMergeSorted || isRemoveNth
                    ? handleApplyMultiListResult
                    : undefined
                }
                onResetCommitted={
                  isMergeSorted || isRemoveNth
                    ? handleResetMultiListResult
                    : undefined
                }
              />
            )}
            {isArrayTraversal && (
              <ArrayTraversalStatusPanel state={currentState} />
            )}
            {isArrayInsertion && (
              <ArrayInsertionStatusPanel state={currentState} />
            )}
            {isArrayDeletion && (
              <ArrayDeletionStatusPanel state={currentState} />
            )}
            {isArrayReversal && (
              <ArrayReversalStatusPanel state={currentState} />
            )}
            {isArrayRotation && (
              <ArrayRotationStatusPanel state={currentState} />
            )}
            {isPrefixSum && <PrefixSumStatusPanel state={currentState} />}
            {isSuffixSum && <SuffixSumStatusPanel state={currentState} />}
            {isDifferenceArray && (
              <DifferenceArrayStatusPanel state={currentState} />
            )}
            {isTwoPointers && (
              <TwoPointersStatusPanel state={currentState} />
            )}
            {isSlidingWindow && (
              <SlidingWindowStatusPanel state={currentState} />
            )}
            {isKadane && <KadaneStatusPanel state={currentState} />}
            {isDNF && <DutchNationalFlagStatusPanel state={currentState} />}

            {/* Universal Playback & Timeline Scrubber */}
            <PlaybackControls
              status={snapshot.status}
              currentStep={snapshot.currentStep}
              totalSteps={snapshot.totalSteps}
              speed={snapshot.speed}
              pauseAtCheckpoints={snapshot.pauseAtCheckpoints}
              supportsReverse={definition.capabilities.supportsReversePlayback}
              checkpoints={snapshot.trace?.checkpoints ?? []}
              events={snapshot.trace?.events ?? []}
              fullscreen={viewport.fullscreen}
              enableGlobalShortcuts={!viewport.fullscreen}
              onPlayPause={() => controller.togglePlayPause()}
              onRestart={() => controller.restart()}
              onStepBackward={() => controller.stepBackward()}
              onStepForward={() => controller.stepForward()}
              onJumpToStart={() => controller.jumpToStart()}
              onJumpToEnd={() => controller.jumpToEnd()}
              onJumpCheckpoint={(dir) => {
                controller.jumpToCheckpoint(dir)
              }}
              onSeek={(step) => controller.seek(step)}
              onChangeSpeed={(nextSpeed) => setSpeed(nextSpeed)}
              onToggleFullscreen={() =>
                setViewport((v) => ({ ...v, fullscreen: !v.fullscreen }))
              }
              onExitFullscreen={() =>
                setViewport((v) => ({ ...v, fullscreen: false }))
              }
            />

            {/* Shared Metric Cards */}
            <MetricsCards
              metricKeys={definition.metricKeys}
              metrics={currentState.metrics}
            />
          </div>
        </div>
      </div>
    </AlgorithmShell>
  )
}
