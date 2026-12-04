import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import type { ArraySlot } from "../../../structures/arrays/array-storage"
import {
  reverseRangeKernel,
  type ReverseRangeKernelResult,
} from "../../../structures/arrays/reverse-range"

export function* runIterativeArrayReversal(params: {
  slots: ArraySlot[]
  logicalLength: number
  start: number
  end: number
  context: ExecutionContextInterface<ExecutionEvent>
}): Generator<ExecutionEvent, ReverseRangeKernelResult, void> {
  return yield* reverseRangeKernel({
    slots: params.slots,
    logicalLength: params.logicalLength,
    start: params.start,
    end: params.end,
    strategy: "iterative",
    context: params.context,
  })
}
