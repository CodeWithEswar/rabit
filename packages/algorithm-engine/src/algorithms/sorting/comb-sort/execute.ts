import type {
  ArrayItemState,
  ExecutionContextInterface,
} from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  calculateNextCombGap,
  computePlannedCombGaps,
  parseShrinkFactorVariant,
  validateShrinkFactor,
} from "./gap-sequence"
import { COMB_SORT_INPUT_LIMITS, type CombSortInput } from "./schema"

export function resolveEffectiveShrinkFactor(
  inputShrinkFactor?: number,
  variant?: string,
): number {
  if (inputShrinkFactor !== undefined) {
    const valid = validateShrinkFactor(inputShrinkFactor)
    if (!valid.ok) throw new Error(valid.error)
    return valid.factor
  }
  const fromVariant = parseShrinkFactorVariant(variant)
  if (fromVariant !== undefined) return fromVariant
  return COMB_SORT_INPUT_LIMITS.defaultShrinkFactor
}

export function* executeCombSort(
  input: CombSortInput,
  context: ExecutionContextInterface<ExecutionEvent>,
  variant?: string,
): Generator<ExecutionEvent, void, void> {
  const values = input.values
  const n = values.length

  if (n > COMB_SORT_INPUT_LIMITS.maxArrayLength) {
    throw new Error(
      `Comb Sort supports at most ${COMB_SORT_INPUT_LIMITS.maxArrayLength} elements (received ${n}).`,
    )
  }
  for (let idx = 0; idx < n; idx++) {
    const val = values[idx]!
    if (
      !Number.isSafeInteger(val) ||
      val < COMB_SORT_INPUT_LIMITS.minValue ||
      val > COMB_SORT_INPUT_LIMITS.maxValue
    ) {
      throw new Error(
        `Element at index ${idx} (${String(val)}) must be an integer within [${COMB_SORT_INPUT_LIMITS.minValue}, ${COMB_SORT_INPUT_LIMITS.maxValue}].`,
      )
    }
  }

  const shrinkFactor = resolveEffectiveShrinkFactor(input.shrinkFactor, variant)

  const working: ArrayItemState[] = values.map((value, idx) => ({
    id: `el-${idx}`,
    value,
    initialIndex: idx,
  }))

  let gap = n
  let swapped = true
  let passNumber = 0
  let reductionCount = 0
  let totalComparisons = 0
  let totalSwaps = 0

  yield context.record({
    type: "execution.started",
    locationKey: "validate_shrink_factor",
    payload: {
      elementCount: n,
      inputSummary: `${n} integers (shrinkFactor = ${shrinkFactor})`,
    },
  })

  yield context.record({
    type: "gap.initialized",
    locationKey: "initialize_gap",
    payload: {
      initialGap: gap,
      shrinkFactor,
      elementCount: n,
    },
  })

  yield context.record({
    type: "variable.set",
    locationKey: "initialize_gap",
    payload: { name: "gap", value: gap, scope: "comb" },
  })
  yield context.record({
    type: "variable.set",
    locationKey: "initialize_swap_flag",
    payload: { name: "swapped", value: swapped, scope: "comb" },
  })

  if (n < 2) {
    if (n === 1) {
      yield context.record({
        type: "range.completed",
        locationKey: "handle_trivial_input",
        payload: {
          sortedFromIndex: 0,
          sortedPrefixLength: 1,
          settledIndex: 0,
        },
      })
    }
    yield context.record({
      type: "execution.completed",
      locationKey: "handle_trivial_input",
      payload: {
        summary:
          n === 0
            ? "Empty array is trivially sorted (0 comparisons, 0 passes)."
            : `Single element [${working[0]!.value}] is trivially sorted.`,
        completedIndices: n === 1 ? [0] : [],
      },
    })
    return
  }

  const plannedReductionCount = computePlannedCombGaps(n, shrinkFactor).length

  while (gap > 1 || swapped) {
    context.checkCancelled()
    passNumber += 1

    const previousGap = gap
    const calc = calculateNextCombGap(previousGap, shrinkFactor)

    yield context.record({
      type: "gap.reduction_started",
      locationKey: "reduce_gap",
      payload: {
        previousGap,
        shrinkFactor,
        rawQuotient: calc.rawQuotient,
        flooredValue: calc.flooredValue,
        clampedGap: calc.nextGap,
      },
    })

    gap = calc.nextGap

    if (gap < previousGap) {
      reductionCount += 1
      yield context.record({
        type: "gap.changed",
        locationKey: "clamp_gap",
        payload: {
          previousGap,
          nextGap: gap,
          reductionNumber: reductionCount,
        },
      })
    } else {
      yield context.record({
        type: "gap.retained",
        locationKey: "clamp_gap",
        payload: {
          gap: 1,
          reason: "Previous gap was already 1; repeating adjacent convergence sweep.",
        },
      })
    }

    if (gap === 1) {
      yield context.record({
        type: "convergence.started",
        locationKey: "check_convergence_condition",
        payload: { passIndex: passNumber, gap: 1 },
      })
    }

    yield context.record({
      type: "variable.set",
      locationKey: "clamp_gap",
      payload: { name: "gap", value: gap, scope: "comb" },
    })

    swapped = false
    yield context.record({
      type: "variable.set",
      locationKey: "reset_swap_flag",
      payload: { name: "swapped", value: false, scope: "comb" },
    })

    yield context.record({
      type: "pass.started",
      locationKey: "iterate_comparison_pairs",
      payload: {
        passNumber,
        totalPossiblePasses: Math.max(passNumber, plannedReductionCount),
        unsortedEndIndex: n - 1,
      },
    })

    let passComparisons = 0
    for (let i = 0; i + gap < n; i++) {
      context.checkCancelled()
      const j = i + gap
      const leftItem = working[i]!
      const rightItem = working[j]!
      totalComparisons += 1
      passComparisons += 1

      const swapRequired = leftItem.value > rightItem.value
      const outcome = swapRequired
        ? "gt"
        : leftItem.value < rightItem.value
          ? "lt"
          : "eq"

      yield context.record({
        type: "pointer.move",
        locationKey: "calculate_right_index",
        payload: { name: "i", index: i, role: "primary" },
      })

      yield context.record({
        type: "element.compare",
        locationKey: "compare_values",
        metricDeltas: {
          reads: 2,
          comparisons: 1,
          iterations: 1,
        },
        payload: {
          leftIndex: i,
          rightIndex: j,
          leftValue: leftItem.value,
          rightValue: rightItem.value,
          outcome,
        },
        explanation: {
          key: "element.compare",
          summary: `Compare a[${i}] (${leftItem.value}) > a[${j}] (${rightItem.value}) [gap = ${gap}]: ${swapRequired ? "True — swap" : "False — keep"}.`,
        },
      })

      yield context.record({
        type: "comparison.resolved",
        locationKey: swapRequired ? "exchange_elements" : "iterate_comparison_pairs",
        payload: {
          leftIndex: i,
          rightIndex: j,
          leftValue: leftItem.value,
          rightValue: rightItem.value,
          swapRequired,
          mode: "bubble",
        },
      })

      if (swapRequired) {
        working[i] = rightItem
        working[j] = leftItem
        swapped = true
        totalSwaps += 1

        yield context.record({
          type: "element.swap",
          locationKey: "exchange_elements",
          metricDeltas: {
            swaps: 1,
            writes: 2,
          },
          payload: {
            leftIndex: i,
            rightIndex: j,
            leftValue: leftItem.value,
            rightValue: rightItem.value,
          },
          explanation: {
            key: "element.swap",
            summary: `Exchange a[${i}] (${leftItem.value}) <-> a[${j}] (${rightItem.value}) across gap ${gap}.`,
          },
        })

        yield context.record({
          type: "variable.set",
          locationKey: "update_swap_flag",
          payload: { name: "swapped", value: true, scope: "comb" },
        })
      }
    }

    // No premature element settlement before final convergence!
    yield context.record({
      type: "pass.completed",
      locationKey: "check_convergence_condition",
      payload: {
        passNumber,
        swappedInPass: swapped,
        sortedFromIndex: n,
        sortedPrefixLength: 0,
        comparisonsInPass: passComparisons,
        snapshot: working.map((item) => item.value),
      },
    })

    const converged = gap === 1 && !swapped
    yield context.record({
      type: "convergence.checked",
      locationKey: "check_convergence_condition",
      payload: {
        passIndex: passNumber,
        gap,
        swappedInPass: swapped,
        converged,
        remainingAction:
          gap > 1
            ? "Further gap reduction toward gap = 1 is required."
            : "Gap reached 1, but swapped = true — another gap-1 pass is required.",
      },
    })

    yield context.record({
      type: "checkpoint.created",
      locationKey: "check_convergence_condition",
      payload: { reason: `Completed Comb pass #${passNumber} (gap = ${gap})` },
    })
  }

  for (let idx = 0; idx < n; idx++) {
    yield context.record({
      type: "range.completed",
      locationKey: "return_array",
      payload: {
        sortedFromIndex: 0,
        sortedPrefixLength: n,
        settledIndex: idx,
      },
    })
  }

  yield context.record({
    type: "execution.completed",
    locationKey: "return_array",
    payload: {
      summary: `Comb Sort complete: ${totalComparisons} comparisons, ${totalSwaps} swaps (${totalSwaps * 2} writes) across ${passNumber} passes (${reductionCount} gap reductions, shrinkFactor = ${shrinkFactor}).`,
      completedIndices: working.map((_, idx) => idx),
    },
  })
}
