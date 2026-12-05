"use client"

import {
  type GapSequenceStrategy,
  type InputPresetId,
  type RendererFamily,
  type UniversalVisualizationState,
} from "@rabit/algorithm-engine"
import { InsertionHistoryRenderer } from "../../insertion-sort/components/insertion-history"
import {
  ShellMemoryRenderer,
  ShellSortVisualization,
} from "../../shell-sort/components/shell-sort-visualization"
import {
  CocktailMemoryRenderer,
  CocktailSortVisualization,
} from "../../cocktail-shaker-sort/components/cocktail-visualization"
import {
  CombMemoryRenderer,
  CombSortVisualization,
} from "../../comb-sort/components/comb-visualization"
import { LinearSearchVisualization } from "../../linear-search/components/linear-search-visualization"
import { BinarySearchVisualization } from "../../binary-search/components/binary-search-visualization"
import { JumpSearchVisualization } from "../../jump-search/components/jump-search-visualization"
import { InterpolationSearchVisualization } from "../../interpolation-search/components/interpolation-search-visualization"
import { ExponentialSearchVisualization } from "../../exponential-search/components/exponential-search-visualization"
import { FibonacciSearchVisualization } from "../../fibonacci-search/components/fibonacci-search-visualization"
import { TernarySearchVisualization } from "../../ternary-search/components/ternary-search-visualization"
import { HashSearchVisualization } from "../../hash-based-search/components/hash-search-visualization"
import { ArrayTraversalVisualization } from "../../arrays/components/array-traversal-visualization"
import { ArrayInsertionVisualization } from "../../arrays/components/array-insertion-visualization"
import { ArrayDeletionVisualization } from "../../arrays/components/array-deletion-visualization"
import { ArrayReversalVisualization } from "../../arrays/components/array-reversal-visualization"
import { ArrayRotationVisualization } from "../../arrays/components/array-rotation-visualization"
import { PrefixSumVisualization } from "../../arrays/components/prefix-sum-visualization"
import { SuffixSumVisualization } from "../../arrays/components/suffix-sum-visualization"
import { DifferenceArrayVisualization } from "../../arrays/components/difference-array-visualization"
import { TwoPointersVisualization } from "../../arrays/components/two-pointers-visualization"
import { SlidingWindowVisualization } from "../../arrays/components/sliding-window-visualization"
import { KadaneVisualization } from "../../arrays/components/kadane-visualization"
import { DutchNationalFlagVisualization } from "../../arrays/components/dutch-national-flag-visualization"
import { LinkedListTraversalVisualization } from "../../linked-lists/components/linked-list-traversal-visualization"
import { BucketMemoryRenderer } from "../../bucket-sort/components/bucket-inspectors"
import { BucketPipelineCanvas } from "../../bucket-sort/components/bucket-pipeline-canvas"
import { CountingMemoryRenderer } from "../../counting-sort/components/counting-inspectors"
import { CountingPipelineCanvas } from "../../counting-sort/components/counting-pipeline-canvas"
import { RadixMemoryRenderer } from "../../radix-sort/components/radix-inspectors"
import { RadixPipelineCanvas } from "../../radix-sort/components/radix-pipeline-canvas"
import { HeapCanvas } from "../../heap-sort/components/heap-canvas"
import { HeapMemoryRenderer } from "../../heap-sort/components/heap-inspectors"
import { LevelOverviewRenderer } from "../../merge-sort/components/level-overview"
import { MergeWorkspaceRenderer } from "../../merge-sort/components/merge-workspace"
import { CallStackRenderer } from "../../merge-sort/components/recursion-stack"
import { RecursionTreeRenderer } from "../../merge-sort/components/recursion-tree"
import { PartitionRegionsRenderer } from "../../quick-sort/components/partition-canvas"
import { useResolvedVisualizationOptions } from "../../stores/algorithm-session-store"
import { ArrayBarRenderer } from "./array-bar-renderer"
import { ArrayCellRenderer } from "./array-cell-renderer"
import { CandidateHistoryRenderer } from "./candidate-history-renderer"
import { PassMatrixRenderer } from "./pass-matrix-renderer"

export function RendererHost({
  rendererId,
  algorithmId,
  state,
  selectedVariant,
  customGaps,
  onSeekStep,
  onSelectVariant,
  onSelectShellStrategy,
  onApplyCustomGaps,
  onChangeCombShrinkFactor,
  onLoadDataset,
  onSelectLinkedListNodeId,
}: {
  rendererId: RendererFamily
  algorithmId?: string
  state: UniversalVisualizationState
  selectedVariant?: string
  customGaps?: readonly number[]
  onSeekStep?: (stepIndex: number) => void
  onSelectVariant?: (variantId: string) => void
  onSelectShellStrategy?: (
    strategy: GapSequenceStrategy,
    gaps?: number[],
  ) => void
  onApplyCustomGaps?: (gaps: number[]) => void
  onChangeCombShrinkFactor?: (factor: number) => void
  onLoadDataset?: (
    presetId: InputPresetId,
    values: number[],
    variantId?: string,
  ) => void
  onSelectLinkedListNodeId?: (nodeId: string | null) => void
}) {
  const effectiveAlgorithmId =
    algorithmId ??
    (state.linkedListState
      ? state.linkedListState.algorithmKind === "insertion"
        ? "linked-list-insertion"
        : state.linkedListState.algorithmKind === "deletion"
          ? "linked-list-deletion"
          : state.linkedListState.algorithmKind === "reversal"
            ? "linked-list-reversal"
            : state.linkedListState.algorithmKind === "find-middle-node"
              ? "find-middle-node"
              : state.linkedListState.algorithmKind === "cycle-detection"
                ? "cycle-detection"
                : state.linkedListState.algorithmKind === "cycle-removal"
                  ? "cycle-removal"
                  : state.linkedListState.algorithmKind === "merge-sorted-linked-lists"
                    ? "merge-sorted-linked-lists"
                    : state.linkedListState.algorithmKind === "remove-nth-node-from-end"
                      ? "remove-nth-node-from-end"
                      : state.linkedListState.algorithmKind === "intersection-of-linked-lists"
                        ? "intersection-of-linked-lists"
                        : "linked-list-traversal"
      : state.dnfState
      ? "dutch-national-flag"
      : state.kadaneState
      ? "kadane"
      : state.slidingWindowState
      ? "sliding-window"
      : state.twoPointersState
      ? "two-pointers"
      : state.differenceArrayState
      ? "difference-array"
      : state.suffixSumState
        ? "suffix-sum"
      : state.prefixSumState
        ? "prefix-sum"
      : state.arrayRotationState
        ? "array-rotation"
      : state.arrayReversalState
        ? "array-reversal"
      : state.arrayDeletionState
        ? "array-deletion"
      : state.arrayInsertionState
      ? "array-insertion"
      : state.arrayTraversalState
      ? "array-traversal"
      : state.hashSearchState
      ? "hash-based-search"
      : state.ternarySearchState
      ? "ternary-search"
      : state.fibonacciSearchState
        ? "fibonacci-search"
        : state.exponentialSearchState
          ? "exponential-search"
          : state.interpolationSearchState
            ? "interpolation-search"
            : state.jumpSearchState
              ? "jump-search"
              : state.binarySearchState
                ? "binary-search"
                : state.searchState
                  ? "linear-search"
                  : state.shellState
                    ? "shell-sort"
                    : state.cocktailState
                      ? "cocktail-shaker-sort"
                      : state.combState
                        ? "comb-sort"
                        : state.bucketState
                          ? "bucket-sort"
                          : state.radixState
                            ? "radix-sort"
                            : state.countingState
                              ? "counting-sort"
                              : state.heapState
                                ? "heap-sort"
                                : "bubble-sort")

  const viewOptions = useResolvedVisualizationOptions(effectiveAlgorithmId)

  switch (rendererId) {
    case "shell-pipeline":
      return (
        <ShellSortVisualization
          state={state}
          mode="full"
          selectedVariant={selectedVariant}
          customGaps={customGaps}
          onSelectStrategy={onSelectShellStrategy}
          onApplyCustomGaps={onApplyCustomGaps}
          onSeekStep={onSeekStep}
        />
      )
    case "gap-connections":
      return (
        <ShellSortVisualization
          state={state}
          mode="connections"
          selectedVariant={selectedVariant}
          customGaps={customGaps}
          onSelectStrategy={onSelectShellStrategy}
          onApplyCustomGaps={onApplyCustomGaps}
          onSeekStep={onSeekStep}
        />
      )
    case "interleaved-groups":
      return (
        <ShellSortVisualization
          state={state}
          mode="groups"
          selectedVariant={selectedVariant}
          customGaps={customGaps}
          onSelectStrategy={onSelectShellStrategy}
          onApplyCustomGaps={onApplyCustomGaps}
          onSeekStep={onSeekStep}
        />
      )
    case "cocktail-pipeline":
      return (
        <CocktailSortVisualization
          state={state}
          mode="full"
          onSeekStep={onSeekStep}
        />
      )
    case "bidirectional-traversal":
      return (
        <CocktailSortVisualization
          state={state}
          mode="traversal"
          onSeekStep={onSeekStep}
        />
      )
    case "sweep-matrix":
      return (
        <CocktailSortVisualization
          state={state}
          mode="matrix"
          onSeekStep={onSeekStep}
        />
      )
    case "comb-pipeline":
      return (
        <CombSortVisualization
          state={state}
          mode="full"
          onChangeShrinkFactor={onChangeCombShrinkFactor}
          onSeekStep={onSeekStep}
        />
      )
    case "gap-bridge":
      return (
        <CombSortVisualization
          state={state}
          mode="bridge"
          onChangeShrinkFactor={onChangeCombShrinkFactor}
          onSeekStep={onSeekStep}
        />
      )
    case "bucket-pipeline":
      return (
        <BucketPipelineCanvas
          state={state}
          mode="full"
          onSelectVariant={onSelectVariant}
          onLoadDataset={onLoadDataset}
          onSeekStep={onSeekStep}
        />
      )
    case "range-partition":
      return (
        <BucketPipelineCanvas
          state={state}
          mode="partition"
          onSelectVariant={onSelectVariant}
          onLoadDataset={onLoadDataset}
          onSeekStep={onSeekStep}
        />
      )
    case "bucket-distribution":
      return (
        <BucketPipelineCanvas
          state={state}
          mode="distribution"
          onSelectVariant={onSelectVariant}
          onLoadDataset={onLoadDataset}
          onSeekStep={onSeekStep}
        />
      )
    case "bucket-density":
      return (
        <BucketPipelineCanvas
          state={state}
          mode="density"
          onSelectVariant={onSelectVariant}
          onLoadDataset={onLoadDataset}
          onSeekStep={onSeekStep}
        />
      )
    case "local-sort":
      return (
        <BucketPipelineCanvas
          state={state}
          mode="local-sort"
          onSelectVariant={onSelectVariant}
          onLoadDataset={onLoadDataset}
          onSeekStep={onSeekStep}
        />
      )
    case "bucket-collection":
      return (
        <BucketPipelineCanvas
          state={state}
          mode="collection"
          onSelectVariant={onSelectVariant}
          onLoadDataset={onLoadDataset}
          onSeekStep={onSeekStep}
        />
      )
    case "radix-pipeline":
      return (
        <RadixPipelineCanvas
          state={state}
          mode="full"
          onSelectBase={onSelectVariant}
          onLoadDataset={onLoadDataset}
        />
      )
    case "digit-extraction":
      return (
        <RadixPipelineCanvas
          state={state}
          mode="extraction"
          onSelectBase={onSelectVariant}
          onLoadDataset={onLoadDataset}
        />
      )
    case "distribution-buckets":
      return (
        <RadixPipelineCanvas
          state={state}
          mode="buckets"
          onSelectBase={onSelectVariant}
          onLoadDataset={onLoadDataset}
        />
      )
    case "pass-history":
      return (
        <RadixPipelineCanvas
          state={state}
          mode="history"
          onSelectBase={onSelectVariant}
          onLoadDataset={onLoadDataset}
        />
      )
    case "counting-pipeline":
      return <CountingPipelineCanvas state={state} mode="full" />
    case "frequency-histogram":
      return <CountingPipelineCanvas state={state} mode="histogram" />
    case "prefix-sum":
      return <CountingPipelineCanvas state={state} mode="prefix" />
    case "stable-placement":
      return <CountingPipelineCanvas state={state} mode="placement" />
    case "heap":
      return <HeapCanvas state={state} showSynchronizedArray />
    case "binary-tree":
      return <HeapCanvas state={state} showSynchronizedArray={false} />
    case "linked-list":
      return (
        <LinkedListTraversalVisualization
          state={state}
          algorithmId={effectiveAlgorithmId}
          rendererMode="linked-list"
          onSelectTargetNodeId={onSelectLinkedListNodeId}
          onSeekStep={onSeekStep}
        />
      )
    case "memory":
      return state.linkedListState ? (
        <LinkedListTraversalVisualization
          state={state}
          algorithmId={effectiveAlgorithmId}
          rendererMode="memory"
          onSelectTargetNodeId={onSelectLinkedListNodeId}
          onSeekStep={onSeekStep}
        />
      ) : state.combState ? (
        <CombMemoryRenderer state={state} />
      ) : state.cocktailState ? (
        <CocktailMemoryRenderer state={state} />
      ) : state.shellState ? (
        <ShellMemoryRenderer state={state} />
      ) : state.bucketState ? (
        <BucketMemoryRenderer state={state} />
      ) : state.radixState ? (
        <RadixMemoryRenderer state={state} />
      ) : state.countingState ? (
        <CountingMemoryRenderer state={state} />
      ) : (
        <HeapMemoryRenderer state={state} />
      )
    case "partition-regions":
      return <PartitionRegionsRenderer state={state} />
    case "recursion-tree":
      return <RecursionTreeRenderer state={state} />
    case "merge-workspace":
      return <MergeWorkspaceRenderer state={state} />
    case "call-stack":
      return <CallStackRenderer state={state} />
    case "level-overview":
      return <LevelOverviewRenderer state={state} onSeekStep={onSeekStep} />
    case "insertion-history":
      return <InsertionHistoryRenderer state={state} onSeekStep={onSeekStep} />
    case "candidate-history":
      return <CandidateHistoryRenderer state={state} onSeekStep={onSeekStep} />
    case "pass-matrix":
      return <PassMatrixRenderer state={state} onSeekStep={onSeekStep} />
    case "array-circular":
      return state.arrayRotationState ? (
        <ArrayRotationVisualization
          state={state}
          rendererMode="circular"
          onSeekStep={onSeekStep}
        />
      ) : (
        <ArrayCellRenderer
          state={state}
          showIndices={viewOptions.showIndices}
          showComparison={viewOptions.showComparison}
          autoScroll={viewOptions.autoScroll}
        />
      )
    case "difference-array":
      return (
        <DifferenceArrayVisualization
          state={state}
          rendererMode="difference-array"
          onSeekStep={onSeekStep}
        />
      )
    case "two-pointers":
      return (
        <TwoPointersVisualization
          state={state}
          rendererMode="two-pointers"
          onSeekStep={onSeekStep}
        />
      )
    case "sliding-window":
      return (
        <SlidingWindowVisualization
          state={state}
          rendererMode="sliding-window"
          onSeekStep={onSeekStep}
        />
      )
    case "kadane":
      return (
        <KadaneVisualization
          state={state}
          rendererMode="kadane"
          onSeekStep={onSeekStep}
        />
      )
    case "dutch-national-flag":
      return (
        <DutchNationalFlagVisualization
          state={state}
          rendererMode="dutch-national-flag"
          onSeekStep={onSeekStep}
        />
      )
    case "suffix-sum":
      return (
        <SuffixSumVisualization
          state={state}
          rendererMode="memory"
          onSeekStep={onSeekStep}
        />
      )
    case "matrix-grid":
      return state.differenceArrayState ? (
        <DifferenceArrayVisualization
          state={state}
          rendererMode="matrix-grid"
          onSeekStep={onSeekStep}
        />
      ) : state.prefixSumState ? (
        <PrefixSumVisualization
          state={state}
          rendererMode="matrix"
          onSeekStep={onSeekStep}
        />
      ) : (
        <ArrayCellRenderer
          state={state}
          showIndices={viewOptions.showIndices}
          showComparison={viewOptions.showComparison}
          autoScroll={viewOptions.autoScroll}
        />
      )
    case "array-memory":
      return state.slidingWindowState ? (
        <SlidingWindowVisualization
          state={state}
          rendererMode="array-memory"
          onSeekStep={onSeekStep}
        />
      ) : state.twoPointersState ? (
        <TwoPointersVisualization
          state={state}
          rendererMode="array-memory"
          onSeekStep={onSeekStep}
        />
      ) : state.differenceArrayState ? (
        <DifferenceArrayVisualization
          state={state}
          rendererMode="array-memory"
          onSeekStep={onSeekStep}
        />
      ) : state.suffixSumState ? (
        <SuffixSumVisualization
          state={state}
          rendererMode="memory"
          onSeekStep={onSeekStep}
        />
      ) : state.prefixSumState ? (
        <PrefixSumVisualization
          state={state}
          rendererMode="memory"
          onSeekStep={onSeekStep}
        />
      ) : state.arrayRotationState ? (
        <ArrayRotationVisualization
          state={state}
          rendererMode="memory"
          onSeekStep={onSeekStep}
        />
      ) : state.arrayReversalState ? (
        <ArrayReversalVisualization
          state={state}
          rendererMode="memory"
          onSeekStep={onSeekStep}
        />
      ) : state.arrayDeletionState ? (
        <ArrayDeletionVisualization
          state={state}
          rendererMode="memory"
          onSeekStep={onSeekStep}
        />
      ) : state.arrayInsertionState ? (
        <ArrayInsertionVisualization
          state={state}
          rendererMode="memory"
          onSeekStep={onSeekStep}
        />
      ) : state.arrayTraversalState ? (
        <ArrayTraversalVisualization
          state={state}
          rendererMode="memory"
          onSeekStep={onSeekStep}
        />
      ) : (
        <ArrayCellRenderer
          state={state}
          showIndices={viewOptions.showIndices}
          showComparison={viewOptions.showComparison}
          autoScroll={viewOptions.autoScroll}
        />
      )
    case "array-cells":
      return state.suffixSumState ? (
        <SuffixSumVisualization
          state={state}
          rendererMode="cells"
          onSeekStep={onSeekStep}
        />
      ) : state.prefixSumState ? (
        <PrefixSumVisualization
          state={state}
          rendererMode="cells"
          onSeekStep={onSeekStep}
        />
      ) : state.arrayRotationState ? (
        <ArrayRotationVisualization
          state={state}
          rendererMode="cells"
          onSeekStep={onSeekStep}
        />
      ) : state.arrayReversalState ? (
        <ArrayReversalVisualization
          state={state}
          rendererMode="cells"
          onSeekStep={onSeekStep}
        />
      ) : state.arrayDeletionState ? (
        <ArrayDeletionVisualization
          state={state}
          rendererMode="cells"
          onSeekStep={onSeekStep}
        />
      ) : state.arrayInsertionState ? (
        <ArrayInsertionVisualization
          state={state}
          rendererMode="cells"
          onSeekStep={onSeekStep}
        />
      ) : state.arrayTraversalState ? (
        <ArrayTraversalVisualization
          state={state}
          rendererMode="cells"
          onSeekStep={onSeekStep}
        />
      ) : state.hashSearchState ? (
        <HashSearchVisualization state={state} onSeekStep={onSeekStep} />
      ) : state.ternarySearchState ? (
        <TernarySearchVisualization
          state={state}
          rendererMode="cells"
          onSeekStep={onSeekStep}
        />
      ) : state.fibonacciSearchState ? (
        <FibonacciSearchVisualization
          state={state}
          rendererMode="cells"
          onSeekStep={onSeekStep}
        />
      ) : state.exponentialSearchState ? (
        <ExponentialSearchVisualization
          state={state}
          rendererMode="cells"
          onSeekStep={onSeekStep}
        />
      ) : state.interpolationSearchState ? (
        <InterpolationSearchVisualization
          state={state}
          rendererMode="cells"
          onSeekStep={onSeekStep}
        />
      ) : state.jumpSearchState ? (
        <JumpSearchVisualization
          state={state}
          rendererMode="cells"
          onSeekStep={onSeekStep}
        />
      ) : state.binarySearchState ? (
        <BinarySearchVisualization
          state={state}
          rendererMode="cells"
          onSeekStep={onSeekStep}
        />
      ) : state.searchState ? (
        <LinearSearchVisualization
          state={state}
          rendererMode="cells"
          onSeekStep={onSeekStep}
        />
      ) : (
        <ArrayCellRenderer
          state={state}
          showIndices={viewOptions.showIndices}
          showComparison={viewOptions.showComparison}
          autoScroll={viewOptions.autoScroll}
        />
      )
    case "ternary-search-pipeline":
      return (
        <TernarySearchVisualization
          state={state}
          rendererMode="cells"
          onSeekStep={onSeekStep}
        />
      )
    case "hash-search-pipeline":
      return <HashSearchVisualization state={state} onSeekStep={onSeekStep} />
    case "fibonacci-search-pipeline":
      return (
        <FibonacciSearchVisualization
          state={state}
          rendererMode="cells"
          onSeekStep={onSeekStep}
        />
      )
    case "exponential-search-pipeline":
      return (
        <ExponentialSearchVisualization
          state={state}
          rendererMode="cells"
          onSeekStep={onSeekStep}
        />
      )
    case "interpolation-search-pipeline":
      return (
        <InterpolationSearchVisualization
          state={state}
          rendererMode="cells"
          onSeekStep={onSeekStep}
        />
      )
    case "jump-search-pipeline":
      return (
        <JumpSearchVisualization
          state={state}
          rendererMode="cells"
          onSeekStep={onSeekStep}
        />
      )
    case "binary-search-pipeline":
      return (
        <BinarySearchVisualization
          state={state}
          rendererMode="cells"
          onSeekStep={onSeekStep}
        />
      )
    case "linear-search-pipeline":
      return (
        <LinearSearchVisualization
          state={state}
          rendererMode="cells"
          onSeekStep={onSeekStep}
        />
      )
    case "array-bars":
    default:
      return state.slidingWindowState ? (
        <SlidingWindowVisualization
          state={state}
          rendererMode="array-bars"
          onSeekStep={onSeekStep}
        />
      ) : state.twoPointersState ? (
        <TwoPointersVisualization
          state={state}
          rendererMode="array-bars"
          onSeekStep={onSeekStep}
        />
      ) : state.arrayTraversalState ? (
        <ArrayTraversalVisualization
          state={state}
          rendererMode="bars"
          onSeekStep={onSeekStep}
        />
      ) : state.ternarySearchState ? (
        <TernarySearchVisualization
          state={state}
          rendererMode="bars"
          onSeekStep={onSeekStep}
        />
      ) : state.fibonacciSearchState ? (
        <FibonacciSearchVisualization
          state={state}
          rendererMode="bars"
          onSeekStep={onSeekStep}
        />
      ) : state.exponentialSearchState ? (
        <ExponentialSearchVisualization
          state={state}
          rendererMode="bars"
          onSeekStep={onSeekStep}
        />
      ) : state.interpolationSearchState ? (
        <InterpolationSearchVisualization
          state={state}
          rendererMode="bars"
          onSeekStep={onSeekStep}
        />
      ) : state.jumpSearchState ? (
        <JumpSearchVisualization
          state={state}
          rendererMode="bars"
          onSeekStep={onSeekStep}
        />
      ) : state.binarySearchState ? (
        <BinarySearchVisualization
          state={state}
          rendererMode="bars"
          onSeekStep={onSeekStep}
        />
      ) : state.searchState ? (
        <LinearSearchVisualization
          state={state}
          rendererMode="bars"
          onSeekStep={onSeekStep}
        />
      ) : (
        <ArrayBarRenderer
          state={state}
          showIndices={viewOptions.showIndices}
          showComparison={viewOptions.showComparison}
        />
      )
  }
}
