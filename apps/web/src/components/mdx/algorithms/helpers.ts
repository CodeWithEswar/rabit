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
    "array-traversal": ["array-insertion", "array-deletion", "linear-search"],
    "array-insertion": ["array-deletion", "array-traversal"],
    "array-deletion": ["array-insertion", "array-traversal", "linear-search"],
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
