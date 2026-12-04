import type {
  ArrayItemState,
  PointerState,
  UniversalVisualizationState,
} from "../../core/contracts"
import type { ExecutionEvent } from "../../core/events"
import type {
  CandidateEliminationEntry,
  TwoPointerInvariantStatus,
  TwoPointerMode,
  TwoPointerOperationDetail,
  TwoPointerPositions,
  TwoPointersMetrics,
  TwoPointersPhase,
  TwoPointersResultSummary,
  TwoPointersVisualizationState,
} from "./two-pointers-state"

export function createEmptyTwoPointerPositions(): TwoPointerPositions {
  return {
    left: null,
    right: null,
    slow: null,
    fast: null,
    read: null,
    write: null,
    anchor: null,
    sourceA: null,
    sourceB: null,
    destination: null,
    tortoise: null,
    hare: null,
  }
}

export function createEmptyTwoPointersMetrics(): TwoPointersMetrics {
  return {
    reads: 0,
    writes: 0,
    comparisons: 0,
    swaps: 0,
    pointerMovements: 0,
    additions: 0,
    subtractions: 0,
    multiplications: 0,
    successorReads: 0,
    duplicateSkips: 0,
    bestUpdates: 0,
    eliminatedElements: 0,
    retainedLength: 0,
    preprocessingOps: 0,
  }
}

export function createInitialTwoPointersState(
  options: {
    mode?: TwoPointerMode
    values?: readonly number[]
    arrayB?: readonly number[]
    textInput?: string
    nextIndices?: readonly number[]
    cycleStartIndex?: number
    target?: number
    removeTargetValue?: number
    mergeDirection?: "forward" | "backward"
    intersectionMode?: "unique" | "multiset"
    reversalStrategy?: "iterative" | "recursive"
    palindromeNormalize?: boolean
    findAllMatches?: boolean
    uniqueTriplets?: boolean
  } = {},
): TwoPointersVisualizationState {
  const mode = options.mode ?? "pair-sum"
  const values = options.values ? [...options.values] : []
  const arrayB = options.arrayB ? [...options.arrayB] : []
  const textInput = options.textInput ?? ""
  const normalizedChars = Array.from(textInput)
  const nextIndices = options.nextIndices ? [...options.nextIndices] : []
  const cycleStartIndex = options.cycleStartIndex ?? 0
  const target = options.target ?? 0
  const removeTargetValue = options.removeTargetValue ?? 0
  const mergeDirection = options.mergeDirection ?? "forward"
  const intersectionMode = options.intersectionMode ?? "unique"
  const reversalStrategy = options.reversalStrategy ?? "iterative"
  const palindromeNormalize = options.palindromeNormalize ?? true
  const findAllMatches = options.findAllMatches ?? false
  const uniqueTriplets = options.uniqueTriplets ?? true

  const pointers = createEmptyTwoPointerPositions()
  const n =
    mode === "palindrome"
      ? normalizedChars.length
      : mode === "cycle-detection"
        ? nextIndices.length
        : values.length

  if (n > 0) {
    if (
      mode === "pair-sum" ||
      mode === "opposite-direction" ||
      mode === "array-reversal" ||
      mode === "palindrome" ||
      mode === "container-water" ||
      mode === "trapping-rain-water" ||
      mode === "sorted-squares"
    ) {
      pointers.left = 0
      pointers.right = n - 1
    } else if (mode === "triplet-sum") {
      pointers.anchor = 0
      if (n >= 3) {
        pointers.left = 1
        pointers.right = n - 1
      }
    } else if (mode === "same-direction") {
      pointers.slow = 0
      pointers.fast = 0
    } else if (
      mode === "remove-duplicates" ||
      mode === "remove-element" ||
      mode === "move-zeroes"
    ) {
      pointers.write = 0
      pointers.read = 0
    } else if (mode === "cycle-detection") {
      const start = Math.max(0, Math.min(n - 1, cycleStartIndex))
      pointers.tortoise = start
      pointers.hare = start
    }
  }

  if (mode === "merge-sorted") {
    if (mergeDirection === "forward") {
      pointers.sourceA = values.length > 0 ? 0 : null
      pointers.sourceB = arrayB.length > 0 ? 0 : null
      pointers.destination = values.length + arrayB.length > 0 ? 0 : null
    } else {
      pointers.sourceA = values.length > 0 ? values.length - 1 : null
      pointers.sourceB = arrayB.length > 0 ? arrayB.length - 1 : null
      pointers.destination =
        values.length + arrayB.length > 0 ? values.length + arrayB.length - 1 : null
    }
  } else if (mode === "sorted-intersection") {
    pointers.sourceA = values.length > 0 ? 0 : null
    pointers.sourceB = arrayB.length > 0 ? 0 : null
  }

  const outputLength =
    mode === "merge-sorted" || mode === "sorted-squares"
      ? mode === "merge-sorted"
        ? values.length + arrayB.length
        : values.length
      : 0

  const displayValues =
    mode === "merge-sorted" && mergeDirection === "backward"
      ? [...values, ...Array.from({ length: arrayB.length }, () => 0)]
      : values

  return {
    mode,
    phase: "INITIALIZATION",
    originalValues: [...values],
    values: displayValues,
    arrayB,
    outputValues: Array.from({ length: outputLength }, () => null),
    textInput,
    normalizedChars,
    originalIndices: values.map((_, idx) => idx),
    sortedByPreprocessing: false,
    nextIndices,
    cycleStartIndex,
    target,
    removeTargetValue,
    mergeDirection,
    intersectionMode,
    reversalStrategy,
    palindromeNormalize,
    findAllMatches,
    uniqueTriplets,
    retainedLength: null,
    pointers,
    activePair:
      pointers.left !== null && pointers.right !== null
        ? [pointers.left, pointers.right]
        : null,
    eliminatedIndices: [],
    matchedIndices: [],
    finalizedIndices: [],
    duplicateSkippedIndices: [],
    foundPairs: [],
    foundTriplets: [],
    candidateGrid: [],
    currentSum: null,
    bestArea: 0,
    bestContainer: null,
    currentArea: null,
    leftMax: 0,
    rightMax: 0,
    leftMaxArr:
      mode === "trapping-rain-water"
        ? Array.from({ length: values.length }, () => null)
        : [],
    rightMaxArr:
      mode === "trapping-rain-water"
        ? Array.from({ length: values.length }, () => null)
        : [],
    waterPerPosition:
      mode === "trapping-rain-water"
        ? Array.from({ length: values.length }, () => null)
        : [],
    totalWater: 0,
    hasCycle: null,
    cycleMeetingIndex: null,
    cycleEntryIndex: null,
    cycleLength: null,
    visitedCycleIndices:
      mode === "cycle-detection" && nextIndices.length > 0
        ? [Math.max(0, Math.min(nextIndices.length - 1, cycleStartIndex))]
        : [],
    isPalindrome: null,
    mismatchPair: null,
    invariant: null,
    lastOperationDetails: {
      title: `Initialized ${mode}`,
      formula: `n = ${n}`,
      detail: `Ready to execute Two Pointers (${mode}).`,
      decision: "initialized",
    },
    metrics: createEmptyTwoPointersMetrics(),
    result: null,
  }
}

export function cloneTwoPointersState(
  state: TwoPointersVisualizationState | null,
): TwoPointersVisualizationState | null {
  if (!state) return null
  return {
    ...state,
    originalValues: [...state.originalValues],
    values: [...state.values],
    arrayB: [...state.arrayB],
    outputValues: [...state.outputValues],
    normalizedChars: [...state.normalizedChars],
    originalIndices: [...state.originalIndices],
    nextIndices: [...state.nextIndices],
    pointers: { ...state.pointers },
    activePair: state.activePair ? [state.activePair[0], state.activePair[1]] : null,
    eliminatedIndices: [...state.eliminatedIndices],
    matchedIndices: [...state.matchedIndices],
    finalizedIndices: [...state.finalizedIndices],
    duplicateSkippedIndices: [...state.duplicateSkippedIndices],
    foundPairs: state.foundPairs.map((pair) => [pair[0], pair[1]] as [number, number]),
    foundTriplets: state.foundTriplets.map(
      (triplet) => [triplet[0], triplet[1], triplet[2]] as [number, number, number],
    ),
    candidateGrid: state.candidateGrid.map((entry) => ({ ...entry })),
    bestContainer: state.bestContainer
      ? [state.bestContainer[0], state.bestContainer[1]]
      : null,
    leftMaxArr: [...state.leftMaxArr],
    rightMaxArr: [...state.rightMaxArr],
    waterPerPosition: [...state.waterPerPosition],
    visitedCycleIndices: [...state.visitedCycleIndices],
    mismatchPair: state.mismatchPair
      ? [state.mismatchPair[0], state.mismatchPair[1]]
      : null,
    invariant: state.invariant ? { ...state.invariant } : null,
    lastOperationDetails: state.lastOperationDetails
      ? { ...state.lastOperationDetails }
      : null,
    metrics: { ...state.metrics },
    result: state.result
      ? {
          ...state.result,
          outputValues: [...state.result.outputValues],
          foundPairs: state.result.foundPairs.map(
            (p) => [p[0], p[1]] as [number, number],
          ),
          originalMappedPairs: state.result.originalMappedPairs.map(
            (p) => [p[0], p[1]] as [number, number],
          ),
          foundTriplets: state.result.foundTriplets.map(
            (t) => [t[0], t[1], t[2]] as [number, number, number],
          ),
          cycleResult: state.result.cycleResult
            ? {
                ...state.result.cycleResult,
                visitedTrail: [...state.result.cycleResult.visitedTrail],
              }
            : null,
          waterResult: state.result.waterResult
            ? {
                ...state.result.waterResult,
                bestContainer: state.result.waterResult.bestContainer
                  ? [
                      state.result.waterResult.bestContainer[0],
                      state.result.waterResult.bestContainer[1],
                    ]
                  : null,
                waterPerPosition: [...state.result.waterResult.waterPerPosition],
              }
            : null,
        }
      : null,
  }
}

function buildItemsFromValues(
  values: readonly number[],
  prefix = "tp",
  originalIndices?: readonly number[],
): ArrayItemState[] {
  return values.map((value, idx) => ({
    id: `${prefix}-${originalIndices?.[idx] ?? idx}`,
    value,
    initialIndex: originalIndices?.[idx] ?? idx,
  }))
}

function syncUniversalPointers(
  next: UniversalVisualizationState,
  tp: TwoPointersVisualizationState,
): void {
  const mapped: Record<string, PointerState> = {}
  for (const [role, idx] of Object.entries(tp.pointers)) {
    if (idx !== null) {
      mapped[role] = {
        name: role,
        index: idx,
        role:
          role === "left" || role === "slow" || role === "write" || role === "tortoise"
            ? "primary"
            : role === "right" || role === "fast" || role === "read" || role === "hare"
              ? "secondary"
              : role === "anchor"
                ? "pivot"
                : "boundary",
      }
    }
  }
  next.pointers = mapped
  if (tp.pointers.left !== null && tp.pointers.right !== null) {
    next.activeRangeBounds = [
      Math.min(tp.pointers.left, tp.pointers.right),
      Math.max(tp.pointers.left, tp.pointers.right),
    ]
  } else if (tp.pointers.slow !== null && tp.pointers.fast !== null) {
    next.activeRangeBounds = [
      Math.min(tp.pointers.slow, tp.pointers.fast),
      Math.max(tp.pointers.slow, tp.pointers.fast),
    ]
  } else {
    next.activeRangeBounds = null
  }
}

function applyMetricDeltaFields(
  metrics: TwoPointersMetrics,
  delta?: Partial<Record<keyof TwoPointersMetrics, number>>,
): void {
  if (!delta) return
  for (const [key, amount] of Object.entries(delta)) {
    if (typeof amount === "number" && Number.isFinite(amount)) {
      const k = key as keyof TwoPointersMetrics
      if (k === "retainedLength") {
        metrics[k] = amount
      } else {
        metrics[k] = Math.max(0, metrics[k] + amount)
      }
    }
  }
}

export function syncTwoPointersUniversalSharedEvent(
  next: UniversalVisualizationState,
  event: ExecutionEvent,
): void {
  // Handle explicit Two Pointers initialization and updates
  if (event.type === "tp.initialized") {
    const p = event.payload
    const initial = createInitialTwoPointersState({
      mode: p.mode,
      values: p.values,
      arrayB: p.arrayB,
      textInput: p.textInput,
      nextIndices: p.nextIndices,
      cycleStartIndex: p.cycleStartIndex,
      target: p.target,
      removeTargetValue: p.removeTargetValue,
      mergeDirection: p.mergeDirection,
      intersectionMode: p.intersectionMode,
      reversalStrategy: p.reversalStrategy,
      palindromeNormalize: p.palindromeNormalize,
      findAllMatches: p.findAllMatches,
      uniqueTriplets: p.uniqueTriplets,
    })
    initial.phase = p.phase ?? "INITIALIZATION"
    initial.pointers = { ...initial.pointers, ...p.pointers }
    initial.normalizedChars = p.normalizedChars
      ? [...p.normalizedChars]
      : initial.normalizedChars
    initial.invariant = p.invariant ? { ...p.invariant } : null
    initial.lastOperationDetails = p.detail ? { ...p.detail } : initial.lastOperationDetails
    next.twoPointersState = initial
    next.items = buildItemsFromValues(
      initial.values,
      "tp",
      initial.originalIndices,
    )
    next.completedIndices = []
    next.swappingIndices = null
    syncUniversalPointers(next, initial)
    return
  }

  const tp = next.twoPointersState
  if (!tp) return

  // Reused reverseRangeKernel bridge for array-reversal mode
  if (tp.mode === "array-reversal") {
    if (event.type === "pointer.move") {
      if (event.payload.name === "left") {
        tp.pointers.left = event.payload.index
        tp.metrics.pointerMovements += 1
      } else if (event.payload.name === "right") {
        tp.pointers.right = event.payload.index
        tp.metrics.pointerMovements += 1
      }
      tp.phase = "TRAVERSAL"
      tp.activePair =
        tp.pointers.left !== null && tp.pointers.right !== null
          ? [tp.pointers.left, tp.pointers.right]
          : null
      syncUniversalPointers(next, tp)
      return
    }
    if (event.type === "element.swap.completed") {
      const indices = [
        event.payload.leftIndex,
        event.payload.rightIndex,
      ] as const
      tp.values = next.items.map((item) => item.value)
      tp.metrics.swaps += 1
      tp.metrics.reads += 2
      tp.metrics.writes += 2
      if (!tp.finalizedIndices.includes(indices[0])) {
        tp.finalizedIndices.push(indices[0])
      }
      if (!tp.finalizedIndices.includes(indices[1])) {
        tp.finalizedIndices.push(indices[1])
      }
      tp.lastOperationDetails = {
        title: `Swapped [${indices[0]}] <-> [${indices[1]}]`,
        formula: `swap(A[${indices[0]}], A[${indices[1]}])`,
        detail: `Moved symmetric elements into reversed slots ${indices[0]} and ${indices[1]}.`,
        decision: "swap",
      }
      return
    }
    if (event.type === "condition.evaluated" && !event.payload.holds) {
      if (
        tp.pointers.left !== null &&
        tp.pointers.right !== null &&
        tp.pointers.left === tp.pointers.right &&
        !tp.finalizedIndices.includes(tp.pointers.left)
      ) {
        tp.finalizedIndices.push(tp.pointers.left)
      }
      return
    }
  }

  if (event.type === "tp.preprocessed") {
    const p = event.payload
    tp.phase = "PREPROCESSING"
    if (p.values) {
      tp.values = [...p.values]
      next.items = buildItemsFromValues(tp.values, "tp", p.originalIndices)
    }
    if (p.originalIndices) {
      tp.originalIndices = [...p.originalIndices]
    }
    if (p.normalizedChars) {
      tp.normalizedChars = [...p.normalizedChars]
    }
    if (p.sortedByPreprocessing !== undefined) {
      tp.sortedByPreprocessing = p.sortedByPreprocessing
    }
    if (p.pointers) {
      tp.pointers = { ...tp.pointers, ...p.pointers }
    }
    tp.metrics.preprocessingOps += p.preprocessingOps ?? 0
    tp.invariant = p.invariant ? { ...p.invariant } : tp.invariant
    tp.lastOperationDetails = { ...p.detail }
    syncUniversalPointers(next, tp)
    return
  }

  if (event.type === "tp.pointers.moved") {
    const p = event.payload
    if (p.phase) tp.phase = p.phase
    tp.pointers = { ...tp.pointers, ...p.pointers }
    tp.activePair = p.activePair ? [...p.activePair] as [number, number] : tp.activePair
    if (p.eliminatedIndices) {
      const merged = new Set([...tp.eliminatedIndices, ...p.eliminatedIndices])
      tp.eliminatedIndices = Array.from(merged).sort((a, b) => a - b)
    }
    if (p.duplicateSkippedIndices) {
      const merged = new Set([
        ...tp.duplicateSkippedIndices,
        ...p.duplicateSkippedIndices,
      ])
      tp.duplicateSkippedIndices = Array.from(merged).sort((a, b) => a - b)
    }
    if (p.finalizedIndices) {
      const merged = new Set([...tp.finalizedIndices, ...p.finalizedIndices])
      tp.finalizedIndices = Array.from(merged).sort((a, b) => a - b)
    }
    if (p.invariant !== undefined) tp.invariant = p.invariant ? { ...p.invariant } : null
    tp.lastOperationDetails = { ...p.detail }
    applyMetricDeltaFields(tp.metrics, p.metricsDelta)
    syncUniversalPointers(next, tp)
    return
  }

  if (event.type === "tp.pair.compared") {
    const p = event.payload
    tp.phase = p.phase ?? "TRAVERSAL"
    tp.currentSum = p.currentSum ?? tp.currentSum
    tp.currentArea = p.currentArea ?? tp.currentArea
    tp.leftMax = p.leftMax ?? tp.leftMax
    tp.rightMax = p.rightMax ?? tp.rightMax
    if (p.leftMaxIndex !== undefined && p.leftMaxValue !== undefined) {
      tp.leftMaxArr[p.leftMaxIndex] = p.leftMaxValue
    }
    if (p.rightMaxIndex !== undefined && p.rightMaxValue !== undefined) {
      tp.rightMaxArr[p.rightMaxIndex] = p.rightMaxValue
    }
    if (p.bestArea !== undefined) tp.bestArea = p.bestArea
    if (p.bestContainer !== undefined) {
      tp.bestContainer = p.bestContainer ? [...p.bestContainer] as [number, number] : null
    }
    if (p.candidateEntry) {
      tp.candidateGrid.push({ ...p.candidateEntry })
    }
    if (p.eliminatedIndices) {
      const merged = new Set([...tp.eliminatedIndices, ...p.eliminatedIndices])
      tp.eliminatedIndices = Array.from(merged).sort((a, b) => a - b)
    }
    if (p.activePair !== undefined) {
      tp.activePair = p.activePair ? [...p.activePair] as [number, number] : null
    }
    if (p.invariant !== undefined) tp.invariant = p.invariant ? { ...p.invariant } : null
    tp.lastOperationDetails = { ...p.detail }
    applyMetricDeltaFields(tp.metrics, p.metricsDelta)
    syncUniversalPointers(next, tp)
    return
  }

  if (event.type === "tp.match.recorded") {
    const p = event.payload
    if (p.pair) {
      tp.foundPairs.push([...p.pair] as [number, number])
      const merged = new Set([...tp.matchedIndices, p.pair[0], p.pair[1]])
      tp.matchedIndices = Array.from(merged).sort((a, b) => a - b)
    }
    if (p.triplet) {
      tp.foundTriplets.push([...p.triplet] as [number, number, number])
      const merged = new Set([
        ...tp.matchedIndices,
        p.triplet[0],
        p.triplet[1],
        p.triplet[2],
      ])
      tp.matchedIndices = Array.from(merged).sort((a, b) => a - b)
    }
    if (p.outputAppend !== undefined) {
      tp.outputValues.push(p.outputAppend)
    }
    if (p.waterIndex !== undefined && p.waterAmount !== undefined) {
      tp.waterPerPosition[p.waterIndex] = p.waterAmount
      tp.totalWater = p.totalWater ?? tp.totalWater + p.waterAmount
    }
    if (p.isPalindrome !== undefined) {
      tp.isPalindrome = p.isPalindrome
    }
    if (p.mismatchPair !== undefined) {
      tp.mismatchPair = p.mismatchPair ? [...p.mismatchPair] as [number, number] : null
    }
    if (p.matchedIndices) {
      const merged = new Set([...tp.matchedIndices, ...p.matchedIndices])
      tp.matchedIndices = Array.from(merged).sort((a, b) => a - b)
    }
    if (p.invariant !== undefined) tp.invariant = p.invariant ? { ...p.invariant } : null
    tp.lastOperationDetails = { ...p.detail }
    applyMetricDeltaFields(tp.metrics, p.metricsDelta)
    return
  }

  if (event.type === "tp.array.written") {
    const p = event.payload
    if (p.phase) tp.phase = p.phase
    if (p.values) {
      tp.values = [...p.values]
      next.items = buildItemsFromValues(tp.values, "tp", tp.originalIndices)
    }
    if (p.outputValues) {
      tp.outputValues = [...p.outputValues]
    }
    if (p.outputIndex !== undefined && p.outputValue !== undefined) {
      tp.outputValues[p.outputIndex] = p.outputValue
    }
    if (p.retainedLength !== undefined) {
      tp.retainedLength = p.retainedLength
      tp.metrics.retainedLength = p.retainedLength ?? 0
    }
    if (p.matchedIndices) {
      const merged = new Set([...tp.matchedIndices, ...p.matchedIndices])
      tp.matchedIndices = Array.from(merged).sort((a, b) => a - b)
    }
    if (p.finalizedIndices) {
      const merged = new Set([...tp.finalizedIndices, ...p.finalizedIndices])
      tp.finalizedIndices = Array.from(merged).sort((a, b) => a - b)
    }
    if (p.invariant !== undefined) tp.invariant = p.invariant ? { ...p.invariant } : null
    tp.lastOperationDetails = { ...p.detail }
    applyMetricDeltaFields(tp.metrics, p.metricsDelta)
    syncUniversalPointers(next, tp)
    return
  }

  if (event.type === "tp.cycle.stepped") {
    const p = event.payload
    tp.phase = p.phase
    tp.pointers.tortoise = p.tortoise
    tp.pointers.hare = p.hare
    if (p.visitedIndices) {
      for (const idx of p.visitedIndices) {
        if (!tp.visitedCycleIndices.includes(idx)) {
          tp.visitedCycleIndices.push(idx)
        }
      }
    }
    if (p.hasCycle !== undefined) tp.hasCycle = p.hasCycle
    if (p.meetingIndex !== undefined) tp.cycleMeetingIndex = p.meetingIndex
    if (p.entryIndex !== undefined) tp.cycleEntryIndex = p.entryIndex
    if (p.cycleLength !== undefined) tp.cycleLength = p.cycleLength
    if (p.invariant !== undefined) tp.invariant = p.invariant ? { ...p.invariant } : null
    tp.lastOperationDetails = { ...p.detail }
    applyMetricDeltaFields(tp.metrics, p.metricsDelta)
    syncUniversalPointers(next, tp)
    return
  }

  if (event.type === "tp.result") {
    const p = event.payload
    tp.phase = "COMPLETED"
    tp.result = {
      ...p.result,
      outputValues: [...p.result.outputValues],
      foundPairs: p.result.foundPairs.map((pair) => [pair[0], pair[1]]),
      originalMappedPairs: p.result.originalMappedPairs.map(
        (pair) => [pair[0], pair[1]],
      ),
      foundTriplets: p.result.foundTriplets.map((t) => [t[0], t[1], t[2]]),
      cycleResult: p.result.cycleResult
        ? {
            ...p.result.cycleResult,
            visitedTrail: [...p.result.cycleResult.visitedTrail],
          }
        : null,
      waterResult: p.result.waterResult
        ? {
            ...p.result.waterResult,
            bestContainer: p.result.waterResult.bestContainer
              ? [
                  p.result.waterResult.bestContainer[0],
                  p.result.waterResult.bestContainer[1],
                ]
              : null,
            waterPerPosition: [...p.result.waterResult.waterPerPosition],
          }
        : null,
    }
    if (p.finalValues) {
      tp.values = [...p.finalValues]
      next.items = buildItemsFromValues(tp.values, "tp", tp.originalIndices)
    }
    if (p.finalOutputValues) {
      tp.outputValues = [...p.finalOutputValues]
    }
    if (p.retainedLength !== undefined) {
      tp.retainedLength = p.retainedLength
      tp.metrics.retainedLength = p.retainedLength ?? 0
    }
    if (p.invariant !== undefined) tp.invariant = p.invariant ? { ...p.invariant } : null
    tp.lastOperationDetails = { ...p.detail }
    next.completedIndices = tp.finalizedIndices.length > 0 ? [...tp.finalizedIndices] : []
    syncUniversalPointers(next, tp)
  }
}

export function getTwoPointersPhaseLabel(phase: TwoPointersPhase): string {
  switch (phase) {
    case "INITIALIZATION":
      return "Initialization"
    case "PREPROCESSING":
      return "Preprocessing"
    case "TRAVERSAL":
      return "Pointer Traversal"
    case "CYCLE_SEARCH":
      return "Cycle Search (Phase 1)"
    case "CYCLE_ENTRY":
      return "Entry Search (Phase 2)"
    case "CYCLE_LENGTH":
      return "Cycle Length"
    case "COMPACTION":
      return "In-Place Compaction"
    case "CLEARING_TAIL":
      return "Zero Tail Fill"
    case "MERGING":
      return "Sorted Merge"
    case "COMPLETED":
      return "Completed"
  }
}
