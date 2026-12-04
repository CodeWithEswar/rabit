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

      const result = await workerClient.execute({
        algorithmId: definition.id,
        allowFixtures,
        variant: effectiveVariant,
        input:
          definition.id === "array-deletion"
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
    const effectiveInitVariant =
      definition.id === "array-deletion" && presetDeletion?.storageMode
        ? presetDeletion.storageMode
        : definition.id === "array-insertion" && presetInsertion?.storageMode
          ? presetInsertion.storageMode
          : initVariant
    insertionConfigRef.current = initInsConfig
    deletionConfigRef.current = initDelConfig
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
      )
    }, 0)
    return () => window.clearTimeout(timer)
  }, [defaultValues, definition, initialSeed, initialVariant, runTrace])

  const handleDraftChange = useCallback(
    (nextValues: number[], nextSeed: number) => {
      controller.pause()
      workerClient.cancelActive("Input changed before generation completed.")
      controller.clearTrace("idle")
      setGeneratingCount(null)
      setErrorMessage(null)
      setDraftValues(nextValues)
      setSeed(nextSeed)
    },
    [controller, workerClient],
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
    [definition],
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
    isArrayDeletion
  const savedRenderer = preferredRendererByAlgorithm[definition.id]
  const activeRenderer: RendererFamily =
    savedRenderer && definition.supportedRenderers.includes(savedRenderer)
      ? savedRenderer
      : definition.rendererId

  const rendererMeta = RENDERER_REGISTRY[activeRenderer]
  const currentState =
    snapshot.state ??
    definition.createInitialState(
      isArrayDeletion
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
  const textualSummary = currentState.hashSearchState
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
                    : isLinearSearch || isHashSearch || isArrayTraversal
                      ? isArrayTraversal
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
                                    : isArrayDeletion
                                      ? "Kernel Θ(1) · Resize Θ(C')"
                                      : isArrayInsertion
                                      ? "Spare Θ(1) · Resize Θ(C')"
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
                                          : isArrayDeletion
                                            ? "Left-shift & Compaction · Θ(n)"
                                            : isArrayInsertion
                                            ? "Copy-shift · Θ(n - p + 1)"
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
                        : isArrayTraversal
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
                      "count-matching")
                    ? draftTarget
                    : undefined
                }
                defaultTargetValue={
                  isArrayTraversal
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
                                            : isArrayTraversal
                                              ? ARRAY_TRAVERSAL_INPUT_LIMITS.minValue
                                              : isArrayInsertion
                                                ? ARRAY_INSERTION_INPUT_LIMITS.minValue
                                                : isArrayDeletion
                                                  ? ARRAY_DELETION_INPUT_LIMITS.minValue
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
                                            : isArrayTraversal
                                              ? ARRAY_TRAVERSAL_INPUT_LIMITS.maxValue
                                              : isArrayInsertion
                                                ? ARRAY_INSERTION_INPUT_LIMITS.maxValue
                                                : isArrayDeletion
                                                  ? ARRAY_DELETION_INPUT_LIMITS.maxValue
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
                  isArrayDeletion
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
                  isArrayTraversal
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
                  isArrayDeletion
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
                        : isArrayTraversal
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
                      "count-matching")
                    ? draftTarget
                    : undefined
                }
                defaultTargetValue={
                  isArrayTraversal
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
                                            : isArrayTraversal
                                              ? ARRAY_TRAVERSAL_INPUT_LIMITS.minValue
                                              : isArrayInsertion
                                                ? ARRAY_INSERTION_INPUT_LIMITS.minValue
                                                : isArrayDeletion
                                                  ? ARRAY_DELETION_INPUT_LIMITS.minValue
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
                                            : isArrayTraversal
                                              ? ARRAY_TRAVERSAL_INPUT_LIMITS.maxValue
                                              : isArrayInsertion
                                                ? ARRAY_INSERTION_INPUT_LIMITS.maxValue
                                                : isArrayDeletion
                                                  ? ARRAY_DELETION_INPUT_LIMITS.maxValue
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
                  isArrayDeletion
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
                  isArrayTraversal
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
                  isArrayDeletion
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
            {isArrayTraversal && (
              <ArrayTraversalStatusPanel state={currentState} />
            )}
            {isArrayInsertion && (
              <ArrayInsertionStatusPanel state={currentState} />
            )}
            {isArrayDeletion && (
              <ArrayDeletionStatusPanel state={currentState} />
            )}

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
