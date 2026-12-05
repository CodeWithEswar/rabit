import { bubbleSortAlgorithm } from "../algorithms/sorting/bubble-sort/index"
import { bucketSortAlgorithm } from "../algorithms/sorting/bucket-sort/index"
import { countingSortAlgorithm } from "../algorithms/sorting/counting-sort/index"
import { heapSortAlgorithm } from "../algorithms/sorting/heap-sort/index"
import { insertionSortAlgorithm } from "../algorithms/sorting/insertion-sort/index"
import { mergeSortAlgorithm } from "../algorithms/sorting/merge-sort/index"
import { quickSortAlgorithm } from "../algorithms/sorting/quick-sort/index"
import { radixSortAlgorithm } from "../algorithms/sorting/radix-sort/index"
import { selectionSortAlgorithm } from "../algorithms/sorting/selection-sort/index"
import { shellSortAlgorithm } from "../algorithms/sorting/shell-sort/index"
import { cocktailShakerSortAlgorithm } from "../algorithms/sorting/cocktail-shaker-sort/index"
import { combSortAlgorithm } from "../algorithms/sorting/comb-sort/index"
import { linearSearchAlgorithm } from "../algorithms/searching/linear-search/index"
import { binarySearchAlgorithm } from "../algorithms/searching/binary-search/index"
import { jumpSearchAlgorithm } from "../algorithms/searching/jump-search/index"
import { interpolationSearchAlgorithm } from "../algorithms/searching/interpolation-search/index"
import { exponentialSearchAlgorithm } from "../algorithms/searching/exponential-search/index"
import { fibonacciSearchAlgorithm } from "../algorithms/searching/fibonacci-search/index"
import { ternarySearchAlgorithm } from "../algorithms/searching/ternary-search/index"
import { hashBasedSearchAlgorithm } from "../algorithms/searching/hash-based-search/index"
import {
  arrayTraversalAlgorithm,
  arrayInsertionAlgorithm,
  arrayDeletionAlgorithm,
  arrayReversalAlgorithm,
  arrayRotationAlgorithm,
  prefixSumAlgorithm,
  suffixSumAlgorithm,
  differenceArrayAlgorithm,
  twoPointersAlgorithm,
  slidingWindowAlgorithm,
  kadaneAlgorithm,
  dutchNationalFlagAlgorithm,
} from "../algorithms/arrays/index"
import {
  cycleDetectionAlgorithm,
  cycleRemovalAlgorithm,
  findMiddleNodeAlgorithm,
  intersectionOfLinkedListsAlgorithm,
  linkedListDeletionAlgorithm,
  linkedListInsertionAlgorithm,
  linkedListReversalAlgorithm,
  linkedListTraversalAlgorithm,
  mergeSortedLinkedListsAlgorithm,
  removeNthNodeFromEndAlgorithm,
} from "../algorithms/linked-lists/index"
import { AlgorithmRegistry } from "../registry/algorithm-registry"
import {
  arrayEngineProbeFixture,
  largeTraceStressFixture,
} from "./array-engine-probe"

export {
  arrayEngineProbeFixture,
  largeTraceStressFixture,
  type ArrayFixtureInput,
} from "./array-engine-probe"
export {
  ARRAY_ALGORITHM_FIXTURES,
  validateArrayFixturesManifest,
  type AlgorithmFixture,
} from "./arrays-manifest"
export {
  LINKED_LIST_ALGORITHM_FIXTURES,
  validateLinkedListFixturesManifest,
} from "./linked-lists-manifest"

/** Shared registry registering real production algorithms (and optionally dev fixtures). */
export function createDefaultAlgorithmRegistry(options: {
  includeDevFixtures?: boolean
} = {}): AlgorithmRegistry {
  const registry = new AlgorithmRegistry()
  registry.registerProduction(bubbleSortAlgorithm)
  registry.registerProduction(selectionSortAlgorithm)
  registry.registerProduction(insertionSortAlgorithm)
  registry.registerProduction(mergeSortAlgorithm)
  registry.registerProduction(quickSortAlgorithm)
  registry.registerProduction(heapSortAlgorithm)
  registry.registerProduction(countingSortAlgorithm)
  registry.registerProduction(radixSortAlgorithm)
  registry.registerProduction(bucketSortAlgorithm)
  registry.registerProduction(shellSortAlgorithm)
  registry.registerProduction(cocktailShakerSortAlgorithm)
  registry.registerProduction(combSortAlgorithm)
  registry.registerProduction(linearSearchAlgorithm)
  registry.registerProduction(binarySearchAlgorithm)
  registry.registerProduction(jumpSearchAlgorithm)
  registry.registerProduction(interpolationSearchAlgorithm)
  registry.registerProduction(exponentialSearchAlgorithm)
  registry.registerProduction(fibonacciSearchAlgorithm)
  registry.registerProduction(ternarySearchAlgorithm)
  registry.registerProduction(hashBasedSearchAlgorithm)
  registry.registerProduction(arrayTraversalAlgorithm)
  registry.registerProduction(arrayInsertionAlgorithm)
  registry.registerProduction(arrayDeletionAlgorithm)
  registry.registerProduction(arrayReversalAlgorithm)
  registry.registerProduction(arrayRotationAlgorithm)
  registry.registerProduction(prefixSumAlgorithm)
  registry.registerProduction(suffixSumAlgorithm)
  registry.registerProduction(differenceArrayAlgorithm)
  registry.registerProduction(twoPointersAlgorithm)
  registry.registerProduction(slidingWindowAlgorithm)
  registry.registerProduction(kadaneAlgorithm)
  registry.registerProduction(dutchNationalFlagAlgorithm)
  registry.registerProduction(linkedListTraversalAlgorithm)
  registry.registerProduction(linkedListInsertionAlgorithm)
  registry.registerProduction(linkedListDeletionAlgorithm)
  registry.registerProduction(linkedListReversalAlgorithm)
  registry.registerProduction(findMiddleNodeAlgorithm)
  registry.registerProduction(cycleDetectionAlgorithm)
  registry.registerProduction(cycleRemovalAlgorithm)
  registry.registerProduction(mergeSortedLinkedListsAlgorithm)
  registry.registerProduction(removeNthNodeFromEndAlgorithm)
  registry.registerProduction(intersectionOfLinkedListsAlgorithm)
  if (options.includeDevFixtures) {
    registry.registerFixture(arrayEngineProbeFixture)
    registry.registerFixture(largeTraceStressFixture)
  }
  return registry
}
