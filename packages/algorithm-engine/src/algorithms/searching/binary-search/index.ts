export { binarySearchAlgorithm } from "./definition"
export { executeBinarySearch } from "./execute"
export {
  BINARY_SEARCH_INPUT_LIMITS,
  binarySearchImplementationSchema,
  binarySearchInputSchema,
  binarySearchModeSchema,
  findFirstUnsortedViolation,
  isSortedNondecreasing,
  sortValuesAscending,
  validateBinarySearchTarget,
  type BinarySearchInput,
  type UnsortedViolation,
} from "./schema"
export {
  BINARY_SEARCH_IMPLEMENTATIONS,
  BINARY_SEARCH_MODES,
  getBinarySearchBoundaryConvention,
  getBinarySearchModeMeta,
  isSupportedBinarySearchCombination,
  normalizeBinarySearchImplementation,
  normalizeBinarySearchMode,
  type BinaryBoundaryConvention,
  type BinarySearchImplementation,
  type BinarySearchImplementationMeta,
  type BinarySearchMode,
  type BinarySearchModeMeta,
  type BinarySearchResult,
} from "./search-modes"
export {
  BINARY_SEARCH_CLASSIC_TARGET,
  BINARY_SEARCH_CLASSIC_VALUES,
  BINARY_SEARCH_DUPLICATE_TARGET,
  BINARY_SEARCH_DUPLICATE_VALUES,
  BINARY_SEARCH_PRESETS,
  getBinarySearchPreset,
  type BinarySearchPresetSpec,
} from "./presets"
export {
  binarySearchAllRef,
  binarySearchFirstRef,
  binarySearchLastRef,
  binarySearchLowerBoundRef,
  binarySearchRecursiveRef,
  binarySearchReference,
  binarySearchStandardRef,
  binarySearchUpperBoundRef,
  verifyBinarySearchInvariants,
  type BinarySearchInvariantReport,
} from "./invariants"
export {
  BINARY_SEARCH_COMPLEXITY,
  computeBinarySearchMaxProbes,
  computeBinarySearchTheoreticalMetrics,
  type BinarySearchTheoreticalMetrics,
} from "./complexity"
export {
  explainBinarySearchStart,
  explainDirectionChoice,
  explainMidpointCalc,
} from "./explanations"
export { getBinarySearchSourceCode } from "./source-code"
export {
  BINARY_SEARCH_LEARNING_METADATA,
  BINARY_SEARCH_PRACTICE_QUESTIONS,
  type BinarySearchPracticeQuestion,
} from "./learning"
