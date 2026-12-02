import type {
  ArrayItemState,
  ExecutionContextInterface,
} from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import { COCKTAIL_SORT_INPUT_LIMITS, type CocktailSortInput } from "./schema"

export function* executeCocktailShakerSort(
  input: CocktailSortInput,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  const values = input.values
  const n = values.length

  if (n > COCKTAIL_SORT_INPUT_LIMITS.maxArrayLength) {
    throw new Error(
      `Cocktail Shaker Sort supports at most ${COCKTAIL_SORT_INPUT_LIMITS.maxArrayLength} elements (received ${n}).`,
    )
  }
  for (let idx = 0; idx < n; idx++) {
    const val = values[idx]!
    if (
      !Number.isSafeInteger(val) ||
      val < COCKTAIL_SORT_INPUT_LIMITS.minValue ||
      val > COCKTAIL_SORT_INPUT_LIMITS.maxValue
    ) {
      throw new Error(
        `Element at index ${idx} (${String(val)}) must be an integer within [${COCKTAIL_SORT_INPUT_LIMITS.minValue}, ${COCKTAIL_SORT_INPUT_LIMITS.maxValue}].`,
      )
    }
  }

  const working: ArrayItemState[] = values.map((value, idx) => ({
    id: `el-${idx}`,
    value,
    initialIndex: idx,
  }))

  let left = 0
  let right = Math.max(0, n - 1)
  let sweepIndex = 0
  let cycleIndex = 0
  let totalComparisons = 0
  let totalSwaps = 0

  yield context.record({
    type: "execution.started",
    locationKey: "initialize_boundaries",
    payload: {
      elementCount: n,
      inputSummary: `${n} integers (bidirectional inclusive bounds)`,
    },
  })

  yield context.record({
    type: "range.initialized",
    locationKey: "initialize_boundaries",
    payload: {
      left,
      right,
      elementCount: n,
    },
  })

  yield context.record({
    type: "variable.set",
    locationKey: "initialize_boundaries",
    payload: { name: "left", value: left, scope: "cocktail" },
  })
  yield context.record({
    type: "variable.set",
    locationKey: "initialize_boundaries",
    payload: { name: "right", value: right, scope: "cocktail" },
  })

  if (n <= 1) {
    if (n === 1) {
      yield context.record({
        type: "range.completed",
        locationKey: "return_array",
        payload: {
          sortedFromIndex: 0,
          sortedPrefixLength: 1,
          settledIndex: 0,
        },
      })
    }
    yield context.record({
      type: "execution.completed",
      locationKey: "return_array",
      payload: {
        summary:
          n === 0
            ? "Empty array is trivially sorted (0 comparisons, 0 swaps)."
            : `Single element [${working[0]!.value}] is trivially sorted.`,
        completedIndices: n === 1 ? [0] : [],
      },
    })
    return
  }

  let terminatedEarly = false

  while (left < right) {
    context.checkCancelled()
    cycleIndex += 1

    yield context.record({
      type: "cycle.started",
      locationKey: "check_active_range",
      payload: { cycleIndex, left, right },
    })

    // 1. FORWARD SWEEP (left -> right)
    sweepIndex += 1
    const fwdLeftAtStart = left
    const fwdRightAtStart = right
    let fwdComparisons = 0
    let fwdSwaps = 0
    let fwdWrites = 0
    let swapped = false

    yield context.record({
      type: "sweep.started",
      locationKey: "forward_loop",
      payload: {
        sweepIndex,
        cycleIndex,
        direction: "forward",
        left,
        right,
        values: working.map((x) => x.value),
        itemIds: working.map((x) => x.id),
      },
      explanation: {
        key: "sweep.started",
        summary: `Forward sweep #${sweepIndex}: move maximum across [${left}..${right}] toward [${right}].`,
      },
    })

    yield context.record({
      type: "variable.set",
      locationKey: "reset_forward_flag",
      payload: { name: "swapped", value: false, scope: "cocktail" },
    })

    for (let i = left; i < right; i++) {
      context.checkCancelled()
      const leftItem = working[i]!
      const rightItem = working[i + 1]!
      totalComparisons += 1
      fwdComparisons += 1

      const swapRequired = leftItem.value > rightItem.value
      const outcome = swapRequired
        ? "gt"
        : leftItem.value < rightItem.value
          ? "lt"
          : "eq"

      yield context.record({
        type: "pointer.move",
        locationKey: "forward_loop",
        payload: { name: "i", index: i, role: "primary" },
      })

      yield context.record({
        type: "element.compare",
        locationKey: "forward_compare",
        metricDeltas: {
          reads: 2,
          comparisons: 1,
          iterations: 1,
        },
        payload: {
          leftIndex: i,
          rightIndex: i + 1,
          leftValue: leftItem.value,
          rightValue: rightItem.value,
          outcome,
        },
        explanation: {
          key: "element.compare",
          summary: `Forward compare a[${i}] (${leftItem.value}) > a[${i + 1}] (${rightItem.value}): ${swapRequired ? "True — swap right" : "False — keep order"}.`,
        },
      })

      yield context.record({
        type: "comparison.resolved",
        locationKey: swapRequired ? "forward_swap" : "forward_loop",
        payload: {
          leftIndex: i,
          rightIndex: i + 1,
          leftValue: leftItem.value,
          rightValue: rightItem.value,
          swapRequired,
          mode: "bubble",
        },
      })

      if (swapRequired) {
        working[i] = rightItem
        working[i + 1] = leftItem
        swapped = true
        totalSwaps += 1
        fwdSwaps += 1
        fwdWrites += 2

        yield context.record({
          type: "element.swap",
          locationKey: "forward_swap",
          metricDeltas: {
            swaps: 1,
            writes: 2,
          },
          payload: {
            leftIndex: i,
            rightIndex: i + 1,
            leftValue: leftItem.value,
            rightValue: rightItem.value,
          },
        })

        yield context.record({
          type: "variable.set",
          locationKey: "forward_swap",
          payload: { name: "swapped", value: true, scope: "cocktail" },
        })
      }
    }

    if (!swapped) {
      terminatedEarly = true
      yield context.record({
        type: "sweep.completed",
        locationKey: "forward_early_exit",
        payload: {
          sweepIndex,
          cycleIndex,
          direction: "forward",
          leftAtStart: fwdLeftAtStart,
          rightAtStart: fwdRightAtStart,
          leftAfter: left,
          rightAfter: right,
          comparisons: fwdComparisons,
          swaps: fwdSwaps,
          writes: fwdWrites,
          terminatedEarly: true,
          terminationReason: "no-swaps-forward",
          values: working.map((x) => x.value),
          itemIds: working.map((x) => x.id),
        },
      })

      for (let idx = left; idx <= right; idx++) {
        yield context.record({
          type: "range.completed",
          locationKey: "forward_early_exit",
          payload: {
            sortedFromIndex: 0,
            sortedPrefixLength: n,
            settledIndex: idx,
          },
        })
      }

      const maxStandardCmp = (n * (n - 1)) / 2
      yield context.record({
        type: "execution.early_exit",
        locationKey: "forward_early_exit",
        payload: {
          passNumber: sweepIndex,
          comparisonsSavedVsStandard: Math.max(0, maxStandardCmp - totalComparisons),
          reason: `Forward sweep #${sweepIndex} performed 0 swaps across [${left}..${right}]; remaining elements are sorted.`,
        },
      })

      yield context.record({
        type: "cycle.completed",
        locationKey: "forward_early_exit",
        payload: { cycleIndex, left, right, converged: true },
      })
      break
    }

    const settledRightIndex = right
    const prevRight = right
    right -= 1

    yield context.record({
      type: "sweep.completed",
      locationKey: "shrink_right",
      payload: {
        sweepIndex,
        cycleIndex,
        direction: "forward",
        leftAtStart: fwdLeftAtStart,
        rightAtStart: fwdRightAtStart,
        leftAfter: left,
        rightAfter: right,
        comparisons: fwdComparisons,
        swaps: fwdSwaps,
        writes: fwdWrites,
        terminatedEarly: false,
        terminationReason: null,
        values: working.map((x) => x.value),
        itemIds: working.map((x) => x.id),
      },
    })

    yield context.record({
      type: "boundary.moved",
      locationKey: "shrink_right",
      payload: {
        boundary: "right",
        previousValue: prevRight,
        nextValue: right,
        settledIndex: settledRightIndex,
      },
    })

    yield context.record({
      type: "variable.set",
      locationKey: "shrink_right",
      payload: { name: "right", value: right, scope: "cocktail" },
    })

    yield context.record({
      type: "range.completed",
      locationKey: "shrink_right",
      payload: {
        sortedFromIndex: right + 1,
        sortedPrefixLength: left,
        settledIndex: settledRightIndex,
      },
    })

    if (left >= right) {
      yield context.record({
        type: "range.completed",
        locationKey: "check_convergence",
        payload: {
          sortedFromIndex: 0,
          sortedPrefixLength: n,
          settledIndex: left,
        },
      })
      yield context.record({
        type: "cycle.completed",
        locationKey: "check_convergence",
        payload: { cycleIndex, left, right, converged: true },
      })
      break
    }

    yield context.record({
      type: "direction.changed",
      locationKey: "reset_backward_flag",
      payload: {
        fromDirection: "forward",
        toDirection: "backward",
        left,
        right,
      },
    })

    // 2. BACKWARD SWEEP (right -> left)
    sweepIndex += 1
    const bwdLeftAtStart = left
    const bwdRightAtStart = right
    let bwdComparisons = 0
    let bwdSwaps = 0
    let bwdWrites = 0
    swapped = false

    yield context.record({
      type: "sweep.started",
      locationKey: "backward_loop",
      payload: {
        sweepIndex,
        cycleIndex,
        direction: "backward",
        left,
        right,
        values: working.map((x) => x.value),
        itemIds: working.map((x) => x.id),
      },
      explanation: {
        key: "sweep.started",
        summary: `Backward sweep #${sweepIndex}: move minimum across [${left}..${right}] toward [${left}].`,
      },
    })

    yield context.record({
      type: "variable.set",
      locationKey: "reset_backward_flag",
      payload: { name: "swapped", value: false, scope: "cocktail" },
    })

    for (let i = right; i > left; i--) {
      context.checkCancelled()
      const leftItem = working[i - 1]!
      const rightItem = working[i]!
      totalComparisons += 1
      bwdComparisons += 1

      const swapRequired = leftItem.value > rightItem.value
      const outcome = swapRequired
        ? "gt"
        : leftItem.value < rightItem.value
          ? "lt"
          : "eq"

      yield context.record({
        type: "pointer.move",
        locationKey: "backward_loop",
        payload: { name: "i", index: i, role: "primary" },
      })

      yield context.record({
        type: "element.compare",
        locationKey: "backward_compare",
        metricDeltas: {
          reads: 2,
          comparisons: 1,
          iterations: 1,
        },
        payload: {
          leftIndex: i - 1,
          rightIndex: i,
          leftValue: leftItem.value,
          rightValue: rightItem.value,
          outcome,
        },
        explanation: {
          key: "element.compare",
          summary: `Backward compare a[${i - 1}] (${leftItem.value}) > a[${i}] (${rightItem.value}): ${swapRequired ? "True — swap left" : "False — keep order"}.`,
        },
      })

      yield context.record({
        type: "comparison.resolved",
        locationKey: swapRequired ? "backward_swap" : "backward_loop",
        payload: {
          leftIndex: i - 1,
          rightIndex: i,
          leftValue: leftItem.value,
          rightValue: rightItem.value,
          swapRequired,
          mode: "bubble",
        },
      })

      if (swapRequired) {
        working[i - 1] = rightItem
        working[i] = leftItem
        swapped = true
        totalSwaps += 1
        bwdSwaps += 1
        bwdWrites += 2

        yield context.record({
          type: "element.swap",
          locationKey: "backward_swap",
          metricDeltas: {
            swaps: 1,
            writes: 2,
          },
          payload: {
            leftIndex: i - 1,
            rightIndex: i,
            leftValue: leftItem.value,
            rightValue: rightItem.value,
          },
        })

        yield context.record({
          type: "variable.set",
          locationKey: "backward_swap",
          payload: { name: "swapped", value: true, scope: "cocktail" },
        })
      }
    }

    if (!swapped) {
      terminatedEarly = true
      yield context.record({
        type: "sweep.completed",
        locationKey: "backward_early_exit",
        payload: {
          sweepIndex,
          cycleIndex,
          direction: "backward",
          leftAtStart: bwdLeftAtStart,
          rightAtStart: bwdRightAtStart,
          leftAfter: left,
          rightAfter: right,
          comparisons: bwdComparisons,
          swaps: bwdSwaps,
          writes: bwdWrites,
          terminatedEarly: true,
          terminationReason: "no-swaps-backward",
          values: working.map((x) => x.value),
          itemIds: working.map((x) => x.id),
        },
      })

      for (let idx = left; idx <= right; idx++) {
        yield context.record({
          type: "range.completed",
          locationKey: "backward_early_exit",
          payload: {
            sortedFromIndex: 0,
            sortedPrefixLength: n,
            settledIndex: idx,
          },
        })
      }

      const maxStandardCmp = (n * (n - 1)) / 2
      yield context.record({
        type: "execution.early_exit",
        locationKey: "backward_early_exit",
        payload: {
          passNumber: sweepIndex,
          comparisonsSavedVsStandard: Math.max(0, maxStandardCmp - totalComparisons),
          reason: `Backward sweep #${sweepIndex} performed 0 swaps across [${left}..${right}]; remaining elements are sorted.`,
        },
      })

      yield context.record({
        type: "cycle.completed",
        locationKey: "backward_early_exit",
        payload: { cycleIndex, left, right, converged: true },
      })
      break
    }

    const settledLeftIndex = left
    const prevLeft = left
    left += 1

    yield context.record({
      type: "sweep.completed",
      locationKey: "shrink_left",
      payload: {
        sweepIndex,
        cycleIndex,
        direction: "backward",
        leftAtStart: bwdLeftAtStart,
        rightAtStart: bwdRightAtStart,
        leftAfter: left,
        rightAfter: right,
        comparisons: bwdComparisons,
        swaps: bwdSwaps,
        writes: bwdWrites,
        terminatedEarly: false,
        terminationReason: null,
        values: working.map((x) => x.value),
        itemIds: working.map((x) => x.id),
      },
    })

    yield context.record({
      type: "boundary.moved",
      locationKey: "shrink_left",
      payload: {
        boundary: "left",
        previousValue: prevLeft,
        nextValue: left,
        settledIndex: settledLeftIndex,
      },
    })

    yield context.record({
      type: "variable.set",
      locationKey: "shrink_left",
      payload: { name: "left", value: left, scope: "cocktail" },
    })

    yield context.record({
      type: "range.completed",
      locationKey: "shrink_left",
      payload: {
        sortedFromIndex: right + 1,
        sortedPrefixLength: left,
        settledIndex: settledLeftIndex,
      },
    })

    const converged = left >= right
    if (converged) {
      yield context.record({
        type: "range.completed",
        locationKey: "check_active_range",
        payload: {
          sortedFromIndex: 0,
          sortedPrefixLength: n,
          settledIndex: left,
        },
      })
    }

    yield context.record({
      type: "cycle.completed",
      locationKey: "check_active_range",
      payload: { cycleIndex, left, right, converged },
    })

    yield context.record({
      type: "checkpoint.created",
      locationKey: "check_active_range",
      payload: { reason: `Completed shaker cycle #${cycleIndex}` },
    })

    if (!converged) {
      yield context.record({
        type: "direction.changed",
        locationKey: "reset_forward_flag",
        payload: {
          fromDirection: "backward",
          toDirection: "forward",
          left,
          right,
        },
      })
    }
  }

  yield context.record({
    type: "execution.completed",
    locationKey: "return_array",
    payload: {
      summary: `Cocktail Shaker Sort complete: ${totalComparisons} comparisons, ${totalSwaps} swaps (${totalSwaps * 2} writes) across ${sweepIndex} sweeps${terminatedEarly ? " (early termination)" : " (boundaries converged)"}.`,
      completedIndices: working.map((_, idx) => idx),
    },
  })
}
