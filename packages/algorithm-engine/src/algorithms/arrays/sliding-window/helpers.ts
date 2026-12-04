import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import type {
  FrequencyEntryState,
  SlidingWindowInvariantStatus,
  SlidingWindowMode,
  SlidingWindowOperationDetail,
  SlidingWindowResultSummary,
  SlidingWindowVariant,
} from "../../../structures/arrays/sliding-window-state"
import type { SlidingWindowInput } from "./schema"

export function snapshotFreqMap(
  freq: ReadonlyMap<string, number>,
  required?: ReadonlyMap<string, number>,
): FrequencyEntryState[] {
  const out: FrequencyEntryState[] = []
  if (required) {
    for (const [key, reqCount] of required.entries()) {
      const curCount = freq.get(key) ?? 0
      out.push({
        key,
        count: curCount,
        required: reqCount,
        status:
          curCount < reqCount
            ? "required-missing"
            : curCount === reqCount
              ? "satisfied"
              : "excess",
      })
    }
    return out
  }
  for (const [key, count] of freq.entries()) {
    if (count > 0) {
      out.push({ key, count, status: "active" })
    }
  }
  return out
}

export function buildSlidingWindowInvariant(params: {
  mode: SlidingWindowMode
  start: number
  endExclusive: number
  holds?: boolean
  detail?: string
}): SlidingWindowInvariantStatus {
  const { mode, start, endExclusive, holds = true, detail } = params
  const len = Math.max(0, endExclusive - start)
  return {
    label: `Window [${start}, ${endExclusive}) · length ${len} (${mode})`,
    holds,
    detail:
      detail ??
      `Half-open boundaries [${start}, ${endExclusive}) maintain monotonic progression without backtracking.`,
  }
}

export function* emitSlidingWindowInit(params: {
  context: ExecutionContextInterface<ExecutionEvent>
  parsed: SlidingWindowInput
  variant: SlidingWindowVariant
  symbols: readonly string[]
  patternSymbols: readonly string[]
  frequencies?: readonly FrequencyEntryState[]
  requiredKinds?: number | null
  satisfiedKinds?: number | null
  locationKey?: string
  detail: SlidingWindowOperationDetail
}): Generator<ExecutionEvent, void, void> {
  const {
    context,
    parsed,
    variant,
    symbols,
    patternSymbols,
    frequencies,
    requiredKinds,
    satisfiedKinds,
    locationKey = "sw.initialize",
    detail,
  } = params

  const count = symbols.length > 0 ? symbols.length : parsed.values.length
  yield context.record({
    type: "execution.started",
    locationKey,
    payload: {
      inputSummary: `mode=${parsed.mode} | n=${count}`,
      elementCount: count,
    },
    explanation: {
      key: "execution.started",
      summary: detail.detail,
    },
  })

  yield context.record({
    type: "sw.initialized",
    locationKey,
    payload: {
      mode: parsed.mode,
      variant,
      values: parsed.values,
      symbols,
      patternSymbols,
      windowSize: parsed.windowSize,
      targetSum: parsed.targetSum,
      distinctLimit: parsed.distinctLimit,
      budgetK: parsed.budgetK,
      frequencies,
      requiredKinds,
      satisfiedKinds,
      invariant: buildSlidingWindowInvariant({
        mode: parsed.mode,
        start: 0,
        endExclusive: 0,
      }),
      detail,
    },
    explanation: {
      key: "sw.initialized",
      summary: detail.detail,
    },
  })
}

export function* emitSlidingWindowResult(params: {
  context: ExecutionContextInterface<ExecutionEvent>
  locationKey?: string
  result: SlidingWindowResultSummary
  detail: SlidingWindowOperationDetail
}): Generator<ExecutionEvent, void, void> {
  const { context, locationKey = "sw.complete", result, detail } = params
  yield context.record({
    type: "sw.result",
    locationKey,
    payload: {
      result,
      detail,
    },
    explanation: {
      key: "sw.result",
      summary: result.summary,
    },
  })
  yield context.record({
    type: "execution.completed",
    locationKey,
    payload: {
      summary: result.summary,
    },
    explanation: {
      key: "execution.completed",
      summary: result.summary,
    },
  })
}

export function emptySwResult(
  mode: SlidingWindowMode,
  variant: SlidingWindowVariant,
): SlidingWindowResultSummary {
  return {
    mode,
    variant,
    summary: "",
    formula: "",
    found: false,
    bestRange: null,
    bestNumericValue: null,
    bestSubstring: null,
    outputValues: [],
  }
}
