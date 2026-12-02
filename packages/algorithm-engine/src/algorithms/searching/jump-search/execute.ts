import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  buildJumpBlocks,
  computeBlockCount,
  getBlockBounds,
} from "./block-partition"
import {
  explainJumpEndpointTest,
  explainJumpScanStep,
} from "./explanations"
import { normalizeJumpStrategy, resolveJumpSize } from "./jump-size"
import type { JumpSearchInput } from "./schema"

/**
 * Canonical deterministic Jump Search kernel using first-occurrence semantics.
 */
export function jumpSearchCanonical(
  array: readonly number[],
  target: number,
  jumpSize?: number,
): number {
  const n = array.length
  if (n === 0) return -1

  const step = jumpSize ?? Math.max(1, Math.floor(Math.sqrt(n)))
  if (!Number.isInteger(step) || step < 1 || step > n) {
    throw new RangeError("Invalid jump size")
  }

  let start = 0
  let end = Math.min(step, n)

  while (array[end - 1]! < target) {
    start = end
    if (start >= n) {
      return -1
    }
    end = Math.min(start + step, n)
  }

  for (let i = start; i < end; i++) {
    const value = array[i]!
    if (value === target) {
      return i
    }
    if (value > target) {
      return -1
    }
  }

  return -1
}

export function* executeJumpSearch(
  input: JumpSearchInput,
  context: ExecutionContextInterface<ExecutionEvent>,
  variant?: string,
): Generator<ExecutionEvent, void, void> {
  const values = [...input.values]
  const n = values.length
  const target = input.target
  const strategy =
    variant && variant !== "automatic"
      ? normalizeJumpStrategy(variant)
      : normalizeJumpStrategy(input.strategy ?? variant)

  yield context.record({
    type: "execution.started",
    payload: {
      inputSummary:
        n <= 12
          ? `[${values.join(", ")}] target=${target}`
          : `${n} sorted elements, target=${target}`,
      elementCount: n,
    },
    locationKey: "initialize",
  })

  yield context.record({
    type: "search.started",
    payload: {
      target,
      mode: "jump",
      elementCount: n,
      implementation: strategy,
    },
    locationKey: "initialize",
  })

  if (n === 0) {
    yield context.record({
      type: "search.range_exhausted",
      payload: {
        mode: "jump",
        visitedCount: 0,
        matchCount: 0,
      },
      locationKey: "not-found",
    })
    yield context.record({
      type: "search.result_returned",
      payload: {
        mode: "jump",
        target,
        result: {
          found: false,
          index: -1,
          jumpSize: null,
          candidateBlock: null,
        },
        comparisons: 0,
      },
      locationKey: "not-found",
    })
    yield context.record({
      type: "execution.completed",
      payload: {
        summary: `Empty array (n = 0): target ${target} not found (-1).`,
        completedIndices: [],
      },
      locationKey: "not-found",
    })
    return
  }

  const resolved = resolveJumpSize(n, strategy, input.customJumpSize)
  if (!resolved.ok || resolved.jumpSize === null) {
    throw new RangeError(resolved.error ?? "Invalid jump size")
  }
  const step = resolved.jumpSize
  const blockCount = computeBlockCount(n, step)
  const blocks = buildJumpBlocks(n, step)

  yield context.record({
    type: "jump.size_calculated",
    payload: {
      elementCount: n,
      strategy,
      jumpSize: step,
      customJumpSize: strategy === "custom" ? step : null,
      blockCount,
    },
    metricDeltas: { jumpSize: step },
    locationKey: "calculate-jump",
  })

  yield context.record({
    type: "jump.partition_initialized",
    payload: {
      elementCount: n,
      jumpSize: step,
      blocks: blocks.map((b) => ({
        index: b.index,
        start: b.start,
        end: b.end,
        endpoint: b.endpoint,
        length: b.length,
      })),
    },
    locationKey: "calculate-jump",
  })

  let comparisons = 0
  let endpointProbes = 0
  let scanProbes = 0
  let start = 0
  let end = Math.min(step, n)
  let blockIndex = 0
  let previousEndpoint: number | null = null
  let candidateBlock: { blockIndex: number; start: number; end: number } | null =
    null

  while (start < n) {
    context.checkCancelled()
    const endpoint = end - 1

    yield context.record({
      type: "jump.block_selected",
      payload: {
        blockIndex,
        start,
        end,
        endpoint,
        fromEndpoint: previousEndpoint,
      },
      locationKey: "jump-loop",
    })

    const endpointValue = values[endpoint]!
    endpointProbes += 1

    yield context.record({
      type: "jump.endpoint_selected",
      payload: {
        blockIndex,
        start,
        end,
        endpoint,
        value: endpointValue,
        target,
      },
      metricDeltas: { reads: 1, probes: 1, endpointProbes: 1 },
      locationKey: "jump-loop",
    })

    comparisons += 1
    yield context.record({
      type: "element.compare",
      payload: {
        leftIndex: endpoint,
        rightIndex: endpoint,
        leftValue: endpointValue,
        rightValue: target,
        outcome:
          endpointValue < target
            ? "lt"
            : endpointValue === target
              ? "eq"
              : "gt",
      },
      metricDeltas: { comparisons: 1, orderingComparisons: 1 },
      explanation: {
        key: "jump.endpoint_compare",
        summary: explainJumpEndpointTest(
          blockIndex,
          start,
          end,
          endpoint,
          endpointValue,
          target,
        ),
      },
      locationKey: "jump-loop",
    })

    if (endpointValue < target) {
      yield context.record({
        type: "jump.block_eliminated",
        payload: {
          blockIndex,
          start,
          end,
          endpoint,
          endpointValue,
          target,
        },
        metricDeltas: {
          eliminatedBlocks: 1,
          eliminatedElements: end - start,
        },
        locationKey: "advance-block",
      })

      previousEndpoint = endpoint
      start = end
      if (start >= n) {
        break
      }

      blockIndex += 1
      const nextBounds = getBlockBounds(blockIndex, step, n)
      end = nextBounds.end

      yield context.record({
        type: "jump.block_advanced",
        payload: {
          fromBlockIndex: blockIndex - 1,
          toBlockIndex: blockIndex,
          fromEndpoint: endpoint,
          toEndpoint: nextBounds.endpoint,
          jumpSize: step,
        },
        metricDeltas: { blockAdvances: 1 },
        locationKey: "advance-block",
      })
    } else {
      candidateBlock = { blockIndex, start, end }
      yield context.record({
        type: "jump.candidate_block_found",
        payload: {
          blockIndex,
          start,
          end,
          endpoint,
          endpointValue,
          target,
        },
        locationKey: "candidate-found",
        isCheckpointHint: true,
      })
      break
    }
  }

  if (!candidateBlock) {
    yield context.record({
      type: "search.range_exhausted",
      payload: {
        mode: "jump",
        visitedCount: endpointProbes + scanProbes,
        matchCount: 0,
      },
      locationKey: "not-found",
    })
    yield context.record({
      type: "search.result_returned",
      payload: {
        mode: "jump",
        target,
        result: {
          found: false,
          index: -1,
          jumpSize: step,
          candidateBlock: null,
        },
        comparisons,
      },
      locationKey: "not-found",
    })
    yield context.record({
      type: "execution.completed",
      payload: {
        summary: `All ${blockCount} block(s) eliminated: target ${target} not found (-1).`,
        completedIndices: [],
      },
      locationKey: "not-found",
    })
    return
  }

  yield context.record({
    type: "jump.scan_started",
    payload: {
      blockIndex: candidateBlock.blockIndex,
      start: candidateBlock.start,
      end: candidateBlock.end,
      target,
    },
    locationKey: "scan-loop",
  })

  for (let i = candidateBlock.start; i < candidateBlock.end; i++) {
    context.checkCancelled()
    if (i > candidateBlock.start) {
      yield context.record({
        type: "jump.scan_advanced",
        payload: {
          blockIndex: candidateBlock.blockIndex,
          fromIndex: i - 1,
          toIndex: i,
        },
        metricDeltas: { scanAdvances: 1 },
        locationKey: "scan-loop",
      })
    }

    const value = values[i]!
    scanProbes += 1
    yield context.record({
      type: "element.read",
      payload: { index: i, value },
      metricDeltas: { reads: 1, probes: 1, scanProbes: 1 },
      locationKey: "scan-loop",
    })

    comparisons += 1
    yield context.record({
      type: "element.compare",
      payload: {
        leftIndex: i,
        rightIndex: i,
        leftValue: value,
        rightValue: target,
        outcome: value === target ? "eq" : value < target ? "lt" : "gt",
      },
      metricDeltas: { comparisons: 1, equalityComparisons: 1 },
      explanation: {
        key: "jump.scan_equality",
        summary: explainJumpScanStep(i, value, target),
      },
      locationKey: "scan-match",
    })

    if (value === target) {
      yield context.record({
        type: "search.match_found",
        payload: {
          index: i,
          value,
          target,
          mode: "jump",
        },
        metricDeltas: { matchesFound: 1, resultWrites: 1 },
        locationKey: "scan-match",
        isCheckpointHint: true,
      })
      yield context.record({
        type: "search.result_returned",
        payload: {
          mode: "jump",
          target,
          result: {
            found: true,
            index: i,
            jumpSize: step,
            candidateBlock: {
              start: candidateBlock.start,
              end: candidateBlock.end,
            },
          },
          comparisons,
        },
        locationKey: "scan-match",
      })
      yield context.record({
        type: "execution.completed",
        payload: {
          summary: `Jump Search found target ${target} at index ${i} (${endpointProbes} block + ${scanProbes} scan probe(s)).`,
          completedIndices: [i],
        },
        locationKey: "scan-match",
      })
      return
    }

    comparisons += 1
    yield context.record({
      type: "element.compare",
      payload: {
        leftIndex: i,
        rightIndex: i,
        leftValue: value,
        rightValue: target,
        outcome: value > target ? "gt" : value === target ? "eq" : "lt",
      },
      metricDeltas: { comparisons: 1, orderingComparisons: 1 },
      explanation: {
        key: "jump.scan_ordering",
        summary:
          value > target
            ? `Sorted scan invariant: a[${i}] = ${value} > ${target}; target cannot appear later in [${i}, ${candidateBlock.end}).`
            : `Compare a[${i}] = ${value} > ${target} -> false; continue sequential scan.`,
      },
      locationKey: "scan-greater-exit",
    })

    if (value > target) {
      yield context.record({
        type: "search.early_exit",
        payload: {
          matchedIndex: -1,
          value,
          comparisons,
          reason: `Sorted scan stopped early at a[${i}] = ${value} > ${target}.`,
        },
        metricDeltas: { earlyExit: 1 },
        locationKey: "scan-greater-exit",
      })
      yield context.record({
        type: "search.result_returned",
        payload: {
          mode: "jump",
          target,
          result: {
            found: false,
            index: -1,
            jumpSize: step,
            candidateBlock: {
              start: candidateBlock.start,
              end: candidateBlock.end,
            },
          },
          comparisons,
        },
        locationKey: "not-found",
      })
      yield context.record({
        type: "execution.completed",
        payload: {
          summary: `Target ${target} absent: scan stopped early at index ${i} (${value} > ${target}).`,
          completedIndices: [],
        },
        locationKey: "not-found",
      })
      return
    }
  }

  yield context.record({
    type: "search.range_exhausted",
    payload: {
      mode: "jump",
      visitedCount: endpointProbes + scanProbes,
      matchCount: 0,
    },
    locationKey: "not-found",
  })
  yield context.record({
    type: "search.result_returned",
    payload: {
      mode: "jump",
      target,
      result: {
        found: false,
        index: -1,
        jumpSize: step,
        candidateBlock: {
          start: candidateBlock.start,
          end: candidateBlock.end,
        },
      },
      comparisons,
    },
    locationKey: "not-found",
  })
  yield context.record({
    type: "execution.completed",
    payload: {
      summary: `Candidate block [${candidateBlock.start}, ${candidateBlock.end}) exhausted: target ${target} not found (-1).`,
      completedIndices: [],
    },
    locationKey: "not-found",
  })
}
