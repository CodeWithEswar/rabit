import type {
  ArrayItemState,
  ExecutionContextInterface,
} from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import { getGapGroups } from "./gap-groups"
import {
  GAP_STRATEGY_INFO,
  generateGapSequence,
  normalizeGapStrategy,
} from "./gap-sequences"
import { validateGapSequence } from "./gap-validation"
import { verifyGapSortedInvariant } from "./invariants"
import { SHELL_SORT_INPUT_LIMITS, type ShellSortInput } from "./schema"

function resolveEffectiveGaps(
  n: number,
  strategy: ReturnType<typeof normalizeGapStrategy>,
  customGaps?: readonly number[],
): number[] {
  const generated = generateGapSequence(n, strategy, customGaps)
  const validation = validateGapSequence(generated, n)
  if (!validation.ok) {
    throw new Error(validation.error)
  }
  return validation.gaps
}

export function* executeShellSort(
  input: ShellSortInput,
  context: ExecutionContextInterface<ExecutionEvent>,
  variant?: string,
): Generator<ExecutionEvent, void, void> {
  const values = input.values
  const n = values.length

  if (n > SHELL_SORT_INPUT_LIMITS.maxArrayLength) {
    throw new Error(
      `Shell Sort supports at most ${SHELL_SORT_INPUT_LIMITS.maxArrayLength} elements (received ${n}).`,
    )
  }
  for (let idx = 0; idx < n; idx++) {
    const val = values[idx]!
    if (
      !Number.isSafeInteger(val) ||
      val < SHELL_SORT_INPUT_LIMITS.minValue ||
      val > SHELL_SORT_INPUT_LIMITS.maxValue
    ) {
      throw new Error(
        `Element at index ${idx} (${String(val)}) must be an integer within [${SHELL_SORT_INPUT_LIMITS.minValue}, ${SHELL_SORT_INPUT_LIMITS.maxValue}].`,
      )
    }
  }

  const strategy = normalizeGapStrategy(variant)
  if (strategy === "custom" && input.gaps === undefined) {
    throw new Error(
      "Custom gap strategy requires a validated gap sequence (for example: [4, 2, 1]).",
    )
  }

  const gaps = resolveEffectiveGaps(n, strategy, input.gaps)
  const strategyMeta = GAP_STRATEGY_INFO[strategy]

  const working: ArrayItemState[] = values.map((value, idx) => ({
    id: `el-${idx}`,
    value,
    initialIndex: idx,
  }))

  let totalComparisons = 0
  let totalShifts = 0
  let totalInsertions = 0
  let totalWrites = 0
  let totalReads = 0
  let globalShiftDistance = 0
  let globalMaxShiftDistance = 0

  yield context.record({
    type: "execution.started",
    locationKey: "validate_input",
    payload: {
      elementCount: n,
      inputSummary: `${n} items (${strategyMeta.shortLabel}${gaps.length > 0 ? ` gaps [${gaps.join(", ")}]` : " []"})`,
    },
  })

  yield context.record({
    type: "gap.sequence_generated",
    locationKey: "generate_gap_sequence",
    payload: {
      strategy,
      gapSequence: [...gaps],
      elementCount: n,
      formula: strategyMeta.formula,
    },
    explanation: {
      key: "gap.sequence_generated",
      summary: `Gap schedule (${strategyMeta.shortLabel}): [${gaps.join(", ")}]`,
      detail: strategyMeta.formula,
    },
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
      type: "execution.early_exit",
      locationKey: "return_array",
      payload: {
        passNumber: 0,
        comparisonsSavedVsStandard: 0,
        reason: n === 0 ? "Empty array is already sorted." : "Single element is trivially sorted.",
      },
    })
    yield context.record({
      type: "execution.completed",
      locationKey: "return_array",
      metricDeltas: {
        iterations: 1,
      },
      payload: {
        summary: n === 0 ? "Empty array is trivially sorted." : `Singleton [${working[0]!.value}] is trivially sorted.`,
        completedIndices: working.map((_, idx) => idx),
      },
    })
    return
  }

  for (let gapIndex = 0; gapIndex < gaps.length; gapIndex++) {
    context.checkCancelled()
    const gap = gaps[gapIndex]!
    let gapComparisons = 0
    let gapShifts = 0
    let gapWrites = 0
    let gapInsertions = 0
    let gapShiftDistance = 0
    let gapMaxShiftDistance = 0

    yield context.record({
      type: "gap.pass_started",
      locationKey: "gap_loop",
      payload: {
        gap,
        gapIndex,
        totalGapPasses: gaps.length,
        elementCount: n,
      },
      explanation: {
        key: "gap.pass_started",
        summary: `Gap pass ${gapIndex + 1}/${gaps.length}: h = ${gap}`,
        detail: `Sorting ${gap} interleaved congruence group(s) with gap stride ${gap}.`,
      },
    })

    const rawGroups = getGapGroups(n, gap)
    const groups = rawGroups.map((indices, remainder) => ({
      remainder,
      indices,
      sorted: indices.length <= 1,
    }))

    yield context.record({
      type: "gap.groups_initialized",
      locationKey: "gap_loop",
      payload: {
        gap,
        groups,
      },
    })

    yield context.record({
      type: "variable.set",
      locationKey: "gap_loop",
      payload: {
        name: "gap",
        value: gap,
      },
    })

    for (let i = gap; i < n; i++) {
      context.checkCancelled()
      const remainderGroup = i % gap
      const key = working[i]!
      totalReads += 1

      yield context.record({
        type: "insertion.started",
        locationKey: "insertion_loop",
        metricDeltas: {
          iterations: 1,
        },
        payload: {
          gap,
          i,
          remainderGroup,
          value: key.value,
          itemId: key.id,
        },
      })

      yield context.record({
        type: "pointer.move",
        locationKey: "insertion_loop",
        payload: {
          name: "i",
          index: i,
          role: "primary",
        },
      })

      yield context.record({
        type: "key.extracted",
        locationKey: "extract_key",
        metricDeltas: {
          reads: 1,
        },
        payload: {
          passNumber: totalInsertions + 1,
          index: i,
          value: key.value,
          itemId: key.id,
          initialIndex: key.initialIndex,
        },
        explanation: {
          key: "key.extracted",
          summary: `Extract key = ${key.value}#${key.initialIndex} from a[${i}] (Group G${remainderGroup}).`,
          detail: `Logical hole opens at index ${i} while j tracks candidate insertion slots stride-${gap} left.`,
        },
      })

      let j = i
      let comparisonsInInsertion = 0
      let shiftsInInsertion = 0

      yield context.record({
        type: "pointer.move",
        locationKey: "initialize_j",
        payload: {
          name: "j",
          index: j,
          role: "secondary",
        },
      })

      while (j >= gap) {
        context.checkCancelled()
        const leftIdx = j - gap
        const leftItem = working[leftIdx]!
        totalReads += 1
        totalComparisons += 1
        gapComparisons += 1
        comparisonsInInsertion += 1

        const shiftRequired = leftItem.value > key.value
        const outcome =
          leftItem.value > key.value
            ? "gt"
            : leftItem.value < key.value
              ? "lt"
              : "eq"

        yield context.record({
          type: "element.compare",
          locationKey: "compare_gap_element",
          metricDeltas: {
            reads: 1,
            comparisons: 1,
          },
          payload: {
            leftIndex: leftIdx,
            rightIndex: j,
            leftValue: leftItem.value,
            rightValue: key.value,
            outcome,
          },
          explanation: {
            key: "element.compare",
            summary: `Compare a[${leftIdx}] (${leftItem.value}) > key (${key.value}) [gap = ${gap}]: ${shiftRequired ? "True — shift right" : "False — stop scan"}.`,
            detail: `Gapped predecessor is ${gap} slots left of logical hole [${j}].`,
          },
        })

        yield context.record({
          type: "comparison.resolved",
          locationKey: shiftRequired ? "shift_gap_element" : "check_gap_boundary",
          payload: {
            leftIndex: leftIdx,
            rightIndex: j,
            leftValue: leftItem.value,
            rightValue: key.value,
            swapRequired: shiftRequired,
            mode: "shell",
          },
        })

        if (!shiftRequired) {
          break
        }

        working[j] = leftItem
        totalShifts += 1
        totalWrites += 1
        gapShifts += 1
        gapWrites += 1
        shiftsInInsertion += 1
        gapShiftDistance += gap
        gapMaxShiftDistance = Math.max(gapMaxShiftDistance, gap)
        globalShiftDistance += gap
        globalMaxShiftDistance = Math.max(globalMaxShiftDistance, gap)

        yield context.record({
          type: "element.shift",
          locationKey: "shift_gap_element",
          metricDeltas: {
            shifts: 1,
            writes: 1,
          },
          payload: {
            passNumber: totalInsertions + 1,
            fromIndex: leftIdx,
            toIndex: j,
            value: leftItem.value,
            itemId: leftItem.id,
          },
          explanation: {
            key: "element.shift",
            summary: `Shift a[${leftIdx}] (${leftItem.value}) -> a[${j}] across gap ${gap}.`,
            detail: `Distance ${gap} shift clears the open insertion hole at [${leftIdx}].`,
          },
        })

        const nextJ = j - gap
        j = nextJ

        yield context.record({
          type: "hole.moved",
          locationKey: "move_j_by_gap",
          payload: {
            gap,
            fromIndex: j + gap,
            toIndex: j,
            nextJ: j,
          },
        })

        yield context.record({
          type: "pointer.move",
          locationKey: "move_j_by_gap",
          payload: {
            name: "j",
            index: j,
            role: "secondary",
          },
        })
      }

      working[j] = key
      totalWrites += 1
      gapWrites += 1
      totalInsertions += 1
      gapInsertions += 1

      yield context.record({
        type: "key.inserted",
        locationKey: "insert_key",
        metricDeltas: {
          writes: 1,
          insertions: 1,
        },
        payload: {
          passNumber: totalInsertions,
          index: j,
          originalPassIndex: i,
          value: key.value,
          itemId: key.id,
          initialIndex: key.initialIndex,
          comparisonsInPass: comparisonsInInsertion,
          shiftsInPass: shiftsInInsertion,
          writesInPass: shiftsInInsertion + 1,
        },
        explanation: {
          key: "key.inserted",
          summary: `Insert held key ${key.value} into logical hole a[${j}].`,
          detail: `${shiftsInInsertion} gapped shift(s) and ${comparisonsInInsertion} comparison(s) in G${remainderGroup}.`,
        },
      })

      yield context.record({
        type: "insertion.completed",
        locationKey: "complete_insertion",
        payload: {
          gap,
          i,
          insertionIndex: j,
          remainderGroup,
          keyValue: key.value,
          itemId: key.id,
          comparisonsInInsertion,
          shiftsInInsertion,
          writesInInsertion: shiftsInInsertion + 1,
          completedInsertions: totalInsertions,
        },
      })
    }

    const invariant = verifyGapSortedInvariant(working, gap)
    if (!invariant.passed) {
      throw new Error(
        `Shell Sort invariant violation after gap=${gap} at pair ${String(invariant.failingPair)}.`,
      )
    }

    yield context.record({
      type: "gap.pass_completed",
      locationKey: "complete_gap_pass",
      payload: {
        gap,
        gapIndex,
        totalGapPasses: gaps.length,
        comparisons: gapComparisons,
        shifts: gapShifts,
        writes: gapWrites,
        insertions: gapInsertions,
        totalShiftDistance: gapShiftDistance,
        maxShiftDistance: gapMaxShiftDistance,
        values: working.map((item) => item.value),
        itemIds: working.map((item) => item.id),
        gapSortedVerified: invariant.passed,
      },
      explanation: {
        key: "gap.pass_completed",
        summary: `Gap h = ${gap} pass complete: ${gapComparisons} cmp, ${gapShifts} shifts (h-sorted verified).`,
        detail: `Every pair separated by stride ${gap} satisfies a[k - ${gap}] <= a[k].`,
      },
    })

    yield context.record({
      type: "checkpoint.created",
      locationKey: "complete_gap_pass",
      payload: {
        reason: `Completed gap h = ${gap}`,
      },
    })

    const nextGap = gapIndex + 1 < gaps.length ? gaps[gapIndex + 1]! : null
    yield context.record({
      type: "gap.reduced",
      locationKey: "gap_loop",
      payload: {
        previousGap: gap,
        nextGap,
        remainingGaps: gaps.slice(gapIndex + 1),
      },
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
      summary: `Shell Sort complete: ${totalComparisons} comparisons, ${totalShifts} shifts (${totalWrites} writes, ${totalReads} reads, max gap ${globalMaxShiftDistance}, ${globalShiftDistance} total distance), 0 swaps.`,
      completedIndices: working.map((_, idx) => idx),
    },
    explanation: {
      key: "execution.completed",
      summary: `Shell Sort complete: ${totalComparisons} comparisons, ${totalShifts} shifts (${totalWrites} writes), 0 swaps.`,
      detail: `Gap schedule [${gaps.join(" -> ")}] (${globalShiftDistance} total distance, ${totalReads} reads) verified h-sorted after every pass.`,
    },
  })
}
