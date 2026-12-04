import type {
  ArrayItemState,
  PointerState,
  UniversalVisualizationState,
} from "../../core/contracts"
import type { ExecutionEvent } from "../../core/events"
import type {
  DNFMetrics,
  DNFMode,
  DNFVariant,
  DNFVisualizationState,
} from "./dnf-state"

export function createEmptyDNFMetrics(n: number): DNFMetrics {
  return {
    iterations: 0,
    classificationReads: 0,
    swapReads: 0,
    totalReads: 0,
    writes: 0,
    lessComparisons: 0,
    equalityComparisons: 0,
    totalValueComparisons: 0,
    pointerComparisons: 0,
    loopEvaluations: 0,
    physicalSwaps: 0,
    skippedSelfSwaps: 0,
    lessCount: 0,
    equalCount: 0,
    greaterCount: 0,
    lowIncrements: 0,
    midIncrements: 0,
    highDecrements: 0,
    remainingUnknown: n,
    countIncrements: 0,
    auxBucketSlots: 0,
  }
}

export function buildTaggedElementMap(
  values: readonly number[],
): { elements: ArrayItemState[]; tags: Record<string, string> } {
  const freq = new Map<number, number>()
  const totalFreq = new Map<number, number>()
  for (const v of values) {
    totalFreq.set(v, (totalFreq.get(v) ?? 0) + 1)
  }
  const elements: ArrayItemState[] = []
  const tags: Record<string, string> = {}
  const letters = "abcdefghijklmnopqrstuvwxyz"

  values.forEach((value, idx) => {
    const id = `dnf-el-${idx}`
    const seen = freq.get(value) ?? 0
    freq.set(value, seen + 1)
    const count = totalFreq.get(value) ?? 1
    const suffix = count > 1 ? letters[seen % letters.length]! : ""
    elements.push({ id, value, initialIndex: idx })
    tags[id] = `${value}${suffix}`
  })

  return { elements, tags }
}

export function createInitialDNFState(params: {
  mode: DNFMode
  variant: DNFVariant
  values: readonly number[]
  pivot: number
}): DNFVisualizationState {
  const { elements, tags } = buildTaggedElementMap(params.values)
  const n = elements.length
  return {
    mode: params.mode,
    variant: params.variant,
    initialValues: [...params.values],
    elements,
    elementTags: tags,
    pivot: params.pivot,
    low: 0,
    mid: 0,
    high: n - 1,
    activeElementId: null,
    activeIndex: null,
    activeValue: null,
    classification: null,
    phase: "initial",
    swapInfo: null,
    countingBuckets: params.variant === "counting-overwrite" ? [0, 0, 0] : null,
    stableBuckets:
      params.variant === "stable-buckets" ? { less: [], equal: [], greater: [] } : null,
    invariant: null,
    lastOperationDetails: null,
    metrics: createEmptyDNFMetrics(n),
    result: null,
    summary: null,
  }
}

export function cloneDNFState(
  state: DNFVisualizationState | null,
): DNFVisualizationState | null {
  if (!state) return null
  return {
    ...state,
    initialValues: [...state.initialValues],
    elements: state.elements.map((e) => ({ ...e })),
    elementTags: { ...state.elementTags },
    swapInfo: state.swapInfo ? { ...state.swapInfo } : null,
    countingBuckets: state.countingBuckets ? [...state.countingBuckets] as [number, number, number] : null,
    stableBuckets: state.stableBuckets
      ? {
          less: state.stableBuckets.less.map((e) => ({ ...e })),
          equal: state.stableBuckets.equal.map((e) => ({ ...e })),
          greater: state.stableBuckets.greater.map((e) => ({ ...e })),
        }
      : null,
    invariant: state.invariant
      ? {
          ...state.invariant,
          checks: state.invariant.checks.map((c) => ({ ...c })),
        }
      : null,
    lastOperationDetails: state.lastOperationDetails
      ? { ...state.lastOperationDetails }
      : null,
    metrics: { ...state.metrics },
    result: state.result
      ? {
          lessRange: { ...state.result.lessRange },
          equalRange: { ...state.result.equalRange },
          greaterRange: { ...state.result.greaterRange },
          lessCount: state.result.lessCount,
          equalCount: state.result.equalCount,
          greaterCount: state.result.greaterCount,
        }
      : null,
  }
}

function syncUniversalFields(
  dnf: DNFVisualizationState,
  state: UniversalVisualizationState,
): void {
  state.items = dnf.elements.map((e) => ({ ...e }))
  state.slots = dnf.elements.map((e) => ({ ...e }))
  state.activeIndices =
    dnf.activeIndex !== null && dnf.activeIndex >= 0 && dnf.activeIndex < dnf.elements.length
      ? [dnf.activeIndex]
      : []
  state.completedIndices = dnf.elements
    .map((_, i) => i)
    .filter((i) => i < dnf.mid || i > dnf.high)

  const pointers: Record<string, PointerState> = {
    low: { name: "low", index: dnf.low, role: "boundary" },
    mid: { name: "mid", index: dnf.mid, role: "primary" },
    high: { name: "high", index: dnf.high, role: "secondary" },
  }
  state.pointers = pointers
}

function applyDNFMetricDeltas(
  metrics: DNFMetrics,
  delta: Partial<Record<keyof DNFMetrics, number>> | undefined,
  n: number,
  mid: number,
  high: number,
): void {
  if (delta) {
    for (const k of Object.keys(delta) as Array<keyof DNFMetrics>) {
      const val = delta[k]
      if (typeof val === "number") {
        metrics[k] += val
      }
    }
  }
  metrics.remainingUnknown = Math.min(n, Math.max(0, high - mid + 1))
}

export function syncDNFUniversalSharedEvent(
  next: UniversalVisualizationState,
  event: ExecutionEvent,
): void {
  if (event.type === "dnf.initialized") {
    const p = event.payload
    const dnf = createInitialDNFState({
      mode: p.mode,
      variant: p.variant,
      values: p.values,
      pivot: p.pivot,
    })
    dnf.invariant = p.invariant ? { ...p.invariant, checks: p.invariant.checks.map((c) => ({ ...c })) } : null
    dnf.lastOperationDetails = { ...p.detail }
    dnf.metrics.loopEvaluations = p.values.length === 0 ? 1 : 1
    next.dnfState = dnf
    syncUniversalFields(dnf, next)
    return
  }

  const dnf = next.dnfState
  if (!dnf) return

  if (event.type === "dnf.step") {
    const p = event.payload
    dnf.phase = p.phase
    dnf.low = p.low
    dnf.mid = p.mid
    dnf.high = p.high
    dnf.activeIndex = p.activeIndex
    dnf.activeElementId = p.activeElementId
    dnf.activeValue = p.activeValue
    dnf.classification = p.classification
    if (p.elementsSnapshot) {
      dnf.elements = p.elementsSnapshot.map((e) => ({ ...e }))
    }
    dnf.swapInfo = p.swapInfo ? { ...p.swapInfo } : null
    if (p.countingBuckets) {
      dnf.countingBuckets = [...p.countingBuckets] as [number, number, number]
    }
    if (p.stableBuckets) {
      dnf.stableBuckets = {
        less: p.stableBuckets.less.map((e) => ({ ...e })),
        equal: p.stableBuckets.equal.map((e) => ({ ...e })),
        greater: p.stableBuckets.greater.map((e) => ({ ...e })),
      }
    }
    if (p.invariant) {
      dnf.invariant = {
        ...p.invariant,
        checks: p.invariant.checks.map((c) => ({ ...c })),
      }
    }
    dnf.lastOperationDetails = { ...p.detail }
    applyDNFMetricDeltas(
      dnf.metrics,
      p.metricsDelta,
      dnf.initialValues.length,
      dnf.mid,
      dnf.high,
    )
    syncUniversalFields(dnf, next)
    return
  }

  if (event.type === "dnf.result") {
    const p = event.payload
    dnf.phase = "completed"
    dnf.result = {
      lessRange: { ...p.result.lessRange },
      equalRange: { ...p.result.equalRange },
      greaterRange: { ...p.result.greaterRange },
      lessCount: p.result.lessCount,
      equalCount: p.result.equalCount,
      greaterCount: p.result.greaterCount,
    }
    if (p.elementsSnapshot) {
      dnf.elements = p.elementsSnapshot.map((e) => ({ ...e }))
    }
    if (p.invariant) {
      dnf.invariant = {
        ...p.invariant,
        checks: p.invariant.checks.map((c) => ({ ...c })),
      }
    }
    dnf.summary = p.summary
    dnf.lastOperationDetails = { ...p.detail }
    applyDNFMetricDeltas(
      dnf.metrics,
      p.metricsDelta,
      dnf.initialValues.length,
      dnf.mid,
      dnf.high,
    )
    syncUniversalFields(dnf, next)
  }
}
