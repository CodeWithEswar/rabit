import {
  BINARY_SEARCH_CLASSIC_TARGET,
  createDefaultAlgorithmRegistry,
  generatePresetArray,
  getAlgorithmPaths,
  getBinarySearchPreset,
  getLinearSearchPreset,
  JUMP_SEARCH_CLASSIC_TARGET,
  JUMP_SEARCH_SCENARIO_PRESETS,
  INTERPOLATION_SEARCH_CLASSIC_TARGET,
  INTERPOLATION_SEARCH_SCENARIO_PRESETS,
  EXPONENTIAL_SEARCH_CLASSIC_TARGET,
  EXPONENTIAL_SEARCH_SCENARIO_PRESETS,
  FIBONACCI_SEARCH_CLASSIC_TARGET,
  FIBONACCI_SEARCH_SCENARIO_PRESETS,
  TERNARY_SEARCH_CLASSIC_TARGET,
  TERNARY_SEARCH_SCENARIO_PRESETS,
  HASH_SEARCH_CLASSIC_TARGET,
  HASH_SEARCH_SCENARIO_PRESETS,
  ARRAY_TRAVERSAL_SCENARIO_PRESETS,
  ARRAY_TRAVERSAL_INPUT_LIMITS,
  getArrayTraversalPreset,
  ARRAY_INSERTION_CLASSIC_CAPACITY,
  ARRAY_INSERTION_CLASSIC_INDEX,
  ARRAY_INSERTION_CLASSIC_VALUE,
  ARRAY_INSERTION_SCENARIO_PRESETS,
  getArrayInsertionPreset,
  ARRAY_DELETION_CLASSIC_CAPACITY,
  ARRAY_DELETION_CLASSIC_INDEX,
  ARRAY_DELETION_SCENARIO_PRESETS,
  getArrayDeletionPreset,
  ARRAY_REVERSAL_CLASSIC_CAPACITY,
  ARRAY_REVERSAL_SCENARIO_PRESETS,
  getArrayReversalPreset,
  ARRAY_ROTATION_CLASSIC_CAPACITY,
  ARRAY_ROTATION_CLASSIC_DISTANCE,
  ARRAY_ROTATION_SCENARIO_PRESETS,
  getArrayRotationPreset,
  PREFIX_SUM_CLASSIC_CAPACITY,
  PREFIX_SUM_CLASSIC_MATRIX,
  PREFIX_SUM_CLASSIC_QUERIES,
  PREFIX_SUM_CLASSIC_QUERY,
  PREFIX_SUM_CLASSIC_RECTANGLE,
  PREFIX_SUM_SCENARIO_PRESETS,
  getPrefixSumPreset,
  SUFFIX_SUM_CLASSIC_CAPACITY,
  SUFFIX_SUM_CLASSIC_QUERIES,
  SUFFIX_SUM_CLASSIC_QUERY,
  SUFFIX_SUM_SCENARIO_PRESETS,
  getSuffixSumPreset,
  DIFFERENCE_CLASSIC_CAPACITY,
  DIFFERENCE_CLASSIC_MATRIX,
  DIFFERENCE_CLASSIC_RECTANGLE,
  DIFFERENCE_CLASSIC_SINGLE_UPDATE,
  DIFFERENCE_ARRAY_SCENARIO_PRESETS,
  getDifferenceArrayPreset,
  TWO_POINTERS_CLASSIC_TARGET,
  TWO_POINTERS_CLASSIC_VALUES,
  TWO_POINTERS_PRESET_SPECS,
  getTwoPointersPresetInput,
  SLIDING_WINDOW_CLASSIC_K,
  SLIDING_WINDOW_CLASSIC_VALUES,
  SLIDING_WINDOW_PRESET_SPECS,
  getSlidingWindowPresetInput,
  KADANE_CLASSIC_VALUES,
  KADANE_PRESET_SPECS,
  getKadanePresetInput,
  DNF_CLASSIC_VALUES,
  DNF_PRESET_SPECS,
  getDNFPresetInput,
  getLinkedListTraversalPreset,
  LINKED_LIST_TRAVERSAL_SCENARIO_PRESETS,
  LINKED_LIST_TRAVERSAL_LIMITS,
  getLinkedListInsertionPreset,
  LINKED_LIST_INSERTION_SCENARIO_PRESETS,
  LINKED_LIST_INSERTION_LIMITS,
  getLinkedListDeletionPreset,
  LINKED_LIST_DELETION_SCENARIO_PRESETS,
  LINKED_LIST_DELETION_LIMITS,
  getLinkedListReversalPreset,
  LINKED_LIST_REVERSAL_SCENARIO_PRESETS,
  LINKED_LIST_REVERSAL_LIMITS,
  getFindMiddleNodePreset,
  FIND_MIDDLE_NODE_SCENARIO_PRESETS,
  getCycleDetectionPreset,
  CYCLE_DETECTION_SCENARIO_PRESETS,
  CYCLE_DETECTION_LIMITS,
  getCycleRemovalPreset,
  CYCLE_REMOVAL_SCENARIO_PRESETS,
  CYCLE_REMOVAL_LIMITS,
  getMergeSortedPreset,
  MERGE_SORTED_SCENARIO_PRESETS,
  MERGE_SORTED_CLASSIC_A,
  MERGE_SORTED_CLASSIC_B,
  getRemoveNthPreset,
  REMOVE_NTH_SCENARIO_PRESETS,
  REMOVE_NTH_LIMITS,
  getIntersectionPreset,
  INTERSECTION_SCENARIO_PRESETS,
  INTERSECTION_CLASSIC_PREFIX_A,
  INTERSECTION_CLASSIC_PREFIX_B,
  INTERSECTION_CLASSIC_SHARED,
  LINEAR_SEARCH_CLASSIC_TARGET,
  validateAlgorithmEmbedProps,
  type AlgorithmEmbedMode,
  type ArrayFixtureInput,
  type InputPresetId,
  type RegisteredAlgorithm,
  type SupportedLanguage,
} from "@rabit/algorithm-engine"

let cachedRegistry: ReturnType<typeof createDefaultAlgorithmRegistry> | null =
  null

export function getDocsAlgorithmRegistry() {
  if (!cachedRegistry) {
    cachedRegistry = createDefaultAlgorithmRegistry({
      includeDevFixtures: false,
    })
  }
  return cachedRegistry
}

export function resolvePresetValues(
  def: RegisteredAlgorithm,
  preset?: string,
): number[] {
  const defaultValues = (def.defaultInput as ArrayFixtureInput | undefined)
    ?.values ?? [5, 1, 4, 2, 8]
  if (!preset || preset === "default" || preset === "classic") {
    return [...defaultValues]
  }
  if (def.id === "linear-search") {
    const lsPreset = getLinearSearchPreset(preset as InputPresetId)
    if (lsPreset) {
      return [...lsPreset.values]
    }
  }
  if (def.id === "binary-search") {
    const bsPreset = getBinarySearchPreset(preset as InputPresetId)
    if (bsPreset) {
      return [...bsPreset.values]
    }
  }
  if (def.id === "jump-search") {
    const jsPreset = JUMP_SEARCH_SCENARIO_PRESETS.find(
      (item) => item.id === preset || item.presetId === preset,
    )
    if (jsPreset) {
      return [...jsPreset.values]
    }
  }
  if (def.id === "interpolation-search") {
    const interpPreset = INTERPOLATION_SEARCH_SCENARIO_PRESETS.find(
      (item) => item.id === preset || item.presetId === preset,
    )
    if (interpPreset) {
      return [...interpPreset.values]
    }
  }
  if (def.id === "exponential-search") {
    const expPreset = EXPONENTIAL_SEARCH_SCENARIO_PRESETS.find(
      (item) => item.id === preset || item.presetId === preset,
    )
    if (expPreset) {
      return [...expPreset.values]
    }
  }
  if (def.id === "fibonacci-search") {
    const fibPreset = FIBONACCI_SEARCH_SCENARIO_PRESETS.find(
      (item) => item.id === preset || item.presetId === preset,
    )
    if (fibPreset) {
      return [...fibPreset.values]
    }
  }
  if (def.id === "ternary-search") {
    const ternPreset = TERNARY_SEARCH_SCENARIO_PRESETS.find(
      (item) => item.id === preset || item.presetId === preset,
    )
    if (ternPreset) {
      return [...ternPreset.values]
    }
  }
  if (def.id === "hash-based-search") {
    const hashPreset = HASH_SEARCH_SCENARIO_PRESETS.find(
      (item) => item.id === preset,
    )
    if (hashPreset) {
      return [...hashPreset.values]
    }
  }
  if (def.id === "array-traversal") {
    const travPreset =
      getArrayTraversalPreset(preset as InputPresetId) ??
      ARRAY_TRAVERSAL_SCENARIO_PRESETS.find((item) => item.id === preset)
    if (travPreset) {
      return [...travPreset.values]
    }
  }
  if (def.id === "array-insertion") {
    const insPreset =
      getArrayInsertionPreset(preset as InputPresetId) ??
      ARRAY_INSERTION_SCENARIO_PRESETS.find((item) => item.id === preset)
    if (insPreset) {
      return [...insPreset.values]
    }
  }
  if (def.id === "array-deletion") {
    const delPreset =
      getArrayDeletionPreset(preset as InputPresetId) ??
      ARRAY_DELETION_SCENARIO_PRESETS.find((item) => item.id === preset)
    if (delPreset) {
      return [...delPreset.values]
    }
  }
  if (def.id === "array-reversal") {
    const revPreset =
      getArrayReversalPreset(preset as InputPresetId) ??
      ARRAY_REVERSAL_SCENARIO_PRESETS.find((item) => item.id === preset)
    if (revPreset) {
      return [...revPreset.values]
    }
  }
  if (def.id === "array-rotation") {
    const rotPreset =
      getArrayRotationPreset(preset as InputPresetId) ??
      ARRAY_ROTATION_SCENARIO_PRESETS.find((item) => item.id === preset)
    if (rotPreset) {
      return [...rotPreset.values]
    }
  }
  if (def.id === "prefix-sum") {
    const pfxPreset =
      getPrefixSumPreset(preset as InputPresetId) ??
      PREFIX_SUM_SCENARIO_PRESETS.find((item) => item.id === preset)
    if (pfxPreset) {
      return [...pfxPreset.values]
    }
  }
  if (def.id === "suffix-sum") {
    const sfxPreset =
      getSuffixSumPreset(preset as InputPresetId) ??
      SUFFIX_SUM_SCENARIO_PRESETS.find((item) => item.id === preset)
    if (sfxPreset) {
      return [...sfxPreset.values]
    }
  }
  if (def.id === "difference-array") {
    const diffPreset =
      getDifferenceArrayPreset(preset as InputPresetId) ??
      DIFFERENCE_ARRAY_SCENARIO_PRESETS.find((item) => item.id === preset)
    if (diffPreset) {
      return [...diffPreset.values]
    }
  }
  if (def.id === "two-pointers") {
    const tpPreset =
      getTwoPointersPresetInput(preset as InputPresetId) ??
      TWO_POINTERS_PRESET_SPECS.find((item) => item.id === preset)?.input
    if (tpPreset?.values) {
      return [...tpPreset.values]
    }
    return [...TWO_POINTERS_CLASSIC_VALUES]
  }
  if (def.id === "sliding-window") {
    const swPreset =
      getSlidingWindowPresetInput(preset as InputPresetId) ??
      SLIDING_WINDOW_PRESET_SPECS.find((item) => item.id === preset)?.input
    if (swPreset?.values) {
      return [...swPreset.values]
    }
    return [...SLIDING_WINDOW_CLASSIC_VALUES]
  }
  if (def.id === "kadane") {
    const kdPreset =
      getKadanePresetInput(preset as InputPresetId) ??
      KADANE_PRESET_SPECS.find((item) => item.id === preset)?.input
    if (kdPreset?.values) {
      return [...kdPreset.values]
    }
    return [...KADANE_CLASSIC_VALUES]
  }
  if (def.id === "dutch-national-flag") {
    const dnfPreset =
      getDNFPresetInput(preset as InputPresetId) ??
      DNF_PRESET_SPECS.find((item) => item.id === preset)?.input
    if (dnfPreset?.values) {
      return [...dnfPreset.values]
    }
    return [...DNF_CLASSIC_VALUES]
  }
  if (def.id === "linked-list-traversal") {
    const llPreset =
      getLinkedListTraversalPreset(preset as InputPresetId) ??
      LINKED_LIST_TRAVERSAL_SCENARIO_PRESETS.find((item) => item.id === preset)
    if (llPreset) {
      return [...llPreset.values]
    }
    return [...defaultValues]
  }
  if (def.id === "linked-list-insertion") {
    const insPreset =
      getLinkedListInsertionPreset(preset as InputPresetId) ??
      LINKED_LIST_INSERTION_SCENARIO_PRESETS.find((item) => item.id === preset)
    if (insPreset) {
      return [...insPreset.values]
    }
    return [...defaultValues]
  }
  if (def.id === "linked-list-deletion") {
    const delPreset =
      getLinkedListDeletionPreset(preset as InputPresetId) ??
      LINKED_LIST_DELETION_SCENARIO_PRESETS.find((item) => item.id === preset)
    if (delPreset) {
      return [...delPreset.values]
    }
    return [...defaultValues]
  }
  if (def.id === "linked-list-reversal") {
    const revPreset =
      getLinkedListReversalPreset(preset as InputPresetId) ??
      LINKED_LIST_REVERSAL_SCENARIO_PRESETS.find((item) => item.id === preset)
    if (revPreset) {
      return [...revPreset.values]
    }
    return [...defaultValues]
  }
  if (def.id === "find-middle-node") {
    const midPreset =
      getFindMiddleNodePreset(preset as InputPresetId) ??
      FIND_MIDDLE_NODE_SCENARIO_PRESETS.find((item) => item.id === preset)
    if (midPreset) {
      return [...midPreset.values]
    }
    return [...defaultValues]
  }
  if (def.id === "cycle-detection") {
    const cycPreset =
      getCycleDetectionPreset(preset as InputPresetId) ??
      CYCLE_DETECTION_SCENARIO_PRESETS.find((item) => item.id === preset)
    if (cycPreset) {
      return [...cycPreset.values]
    }
    return [...defaultValues]
  }
  if (def.id === "cycle-removal") {
    const remPreset =
      getCycleRemovalPreset(preset as InputPresetId) ??
      CYCLE_REMOVAL_SCENARIO_PRESETS.find((item) => item.id === preset)
    if (remPreset) {
      return [...remPreset.values]
    }
    return [...defaultValues]
  }
  if (def.id === "merge-sorted-linked-lists") {
    const mrgPreset =
      getMergeSortedPreset(preset as InputPresetId) ??
      MERGE_SORTED_SCENARIO_PRESETS.find((item) => item.id === preset)
    if (mrgPreset) {
      return [...mrgPreset.valuesA]
    }
    return [...defaultValues]
  }
  if (def.id === "remove-nth-node-from-end") {
    const nthPreset =
      getRemoveNthPreset(preset as InputPresetId) ??
      REMOVE_NTH_SCENARIO_PRESETS.find((item) => item.id === preset)
    if (nthPreset) {
      return [...nthPreset.values]
    }
    return [...defaultValues]
  }
  if (def.id === "intersection-of-linked-lists") {
    const intPreset =
      getIntersectionPreset(preset as InputPresetId) ??
      INTERSECTION_SCENARIO_PRESETS.find((item) => item.id === preset)
    if (intPreset) {
      return [...intPreset.prefixA, ...intPreset.sharedSuffix]
    }
    return [...defaultValues]
  }
  if (!def.supportedPresets?.includes(preset as InputPresetId)) {
    throw new Error(`Unsupported preset "${preset}" for algorithm "${def.id}".`)
  }
  return generatePresetArray({
    preset: preset as InputPresetId,
    length: Math.max(4, Math.min(12, defaultValues.length || 8)),
    minValue: def.id === "radix-sort" || def.id === "bucket-sort" ? 1 : 2,
    maxValue: def.id === "bucket-sort" ? 89 : 95,
    seed: 1337,
  })
}

export function resolveValidatedAlgorithm(props: {
  algorithmId: string
  preset?: string
  mode?: AlgorithmEmbedMode
  variant?: string
  languages?: readonly string[]
}): RegisteredAlgorithm {
  const normalizedPreset =
    props.preset === "classic" || props.preset === "default"
      ? undefined
      : props.preset
  return validateAlgorithmEmbedProps(getDocsAlgorithmRegistry(), {
    algorithmId: props.algorithmId,
    preset: normalizedPreset,
    mode: props.mode,
    variant: props.variant,
    languages: props.languages,
  })
}

export function buildAlgorithmInputForDoc(
  def: RegisteredAlgorithm,
  preset?: string,
): Record<string, unknown> {
  const base =
    typeof def.defaultInput === "object" && def.defaultInput !== null
      ? { ...(def.defaultInput as Record<string, unknown>) }
      : {}
  if (def.id === "linear-search") {
    const lsPreset = preset
      ? getLinearSearchPreset(preset as InputPresetId)
      : undefined
    return {
      ...base,
      values: resolvePresetValues(def, preset),
      target: lsPreset?.target ?? LINEAR_SEARCH_CLASSIC_TARGET,
      mode: lsPreset?.mode ?? "first",
    }
  }
  if (def.id === "binary-search") {
    const bsPreset = preset
      ? getBinarySearchPreset(preset as InputPresetId)
      : undefined
    return {
      ...base,
      values: resolvePresetValues(def, preset),
      target: bsPreset?.target ?? BINARY_SEARCH_CLASSIC_TARGET,
      mode: bsPreset?.mode ?? "standard",
      implementation: "iterative",
    }
  }
  if (def.id === "jump-search") {
    const jsPreset = preset
      ? JUMP_SEARCH_SCENARIO_PRESETS.find(
          (item) => item.id === preset || item.presetId === preset,
        )
      : undefined
    return {
      ...base,
      values: resolvePresetValues(def, preset),
      target: jsPreset?.target ?? JUMP_SEARCH_CLASSIC_TARGET,
      strategy: jsPreset?.strategy ?? "automatic",
      ...(jsPreset?.customJumpSize !== undefined
        ? { customJumpSize: jsPreset.customJumpSize }
        : {}),
    }
  }
  if (def.id === "interpolation-search") {
    const interpPreset = preset
      ? INTERPOLATION_SEARCH_SCENARIO_PRESETS.find(
          (item) => item.id === preset || item.presetId === preset,
        )
      : undefined
    return {
      ...base,
      values: resolvePresetValues(def, preset),
      target: interpPreset?.target ?? INTERPOLATION_SEARCH_CLASSIC_TARGET,
      mode: interpPreset?.mode ?? "any-match",
    }
  }
  if (def.id === "exponential-search") {
    const expPreset = preset
      ? EXPONENTIAL_SEARCH_SCENARIO_PRESETS.find(
          (item) => item.id === preset || item.presetId === preset,
        )
      : undefined
    return {
      ...base,
      values: resolvePresetValues(def, preset),
      target: expPreset?.target ?? EXPONENTIAL_SEARCH_CLASSIC_TARGET,
      mode: expPreset?.mode ?? "any-match",
    }
  }
  if (def.id === "fibonacci-search") {
    const fibPreset = preset
      ? FIBONACCI_SEARCH_SCENARIO_PRESETS.find(
          (item) => item.id === preset || item.presetId === preset,
        )
      : undefined
    return {
      ...base,
      values: resolvePresetValues(def, preset),
      target: fibPreset?.target ?? FIBONACCI_SEARCH_CLASSIC_TARGET,
      mode: fibPreset?.mode ?? "any-match",
    }
  }
  if (def.id === "ternary-search") {
    const ternPreset = preset
      ? TERNARY_SEARCH_SCENARIO_PRESETS.find(
          (item) => item.id === preset || item.presetId === preset,
        )
      : undefined
    return {
      ...base,
      values: resolvePresetValues(def, preset),
      target: ternPreset?.target ?? TERNARY_SEARCH_CLASSIC_TARGET,
      mode: ternPreset?.mode ?? "any-match",
    }
  }
  if (def.id === "hash-based-search") {
    const hashPreset = preset
      ? HASH_SEARCH_SCENARIO_PRESETS.find((item) => item.id === preset)
      : undefined
    return {
      ...base,
      values: resolvePresetValues(def, preset),
      target: hashPreset?.target ?? HASH_SEARCH_CLASSIC_TARGET,
      mode: hashPreset?.strategy ?? "separate-chaining",
      ...(hashPreset?.capacity !== undefined
        ? { capacity: hashPreset.capacity }
        : {}),
    }
  }
  if (def.id === "array-traversal") {
    const travPreset = preset
      ? (getArrayTraversalPreset(preset as InputPresetId) ??
        ARRAY_TRAVERSAL_SCENARIO_PRESETS.find((item) => item.id === preset))
      : undefined
    return {
      ...base,
      values: resolvePresetValues(def, preset),
      direction: travPreset?.direction ?? "forward",
      stride: travPreset?.stride ?? 1,
      operation: travPreset?.operation ?? "sum",
      target: travPreset?.target ?? ARRAY_TRAVERSAL_INPUT_LIMITS.defaultTarget,
    }
  }
  if (def.id === "array-insertion") {
    const insPreset = preset
      ? (getArrayInsertionPreset(preset as InputPresetId) ??
        ARRAY_INSERTION_SCENARIO_PRESETS.find((item) => item.id === preset))
      : undefined
    return {
      ...base,
      values: resolvePresetValues(def, preset),
      capacity: insPreset?.capacity ?? ARRAY_INSERTION_CLASSIC_CAPACITY,
      insertionIndex: insPreset?.insertionIndex ?? ARRAY_INSERTION_CLASSIC_INDEX,
      insertionValue: insPreset?.insertionValue ?? ARRAY_INSERTION_CLASSIC_VALUE,
      storageMode: insPreset?.storageMode ?? "fixed",
    }
  }
  if (def.id === "array-deletion") {
    const delPreset = preset
      ? (getArrayDeletionPreset(preset as InputPresetId) ??
        ARRAY_DELETION_SCENARIO_PRESETS.find((item) => item.id === preset))
      : undefined
    return {
      ...base,
      values: resolvePresetValues(def, preset),
      capacity: delPreset?.capacity ?? ARRAY_DELETION_CLASSIC_CAPACITY,
      storageMode: delPreset?.storageMode ?? "fixed",
      shrinkPolicy: delPreset?.shrinkPolicy ?? "disabled",
      operation: delPreset?.operation ?? {
        kind: "index",
        index: ARRAY_DELETION_CLASSIC_INDEX,
      },
    }
  }
  if (def.id === "array-reversal") {
    const revPreset = preset
      ? (getArrayReversalPreset(preset as InputPresetId) ??
        ARRAY_REVERSAL_SCENARIO_PRESETS.find((item) => item.id === preset))
      : undefined
    const vals = resolvePresetValues(def, preset)
    return {
      ...base,
      values: vals,
      capacity:
        revPreset?.capacity ??
        Math.max(vals.length, ARRAY_REVERSAL_CLASSIC_CAPACITY),
      strategy: revPreset?.strategy ?? "iterative",
      rangeMode: revPreset?.rangeMode ?? { kind: "full" },
    }
  }
  if (def.id === "array-rotation") {
    const rotPreset = preset
      ? (getArrayRotationPreset(preset as InputPresetId) ??
        ARRAY_ROTATION_SCENARIO_PRESETS.find((item) => item.id === preset))
      : undefined
    const vals = resolvePresetValues(def, preset)
    return {
      ...base,
      values: vals,
      capacity:
        rotPreset?.capacity ??
        Math.max(vals.length, ARRAY_ROTATION_CLASSIC_CAPACITY),
      distance: rotPreset?.distance ?? ARRAY_ROTATION_CLASSIC_DISTANCE,
      direction: rotPreset?.direction ?? "left",
      strategy: rotPreset?.strategy ?? "reversal",
    }
  }
  if (def.id === "prefix-sum") {
    const pfxPreset = preset
      ? (getPrefixSumPreset(preset as InputPresetId) ??
        PREFIX_SUM_SCENARIO_PRESETS.find((item) => item.id === preset))
      : undefined
    const vals = resolvePresetValues(def, preset)
    return {
      ...base,
      values: vals,
      capacity:
        pfxPreset?.capacity ??
        Math.max(vals.length, PREFIX_SUM_CLASSIC_CAPACITY),
      mode: pfxPreset?.mode ?? "range-query",
      representation: pfxPreset?.representation ?? "exclusive",
      query: pfxPreset?.query ?? PREFIX_SUM_CLASSIC_QUERY,
      queries: pfxPreset?.queries ?? PREFIX_SUM_CLASSIC_QUERIES,
      frequencyTarget: pfxPreset?.frequencyTarget ?? 2,
      targetK: pfxPreset?.targetK ?? 3,
      subarrayStrategy: pfxPreset?.subarrayStrategy ?? "optimized-map",
      matrix: pfxPreset?.matrix ?? PREFIX_SUM_CLASSIC_MATRIX,
      rectangle: pfxPreset?.rectangle ?? PREFIX_SUM_CLASSIC_RECTANGLE,
    }
  }
  if (def.id === "suffix-sum") {
    const sfxPreset = preset
      ? (getSuffixSumPreset(preset as InputPresetId) ??
        SUFFIX_SUM_SCENARIO_PRESETS.find((item) => item.id === preset))
      : undefined
    const vals = resolvePresetValues(def, preset)
    return {
      ...base,
      values: vals,
      capacity:
        sfxPreset?.capacity ??
        Math.max(vals.length, SUFFIX_SUM_CLASSIC_CAPACITY),
      mode: sfxPreset?.mode ?? "construction",
      representation: sfxPreset?.representation ?? "padded-inclusive",
      query: sfxPreset?.query ?? SUFFIX_SUM_CLASSIC_QUERY,
      queries: sfxPreset?.queries ?? SUFFIX_SUM_CLASSIC_QUERIES,
      frequencyTarget: sfxPreset?.frequencyTarget ?? 2,
      equilibriumStrategy: sfxPreset?.equilibriumStrategy ?? "optimized",
      equilibriumTarget: sfxPreset?.equilibriumTarget ?? "all",
      productStrategy: sfxPreset?.productStrategy ?? "optimized",
      splitBoundary: sfxPreset?.splitBoundary ?? Math.min(3, vals.length),
    }
  }
  if (def.id === "difference-array") {
    const diffPreset = preset
      ? (getDifferenceArrayPreset(preset as InputPresetId) ??
        DIFFERENCE_ARRAY_SCENARIO_PRESETS.find((item) => item.id === preset))
      : undefined
    const vals = resolvePresetValues(def, preset)
    return {
      ...base,
      values: vals,
      capacity:
        diffPreset?.capacity ??
        Math.max(vals.length, DIFFERENCE_CLASSIC_CAPACITY),
      mode: diffPreset?.mode ?? "single-update",
      representation: diffPreset?.representation ?? "padded",
      endpointConvention: diffPreset?.endpointConvention ?? "inclusive",
      updates: diffPreset?.updates ?? [DIFFERENCE_CLASSIC_SINGLE_UPDATE],
      matrix: diffPreset?.matrix ?? DIFFERENCE_CLASSIC_MATRIX,
      rectangles: diffPreset?.rectangles ?? [DIFFERENCE_CLASSIC_RECTANGLE],
      deferredReconstruction: true,
      reconstructAtEnd: true,
    }
  }
  if (def.id === "two-pointers") {
    const tpPreset = preset
      ? (getTwoPointersPresetInput(preset as InputPresetId) ??
        TWO_POINTERS_PRESET_SPECS.find((item) => item.id === preset)?.input)
      : undefined
    const vals = resolvePresetValues(def, preset)
    return {
      ...base,
      mode: tpPreset?.mode ?? "pair-sum",
      values: vals,
      target: tpPreset?.target ?? TWO_POINTERS_CLASSIC_TARGET,
      arrayB: tpPreset?.arrayB ?? [2, 4, 6, 8],
      textInput: tpPreset?.textInput ?? "A man, a plan, a canal: Panama",
      palindromeNormalize: tpPreset?.palindromeNormalize ?? true,
      nextIndices: tpPreset?.nextIndices ?? [1, 2, 3, 4, 5, 2],
      cycleStartIndex: tpPreset?.cycleStartIndex ?? 0,
      removeTargetValue: tpPreset?.removeTargetValue ?? 3,
      findAllMatches: tpPreset?.findAllMatches ?? false,
      uniqueTriplets: tpPreset?.uniqueTriplets ?? true,
      reversalStrategy: tpPreset?.reversalStrategy ?? "iterative",
      mergeDirection: tpPreset?.mergeDirection ?? "forward",
      intersectionMode: tpPreset?.intersectionMode ?? "unique",
    }
  }
  if (def.id === "sliding-window") {
    const swPreset = preset
      ? (getSlidingWindowPresetInput(preset as InputPresetId) ??
        SLIDING_WINDOW_PRESET_SPECS.find((item) => item.id === preset)?.input)
      : undefined
    const vals = resolvePresetValues(def, preset)
    return {
      ...base,
      mode: swPreset?.mode ?? "maximum-fixed-sum",
      variant: swPreset?.variant ?? "canonical",
      values: vals,
      textInput: swPreset?.textInput ?? "abcabcbb",
      patternInput: swPreset?.patternInput ?? "abc",
      windowSize: swPreset?.windowSize ?? SLIDING_WINDOW_CLASSIC_K,
      targetSum: swPreset?.targetSum ?? 7,
      distinctLimit: swPreset?.distinctLimit ?? 2,
      budgetK: swPreset?.budgetK ?? 2,
      normalizeCase: swPreset?.normalizeCase ?? false,
      nullDisplayAsZero: swPreset?.nullDisplayAsZero ?? false,
    }
  }
  if (def.id === "kadane") {
    const kdPreset = preset
      ? (getKadanePresetInput(preset as InputPresetId) ??
        KADANE_PRESET_SPECS.find((item) => item.id === preset)?.input)
      : undefined
    const vals = resolvePresetValues(def, preset)
    return {
      ...base,
      mode: kdPreset?.mode ?? "maximum-subarray",
      variant: kdPreset?.variant ?? "space-optimized",
      subarrayPolicy: kdPreset?.subarrayPolicy ?? "nonempty",
      values: vals,
    }
  }
  if (def.id === "dutch-national-flag") {
    const dnfPreset = preset
      ? (getDNFPresetInput(preset as InputPresetId) ??
        DNF_PRESET_SPECS.find((item) => item.id === preset)?.input)
      : undefined
    const vals = resolvePresetValues(def, preset)
    return {
      ...base,
      mode: dnfPreset?.mode ?? "sort-three-values",
      variant: dnfPreset?.variant ?? "canonical",
      pivot: dnfPreset?.pivot ?? 1,
      values: vals,
    }
  }
  if (def.id === "linked-list-traversal") {
    const llPreset = preset
      ? (getLinkedListTraversalPreset(preset as InputPresetId) ??
        LINKED_LIST_TRAVERSAL_SCENARIO_PRESETS.find((item) => item.id === preset))
      : undefined
    return {
      ...base,
      values: resolvePresetValues(def, preset),
      kind: llPreset?.kind ?? "singly",
      direction: llPreset?.direction ?? "forward",
      visitLimit:
        llPreset?.visitLimit ?? LINKED_LIST_TRAVERSAL_LIMITS.defaultVisitLimit,
      target: llPreset?.target ?? LINKED_LIST_TRAVERSAL_LIMITS.defaultTarget,
    }
  }
  if (def.id === "linked-list-insertion") {
    const insPreset = preset
      ? (getLinkedListInsertionPreset(preset as InputPresetId) ??
        LINKED_LIST_INSERTION_SCENARIO_PRESETS.find((item) => item.id === preset))
      : undefined
    const vals = resolvePresetValues(def, preset)
    return {
      ...base,
      values: vals,
      kind: insPreset?.kind ?? "singly",
      ...(insPreset?.mode ? { mode: insPreset.mode } : {}),
      insertValue:
        insPreset?.insertValue ?? LINKED_LIST_INSERTION_LIMITS.defaultInsertValue,
      insertIndex:
        insPreset?.insertIndex ?? Math.min(2, vals.length),
      selectedNodeId: insPreset?.selectedNodeId ?? (vals.length > 0 ? "N1" : null),
      target: insPreset?.target ?? LINKED_LIST_INSERTION_LIMITS.defaultTarget,
    }
  }
  if (def.id === "linked-list-deletion") {
    const delPreset = preset
      ? (getLinkedListDeletionPreset(preset as InputPresetId) ??
        LINKED_LIST_DELETION_SCENARIO_PRESETS.find((item) => item.id === preset))
      : undefined
    const vals = resolvePresetValues(def, preset)
    return {
      ...base,
      values: vals,
      kind: delPreset?.kind ?? "singly",
      ...(delPreset?.mode ? { mode: delPreset.mode } : {}),
      deleteIndex:
        delPreset?.deleteIndex ?? Math.min(2, Math.max(0, vals.length - 1)),
      selectedNodeId: vals.length > 0 ? "N1" : null,
      target: delPreset?.target ?? LINKED_LIST_DELETION_LIMITS.defaultTarget,
    }
  }
  if (def.id === "linked-list-reversal") {
    const revPreset = preset
      ? (getLinkedListReversalPreset(preset as InputPresetId) ??
        LINKED_LIST_REVERSAL_SCENARIO_PRESETS.find((item) => item.id === preset))
      : undefined
    const vals = resolvePresetValues(def, preset)
    return {
      ...base,
      values: vals,
      kind: revPreset?.kind ?? "singly",
      ...(revPreset?.mode ? { mode: revPreset.mode } : {}),
      sublistStart:
        revPreset?.sublistStart ?? LINKED_LIST_REVERSAL_LIMITS.defaultSublistStart,
      sublistEnd: revPreset?.sublistEnd ?? vals.length,
    }
  }
  if (def.id === "find-middle-node") {
    const midPreset = preset
      ? (getFindMiddleNodePreset(preset as InputPresetId) ??
        FIND_MIDDLE_NODE_SCENARIO_PRESETS.find((item) => item.id === preset))
      : undefined
    const vals = resolvePresetValues(def, preset)
    return {
      ...base,
      values: vals,
      kind: midPreset?.kind ?? "singly",
      ...(midPreset?.strategy ? { strategy: midPreset.strategy } : {}),
      policy: midPreset?.policy ?? "second",
      cycleEnabled: false,
    }
  }
  if (def.id === "cycle-detection") {
    const cycPreset = preset
      ? (getCycleDetectionPreset(preset as InputPresetId) ??
        CYCLE_DETECTION_SCENARIO_PRESETS.find((item) => item.id === preset))
      : undefined
    const vals = resolvePresetValues(def, preset)
    return {
      ...base,
      values: vals,
      kind: cycPreset?.kind ?? "singly",
      ...(cycPreset?.strategy ? { strategy: cycPreset.strategy } : {}),
      analysisMode: cycPreset?.analysisMode ?? "complete",
      cycleEnabled: cycPreset?.cycleEnabled ?? true,
      cycleEntryIndex:
        cycPreset?.cycleEnabled === false
          ? null
          : (cycPreset?.cycleEntryIndex ?? CYCLE_DETECTION_LIMITS.defaultCycleEntryIndex),
    }
  }
  if (def.id === "cycle-removal") {
    const remPreset = preset
      ? (getCycleRemovalPreset(preset as InputPresetId) ??
        CYCLE_REMOVAL_SCENARIO_PRESETS.find((item) => item.id === preset))
      : undefined
    const vals = resolvePresetValues(def, preset)
    return {
      ...base,
      values: vals,
      kind: remPreset?.kind ?? "singly",
      cycleEnabled: remPreset?.cycleEnabled ?? true,
      cycleEntryIndex:
        remPreset?.cycleEnabled === false
          ? null
          : (remPreset?.cycleEntryIndex ?? CYCLE_REMOVAL_LIMITS.defaultCycleEntryIndex),
    }
  }
  if (def.id === "merge-sorted-linked-lists") {
    const mrgPreset = preset
      ? (getMergeSortedPreset(preset as InputPresetId) ??
        MERGE_SORTED_SCENARIO_PRESETS.find((item) => item.id === preset))
      : undefined
    return {
      ...base,
      valuesA: [...(mrgPreset?.valuesA ?? MERGE_SORTED_CLASSIC_A)],
      valuesB: [...(mrgPreset?.valuesB ?? MERGE_SORTED_CLASSIC_B)],
      kind: "singly",
      ...(mrgPreset?.strategy ? { strategy: mrgPreset.strategy } : {}),
    }
  }
  if (def.id === "remove-nth-node-from-end") {
    const nthPreset = preset
      ? (getRemoveNthPreset(preset as InputPresetId) ??
        REMOVE_NTH_SCENARIO_PRESETS.find((item) => item.id === preset))
      : undefined
    const vals = resolvePresetValues(def, preset)
    return {
      ...base,
      values: vals,
      kind: "singly",
      requestedN: nthPreset?.requestedN ?? REMOVE_NTH_LIMITS.defaultN,
      ...(nthPreset?.strategy ? { strategy: nthPreset.strategy } : {}),
    }
  }
  if (def.id === "intersection-of-linked-lists") {
    const intPreset = preset
      ? (getIntersectionPreset(preset as InputPresetId) ??
        INTERSECTION_SCENARIO_PRESETS.find((item) => item.id === preset))
      : undefined
    return {
      ...base,
      prefixA: [...(intPreset?.prefixA ?? INTERSECTION_CLASSIC_PREFIX_A)],
      prefixB: [...(intPreset?.prefixB ?? INTERSECTION_CLASSIC_PREFIX_B)],
      sharedSuffix: [...(intPreset?.sharedSuffix ?? INTERSECTION_CLASSIC_SHARED)],
      kind: "singly",
      ...(intPreset?.strategy ? { strategy: intPreset.strategy } : {}),
    }
  }
  return {
    ...base,
    values: resolvePresetValues(def, preset),
  }
}

export function resolveDocPaths(
  def: Pick<RegisteredAlgorithm, "id" | "category">,
  options?: { preset?: string; variant?: string },
) {
  const normalizedPreset =
    options?.preset &&
    options.preset !== "classic" &&
    options.preset !== "default"
      ? options.preset
      : undefined
  return getAlgorithmPaths(def.id, def.category, {
    preset: normalizedPreset,
    variant: options?.variant,
  })
}

export const SORTING_RELATED_MAP: Readonly<Record<string, readonly string[]>> =
  {
    "bubble-sort": ["cocktail-shaker-sort", "comb-sort", "insertion-sort"],
    "selection-sort": ["heap-sort", "bubble-sort", "insertion-sort"],
    "insertion-sort": ["shell-sort", "bubble-sort", "merge-sort"],
    "merge-sort": ["quick-sort", "heap-sort", "insertion-sort"],
    "quick-sort": ["merge-sort", "heap-sort", "selection-sort"],
    "heap-sort": ["selection-sort", "quick-sort", "merge-sort"],
    "counting-sort": ["radix-sort", "bucket-sort", "merge-sort"],
    "radix-sort": ["counting-sort", "bucket-sort", "merge-sort"],
    "bucket-sort": ["counting-sort", "radix-sort", "insertion-sort"],
    "shell-sort": ["insertion-sort", "comb-sort", "quick-sort"],
    "cocktail-shaker-sort": ["bubble-sort", "comb-sort", "insertion-sort"],
    "comb-sort": ["shell-sort", "bubble-sort", "cocktail-shaker-sort"],
    "linear-search": [
      "binary-search",
      "jump-search",
      "interpolation-search",
      "exponential-search",
    ],
    "binary-search": [
      "exponential-search",
      "interpolation-search",
      "jump-search",
    ],
    "jump-search": [
      "binary-search",
      "exponential-search",
      "interpolation-search",
    ],
    "interpolation-search": [
      "exponential-search",
      "binary-search",
      "jump-search",
    ],
    "exponential-search": [
      "fibonacci-search",
      "binary-search",
      "interpolation-search",
      "jump-search",
    ],
    "fibonacci-search": [
      "ternary-search",
      "binary-search",
      "exponential-search",
      "interpolation-search",
      "jump-search",
    ],
    "ternary-search": [
      "binary-search",
      "fibonacci-search",
      "exponential-search",
      "interpolation-search",
      "jump-search",
    ],
    "hash-based-search": [
      "linear-search",
      "binary-search",
      "interpolation-search",
    ],
    "array-traversal": ["array-insertion", "array-deletion", "array-reversal", "linear-search"],
    "array-insertion": ["array-deletion", "array-traversal", "array-reversal"],
    "array-deletion": ["array-insertion", "array-reversal", "array-traversal", "linear-search"],
    "array-reversal": ["array-rotation", "array-traversal", "array-insertion", "array-deletion"],
    "array-rotation": ["array-reversal", "prefix-sum", "array-traversal", "array-insertion"],
    "prefix-sum": ["suffix-sum", "difference-array", "two-pointers", "array-rotation"],
    "suffix-sum": ["prefix-sum", "difference-array", "two-pointers", "array-rotation"],
    "difference-array": ["prefix-sum", "suffix-sum", "two-pointers", "array-rotation"],
    "two-pointers": ["sliding-window", "array-reversal", "prefix-sum", "binary-search"],
    "sliding-window": ["kadane", "two-pointers", "prefix-sum", "difference-array"],
    kadane: ["prefix-sum", "sliding-window", "two-pointers", "array-traversal"],
    "dutch-national-flag": ["quick-sort", "counting-sort", "two-pointers", "array-reversal"],
    "linked-list-traversal": ["linked-list-insertion", "linked-list-deletion", "linked-list-reversal", "find-middle-node"],
    "linked-list-insertion": ["linked-list-traversal", "linked-list-deletion", "linked-list-reversal", "array-insertion"],
    "linked-list-deletion": ["linked-list-traversal", "linked-list-insertion", "linked-list-reversal", "cycle-removal"],
    "linked-list-reversal": ["linked-list-traversal", "linked-list-insertion", "linked-list-deletion", "find-middle-node"],
    "find-middle-node": ["linked-list-traversal", "cycle-detection", "linked-list-reversal", "two-pointers"],
    "cycle-detection": ["find-middle-node", "cycle-removal", "linked-list-traversal", "two-pointers"],
    "cycle-removal": ["cycle-detection", "linked-list-deletion", "linked-list-traversal", "find-middle-node"],
    "merge-sorted-linked-lists": ["find-middle-node", "linked-list-traversal", "merge-sort"],
    "remove-nth-node-from-end": ["find-middle-node", "linked-list-deletion", "linked-list-traversal"],
    "intersection-of-linked-lists": ["cycle-detection", "find-middle-node", "linked-list-traversal"],
  }

export const ALGORITHM_LIMITATIONS_MAP: Readonly<
  Record<string, readonly string[]>
> = {
  "bubble-sort": [
    "O(n²) average and worst-case comparisons and writes make it impractical beyond tiny arrays.",
    "High swap count compared to Selection Sort and higher write count than Insertion Sort shifts.",
    "Large values drift rapidly only in one direction; trailing small values ('turtles') move just one step per pass.",
  ],
  "selection-sort": [
    "Unconditionally performs n(n - 1) / 2 comparisons even when the array is already sorted (non-adaptive).",
    "Long-distance swaps jump across duplicate keys, violating stability.",
    "O(n²) runtime makes it unsuitable for medium or large datasets.",
  ],
  "insertion-sort": [
    "O(n²) element shifts and comparisons on reverse-sorted or heavily disordered inputs.",
    "Elements only move one position per shift toward their insertion slot.",
  ],
  "merge-sort": [
    "Requires Θ(n) temporary auxiliary buffer during merging plus O(log n) recursion stack frames.",
    "Not adaptive by default: already-sorted halves still merge element by element through temporary buffers.",
  ],
  "quick-sort": [
    "Unbalanced partitions (such as fixed boundary pivots on sorted input) degrade time to O(n²) and stack depth to O(n).",
    "Standard Lomuto in-place partitioning is unstable due to long-distance element swaps.",
    "Duplicate-heavy inputs require careful partitioning or three-way splitting outside two-way Lomuto.",
  ],
  "heap-sort": [
    "Unstable due to non-adjacent root-to-suffix extraction swaps and sift-down jumps.",
    "Poor spatial cache locality relative to sequential Merge Sort or Quick Sort partitioning.",
  ],
  "counting-sort": [
    "Restricted to integer keys; floats and arbitrary comparable objects are rejected.",
    "Count buffer size scales with k = max - min + 1, making sparse multi-million ranges memory-prohibitive.",
  ],
  "radix-sort": [
    "Canonical integer implementation is restricted to non-negative/signed bounded integers matching Number.MAX_SAFE_INTEGER decomposition.",
    "Uses Θ(n + b) temporary output and count buffers on every digit pass.",
  ],
  "bucket-sort": [
    "Expected O(n + k) linearity relies on roughly uniform key spread across buckets; skewed inputs collapse buckets toward O(n²) quadratic work.",
    "Requires Θ(n + k) auxiliary bucket buffers outside the input array.",
  ],
  "shell-sort": [
    "Worst-case time complexity varies sharply with gap sequence choice (Θ(n²) for Shell halving vs tighter exponents for Hibbard/Knuth).",
    "Non-adjacent gapped insertions render the algorithm unstable.",
  ],
  "cocktail-shaker-sort": [
    "Still O(n²) in average and worst cases; only cuts passes when trailing small keys stall Bubble Sort.",
    "Alternating sweeps double loop logic compared to simple Insertion Sort on small arrays.",
  ],
  "comb-sort": [
    "Worst-case upper bound remains O(n²); sorted input still executes Θ(n log n) mandatory gap-reduction passes.",
    "Large-gap nonadjacent exchanges violate relative duplicate stability.",
  ],
  "linear-search": [
    "O(n) worst-case sequential traversal becomes slow on large datasets or frequent queries compared to indexed or sorted search.",
    "Takes zero advantage of pre-sorted ordering; even monotonic arrays must be scanned up to the target.",
    "Last-occurrence and all-occurrence modes cannot short-circuit early because later elements might still match.",
  ],
  "binary-search": [
    "Requires non-decreasing sorted random-access arrays — sorting unsorted input costs Ω(n log n).",
    "Inefficient on linked structures or forward iterators that lack O(1) indexed midpoint access.",
    "Upfront sortedness validation inspects up to O(n) elements unless ordering is maintained as an external invariant.",
  ],
  "jump-search": [
    "Requires non-decreasing sorted arrays and O(1) random-access indexing — traversing linked lists destroys the Θ(√n) time bound.",
    "Worst-case Θ(√n) probes grows noticeably faster than Binary Search's Θ(log n) for large sorted random-access arrays.",
    "Zero or negative jump sizes are invalid and unsorted arrays cannot safely eliminate blocks.",
  ],
  "interpolation-search": [
    "Expected O(log log n) runtime depends strictly on an appropriate uniform value-distribution assumption and any-match semantics — strongly skewed arrays degrade to Θ(n).",
    "Division by zero must be avoided via explicit equal-boundary checks (a[low] === a[high]) after target-range validation.",
    "Upfront sortedness validation requires O(n) time unless monotonic numeric ordering is guaranteed ahead of queries.",
  ],
  "exponential-search": [
    "Requires non-decreasing sorted random-access arrays — O(log(p + 2)) advantage shines near index 0, whereas targets near n - 1 add log2(n) doubling probes ahead of Binary Search.",
    "Must never dereference array[bound] once bound >= n; candidate upper bound always clamps to min(bound, n - 1).",
    "In first-occurrence mode, matching an expansion bound must transition cleanly to bounded Binary Search instead of returning early.",
  ],
  "fibonacci-search": [
    "Complete canonical execution incurs Theta(log n) Fibonacci initialization additions before inspecting elements, so overall best-case runtime is Theta(log n) rather than Theta(1).",
    "Must initialize offset = -1 (not 0), clamp raw probes via min(offset + F(m-2), n - 1), and execute the final offset + 1 candidate check whenever fibM1 === 1.",
    "Conceptual Fibonacci windows can exceed actual array length n; virtual tail slots must never be allocated or dereferenced.",
  ],
  "ternary-search": [
    "Implements exact-value iterative Ternary Search over ascending sorted arrays — distinct from Ternary Search for finding extrema of unimodal functions.",
    "Nonmatching iterations may perform up to 4 value comparisons (2 equality + 2 ordering), so fewer partition iterations (~log_3 n) do not guarantee faster wall-clock time than Binary Search (~log_2 n).",
    "In first-occurrence mode, a second-midpoint match retains [low, mid2 - 1] (roughly 2/3 of candidates), preserving O(log n) worst-case without linear scanning.",
  ],
  "hash-based-search": [
    "Does not preserve sorted order: cannot answer range queries, predecessor/successor queries, or kth-order lookups directly.",
    "Upfront table construction requires Θ(n) time and Θ(n + m) auxiliary space before lookup begins — inefficient for a single one-off query on static data.",
    "Adversarial collisions or small table capacity m can concentrate all n keys into one bucket or probe sequence, degrading lookup to Θ(n) worst case.",
  ],
  "array-traversal": [
    "Sequential pass cannot exploit sorted order unless combined with indexing or divide-and-conquer search (use Binary Search for sorted membership).",
    "Stride s > 1 skips intermediate elements intentionally — unsuitable when every array entry must be validated or aggregated.",
    "Strictly read-only (0 array writes): operations that modify element values, order, or length belong to dedicated mutation algorithms (Insertion, Deletion, Reversal, Rotation).",
  ],
  "array-insertion": [
    "Inserting at beginning or middle indices requires Θ(n - p + 1) right-to-left copy shifts, degrading linearly with suffix size compared to linked-node pointer splicing when the node reference is already known.",
    "Resizing an exhausted dynamic buffer allocates C' = min(256, max(1, 2C)) slots and copies all n existing elements (Θ(n + 1) worst case even on append), capped by the configured simulation maximum of 256.",
    "Capacity limits in fixed mode and relocation stages are educational models of contiguous memory buffers — native JavaScript Arrays manage internal representation and resizing automatically.",
  ],
  "array-deletion": [
    "Deleting from beginning or middle indices shifts n - p - 1 suffix items leftward in Θ(n - p) time (compared to O(1) link rewiring when a doubly-linked node pointer is already known).",
    "Calling indexed deletion repeatedly inside a match loop degrades removing all occurrences to O(n^2) quadratic shifts; always prefer read/write single-pass compaction for Θ(n) removal.",
    "Quarter-full shrinking preserves amortized constant resizing under alternating appends/deletes, yet each shrink event allocates Θ(C' + k) replacement slots synchronously and cannot run in fixed-capacity storage.",
  ],
  "array-reversal": [
    "In-place reversal mutates the original contiguous storage directly; algorithms or functional callers needing immutability must allocate an Θ(n) output buffer B instead.",
    "Recursive two-pointer reversal allocates O(n) call-stack frames (depth ⌊m / 2⌋ + 1), which risks stack overflow on very large arrays even though iterative reversal uses Θ(1) extra space.",
    "Bidirectional reversal swaps elements regardless of distribution (even palindromes and uniform values) so it is always Θ(n) and never short-circuits below ⌊m / 2⌋ exchanges.",
  ],
  "array-rotation": [
    "Repeated single-position shifting degrades to Θ(n · k) time (up to O(n²) when k ≈ n / 2) and is unsuitable beyond teaching small examples; always normalize k = ((distance % n) + n) % n and use three-reversal or juggling in production.",
    "Naive modulo operations like distance % n yield negative remainders in JavaScript, C/C++, and Java whenever distance < 0; positive modulo ((distance % n) + n) % n is mandatory.",
    "Both three-reversal and GCD juggling mutate the array in-place in Θ(n) time and Θ(1) extra space; callers needing the original array untouched must allocate an Θ(n) auxiliary buffer B.",
  ],
  "prefix-sum": [
    "Point updates A[i] += delta invalidate downstream entries P[i+1..n] (Θ(n - i) rebuild cost); workloads with interleaved point updates and range queries require a Fenwick Tree or Segment Tree instead of static Prefix Sums.",
    "Building a Prefix Sum requires Θ(n) preprocessing time and Θ(n) auxiliary storage; the combined time for construction plus the very first query is Θ(n), never O(1)—only subsequent queries against the reused snapshot run in Θ(1).",
    "Range sum optimization requires an invertible associative operation (addition with subtraction inverse); non-invertible reductions such as range minimum or maximum cannot be recovered via P[R+1] - P[L].",
  ],
  "suffix-sum": [
    "Point updates A[i] += delta invalidate all upstream entries S[0..i] (Θ(i + 1) rebuild cost); interleaved updates and range queries require Fenwick Trees or Segment Trees.",
    "Exclusive suffix arrays E[i] = sum(A[i+1..n-1]) omit A[0] completely, so RangeSum(0, R) requires an extra read A[0] + E[0] - E[R]; use padded inclusive S[0..n] for uniform branch-free queries.",
    "Optimal partitioning over contiguous boundaries [0..k-1] | [k..n-1] runs in Θ(n) time and Θ(1) extra space, which must not be confused with NP-complete arbitrary subset partitioning.",
  ],
  "difference-array": [
    "Difference Arrays optimize offline or batched range additions in Θ(n + q), but reading one arbitrary updated element before final Θ(n) prefix reconstruction requires scanning D[0..i] in O(n) unless a Fenwick Tree or Lazy Segment Tree is used.",
    "Only invertible additive updates combine by superposition (ΔD₁ + ΔD₂); arbitrary range assignments or non-invertible min/max updates cannot be collapsed identically.",
    "Confusing D[R] with D[R+1] for inclusive [L, R] omits index R or shifts the interval by one; 2D rectangle updates similarly require all four corners including the diagonal restoration D[r2+1][c2+1] += v.",
  ],
  "two-pointers": [
    "Sorted pair sum, 3Sum, sorted deduplication, and sorted intersection assume ascending monotonic order; calling them on unsorted inputs without sorting first breaks elimination invariants and produces missed pairs.",
    "For Container With Most Water and Trapping Rain Water, always advance the shorter wall—never the taller wall—because the shorter wall strictly caps water/area across narrower pairs.",
    "Floyd cycle detection runs in O(1) auxiliary space without visited sets, but locating the cycle entry requires resetting the tortoise back to start and moving both pointers +1 synchronously.",
  ],
  "sliding-window": [
    "Variable sliding window requires monotonicity: expanding never violates minimum-subarray sums only when elements are strictly positive (>= 1) or constraints are frequency-additive; negative integers break contraction and need prefix sums + monotonic deque instead.",
    "Non-invertible aggregates such as window maximum or minimum cannot undo outgoing elements by subtraction, so fixed rolling arithmetic fails and a bounded monotonic deque of indices (Theta(k) space) is required.",
    "In Minimum Fixed Sum and Maximum Fixed Sum over mixed/negative values, bestSum must initialize from the first full window [0, k) rather than 0, and frequency maps must delete zero-count keys immediately so distinct counts remain exact.",
  ],
  kadane: [
    "Initializing nonempty bestSum to 0 instead of A[0] silently returns 0 on all-negative inputs such as [-8, -3, -6, -2, -5, -4] instead of the true optimum -2.",
    "Circular Kadane must reject the complement T - m when the excluded minimum range spans all n elements (returning an empty 0-element subarray); fall back to the linear maximum.",
    "Standard scalar Kadane does not directly solve Maximum Product Subarray (because two negatives multiply to a positive) or non-monotonic positive sum constraints (use Prefix Sum + Monotonic Deque when target-constrained with negative values).",
  ],
  "dutch-national-flag": [
    "In-place three-pointer DNF is NOT stable: non-adjacent swaps reverse duplicate key identities such as [2a, 2b, 0] -> [0, 2b, 2a].",
    "Advancing mid after swapping A[mid] with A[high] skips inspecting the incoming element (e.g. turning [1, 2, 0] into [1, 0, 2]).",
    "Only generalized 3-way partitioning handles arbitrary signed pivots or more than three distinct values; restricted mode enforces {0, 1, 2} with fixed pivot = 1.",
  ],
  "linked-list-traversal": [
    "No O(1) indexed access: reaching position k requires walking k pointer hops in Θ(k + 1) worst-case time.",
    "Noncontiguous node placement sacrifices CPU spatial cache locality compared to contiguous arrays.",
    "Singly linked lists cannot walk backward in O(1) per hop, and circular topologies loop indefinitely under naive while (current !== null) conditions.",
  ],
  "linked-list-insertion": [
    "Inserting at an arbitrary interior index or before a known singly node still requires Θ(p) traversal work even though final reference splicing takes Θ(1).",
    "Lists enforce the bounded 128-node educational capacity and reject allocation before mutating committed state.",
    "Sorted insertion requires pre-validated nondecreasing linear input and does not silently sort unsorted inputs.",
  ],
  "linked-list-deletion": [
    "Maintaining a tail pointer does NOT speed up tail deletion on a singly linked list: discovering tail's predecessor still takes Θ(n - 1) forward steps.",
    "The classic copy-next-value interview shortcut breaks stable NodeId identity semantics and fails on tail nodes.",
    "Simulated node release illustrates deallocation semantics, whereas JS, Python, and Java reclaim unreferenced objects via garbage collection.",
  ],
  "linked-list-reversal": [
    "Recursive singly reversal allocates Θ(n + 1) call-stack frames and is restricted to linear singly lists rather than constant workspace.",
    "Sublist reversal uses half-open interval [start, end) and requires discovering both boundaries on singly chains.",
    "Overwriting current.next before caching current.next breaks connectivity to the remaining unprocessed suffix.",
  ],
  "find-middle-node": [
    "Requires acyclic topology; cyclic singly or circular linked lists fail termination guard validation and are rejected cleanly.",
    "Fast advances 2 steps by caching fast.next before following via.next; odd lengths align uniquely, whereas even lengths require explicit first vs second middle policy.",
    "Because linked lists lack indexed addressing, finding the middle node still takes Θ(n) time despite needing only Θ(1) extra memory.",
  ],
  "cycle-detection": [
    "Visited NodeId Map uses Θ(n) auxiliary space vs Floyd's Θ(1), and must key strictly on stable NodeId identity rather than node payload values.",
    "Phase 2 entry discovery relies on the modular identity μ + (t - μ) ≡ 0 (mod λ), assuming slow resets to meeting point and seeker starts at head at speed 1×.",
    "Without cycle-guard logic, naive traversal on cyclic graphs loops infinitely.",
  ],
  "cycle-removal": [
    "Phase-3 predecessor discovery assumes an intact singly-linked cycle after Floyd's Phase-2 locates entryNode.",
    "Intentional circular lists (tail.next === head) require explicit confirmation before linearizing via tail.next = null.",
    "Doubly and circular doubly cycle repair remain rejected cleanly until bidirectional prev-pointer repair is explicitly specified.",
  ],
  "merge-sorted-linked-lists": [
    "Requires both input chains to be nondecreasing sorted linear singly linked lists; cyclic or unsorted chains are rejected cleanly.",
    "Recursive merge adds Θ(n + m) call-stack frames compared to iterative sentinel dummy node merging's Θ(1) workspace.",
    "Preserve duplicate stability by taking List A on equal keys (a.value <= b.value) without overwriting node values.",
  ],
  "remove-nth-node-from-end": [
    "Rejects non-positive N, N exceeding list size, empty lists, and cyclic lists with zero partial mutation.",
    "One-pass fixed-gap requires advancing fast by N + 1 from a pre-head dummy sentinel so head removal requires no special branch.",
    "Maintains existing NodeIds for every surviving node while moving only the unlinked target into released-node history.",
  ],
  "intersection-of-linked-lists": [
    "Matches strictly by shared NodeId identity / object reference rather than equal scalar values stored in separate allocations.",
    "Assumes two acyclic linear singly chains converging into a shared tail suffix (disjoint lists terminate cleanly at both nulls).",
    "Hash-set baseline consumes Θ(m) auxiliary identity storage versus Pointer Switching's Θ(1) extra space.",
  ],
}

export interface WalkthroughStageSpec {
  id: string
  title: string
  description: string
  eventTypes: readonly string[]
}

export const WALKTHROUGH_STAGES: Readonly<
  Record<string, Readonly<Record<string, readonly WalkthroughStageSpec[]>>>
> = {
  "bubble-sort": {
    "adjacent-passes": [
      {
        id: "start",
        title: "Pass initialization",
        description:
          "Reset swap flag and prepare unsorted prefix comparison window.",
        eventTypes: ["execution.started", "pass.started"],
      },
      {
        id: "compare",
        title: "Adjacent comparison",
        description:
          "Check whether a[j] > a[j + 1] under strict comparison to preserve duplicates.",
        eventTypes: ["element.compare"],
      },
      {
        id: "swap",
        title: "Bubble exchange",
        description: "Swap out-of-order neighbors and record swap = true.",
        eventTypes: ["element.swap"],
      },
      {
        id: "settle",
        title: "Sorted suffix settled",
        description:
          "Mark rightmost element settled; terminate early when a pass records 0 swaps.",
        eventTypes: [
          "pass.completed",
          "execution.early_exit",
          "execution.completed",
        ],
      },
    ],
  },
  "selection-sort": {
    "minimum-selection": [
      {
        id: "init-candidate",
        title: "Initialize minimum candidate",
        description: "Anchor minIndex at the start of the unsorted suffix.",
        eventTypes: ["pass.started"],
      },
      {
        id: "scan-suffix",
        title: "Scan & update minimum",
        description: "Compare suffix items against current candidate minimum.",
        eventTypes: ["element.compare", "candidate.updated"],
      },
      {
        id: "commit-swap",
        title: "Single exchange per pass",
        description:
          "Exchange a[i] with final minIndex (or skip when i === minIndex).",
        eventTypes: ["element.swap", "swap.skipped"],
      },
      {
        id: "prefix-grow",
        title: "Expand sorted prefix",
        description: "Commit settled minimum into the sorted prefix.",
        eventTypes: ["pass.completed", "execution.completed"],
      },
    ],
  },
  "insertion-sort": {
    "key-insertion": [
      {
        id: "extract",
        title: "Extract floating key",
        description:
          "Lift a[i] into heldKey, leaving an empty logical hole at i.",
        eventTypes: ["key.extracted", "pass.started"],
      },
      {
        id: "shift",
        title: "Shift larger elements right",
        description:
          "Compare sorted prefix neighbors against key and shift each greater element right.",
        eventTypes: ["element.compare", "element.shift"],
      },
      {
        id: "insert",
        title: "Insert key into hole",
        description:
          "Drop floating key into the final vacated slot once prefix <= key.",
        eventTypes: ["key.inserted", "pass.completed"],
      },
    ],
  },
  "merge-sort": {
    "divide-and-merge": [
      {
        id: "split",
        title: "Recursive split",
        description:
          "Divide half-open interval [lo, hi) at mid until singleton base cases.",
        eventTypes: ["recursion.entered", "range.split", "recursion.base_case"],
      },
      {
        id: "buffer",
        title: "Temporary buffer allocation",
        description:
          "Copy sorted left/right slices into auxiliary buffers for stable merging.",
        eventTypes: ["merge.started", "buffer.initialized"],
      },
      {
        id: "merge",
        title: "Left-first stable merge",
        description:
          "Prefer left element on ties (left[i] <= right[j]) and emit merged subrange.",
        eventTypes: ["element.compare", "element.write", "merge.completed"],
      },
    ],
  },
  "quick-sort": {
    "lomuto-partition": [
      {
        id: "pivot",
        title: "Select & stage pivot",
        description:
          "Choose pivot according to active strategy and park pivot at hi.",
        eventTypes: ["pivot.selected", "pivot.relocated"],
      },
      {
        id: "scan",
        title: "Expand < pivot prefix",
        description:
          "Compare element j against pivot and grow boundary i when a[j] < pivot.",
        eventTypes: [
          "element.compare",
          "partition.boundary_moved",
          "element.swap",
        ],
      },
      {
        id: "settle-pivot",
        title: "Finalize pivot slot",
        description:
          "Place pivot at final index p; recurse on left and right exclusive subranges.",
        eventTypes: [
          "partition.completed",
          "range.completed",
          "execution.completed",
        ],
      },
    ],
  },
  "heap-sort": {
    "heap-pipeline": [
      {
        id: "heapify",
        title: "Floyd bottom-up heapify",
        description:
          "Sift non-leaf parents downward in O(n) total work to build valid heap.",
        eventTypes: [
          "heap.build_started",
          "heap.build_node_selected",
          "heap.sift_started",
        ],
      },
      {
        id: "extract",
        title: "Root extraction to suffix",
        description:
          "Swap root a[0] with last heap element, shrinking active heap size by 1.",
        eventTypes: ["heap.root_extracted", "heap.boundary_changed"],
      },
      {
        id: "repair",
        title: "Restore heap property",
        description:
          "Sift replacement root downward until heap invariant holds again.",
        eventTypes: ["element.compare", "element.swap", "heap.sift_completed"],
      },
    ],
  },
  "counting-sort": {
    "counting-pipeline": [
      {
        id: "bounds",
        title: "Inspect range [min, max]",
        description:
          "Compute integer offset min and count array size k = max - min + 1.",
        eventTypes: ["counting.range_calculated"],
      },
      {
        id: "histogram",
        title: "Tally frequencies & prefix sums",
        description:
          "Increment count[v - min] and accumulate stable ending positions.",
        eventTypes: [
          "counting.frequency_incremented",
          "counting.prefix_updated",
          "counting.prefix_completed",
        ],
      },
      {
        id: "place",
        title: "Right-to-left stable placement",
        description:
          "Traverse input backwards so duplicate keys keep exact original relative order.",
        eventTypes: [
          "counting.element_placed",
          "counting.cursor_decremented",
          "execution.completed",
        ],
      },
    ],
  },
  "radix-sort": {
    "lsd-passes": [
      {
        id: "pass-start",
        title: "Select digit position d",
        description:
          "Process positional base-b digits from least significant to most significant.",
        eventTypes: ["radix.pass_started", "radix.digit_extracted"],
      },
      {
        id: "stable-digit",
        title: "Stable counting by digit",
        description:
          "Distribute elements into digit buckets while preserving ties across previous digits.",
        eventTypes: ["radix.bucket_incremented", "radix.output_placed"],
      },
      {
        id: "pass-done",
        title: "Commit pass buffer",
        description:
          "Swap working and output arrays after completing each positional pass.",
        eventTypes: ["radix.pass_completed", "execution.completed"],
      },
    ],
  },
  "bucket-sort": {
    "scatter-gather": [
      {
        id: "scatter",
        title: "Map keys into buckets",
        description:
          "Normalize keys across domain bounds and scatter each item into bucket b.",
        eventTypes: ["bucket.allocated", "bucket.element_distributed"],
      },
      {
        id: "local-sort",
        title: "Sort individual buckets",
        description: "Sort non-empty buckets locally with Insertion Sort.",
        eventTypes: [
          "bucket.local_sort_started",
          "bucket.local_sort_completed",
        ],
      },
      {
        id: "gather",
        title: "Concatenate ordered buckets",
        description:
          "Write sorted bucket slices sequentially back into the main array.",
        eventTypes: ["bucket.collection_completed", "execution.completed"],
      },
    ],
  },
  "shell-sort": {
    "gap-insertions": [
      {
        id: "gap",
        title: "Select diminishing gap h",
        description:
          "Partition array conceptually into h interleaved subsequences.",
        eventTypes: [
          "gap.sequence_generated",
          "gap.pass_started",
          "gap.reduced",
        ],
      },
      {
        id: "shift",
        title: "Long-distance gapped shift",
        description:
          "Extract key and shift gap-separated elements rightward inside subsequence.",
        eventTypes: ["key.extracted", "element.compare", "element.shift"],
      },
      {
        id: "insert",
        title: "Place gapped key & finish h = 1",
        description:
          "Insert key at h-offset hole; final h = 1 pass finishes sorting nearly-sorted input fast.",
        eventTypes: [
          "key.inserted",
          "gap.pass_completed",
          "execution.completed",
        ],
      },
    ],
  },
  "cocktail-shaker-sort": {
    "bidirectional-sweeps": [
      {
        id: "forward",
        title: "Forward bubble sweep",
        description:
          "Scan [left..right - 1], pushing largest active element to right boundary.",
        eventTypes: ["sweep.started", "element.compare", "element.swap"],
      },
      {
        id: "reverse",
        title: "Reverse direction & contract boundaries",
        description:
          "Freeze right boundary and sweep backward to rescue small trailing turtles.",
        eventTypes: ["direction.changed", "sweep.completed"],
      },
      {
        id: "early-exit",
        title: "Early termination without swaps",
        description:
          "Exit immediately whenever either full sweep performs zero exchanges.",
        eventTypes: [
          "pass.completed",
          "execution.early_exit",
          "execution.completed",
        ],
      },
    ],
  },
  "comb-sort": {
    "gap-reduction": [
      {
        id: "shrink",
        title: "Shrink gap via floor(gap / k)",
        description:
          "Reduce active distance by shrinkFactor (default 1.3), clamped to >= 1.",
        eventTypes: ["gap.initialized", "gap.changed", "gap.retained"],
      },
      {
        id: "bridge",
        title: "Variable-distance exchange",
        description:
          "Compare a[i] against a[i + gap] across gap bridges and exchange when out of order.",
        eventTypes: ["element.compare", "element.swap"],
      },
      {
        id: "converge",
        title: "Mandatory gap-1 convergence",
        description:
          "Finish strictly once gap === 1 completes a sweep with swapped === false.",
        eventTypes: [
          "convergence.started",
          "convergence.checked",
          "execution.completed",
        ],
      },
    ],
  },
  "linear-search": {
    "sequential-scan": [
      {
        id: "init",
        title: "Inspect element a[i]",
        description:
          "Visit array slots strictly left-to-right starting from index 0.",
        eventTypes: ["search.started", "search.element_visited"],
      },
      {
        id: "reject",
        title: "Compare & reject mismatch",
        description:
          "When a[i] !== target, mark index i rejected and increment i.",
        eventTypes: ["search.element_rejected"],
      },
      {
        id: "match",
        title: "Match & return outcome",
        description:
          "Locate target, return early in first mode (or finalize full scan), and complete.",
        eventTypes: [
          "search.match_found",
          "search.result_returned",
          "execution.completed",
        ],
      },
    ],
  },
  "binary-search": {
    "interval-halving": [
      {
        id: "init",
        title: "Initialize inclusive interval [low, high]",
        description:
          "Begin with full sorted search bounds low = 0 and high = n - 1.",
        eventTypes: ["search.range_initialized"],
      },
      {
        id: "midpoint",
        title: "Compute safe midpoint & compare",
        description:
          "Evaluate mid = low + floor((high - low) / 2) and read a[mid].",
        eventTypes: ["search.midpoint_calculated"],
      },
      {
        id: "eliminate",
        title: "Discard eliminated half & move bound",
        description:
          "Eliminate impossible side and tighten low = mid + 1 or high = mid - 1.",
        eventTypes: ["search.range_eliminated", "search.boundary_updated"],
      },
      {
        id: "match",
        title: "Confirm match & return index",
        description: "When a[mid] === target, return matched midpoint index.",
        eventTypes: [
          "search.match_found",
          "search.result_returned",
          "execution.completed",
        ],
      },
    ],
  },
  "jump-search": {
    "block-jumps": [
      {
        id: "partition",
        title: "Compute step & partition blocks",
        description:
          "Derive step = floor(sqrt(n)) and partition sorted input into half-open blocks [start, end).",
        eventTypes: ["jump.size_calculated", "jump.partition_initialized"],
      },
      {
        id: "jump-phase",
        title: "Probe block endpoints",
        description:
          "Inspect a[end - 1] < target and eliminate entire prefix blocks whose endpoint is too small.",
        eventTypes: [
          "jump.endpoint_selected",
          "jump.block_eliminated",
          "jump.block_advanced",
        ],
      },
      {
        id: "candidate",
        title: "Detect candidate block",
        description:
          "When a[end - 1] >= target, lock the candidate block and switch from jumping to scanning.",
        eventTypes: ["jump.candidate_block_found", "jump.scan_started"],
      },
      {
        id: "scan-phase",
        title: "Sequential block scan & return",
        description:
          "Scan candidate block left to right, returning first equality match or stopping on a[i] > target.",
        eventTypes: [
          "search.match_found",
          "search.early_exit",
          "search.result_returned",
          "execution.completed",
        ],
      },
    ],
  },
  "interpolation-search": {
    "value-estimation": [
      {
        id: "range-check",
        title: "Read boundaries & validate range",
        description:
          "Read a[low] and a[high], confirm target falls inside [a[low], a[high]], and guard against a[low] === a[high].",
        eventTypes: [
          "interpolation.boundaries_read",
          "interpolation.lower_bound_checked",
          "interpolation.upper_bound_checked",
          "interpolation.equal_boundaries_checked",
        ],
      },
      {
        id: "estimate",
        title: "Compute numerator, denominator & position",
        description:
          "Evaluate low + floor(((target - a[low]) * (high - low)) / (a[high] - a[low])).",
        eventTypes: [
          "interpolation.numerator_calculated",
          "interpolation.denominator_calculated",
          "interpolation.position_calculated",
        ],
      },
      {
        id: "probe-return",
        title: "Probe a[pos] & resolve outcome",
        description:
          "Inspect a[pos], return immediately (or shrink high = pos - 1 in first-occurrence mode), or eliminate impossible subinterval.",
        eventTypes: [
          "search.match_found",
          "search.early_exit",
          "search.result_returned",
          "execution.completed",
        ],
      },
    ],
  },
  "exponential-search": {
    "range-discovery": [
      {
        id: "initial",
        title: "Check initial index 0",
        description:
          "Inspect a[0] first for O(1) match or immediate below-minimum rejection.",
        eventTypes: ["exponential.initial_probe"],
      },
      {
        id: "expand",
        title: "Double expansion bound 1 -> 2 -> 4 -> 8",
        description:
          "Inspect powers of two until a[bound] >= target or bound reaches array length n.",
        eventTypes: ["exponential.bound_checked", "exponential.bound_doubled"],
      },
      {
        id: "candidate",
        title: "Derive candidate interval [low, high]",
        description:
          "Exclude previously passed bounds using low = floor(bound / 2) + 1 and clamp high = min(bound, n - 1).",
        eventTypes: ["exponential.candidate_range_calculated"],
      },
      {
        id: "binary",
        title: "Execute bounded Binary Search child",
        description:
          "Reuse shared Binary Search inside [low, high] and confirm match or absence.",
        eventTypes: [
          "exponential.binary_search_completed",
          "search.result_returned",
          "execution.completed",
        ],
      },
    ],
  },
  "fibonacci-search": {
    "fibonacci-partitioning": [
      {
        id: "init-fib",
        title: "Generate covering Fibonacci triple",
        description:
          "Iteratively compute 0, 1, 1, 2, 3, 5, 8, 13 via constant-space additions until F(m) >= n and set offset = -1.",
        eventTypes: [
          "fibonacci.generation_started",
          "fibonacci.number_generated",
          "fibonacci.initial_window_selected",
          "fibonacci.offset_initialized",
        ],
      },
      {
        id: "probe-right",
        title: "Probe & shift right with offset update",
        description:
          "Compute i = min(-1 + 5, 9) = 4 (50 < 70): exclude [0..4], set offset = 4, and update triple (3, 5, 8).",
        eventTypes: [
          "fibonacci.probe_calculated",
          "element.read",
          "fibonacci.partition_selected",
          "fibonacci.offset_updated",
        ],
      },
      {
        id: "reduce-left",
        title: "Reduce left without moving offset",
        description:
          "Probe i = min(4 + 3, 9) = 7 (80 > 70): keep offset = 4 unchanged and contract triple to (1, 2, 3).",
        eventTypes: ["search.range_eliminated", "fibonacci.window_updated"],
      },
      {
        id: "resolve",
        title: "Locate match or test offset + 1",
        description:
          "Reach matching index 6 (value 70) or verify singleton candidate offset + 1 when fibM drops to 1.",
        eventTypes: [
          "search.match_found",
          "fibonacci.final_candidate_selected",
          "search.result_returned",
          "execution.completed",
        ],
      },
    ],
  },
  "ternary-search": {
    "ternary-partitioning": [
      {
        id: "midpoints",
        title: "Calculate dual midpoints",
        description:
          "For [0, 9]: third = floor(9 / 3) = 3, M1 = 3 (40), and M2 = 6 (70).",
        eventTypes: [
          "ternary.iteration_started",
          "ternary.third_calculated",
          "ternary.midpoints_calculated",
        ],
      },
      {
        id: "probe-both",
        title: "Evaluate M1 then distinct M2",
        description:
          "Read a[3] = 40 (!== 80), then read a[6] = 70 (!== 80), and evaluate ordering branches.",
        eventTypes: [
          "ternary.first_probe_selected",
          "ternary.second_probe_selected",
          "element.read",
          "element.compare",
        ],
      },
      {
        id: "right-shift",
        title: "Retain right partition [7, 9]",
        description:
          "Since 80 > 70, exclude [0..6] and update low = 7 while keeping high = 9.",
        eventTypes: [
          "ternary.partition_selected",
          "search.range_eliminated",
          "search.boundaries_updated",
        ],
      },
      {
        id: "match",
        title: "Match M1 in iteration 2",
        description:
          "For [7, 9]: M1 = 7 returns target 80 immediately without reading M2.",
        eventTypes: [
          "search.match_found",
          "search.best_match_updated",
          "search.result_returned",
          "execution.completed",
        ],
      },
    ],
  },
  "hash-based-search": {
    "hash-lookup": [
      {
        id: "build-table",
        title: "Hash and insert keys into buckets",
        description:
          "Scan [24, 15, 7, 31, 42, 18, 9] once and place each (key, sourceIndex) pair into ((key mod m) + m) mod m.",
        eventTypes: ["hash.table_initialized", "hash.entry_inserted"],
      },
      {
        id: "hash-target",
        title: "Compute target bucket hash",
        description:
          "Evaluate h(31) = ((31 mod 7) + 7) mod 7 = 3 to jump directly to bucket 3.",
        eventTypes: ["hash.lookup_started"],
      },
      {
        id: "probe-bucket",
        title: "Inspect bucket entries in insertion order",
        description:
          "Scan bucket 3 entries (or linear probe chain) checking exact equality with key 31 while preserving earliest original index.",
        eventTypes: ["hash.bucket_probed", "element.compare"],
      },
      {
        id: "resolve",
        title: "Confirm earliest original index or miss (-1)",
        description:
          "Confirm target 31 at original index 3 in bucket 3 (or return -1 when bucket chain or empty probe slot terminates).",
        eventTypes: [
          "hash.lookup_completed",
          "search.match_found",
          "search.result_returned",
          "execution.completed",
        ],
      },
    ],
  },
  "array-traversal": {
    "forward-sum": [
      {
        id: "init-schedule",
        title: "Initialize direction, stride, and accumulator",
        description:
          "Configure forward direction (0 -> n - 1), stride 1, and scalar accumulator sum = 0 with zero writes.",
        eventTypes: ["traversal.initialized", "accumulator.initialized"],
      },
      {
        id: "advance-read",
        title: "Advance index pointer and read A[i]",
        description:
          "Point to valid index i, read element value A[i] exactly once, and increment reads/visited metrics.",
        eventTypes: ["pointer.move", "element.read"],
      },
      {
        id: "accumulate",
        title: "Update running accumulator",
        description:
          "Add A[i] into sum = sum + A[i] without mutating input array slots.",
        eventTypes: ["accumulator.updated", "traversal.element.completed"],
      },
      {
        id: "finalize",
        title: "Complete traversal and emit verified result",
        description:
          "Terminate after visiting all scheduled indices and confirm input remained unchanged (writes = 0).",
        eventTypes: ["traversal.result", "execution.completed"],
      },
    ],
  },
  "array-insertion": {
    "middle-shift": [
      {
        id: "init-storage",
        title: "Initialize backing slots and check capacity",
        description:
          "Stage [10, 20, 30, 40, 50] inside 8 slots (n = 5 < C = 8) and prepare incoming 35 at index 2.",
        eventTypes: ["insertion.initialized", "capacity.checked"],
      },
      {
        id: "shift-right",
        title: "Shift suffix elements right-to-left",
        description:
          "Copy A[4] -> A[5], A[3] -> A[4], and A[2] -> A[3] while keeping each logical element's identity stable.",
        eventTypes: ["pointer.move", "element.read", "element.write", "element.shifted"],
      },
      {
        id: "write-target",
        title: "Write incoming value at safe target slot",
        description:
          "Assign A[2] = 35 once element 30 is safely preserved at A[3].",
        eventTypes: ["insertion.value.written"],
      },
      {
        id: "commit-length",
        title: "Commit logical length 6 and finalize result",
        description:
          "Increment committed logical length from 5 to 6 inside capacity 8 (3 shifts, 3 reads, 4 writes).",
        eventTypes: ["array.length.updated", "insertion.result", "execution.completed"],
      },
    ],
    "dynamic-resize": [
      {
        id: "detect-full",
        title: "Detect full capacity (n == C) & allocate 2x buffer",
        description:
          "Guard sees n = 4 == C = 4 in dynamic mode and allocates C' = 8 empty slots.",
        eventTypes: ["insertion.initialized", "capacity.checked", "memory.allocated"],
      },
      {
        id: "relocate-elements",
        title: "Copy existing elements OldStorage -> NewStorage",
        description:
          "Read and relocate [10, 20, 30, 40] into NewStorage[0..3] (4 relocation copies) and commit buffer.",
        eventTypes: ["element.read", "element.relocated", "storage.committed"],
      },
      {
        id: "shift-and-insert",
        title: "Shift suffix right, insert 25 at [2], and increment length",
        description:
          "Right-shift suffix A[3] -> A[4], A[2] -> A[3], write A[2] = 25, and update logical length to 5.",
        eventTypes: [
          "pointer.move",
          "element.write",
          "element.shifted",
          "insertion.value.written",
          "array.length.updated",
          "insertion.result",
          "execution.completed",
        ],
      },
    ],
  },
  "array-deletion": {
    "middle-delete": [
      {
        id: "capture-removed",
        title: "Read and capture target element outside active storage",
        description:
          "Read A[2] = 30 into the Removed Element Inspector while keeping slots intact prior to shifting.",
        eventTypes: ["deletion.initialized", "deletion.element.removed"],
      },
      {
        id: "shift-left",
        title: "Shift suffix elements left-to-right",
        description:
          "Copy A[3] -> A[2] (40) and A[4] -> A[3] (50) sequentially while keeping stable element identities.",
        eventTypes: ["pointer.move", "element.read", "element.write", "element.shifted"],
      },
      {
        id: "clear-tail",
        title: "Clear former final slot A[4] = EMPTY and update length",
        description:
          "Clear trailing vacated slot [4] without counting it as an element write, then update logical length 5 -> 4.",
        eventTypes: ["slot.cleared", "array.length.updated", "deletion.result", "execution.completed"],
      },
    ],
    "compaction": [
      {
        id: "scan-rw",
        title: "Scan with independent Read (R) and Write (W) pointers",
        description:
          "Inspect each slot A[R]; skip matching targets (keeping W fixed) and copy retained elements into A[W].",
        eventTypes: ["deletion.initialized", "pointer.move", "element.read", "element.compare", "deletion.element.removed", "element.compacted"],
      },
      {
        id: "clear-suffix",
        title: "Clear all vacated trailing slots [W..n-1] and commit length W",
        description:
          "Clear r trailing slots to EMPTY and update logical length in a single Θ(n) linear pass.",
        eventTypes: ["slot.cleared", "array.length.updated", "deletion.result", "execution.completed"],
      },
    ],
  },
  "array-reversal": {
    "even-reversal": [
      {
        id: "init-pointers",
        title: "Initialize left = 0 and right = n - 1",
        description:
          "Place inward boundary pointers on the outermost symmetric elements of the subrange.",
        eventTypes: ["reversal.initialized", "pointer.move", "condition.evaluated"],
      },
      {
        id: "capture-and-exchange",
        title: "Three-step temp swap A[left] <-> A[right]",
        description:
          "Capture A[left] into temp, overwrite A[left] with A[right], restore temp to A[right], and finalize both slots.",
        eventTypes: ["element.read", "variable.set", "element.write", "element.swap.completed", "range.finalized"],
      },
      {
        id: "pointers-cross",
        title: "Advance inward until left > right",
        description:
          "After ⌊n / 2⌋ swaps, left and right cross cleanly and terminate.",
        eventTypes: ["condition.evaluated", "reversal.result", "execution.completed"],
      },
    ],
  },
  "array-rotation": {
    "rotation-left-3": [
      {
        id: "normalize-k",
        title: "Normalize distance & check no-op",
        description:
          "Compute positive modulo k = ((distance % n) + n) % n and convert right rotation to effective left distance d = (n - k) % n.",
        eventTypes: ["rotation.initialized", "rotation.normalized", "rotation.no-op"],
      },
      {
        id: "execute-phases",
        title: "Execute three reversals [0..d-1], [d..n-1], [0..n-1]",
        description:
          "Reverse the leading prefix and suffix independently, then reverse the full array to lock rotated elements into position.",
        eventTypes: ["reversal.phase.started", "element.swap", "element.swap.completed", "reversal.phase.completed"],
      },
      {
        id: "complete-rotation",
        title: "Finalize rotated sequence",
        description:
          "Verify all n elements occupy their (i - d + n) % n positions in O(n) time and O(1) space.",
        eventTypes: ["rotation.completed", "execution.completed"],
      },
    ],
  },
  "prefix-sum": {
    "prefix-basic": [
      {
        id: "build-exclusive-prefix",
        title: "Allocate P[0] = 0 and build exclusive sums",
        description:
          "Write sentinel P[0] = 0, then sweep i = 0..n-1 with P[i + 1] = P[i] + A[i] in Θ(n) time.",
        eventTypes: ["prefix.initialized", "prefix.construction.started", "prefix.operand.read", "prefix.value.computed", "prefix.construction.completed"],
      },
      {
        id: "execute-o1-query",
        title: "Answer RangeSum(L, R) = P[R + 1] - P[L]",
        description:
          "Perform two prefix reads and one subtraction to cancel A[0..L-1] in Θ(1) time without rescanning A.",
        eventTypes: ["prefix.query.started", "prefix.query.operand-read", "prefix.query.completed"],
      },
      {
        id: "complete-prefix-session",
        title: "Preserve immutable snapshot for reuse",
        description:
          "Retain the built snapshot keyed by input version so follow-up queries run directly in Θ(1) without rebuilding.",
        eventTypes: ["prefix.result", "prefix.construction.completed", "execution.completed"],
      },
    ],
  },
  "suffix-sum": {
    "suffix-classic": [
      {
        id: "init-padded-suffix",
        title: "Write sentinel S[n] = 0 and start reverse sweep",
        description:
          "Allocate n + 1 slots, initialize S[n] = 0 for the empty suffix, and position index pointer i at n - 1.",
        eventTypes: ["suffix.initialized", "suffix.construction.started", "suffix.value.computed"],
      },
      {
        id: "accumulate-right-to-left",
        title: "Compute S[i] = A[i] + S[i + 1] right-to-left",
        description:
          "Read current A[i] and already-finalized S[i + 1] down to i = 0 without touching uncomputed left cells.",
        eventTypes: ["suffix.operand.read", "suffix.value.computed"],
      },
      {
        id: "finalize-suffix-snapshot",
        title: "Complete immutable suffix snapshot S[0..n]",
        description:
          "Freeze verified S = [15, 12, 11, 7, 5, 0] for Θ(1) range queries or bidirectional prefix-suffix composition.",
        eventTypes: ["suffix.construction.completed", "suffix.result", "execution.completed"],
      },
    ],
  },
  "difference-array": {
    "diff-basic": [
      {
        id: "construct-padded-diff",
        title: "Construct closed sentinel-padded difference D[0..n]",
        description:
          "Compute D[0] = A[0], D[i] = A[i] - A[i-1], and closing sentinel D[n] = -A[n-1] so ΣD = 0.",
        eventTypes: ["difference.initialized", "difference.value.computed", "difference.construction.completed"],
      },
      {
        id: "record-boundaries",
        title: "Record start & cancellation boundary updates in Θ(1)",
        description:
          "Apply D[L] += v at L and D[R+1] -= v at R + 1, leaving intermediate values unchanged and preserving ΣD = 0.",
        eventTypes: ["difference.update.started", "difference.boundary.updated", "difference.update.completed"],
      },
      {
        id: "reconstruct-prefix",
        title: "Recover updated elements A'[i] = Σ D[0..i]",
        description:
          "Accumulate prefix sums from index 0 through n - 1 so +v persists over [L, R] and cancels at R + 1.",
        eventTypes: ["difference.reconstruction.started", "difference.output.written", "difference.result"],
      },
    ],
  },
  "two-pointers": {
    "tp-pair-classic": [
      {
        id: "init-pair-bounds",
        title: "Place left = 0 and right = n - 1 on sorted boundaries",
        description:
          "Initialize opposing cursors at the minimum and maximum sorted elements.",
        eventTypes: ["execution.started", "tp.initialized"],
      },
      {
        id: "compare-and-eliminate",
        title: "Evaluate A[left] + A[right] against target",
        description:
          "If sum < target increment left++; if sum > target decrement right-- to prune impossible pairs monotonically.",
        eventTypes: ["tp.pair.compared", "tp.pointers.moved"],
      },
      {
        id: "finalize-match",
        title: "Return verified matching pair",
        description:
          "Record exact matching indices once A[left] + A[right] === target.",
        eventTypes: ["tp.match.recorded", "tp.result", "execution.completed"],
      },
    ],
  },
  "sliding-window": {
    "sw-fixed-classic": [
      {
        id: "init-fixed-window",
        title: "Build the initial k-element window [0, k)",
        description:
          "Accumulate the first k values directly and initialize bestSum from that first completed window instead of 0.",
        eventTypes: ["execution.started", "sw.initialized", "sw.window.updated"],
      },
      {
        id: "slide-rolling-sum",
        title: "Slide via S(i + 1) = S(i) - A[i] + A[i + k]",
        description:
          "Subtract the outgoing element at left and add the incoming element at right - 1 in O(1) work per slide.",
        eventTypes: ["sw.window.updated"],
      },
      {
        id: "finalize-fixed-best",
        title: "Record optimal window range [bestStart, bestEndExclusive)",
        description:
          "Compare each completed window against the incumbent best and emit half-open range bounds.",
        eventTypes: ["sw.result", "execution.completed"],
      },
    ],
  },
  kadane: {
    "kadane-classic": [
      {
        id: "init-base-dp",
        title: "Initialize current = best = A[0]",
        description:
          "Set base subarray [0, 1) from A[0] rather than 0 so all-negative inputs remain exact.",
        eventTypes: ["execution.started", "kadane.initialized", "kadane.step"],
      },
      {
        id: "transition-restart-extend",
        title: "Compare Restart A[i] vs Extend (current + A[i])",
        description:
          "Eliminate strictly negative prefixes cleanly via strict A[i] > current + A[i] while retaining earlier starts on ties.",
        eventTypes: ["kadane.step"],
      },
      {
        id: "finalize-optimum",
        title: "Reconstruct half-open range [bestStart, bestEndExclusive)",
        description:
          "Track bestStart and bestEnd when global optimum improves and return deterministic bounds.",
        eventTypes: ["kadane.result", "execution.completed"],
      },
    ],
  },
  "dutch-national-flag": {
    "dnf-classic": [
      {
        id: "init-pointers",
        title: "Initialize low = 0, mid = 0, high = n - 1",
        description:
          "Place all elements in [0, n) inside the unknown band with empty <, =, and > partitions.",
        eventTypes: ["execution.started", "dnf.initialized"],
      },
      {
        id: "classify-step",
        title: "Classify A[mid] (< pivot, === pivot, > pivot)",
        description:
          "Swap less elements with low and advance both; advance mid on equal; swap greater with high and decrement high leaving mid unchanged.",
        eventTypes: ["dnf.step"],
      },
      {
        id: "terminate-invariant",
        title: "Terminate when mid > high (U = 0)",
        description:
          "Confirm [0, low) < pivot, [low, mid) === pivot, and [mid, n) > pivot.",
        eventTypes: ["dnf.result", "execution.completed"],
      },
    ],
  },
  "linked-list-traversal": {
    "linked-list-basic": [
      {
        id: "init-entry-pointer",
        title: "Initialize current = head",
        description:
          "Start the cursor directly at head without indexing offsets and prepare zero-write read tracking.",
        eventTypes: ["execution.started", "linkedList.traversalStarted", "linkedList.pointerMoved"],
      },
      {
        id: "visit-node-value",
        title: "Read and visit current node payload",
        description:
          "Record node N_i as visited and read current.value before advancing.",
        eventTypes: ["linkedList.nodeVisited", "linkedList.nodeValueRead", "linkedList.nodeMatched"],
      },
      {
        id: "advance-next-ref",
        title: "Dereference current.next pointer",
        description:
          "Read next reference (or prev when walking backward) and assign current = nextNode until termination.",
        eventTypes: ["linkedList.referenceRead", "linkedList.pointerMoved"],
      },
      {
        id: "complete-walk",
        title: "Terminate at null, tail/head cycle, or limit k",
        description:
          "Confirm list integrity (0 node mutations) and emit deterministic traversal summary.",
        eventTypes: ["linkedList.traversalNullReached", "linkedList.traversalLimitReached", "linkedList.traversalCompleted", "execution.completed"],
      },
    ],
  },
  "linked-list-insertion": {
    "linked-list-insert-index": [
      {
        id: "discover-boundary",
        title: "Walk to predecessor p - 1 & save successor",
        description:
          "Locate predecessor node and cache successor pointer before modifying links.",
        eventTypes: ["linkedList.mutationInitialized", "linkedList.pointerMoved", "linkedList.referenceRead", "linkedList.temporaryReferenceSaved"],
      },
      {
        id: "allocate-detached",
        title: "Allocate and initialize detached node",
        description:
          "Stage new node in Allocation Lane with fresh stable NodeId and simulated address.",
        eventTypes: ["linkedList.nodeAllocated", "linkedList.nodeInitialized"],
      },
      {
        id: "rewire-splice",
        title: "Connect newNode.next = successor then predecessor.next = newNode",
        description:
          "Splice pointers safely and maintain circular/reciprocal tail or head boundaries.",
        eventTypes: ["linkedList.referenceWritten", "linkedList.reciprocalReferenceUpdated", "linkedList.headUpdated", "linkedList.tailUpdated"],
      },
      {
        id: "commit-insert",
        title: "Increment size and verify invariants",
        description:
          "Confirm finalSize = originalSize + 1 with existing NodeIds intact.",
        eventTypes: ["linkedList.sizeUpdated", "linkedList.mutationCompleted", "execution.completed"],
      },
    ],
  },
  "linked-list-deletion": {
    "linked-list-delete-all": [
      {
        id: "scan-save-next",
        title: "Compare target & save successor",
        description:
          "Bounded single-pass scan compares node.value and caches node.next before unlinking.",
        eventTypes: ["linkedList.nodeVisited", "linkedList.temporaryReferenceSaved"],
      },
      {
        id: "reconnect-neighbors",
        title: "Reconnect predecessor & update boundaries",
        description:
          "Point surviving predecessor.next around target node and update head/tail when removing endpoints.",
        eventTypes: ["linkedList.referenceWritten", "linkedList.reciprocalReferenceUpdated", "linkedList.headUpdated", "linkedList.tailUpdated"],
      },
      {
        id: "detach-release",
        title: "Detach node and record simulated release",
        description:
          "Move removed node to Detached Lane, decrement size, and record release metadata.",
        eventTypes: ["linkedList.nodeDetached", "linkedList.sizeUpdated", "linkedList.nodeReleased"],
      },
      {
        id: "commit-delete",
        title: "Finalize deletion result",
        description:
          "Verify surviving nodes and report exact removed count & identities.",
        eventTypes: ["linkedList.mutationCompleted", "execution.completed"],
      },
    ],
  },
  "linked-list-reversal": {
    "linked-list-reverse-classic": [
      {
        id: "init-cursors",
        title: "Initialize PREVIOUS = null & CURRENT = head",
        description:
          "Partition the list into an empty reversed prefix and full unprocessed suffix.",
        eventTypes: ["linkedList.mutationInitialized", "linkedList.pointerMoved"],
      },
      {
        id: "save-flip",
        title: "Save NEXT = current.next & flip current.next = PREVIOUS",
        description:
          "Preserve remaining suffix in NEXT before reversing the current node's outgoing link.",
        eventTypes: ["linkedList.nodeVisited", "linkedList.temporaryReferenceSaved", "linkedList.referenceWritten"],
      },
      {
        id: "swap-boundaries",
        title: "Exchange head and tail boundaries",
        description:
          "Set head = oldTail (PREVIOUS) and tail = oldHead cleanly with 0 allocations.",
        eventTypes: ["linkedList.headUpdated", "linkedList.tailUpdated", "linkedList.mutationCompleted", "execution.completed"],
      },
    ],
  },
  "find-middle-node": {
    "linked-list-middle-odd": [
      {
        id: "init-tortoise-hare",
        title: "Initialize SLOW and FAST at head",
        description:
          "Validate acyclic list topology and position both slow and fast cursors at head.",
        eventTypes: ["linkedList.pointerInitialized"],
      },
      {
        id: "advance-1x-2x",
        title: "Advance SLOW +1 and FAST +2 via cached fast.next",
        description:
          "Check fast !== null && fast.next !== null before reading intermediate via.next.",
        eventTypes: ["linkedList.nullChecked", "linkedList.pointerMoved"],
      },
      {
        id: "emit-middle",
        title: "Identify middle node when fast reaches null boundary",
        description:
          "Record middleNodeId under second vs first policy in Θ(n) time and Θ(1) extra space.",
        eventTypes: ["linkedList.middleIdentified", "execution.completed"],
      },
    ],
  },
  "cycle-detection": {
    "linked-list-cycle-lasso": [
      {
        id: "floyd-phase-1",
        title: "Phase 1 — Advance SLOW +1 and FAST +2 until rendezvous",
        description:
          "Compare pointer identities strictly after moving; detect meeting point inside cycle.",
        eventTypes: ["linkedList.pointerInitialized", "linkedList.pointerMoved", "linkedList.pointerIdentityCompared", "linkedList.cycleDetected"],
      },
      {
        id: "floyd-phase-2",
        title: "Phase 2 — Reset SEEKER = head & walk 1× with SLOW",
        description:
          "After μ steps, seeker and slow arrive simultaneously at the cycle entry node.",
        eventTypes: ["linkedList.cycleEntryIdentified"],
      },
      {
        id: "floyd-phase-3",
        title: "Measure cycle length λ around the loop",
        description:
          "Walk once around the cycle back to entry to measure λ and finalize μ + λ summary.",
        eventTypes: ["linkedList.cycleLengthUpdated", "execution.completed"],
      },
    ],
  },
  "cycle-removal": {
    "linked-list-cycle-lasso": [
      {
        id: "detect-entry",
        title: "Phase 1–2 — Locate meeting point and cycle entry",
        description:
          "Run Floyd's algorithm to identify both rendezvous node and cycle entry without extra memory.",
        eventTypes: ["linkedList.pointerInitialized", "linkedList.cycleDetected", "linkedList.cycleEntryIdentified"],
      },
      {
        id: "find-predecessor",
        title: "Phase 3 — Walk cycle to closing predecessor",
        description:
          "Follow pointers around the loop until cursor.next === entryNodeId.",
        eventTypes: ["linkedList.cyclePredecessorIdentified"],
      },
      {
        id: "sever-and-validate",
        title: "Clear predecessor.next = null & restore linear tail",
        description:
          "Write null once with 0 allocations/releases and verify linear topology.",
        eventTypes: ["linkedList.cycleEdgeRemoved", "linkedList.tailUpdated", "linkedList.topologyValidated", "execution.completed"],
      },
    ],
  },
  "merge-sorted-linked-lists": {
    "linked-list-merge-classic": [
      {
        id: "init-multi-merge",
        title: "Initialize POINTER A = headA, POINTER B = headB",
        description:
          "Validate disjoint ownership and nondecreasing ordering without auto-sorting.",
        eventTypes: ["linkedList.multiListInitialized", "linkedList.pointerInitialized"],
      },
      {
        id: "compare-tie-break",
        title: "Compare a.value <= b.value (A-first stability)",
        description:
          "Break ties strictly toward List A and attach selected node to mergedTail with 0 allocations.",
        eventTypes: ["linkedList.nodeCompared", "linkedList.nodeSelected", "linkedList.mergePrefixExtended"],
      },
      {
        id: "attach-remaining-suffix",
        title: "Attach non-empty suffix in Θ(1) without extra writes",
        description:
          "Connect remaining sorted chain in one reference write and finalize MERGED root.",
        eventTypes: ["linkedList.mergeSuffixAttached", "linkedList.mutationCompleted"],
      },
    ],
  },
  "remove-nth-node-from-end": {
    "linked-list-nth-classic": [
      {
        id: "establish-fixed-gap",
        title: "Advance FAST by N steps to set fastIndex - slowIndex = N",
        description:
          "Check fast === null cleanly so head removal (N === L) avoids touching predecessor links.",
        eventTypes: ["linkedList.pointerInitialized", "linkedList.gapUpdated"],
      },
      {
        id: "sync-step-to-tail",
        title: "Step FAST and SLOW synchronously until fast.next === null",
        description:
          "Maintain exact gap N until slow reaches the predecessor node at index L - N - 1.",
        eventTypes: ["linkedList.referenceRead", "linkedList.pointerMoved", "linkedList.gapUpdated"],
      },
      {
        id: "detach-release",
        title: "Rewire slow.next = removed.next & release detached node",
        description:
          "Preserve surviving identities and record simulated node release cleanly.",
        eventTypes: ["linkedList.referenceWritten", "linkedList.nodeDetached", "linkedList.nodeReleased", "linkedList.mutationCompleted"],
      },
    ],
  },
  "intersection-of-linked-lists": {
    "linked-list-intersection-classic": [
      {
        id: "init-dual-pointers",
        title: "Initialize POINTER A = headA, POINTER B = headB",
        description:
          "Validate Y-shaped linear singly topology and stage both read-only cursors.",
        eventTypes: ["linkedList.multiListInitialized", "linkedList.pointerInitialized"],
      },
      {
        id: "equalize-by-switching",
        title: "Compare NodeId identity (a === b) and switch null -> opposite head",
        description:
          "Equalize unequal prefixes (p + s + q = q + s + p) without counting list lengths explicitly.",
        eventTypes: ["linkedList.pointerIdentityCompared", "linkedList.pointerSwitchedHead"],
      },
      {
        id: "emit-shared-identity",
        title: "Identify shared NodeId (or simultaneous null) read-only",
        description:
          "Report exact shared identity C1 with zero reference mutations and zero allocations.",
        eventTypes: ["linkedList.intersectionIdentified", "linkedList.mutationCompleted"],
      },
    ],
  },
}

export const ALL_SUPPORTED_LANGUAGES: readonly SupportedLanguage[] = [
  "pseudocode",
  "typescript",
  "javascript",
  "python",
  "c",
  "cpp",
  "java",
]
