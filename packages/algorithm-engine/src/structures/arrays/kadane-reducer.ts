import type {
  ArrayItemState,
  PointerState,
  UniversalVisualizationState,
} from "../../core/contracts"
import type { ExecutionEvent } from "../../core/events"
import type {
  KadaneMetrics,
  KadaneMode,
  KadaneVariant,
  KadaneVisualizationState,
  KadaneWindowRange,
  SubarrayPolicy,
} from "./kadane-state"

export function createEmptyKadaneMetrics(): KadaneMetrics {
  return {
    elementReads: 0,
    additions: 0,
    subtractions: 0,
    transitionComparisons: 0,
    globalBestComparisons: 0,
    restartDecisions: 0,
    extensionDecisions: 0,
    bestUpdates: 0,
    dpWrites: 0,
    startTableWrites: 0,
    prefixUpdates: 0,
    minimumPrefixUpdates: 0,
    circularEligibilityChecks: 0,
    finalCandidateComparisons: 0,
    policyComparisons: 0,
    candidatesEvaluated: 0,
    recursiveCalls: 0,
    peakRecursionDepth: 0,
  }
}

export function formatKadaneRange(range: KadaneWindowRange | null): string {
  if (!range) return "null"
  return `[${range.start}, ${range.endExclusive})`
}

export function getKadanePhaseLabel(phase: KadaneVisualizationState["phase"]): string {
  switch (phase) {
    case "INITIALIZATION":
      return "Initialized"
    case "TRANSITION":
      return "Transitioning"
    case "DP_WRITE":
      return "DP Table Step"
    case "CIRCULAR_CANDIDATES":
      return "Circular Candidate Check"
    case "DIVIDE_CONQUER":
      return "Divide & Conquer"
    case "PREFIX_MINIMUM":
      return "Prefix Minimum"
    case "BRUTE_FORCE":
      return "Enumeration"
    case "COMPLETED":
      return "Completed"
  }
}

export function createInitialKadaneState(params: {
  mode: KadaneMode
  variant: KadaneVariant
  subarrayPolicy: SubarrayPolicy
  values: readonly number[]
}): KadaneVisualizationState {
  const values = [...params.values]
  return {
    mode: params.mode,
    variant: params.variant,
    subarrayPolicy: params.subarrayPolicy,
    phase: "INITIALIZATION",
    values,
    activeIndex: null,
    dependencyIndex: null,
    currentSum: null,
    currentRange: null,
    bestSum: null,
    bestRange: null,
    restartCandidate: null,
    extendCandidate: null,
    decision: null,
    historyPoints: [],
    dpTable:
      params.variant === "dp-table" ? Array.from({ length: values.length }, () => null) : [],
    startsTable:
      params.variant === "dp-table" ? Array.from({ length: values.length }, () => null) : [],
    circularState:
      params.mode === "maximum-circular-subarray"
        ? {
            totalSum: null,
            linearMaxSum: null,
            linearMaxCurrentSum: null,
            linearMaxCurrentRange: null,
            linearMaxRange: null,
            linearMinSum: null,
            linearMinCurrentSum: null,
            linearMinCurrentRange: null,
            linearMinRange: null,
            complementSum: null,
            complementRejected: false,
            complementSegments: [],
            excludedRange: null,
            wraps: false,
          }
        : null,
    prefixMinState:
      params.variant === "prefix-minimum"
        ? {
            prefixSum: 0,
            minimumPrefix: 0,
            minimumIndex: 0,
            boundaryJ: null,
            candidateSum: null,
          }
        : null,
    recursionState:
      params.variant === "divide-and-conquer"
        ? {
            activeRange: null,
            mid: null,
            leftResult: null,
            rightResult: null,
            crossingResult: null,
            selectedResult: null,
            callStack: [],
          }
        : null,
    invariant: null,
    lastOperationDetails: null,
    metrics: createEmptyKadaneMetrics(),
    linearResult: null,
    circularResult: null,
    summary: null,
  }
}

export function cloneKadaneState(
  state: KadaneVisualizationState | null,
): KadaneVisualizationState | null {
  if (!state) return null
  return {
    ...state,
    values: [...state.values],
    currentRange: state.currentRange ? { ...state.currentRange } : null,
    bestRange: state.bestRange ? { ...state.bestRange } : null,
    historyPoints: state.historyPoints.map((p) => ({ ...p })),
    dpTable: [...state.dpTable],
    startsTable: [...state.startsTable],
    circularState: state.circularState
      ? {
          ...state.circularState,
          linearMaxCurrentRange: state.circularState.linearMaxCurrentRange
            ? { ...state.circularState.linearMaxCurrentRange }
            : null,
          linearMaxRange: state.circularState.linearMaxRange
            ? { ...state.circularState.linearMaxRange }
            : null,
          linearMinCurrentRange: state.circularState.linearMinCurrentRange
            ? { ...state.circularState.linearMinCurrentRange }
            : null,
          linearMinRange: state.circularState.linearMinRange
            ? { ...state.circularState.linearMinRange }
            : null,
          complementSegments: state.circularState.complementSegments.map((s) => ({ ...s })),
          excludedRange: state.circularState.excludedRange
            ? { ...state.circularState.excludedRange }
            : null,
        }
      : null,
    prefixMinState: state.prefixMinState ? { ...state.prefixMinState } : null,
    recursionState: state.recursionState
      ? {
          activeRange: state.recursionState.activeRange
            ? { ...state.recursionState.activeRange }
            : null,
          mid: state.recursionState.mid,
          leftResult: state.recursionState.leftResult
            ? { ...state.recursionState.leftResult }
            : null,
          rightResult: state.recursionState.rightResult
            ? { ...state.recursionState.rightResult }
            : null,
          crossingResult: state.recursionState.crossingResult
            ? { ...state.recursionState.crossingResult }
            : null,
          selectedResult: state.recursionState.selectedResult
            ? { ...state.recursionState.selectedResult }
            : null,
          callStack: state.recursionState.callStack.map((f) => ({ ...f })),
        }
      : null,
    invariant: state.invariant ? { ...state.invariant } : null,
    lastOperationDetails: state.lastOperationDetails
      ? { ...state.lastOperationDetails }
      : null,
    metrics: { ...state.metrics },
    linearResult: state.linearResult ? { ...state.linearResult } : null,
    circularResult: state.circularResult
      ? {
          ...state.circularResult,
          segments: state.circularResult.segments.map((s) => ({ ...s })),
          excludedRange: state.circularResult.excludedRange
            ? { ...state.circularResult.excludedRange }
            : null,
        }
      : null,
  }
}

function buildUniversalItems(values: readonly number[]): ArrayItemState[] {
  return values.map((val, idx) => ({
    id: `kd-cell-${idx}`,
    value: val,
    initialIndex: idx,
  }))
}

function applyRangeFlags(
  kad: KadaneVisualizationState,
  state: UniversalVisualizationState,
): void {
  const best = kad.bestRange
  const segs =
    kad.mode === "maximum-circular-subarray" &&
    kad.circularState &&
    kad.circularState.complementSegments.length > 0 &&
    !kad.circularState.complementRejected &&
    kad.circularState.complementSum !== null &&
    kad.circularState.linearMaxSum !== null &&
    kad.circularState.complementSum > kad.circularState.linearMaxSum
      ? kad.circularState.complementSegments
      : best
        ? [best]
        : []

  const inAnyBest = (idx: number): boolean =>
    segs.some((seg) => idx >= seg.start && idx < seg.endExclusive)
  const inCurrent = (idx: number): boolean =>
    kad.currentRange !== null &&
    idx >= kad.currentRange.start &&
    idx < kad.currentRange.endExclusive

  const activeIndices: number[] = []
  const completedIndices: number[] = []

  for (let i = 0; i < kad.values.length; i++) {
    if (kad.activeIndex === i || inCurrent(i)) activeIndices.push(i)
    if (inAnyBest(i)) completedIndices.push(i)
  }

  state.activeIndices = activeIndices
  state.completedIndices = completedIndices

  const pointers: Record<string, PointerState> = {}
  if (kad.activeIndex !== null && kad.activeIndex < kad.values.length) {
    pointers.i = {
      name: "i",
      index: kad.activeIndex,
      role: "primary",
    }
  }
  if (kad.currentRange && kad.currentRange.endExclusive > kad.currentRange.start) {
    pointers.start = {
      name: "curStart",
      index: kad.currentRange.start,
      role: "boundary",
    }
  }
  state.pointers = pointers
  state.activeRangeBounds =
    kad.bestRange && kad.bestRange.endExclusive > kad.bestRange.start
      ? [kad.bestRange.start, kad.bestRange.endExclusive - 1]
      : null
}

function applyMetricDelta(
  metrics: KadaneMetrics,
  delta: Partial<Record<keyof KadaneMetrics, number>> | undefined,
): void {
  if (!delta) return
  for (const key of Object.keys(delta) as Array<keyof KadaneMetrics>) {
    const val = delta[key]
    if (typeof val !== "number") continue
    if (key === "peakRecursionDepth") {
      metrics[key] = Math.max(metrics[key], val)
    } else {
      metrics[key] += val
    }
  }
}

export function syncKadaneUniversalSharedEvent(
  next: UniversalVisualizationState,
  event: ExecutionEvent,
): void {
  if (event.type === "kadane.initialized") {
    const payload = event.payload
    const kad = createInitialKadaneState({
      mode: payload.mode,
      variant: payload.variant,
      subarrayPolicy: payload.subarrayPolicy,
      values: payload.values,
    })
    kad.lastOperationDetails = { ...payload.detail }
    next.kadaneState = kad
    next.items = buildUniversalItems(payload.values)
    next.slots = next.items.map((item) => ({ ...item }))
    next.currentAuxiliarySlots =
      payload.variant === "dp-table" ? payload.values.length * 2 : 0
    next.peakAuxiliarySlots = Math.max(
      next.peakAuxiliarySlots,
      next.currentAuxiliarySlots,
    )
    applyRangeFlags(kad, next)
    return
  }

  const kad = next.kadaneState
  if (!kad) return

  if (event.type === "kadane.step") {
    const p = event.payload
    kad.phase = p.phase
    if (p.activeIndex !== undefined) kad.activeIndex = p.activeIndex
    if (p.dependencyIndex !== undefined) kad.dependencyIndex = p.dependencyIndex
    if (p.currentSum !== undefined) kad.currentSum = p.currentSum
    if (p.currentRange !== undefined) {
      kad.currentRange = p.currentRange ? { ...p.currentRange } : null
    }
    if (p.bestSum !== undefined) kad.bestSum = p.bestSum
    if (p.bestRange !== undefined) {
      kad.bestRange = p.bestRange ? { ...p.bestRange } : null
    }
    if (p.restartCandidate !== undefined) kad.restartCandidate = p.restartCandidate
    if (p.extendCandidate !== undefined) kad.extendCandidate = p.extendCandidate
    if (p.decision !== undefined) kad.decision = p.decision
    if (p.historyPoint) {
      kad.historyPoints.push({ ...p.historyPoint })
    }
    if (p.dpWrite) {
      if (p.dpWrite.index >= 0 && p.dpWrite.index < kad.dpTable.length) {
        kad.dpTable[p.dpWrite.index] = p.dpWrite.dpValue
        kad.startsTable[p.dpWrite.index] = p.dpWrite.startIndex
      }
    }
    if (p.circularState) {
      kad.circularState = {
        ...p.circularState,
        linearMaxCurrentRange: p.circularState.linearMaxCurrentRange
          ? { ...p.circularState.linearMaxCurrentRange }
          : null,
        linearMaxRange: p.circularState.linearMaxRange
          ? { ...p.circularState.linearMaxRange }
          : null,
        linearMinCurrentRange: p.circularState.linearMinCurrentRange
          ? { ...p.circularState.linearMinCurrentRange }
          : null,
        linearMinRange: p.circularState.linearMinRange
          ? { ...p.circularState.linearMinRange }
          : null,
        complementSegments: p.circularState.complementSegments.map((s) => ({ ...s })),
        excludedRange: p.circularState.excludedRange
          ? { ...p.circularState.excludedRange }
          : null,
      }
    }
    if (p.prefixMinState) {
      kad.prefixMinState = { ...p.prefixMinState }
    }
    if (p.recursionState) {
      kad.recursionState = {
        activeRange: p.recursionState.activeRange
          ? { ...p.recursionState.activeRange }
          : null,
        mid: p.recursionState.mid,
        leftResult: p.recursionState.leftResult
          ? { ...p.recursionState.leftResult }
          : null,
        rightResult: p.recursionState.rightResult
          ? { ...p.recursionState.rightResult }
          : null,
        crossingResult: p.recursionState.crossingResult
          ? { ...p.recursionState.crossingResult }
          : null,
        selectedResult: p.recursionState.selectedResult
          ? { ...p.recursionState.selectedResult }
          : null,
        callStack: p.recursionState.callStack.map((f) => ({ ...f })),
      }
      const stackDepth = p.recursionState.callStack.length
      next.currentAuxiliarySlots = stackDepth
      next.peakAuxiliarySlots = Math.max(next.peakAuxiliarySlots, stackDepth)
    }
    if (p.invariant !== undefined) {
      kad.invariant = p.invariant ? { ...p.invariant } : null
    }
    kad.lastOperationDetails = { ...p.detail }
    applyMetricDelta(kad.metrics, p.metricsDelta)
    applyRangeFlags(kad, next)
    return
  }

  if (event.type === "kadane.result") {
    const p = event.payload
    kad.phase = "COMPLETED"
    kad.linearResult = p.linearResult ? { ...p.linearResult } : null
    kad.circularResult = p.circularResult
      ? {
          ...p.circularResult,
          segments: p.circularResult.segments.map((s) => ({ ...s })),
          excludedRange: p.circularResult.excludedRange
            ? { ...p.circularResult.excludedRange }
            : null,
        }
      : null
    if (p.linearResult) {
      kad.bestSum = p.linearResult.sum
      kad.bestRange = {
        start: p.linearResult.start,
        endExclusive: p.linearResult.endExclusive,
      }
    } else if (p.circularResult) {
      kad.bestSum = p.circularResult.sum
      const firstSeg = p.circularResult.segments[0]
      kad.bestRange = firstSeg ? { ...firstSeg } : null
    }
    kad.summary = p.summary
    kad.lastOperationDetails = { ...p.detail }
    applyMetricDelta(kad.metrics, p.metricsDelta)
    applyRangeFlags(kad, next)
  }
}
