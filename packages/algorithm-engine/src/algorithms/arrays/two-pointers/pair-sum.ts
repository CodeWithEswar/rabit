import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  emitExplicitSortPreprocessingIfNeeded,
  emitTwoPointersInit,
  emitTwoPointersResult,
  emptyResultBase,
} from "./helpers"
import { buildTwoPointersInvariant } from "./invariants"
import type { TwoPointersInput } from "./schema"

export function* executePairSum(
  parsed: TwoPointersInput,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  const n = parsed.values.length
  yield* emitTwoPointersInit({
    context,
    parsed,
    pointers: {
      left: n > 0 ? 0 : null,
      right: n > 0 ? n - 1 : null,
    },
    detail: {
      title: "Initialize Sorted Pair Sum",
      formula: n >= 2 ? `left = 0, right = ${n - 1}, target = ${parsed.target}` : `n = ${n} (< 2)`,
      detail:
        n >= 2
          ? `Place left at index 0 and right at index ${n - 1} to search for sum ${parsed.target}.`
          : `Array length ${n} cannot form a two-element pair.`,
      decision: "init",
    },
  })

  const prep = yield* emitExplicitSortPreprocessingIfNeeded({
    context,
    mode: "pair-sum",
    values: parsed.values,
    sortAndSearch: parsed.sortAndSearch,
    pointers: {
      left: n > 0 ? 0 : null,
      right: n > 0 ? n - 1 : null,
    },
  })

  const values = prep.sortedValues
  const origMap = prep.originalIndices

  if (n < 2) {
    const result = emptyResultBase("pair-sum")
    result.summary = `Cannot form a pair with ${n} element${n === 1 ? "" : "s"}.`
    result.formula = `n = ${n} < 2 -> []`
    yield* emitTwoPointersResult({
      context,
      mode: "pair-sum",
      result,
      detail: {
        title: "Empty candidate window",
        formula: result.formula,
        detail: result.summary,
        decision: "terminate",
      },
    })
    return
  }

  let left = 0
  let right = n - 1
  let step = 0
  const foundPairs: [number, number][] = []
  const originalMappedPairs: [number, number][] = []

  while (left < right) {
    step += 1
    const leftVal = values[left]!
    const rightVal = values[right]!
    const sum = leftVal + rightVal

    if (sum === parsed.target) {
      foundPairs.push([left, right])
      const origA = origMap[left]!
      const origB = origMap[right]!
      const mappedPair: [number, number] =
        origA <= origB ? [origA, origB] : [origB, origA]
      originalMappedPairs.push(mappedPair)

      yield context.record({
        type: "tp.pair.compared",
        locationKey: "tp.pair.compare",
        metricDeltas: { reads: 2, additions: 1, comparisons: 1 },
        payload: {
          currentSum: sum,
          activePair: [left, right],
          candidateEntry: {
            step,
            anchorIndex: null,
            left,
            right,
            leftValue: leftVal,
            rightValue: rightVal,
            combinedValue: sum,
            outcome: "match",
            eliminatedSide: "both",
          },
          invariant: buildTwoPointersInvariant({
            mode: "pair-sum",
            pointers: { left, right },
          }),
          detail: {
            title: `Match found at [${left}, ${right}]`,
            formula: `A[${left}] + A[${right}] = ${leftVal} + ${rightVal} = ${sum} === ${parsed.target}`,
            detail: `Both pointer values add up to target ${parsed.target}.`,
            decision: "match",
          },
        },
        explanation: {
          key: "tp.pair.match",
          summary: `A[${left}] + A[${right}] = ${leftVal} + ${rightVal} = ${sum} matches target ${parsed.target}.`,
        },
      })

      yield context.record({
        type: "tp.match.recorded",
        locationKey: "tp.pair.match",
        metricDeltas: { matchesFound: 1 },
        payload: {
          pair: [left, right],
          matchedIndices: [left, right],
          invariant: buildTwoPointersInvariant({
            mode: "pair-sum",
            pointers: { left, right },
          }),
          detail: {
            title: `Recorded pair [${left}, ${right}]`,
            formula: parsed.sortAndSearch
              ? `sorted=[${left},${right}], original=[${mappedPair[0]},${mappedPair[1]}]`
              : `[${left}, ${right}]`,
            detail: `Stored matching pair (${leftVal}, ${rightVal}).`,
            decision: "record-match",
          },
        },
      })

      if (!parsed.findAllMatches) {
        const result = emptyResultBase("pair-sum")
        result.foundMatch = true
        result.foundPairs = foundPairs
        result.originalMappedPairs = originalMappedPairs
        result.summary = parsed.sortAndSearch
          ? `Found pair [${left}, ${right}] (original indices [${mappedPair[0]}, ${mappedPair[1]}]) summing to ${parsed.target}.`
          : `Found pair [${left}, ${right}] (${leftVal} + ${rightVal} = ${parsed.target}).`
        result.formula = `A[${left}] + A[${right}] = ${parsed.target}`
        yield* emitTwoPointersResult({
          context,
          mode: "pair-sum",
          result,
          detail: {
            title: "Matching pair found",
            formula: result.formula,
            detail: result.summary,
            decision: "found",
          },
        })
        return
      }

      let skips = 0
      const skippedIdx: number[] = []
      left += 1
      right -= 1
      while (left < right && values[left] === leftVal) {
        skippedIdx.push(left)
        left += 1
        skips += 1
      }
      while (left < right && values[right] === rightVal) {
        skippedIdx.push(right)
        right -= 1
        skips += 1
      }
      yield context.record({
        type: "tp.pointers.moved",
        locationKey: "tp.pair.advance-both",
        metricDeltas: {
          pointerMovements: 2 + skips,
          duplicateSkips: skips,
        },
        payload: {
          phase: "TRAVERSAL",
          pointers: { left, right },
          activePair: left < right ? [left, right] : null,
          eliminatedIndices: [left - 1, right + 1, ...skippedIdx],
          duplicateSkippedIndices: skippedIdx,
          invariant: buildTwoPointersInvariant({
            mode: "pair-sum",
            pointers: { left, right },
          }),
          detail: {
            title: "Advance past matched pair",
            formula: `left -> ${left}, right -> ${right}${skips > 0 ? ` (skipped ${skips} duplicates)` : ""}`,
            detail: "Continue searching inward for additional unique matching pairs.",
            decision: "advance-both",
          },
          metricsDelta: {
            pointerMovements: 2 + skips,
            duplicateSkips: skips,
          },
        },
      })
    } else if (sum < parsed.target) {
      const eliminated = left
      yield context.record({
        type: "tp.pair.compared",
        locationKey: "tp.pair.compare",
        metricDeltas: { reads: 2, additions: 1, comparisons: 1 },
        payload: {
          currentSum: sum,
          activePair: [left, right],
          candidateEntry: {
            step,
            anchorIndex: null,
            left,
            right,
            leftValue: leftVal,
            rightValue: rightVal,
            combinedValue: sum,
            outcome: "too-small",
            eliminatedSide: "left",
          },
          eliminatedIndices: [eliminated],
          invariant: buildTwoPointersInvariant({
            mode: "pair-sum",
            pointers: { left, right },
          }),
          detail: {
            title: `Sum ${sum} < ${parsed.target}`,
            formula: `${leftVal} + ${rightVal} = ${sum} < ${parsed.target}`,
            detail: `Because array is sorted, any pair with left=${eliminated} is too small; move left inward.`,
            decision: "left++",
          },
          metricsDelta: { reads: 2, additions: 1, comparisons: 1, eliminatedElements: 1 },
        },
      })
      left += 1
      yield context.record({
        type: "tp.pointers.moved",
        locationKey: "tp.pair.inc-left",
        metricDeltas: { pointerMovements: 1, eliminatedElements: 1 },
        payload: {
          phase: "TRAVERSAL",
          pointers: { left, right },
          activePair: left < right ? [left, right] : null,
          invariant: buildTwoPointersInvariant({
            mode: "pair-sum",
            pointers: { left, right },
          }),
          detail: {
            title: `Move left -> ${left}`,
            formula: `left = ${left}, right = ${right}`,
            detail: `Increase smaller operand by advancing left from ${eliminated} to ${left}.`,
            decision: "left++",
          },
          metricsDelta: { pointerMovements: 1 },
        },
      })
    } else {
      const eliminated = right
      yield context.record({
        type: "tp.pair.compared",
        locationKey: "tp.pair.compare",
        metricDeltas: { reads: 2, additions: 1, comparisons: 1 },
        payload: {
          currentSum: sum,
          activePair: [left, right],
          candidateEntry: {
            step,
            anchorIndex: null,
            left,
            right,
            leftValue: leftVal,
            rightValue: rightVal,
            combinedValue: sum,
            outcome: "too-large",
            eliminatedSide: "right",
          },
          eliminatedIndices: [eliminated],
          invariant: buildTwoPointersInvariant({
            mode: "pair-sum",
            pointers: { left, right },
          }),
          detail: {
            title: `Sum ${sum} > ${parsed.target}`,
            formula: `${leftVal} + ${rightVal} = ${sum} > ${parsed.target}`,
            detail: `Any pair with right=${eliminated} is too large; move right inward.`,
            decision: "right--",
          },
          metricsDelta: { reads: 2, additions: 1, comparisons: 1, eliminatedElements: 1 },
        },
      })
      right -= 1
      yield context.record({
        type: "tp.pointers.moved",
        locationKey: "tp.pair.dec-right",
        metricDeltas: { pointerMovements: 1, eliminatedElements: 1 },
        payload: {
          phase: "TRAVERSAL",
          pointers: { left, right },
          activePair: left < right ? [left, right] : null,
          invariant: buildTwoPointersInvariant({
            mode: "pair-sum",
            pointers: { left, right },
          }),
          detail: {
            title: `Move right -> ${right}`,
            formula: `left = ${left}, right = ${right}`,
            detail: `Decrease larger operand by moving right from ${eliminated} to ${right}.`,
            decision: "right--",
          },
          metricsDelta: { pointerMovements: 1 },
        },
      })
    }
  }

  const result = emptyResultBase("pair-sum")
  result.foundMatch = foundPairs.length > 0
  result.foundPairs = foundPairs
  result.originalMappedPairs = originalMappedPairs
  result.summary =
    foundPairs.length > 0
      ? `Found ${foundPairs.length} pair${foundPairs.length === 1 ? "" : "s"} summing to ${parsed.target}.`
      : `No pair in the array sums to ${parsed.target}.`
  result.formula =
    foundPairs.length > 0
      ? foundPairs.map(([i, j]) => `[${i},${j}]`).join(", ")
      : `left (${left}) >= right (${right}) -> no match`

  yield* emitTwoPointersResult({
    context,
    mode: "pair-sum",
    result,
    detail: {
      title: result.foundMatch ? "All matching pairs collected" : "Search exhausted",
      formula: result.formula,
      detail: result.summary,
      decision: result.foundMatch ? "completed" : "no-match",
    },
  })
}

export function* executeOppositeDirectionDemo(
  parsed: TwoPointersInput,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  const values = parsed.values
  const n = values.length
  yield* emitTwoPointersInit({
    context,
    parsed,
    pointers: {
      left: n > 0 ? 0 : null,
      right: n > 0 ? n - 1 : null,
    },
    detail: {
      title: "Initialize Opposite-Direction Pointers",
      formula: n > 0 ? `left = 0, right = ${n - 1}` : "n = 0",
      detail: "Initialize pointers at outer endpoints and converge monotonically toward the middle.",
      decision: "init",
    },
  })

  if (n === 0) {
    const result = emptyResultBase("opposite-direction")
    result.summary = "Empty array: zero opposite-direction steps required."
    result.formula = "n = 0"
    yield* emitTwoPointersResult({
      context,
      mode: "opposite-direction",
      result,
      detail: {
        title: "Empty input",
        formula: "n = 0",
        detail: result.summary,
        decision: "terminate",
      },
    })
    return
  }

  let left = 0
  let right = n - 1
  const finalized: number[] = []

  while (left < right) {
    const lv = values[left]!
    const rv = values[right]!
    const sum = lv + rv

    yield context.record({
      type: "tp.pair.compared",
      locationKey: "tp.opposite.inspect",
      metricDeltas: { reads: 2, additions: 1, comparisons: 1 },
      payload: {
        currentSum: sum,
        activePair: [left, right],
        invariant: buildTwoPointersInvariant({
          mode: "opposite-direction",
          pointers: { left, right },
        }),
        detail: {
          title: `Inspect symmetric endpoints [${left}] & [${right}]`,
          formula: `A[${left}] (${lv}) + A[${right}] (${rv}) = ${sum}`,
          detail: `Evaluated outer pair (${lv}, ${rv}) before shrinking inward.`,
          decision: "inspect",
        },
        metricsDelta: { reads: 2, additions: 1, comparisons: 1 },
      },
    })

    finalized.push(left, right)
    left += 1
    right -= 1

    yield context.record({
      type: "tp.pointers.moved",
      locationKey: "tp.opposite.step",
      metricDeltas: { pointerMovements: 2 },
      payload: {
        phase: "TRAVERSAL",
        pointers: { left, right },
        activePair: left <= right ? [left, right] : null,
        finalizedIndices: [left - 1, right + 1],
        invariant: buildTwoPointersInvariant({
          mode: "opposite-direction",
          pointers: { left, right },
        }),
        detail: {
          title: `Converge inward -> [${left}, ${right}]`,
          formula: `left = ${left}, right = ${right}`,
          detail: `Processed [${left - 1}] and [${right + 1}]; remaining span [${left}..${right}].`,
          decision: "converge",
        },
        metricsDelta: { pointerMovements: 2 },
      },
    })
  }

  if (left === right) {
    finalized.push(left)
  }

  const result = emptyResultBase("opposite-direction")
  result.foundMatch = true
  result.outputValues = [...values]
  result.summary = `Opposite-direction pointers converged across all ${n} elements in O(n) time.`
  result.formula = `left=${left}, right=${right}, finalized=${finalized.length}`

  yield* emitTwoPointersResult({
    context,
    mode: "opposite-direction",
    result,
    detail: {
      title: "Opposite-direction convergence complete",
      formula: result.formula,
      detail: result.summary,
      decision: "completed",
    },
  })
}

export function* executeSameDirectionDemo(
  parsed: TwoPointersInput,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  const values = parsed.values
  const n = values.length
  yield* emitTwoPointersInit({
    context,
    parsed,
    pointers: {
      slow: n > 0 ? 0 : null,
      fast: n > 0 ? 0 : null,
    },
    detail: {
      title: "Initialize Same-Direction Pointers",
      formula: n > 0 ? "slow = 0, fast = 0" : "n = 0",
      detail: "Both slow and fast pointers start at index 0 and advance monotonically rightward.",
      decision: "init",
    },
  })

  if (n === 0) {
    const result = emptyResultBase("same-direction")
    result.summary = "Empty array: zero same-direction steps required."
    result.formula = "n = 0"
    yield* emitTwoPointersResult({
      context,
      mode: "same-direction",
      result,
      detail: {
        title: "Empty input",
        formula: "n = 0",
        detail: result.summary,
        decision: "terminate",
      },
    })
    return
  }

  let slow = 0
  let fast = 0
  while (fast < n) {
    const slowVal = values[slow]!
    const fastVal = values[fast]!
    const changed = fastVal !== slowVal

    yield context.record({
      type: "tp.pair.compared",
      locationKey: "tp.same.compare",
      metricDeltas: { reads: 2, comparisons: 1 },
      payload: {
        activePair: [slow, fast],
        invariant: buildTwoPointersInvariant({
          mode: "same-direction",
          pointers: { slow, fast },
        }),
        detail: {
          title: `Compare slow [${slow}] with fast [${fast}]`,
          formula: `A[${fast}] (${fastVal}) ${changed ? "!==" : "==="} A[${slow}] (${slowVal})`,
          detail: changed
            ? "Transition detected: slow advances alongside fast."
            : "Same regime as slow: fast continues scanning ahead.",
          decision: changed ? "advance-slow" : "fast-only",
        },
        metricsDelta: { reads: 2, comparisons: 1 },
      },
    })

    if (changed) {
      slow = fast
    }
    fast += 1

    yield context.record({
      type: "tp.pointers.moved",
      locationKey: "tp.same.step",
      metricDeltas: { pointerMovements: changed ? 2 : 1 },
      payload: {
        phase: "TRAVERSAL",
        pointers: {
          slow,
          fast: fast < n ? fast : null,
        },
        finalizedIndices: [fast - 1],
        invariant: buildTwoPointersInvariant({
          mode: "same-direction",
          pointers: { slow, fast },
        }),
        detail: {
          title: `Advance fast -> ${fast}${changed ? `, slow -> ${slow}` : ""}`,
          formula: `slow = ${slow}, fast = ${fast}`,
          detail: "Monotonic left-to-right progress preserves O(n) total pointer moves.",
          decision: "step",
        },
        metricsDelta: { pointerMovements: changed ? 2 : 1 },
      },
    })
  }

  const result = emptyResultBase("same-direction")
  result.foundMatch = true
  result.outputValues = [...values]
  result.summary = `Scanned ${n} elements with monotonic slow/fast pointers.`
  result.formula = `slow = ${slow}, fast = ${fast}`

  yield* emitTwoPointersResult({
    context,
    mode: "same-direction",
    result,
    detail: {
      title: "Same-direction scan complete",
      formula: result.formula,
      detail: result.summary,
      decision: "completed",
    },
  })
}
