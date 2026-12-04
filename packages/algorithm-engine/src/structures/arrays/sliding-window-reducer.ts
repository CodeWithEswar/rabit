import type {
  ArrayItemState,
  PointerState,
  UniversalVisualizationState,
} from "../../core/contracts"
import type { ExecutionEvent } from "../../core/events"
import type {
  DequeEntryView,
  DequeRemovalNote,
  FrequencyEntryState,
  SlidingWindowMetrics,
  SlidingWindowMode,
  SlidingWindowPhase,
  SlidingWindowVariant,
  SlidingWindowVisualizationState,
  WindowRange,
} from "./sliding-window-state"

export function createEmptySlidingWindowMetrics(): SlidingWindowMetrics {
  return {
    elementReads: 0,
    characterReads: 0,
    additions: 0,
    subtractions: 0,
    divisions: 0,
    windowExpansions: 0,
    windowContractions: 0,
    completeSlides: 0,
    evaluatedWindows: 0,
    bestComparisons: 0,
    bestUpdates: 0,
    pointerAssignments: 0,
    pointerDistance: 0,
    mapReads: 0,
    mapWrites: 0,
    mapDeletions: 0,
    constraintChecks: 0,
    dequePushes: 0,
    dequeFrontPops: 0,
    dequeBackPops: 0,
    dominanceComparisons: 0,
    outputWrites: 0,
    peakLiveFrequencyKeys: 0,
    peakDequeLength: 0,
  }
}

export function isSlidingWindowTextMode(mode: SlidingWindowMode): boolean {
  return (
    mode === "longest-unique-substring" ||
    mode === "at-most-k-distinct" ||
    mode === "exactly-k-distinct" ||
    mode === "permutation-in-string" ||
    mode === "find-anagrams" ||
    mode === "minimum-window-substring" ||
    mode === "character-replacement"
  )
}

export function createInitialSlidingWindowState(
  options: {
    mode?: SlidingWindowMode
    variant?: SlidingWindowVariant
    values?: readonly number[]
    textInput?: string
    patternInput?: string
    windowSize?: number
    targetSum?: number
    distinctLimit?: number
    budgetK?: number
  } = {},
): SlidingWindowVisualizationState {
  const mode = options.mode ?? "maximum-fixed-sum"
  const variant = options.variant ?? "canonical"
  const values = options.values ? [...options.values] : []
  const symbols = options.textInput ? Array.from(options.textInput) : []
  const patternSymbols = options.patternInput
    ? Array.from(options.patternInput)
    : []

  return {
    mode,
    variant,
    phase: "INITIALIZATION",
    isTextMode: isSlidingWindowTextMode(mode),
    values,
    symbols,
    patternSymbols,
    windowSize: options.windowSize ?? 3,
    targetSum: options.targetSum ?? 7,
    distinctLimit: options.distinctLimit ?? 2,
    budgetK: options.budgetK ?? 2,
    activeRange: { start: 0, endExclusive: 0 },
    bestRange: null,
    incomingIndex: null,
    outgoingIndex: null,
    windowValid: true,
    currentSum: null,
    bestSum: null,
    currentAverage: null,
    bestAverage: null,
    zeroCount: mode === "maximum-consecutive-ones" ? 0 : null,
    historicalMaxFrequency: mode === "character-replacement" ? 0 : null,
    actualMaxFrequency: mode === "character-replacement" ? 0 : null,
    requiredKinds: null,
    satisfiedKinds: null,
    frequencies: [],
    lastSeenMap: [],
    dequeEntries: [],
    dequeCapacity:
      mode === "sliding-maximum" ||
      mode === "sliding-minimum" ||
      mode === "first-negative"
        ? Math.max(1, options.windowSize ?? 1)
        : 0,
    recentDequeRemoval: null,
    windowOutputs: [],
    windowSums: [],
    completedWindowCount: 0,
    invariant: null,
    lastOperationDetails: {
      title: `Initialized ${mode}`,
      formula: "Window = [0, 0)",
      detail: `Ready to trace Sliding Window (${mode}).`,
      decision: "init",
    },
    metrics: createEmptySlidingWindowMetrics(),
    result: null,
  }
}

export function cloneSlidingWindowState(
  state: SlidingWindowVisualizationState | null,
): SlidingWindowVisualizationState | null {
  if (!state) return null
  return {
    ...state,
    values: [...state.values],
    symbols: [...state.symbols],
    patternSymbols: [...state.patternSymbols],
    activeRange: { ...state.activeRange },
    bestRange: state.bestRange ? { ...state.bestRange } : null,
    frequencies: state.frequencies.map((f) => ({ ...f })),
    lastSeenMap: state.lastSeenMap.map((entry) => ({ ...entry })),
    dequeEntries: state.dequeEntries.map((entry) => ({ ...entry })),
    recentDequeRemoval: state.recentDequeRemoval
      ? { ...state.recentDequeRemoval }
      : null,
    windowOutputs: [...state.windowOutputs],
    windowSums: [...state.windowSums],
    invariant: state.invariant ? { ...state.invariant } : null,
    lastOperationDetails: state.lastOperationDetails
      ? { ...state.lastOperationDetails }
      : null,
    metrics: { ...state.metrics },
    result: state.result
      ? {
          ...state.result,
          bestRange: state.result.bestRange ? { ...state.result.bestRange } : null,
          outputValues: [...state.result.outputValues],
          windowSums: state.result.windowSums
            ? [...state.result.windowSums]
            : undefined,
          anagramIndices: state.result.anagramIndices
            ? [...state.result.anagramIndices]
            : undefined,
        }
      : null,
  }
}

function buildItemsFromValues(values: readonly number[]): ArrayItemState[] {
  return values.map((value, idx) => ({
    id: `sw-${idx}`,
    value,
    initialIndex: idx,
  }))
}

function syncUniversalWindowPointers(
  next: UniversalVisualizationState,
  sw: SlidingWindowVisualizationState,
): void {
  const pointers: Record<string, PointerState> = {}
  const seqLength = sw.isTextMode ? sw.symbols.length : sw.values.length
  if (sw.activeRange.start < seqLength || seqLength > 0) {
    pointers.left = {
      name: "left",
      index: Math.min(sw.activeRange.start, Math.max(0, seqLength - 1)),
      role: "primary",
    }
  }
  if (sw.activeRange.endExclusive > sw.activeRange.start) {
    pointers.right = {
      name: "right",
      index: sw.activeRange.endExclusive - 1,
      role: "secondary",
    }
  }
  if (sw.incomingIndex !== null) {
    pointers.incoming = {
      name: "incoming",
      index: sw.incomingIndex,
      role: "boundary",
    }
  }
  next.pointers = pointers
  if (sw.activeRange.endExclusive > sw.activeRange.start) {
    next.activeRangeBounds = [
      sw.activeRange.start,
      sw.activeRange.endExclusive - 1,
    ]
  } else {
    next.activeRangeBounds = null
  }
}

function applySwMetricDeltas(
  metrics: SlidingWindowMetrics,
  delta?: Partial<Record<keyof SlidingWindowMetrics, number>>,
): void {
  if (!delta) return
  for (const [key, value] of Object.entries(delta)) {
    if (typeof value === "number" && Number.isFinite(value)) {
      const k = key as keyof SlidingWindowMetrics
      if (k === "peakLiveFrequencyKeys" || k === "peakDequeLength") {
        metrics[k] = Math.max(metrics[k], value)
      } else {
        metrics[k] = Math.max(0, metrics[k] + value)
      }
    }
  }
}

export function syncSlidingWindowUniversalSharedEvent(
  next: UniversalVisualizationState,
  event: ExecutionEvent,
): void {
  if (event.type === "sw.initialized") {
    const p = event.payload
    const initial = createInitialSlidingWindowState({
      mode: p.mode,
      variant: p.variant,
      values: p.values,
      textInput: p.symbols.join(""),
      patternInput: p.patternSymbols.join(""),
      windowSize: p.windowSize,
      targetSum: p.targetSum,
      distinctLimit: p.distinctLimit,
      budgetK: p.budgetK,
    })
    initial.frequencies = p.frequencies
      ? p.frequencies.map((f: FrequencyEntryState) => ({ ...f }))
      : []
    initial.requiredKinds = p.requiredKinds ?? null
    initial.satisfiedKinds = p.satisfiedKinds ?? null
    initial.lastOperationDetails = { ...p.detail }
    initial.invariant = p.invariant ? { ...p.invariant } : null
    next.slidingWindowState = initial
    next.items = buildItemsFromValues(initial.values)
    next.completedIndices = []
    next.swappingIndices = null
    syncUniversalWindowPointers(next, initial)
    return
  }

  const sw = next.slidingWindowState
  if (!sw) return

  if (event.type === "sw.window.updated") {
    const p = event.payload
    sw.phase = p.phase
    sw.activeRange = { ...p.activeRange }
    if (p.bestRange !== undefined) {
      sw.bestRange = p.bestRange ? { ...p.bestRange } : null
    }
    sw.incomingIndex = p.incomingIndex !== undefined ? p.incomingIndex : null
    sw.outgoingIndex = p.outgoingIndex !== undefined ? p.outgoingIndex : null
    if (p.windowValid !== undefined) sw.windowValid = p.windowValid
    if (p.currentSum !== undefined) sw.currentSum = p.currentSum
    if (p.bestSum !== undefined) sw.bestSum = p.bestSum
    if (p.currentAverage !== undefined) sw.currentAverage = p.currentAverage
    if (p.bestAverage !== undefined) sw.bestAverage = p.bestAverage
    if (p.zeroCount !== undefined) sw.zeroCount = p.zeroCount
    if (p.historicalMaxFrequency !== undefined) {
      sw.historicalMaxFrequency = p.historicalMaxFrequency
    }
    if (p.actualMaxFrequency !== undefined) {
      sw.actualMaxFrequency = p.actualMaxFrequency
    }
    if (p.requiredKinds !== undefined) sw.requiredKinds = p.requiredKinds
    if (p.satisfiedKinds !== undefined) sw.satisfiedKinds = p.satisfiedKinds
    if (p.frequencies !== undefined) {
      sw.frequencies = p.frequencies.map((f: FrequencyEntryState) => ({ ...f }))
    }
    if (p.lastSeenMap !== undefined) {
      sw.lastSeenMap = p.lastSeenMap.map((e) => ({ ...e }))
    }
    if (p.dequeEntries !== undefined) {
      sw.dequeEntries = p.dequeEntries.map((d: DequeEntryView) => ({ ...d }))
    }
    if (p.recentDequeRemoval !== undefined) {
      sw.recentDequeRemoval = p.recentDequeRemoval
        ? ({ ...p.recentDequeRemoval } as DequeRemovalNote)
        : null
    }
    if (p.outputAppend !== undefined) {
      sw.windowOutputs.push(p.outputAppend)
      sw.completedWindowCount += 1
    }
    if (p.windowSumAppend !== undefined) {
      sw.windowSums.push(p.windowSumAppend)
      sw.completedWindowCount += 1
    }
    if (p.invariant !== undefined) {
      sw.invariant = p.invariant ? { ...p.invariant } : null
    }
    sw.lastOperationDetails = { ...p.detail }
    applySwMetricDeltas(sw.metrics, p.metricsDelta)
    syncUniversalWindowPointers(next, sw)
    return
  }

  if (event.type === "sw.result") {
    const p = event.payload
    sw.phase = "COMPLETED"
    sw.incomingIndex = null
    sw.outgoingIndex = null
    sw.result = {
      ...p.result,
      bestRange: p.result.bestRange ? { ...p.result.bestRange } : null,
      outputValues: [...p.result.outputValues],
      windowSums: p.result.windowSums ? [...p.result.windowSums] : undefined,
      anagramIndices: p.result.anagramIndices
        ? [...p.result.anagramIndices]
        : undefined,
    }
    if (p.result.bestRange) {
      sw.bestRange = { ...p.result.bestRange }
    }
    sw.lastOperationDetails = { ...p.detail }
    syncUniversalWindowPointers(next, sw)
  }
}

export function getSlidingWindowPhaseLabel(phase: SlidingWindowPhase): string {
  switch (phase) {
    case "INITIALIZATION":
      return "Initialization"
    case "BUILDING_WINDOW":
      return "Building Window"
    case "SLIDING":
      return "Sliding Boundary"
    case "EXPANDING":
      return "Expanding Right"
    case "CONTRACTING":
      return "Contracting Left"
    case "VALIDATING":
      return "Checking Constraint"
    case "EVALUATING":
      return "Evaluating Candidate"
    case "COMPLETED":
      return "Completed"
  }
}

export function formatHalfOpenRange(range: WindowRange | null): string {
  if (!range) return "none"
  return `[${range.start}, ${range.endExclusive})`
}
