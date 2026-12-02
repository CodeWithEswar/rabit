import type {
  ArrayItemState,
  ExecutionContextInterface,
  MetricKey,
} from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import { computeInversionCount } from "./complexity"

export interface InsertionSortKernelResult {
  sortedItems: ArrayItemState[]
  comparisons: number
  shifts: number
  insertions: number
  writes: number
}

export interface InsertionSortKernelOptions {
  items: readonly ArrayItemState[]
  ctx: ExecutionContextInterface<ExecutionEvent>
  /** When false (nested execution inside Bucket Sort), skips execution.started/completed wrappers and parent range highlights. */
  emitLifecycleEvents?: boolean
  /** Remaps locationKeys for nested code synchronization (e.g., Bucket Sort local source ranges). */
  locationMap?: Readonly<Record<string, string>>
  /** Selects global array metric keys vs nested bucket metric accounting. */
  metricMode?: "standalone" | "nested-bucket"
}

function mapLoc(
  key: string,
  locationMap?: Readonly<Record<string, string>>,
): string {
  return locationMap?.[key] ?? key
}

/**
 * Shared stable shift-based Insertion Sort kernel reused by both standalone Insertion Sort
 * and Bucket Sort's nested local sorting stage.
 */
export function* executeInsertionSortKernel(
  options: InsertionSortKernelOptions,
): Generator<ExecutionEvent, InsertionSortKernelResult, void> {
  const {
    ctx,
    emitLifecycleEvents = true,
    locationMap,
    metricMode = "standalone",
  } = options
  const working = options.items.map((item) => ({ ...item }))
  const n = working.length
  const isNested = metricMode === "nested-bucket"

  let totalComparisons = 0
  let totalShifts = 0
  let totalInsertions = 0

  if (emitLifecycleEvents) {
    yield ctx.record({
      type: "execution.started",
      payload: {
        inputSummary: `${n} integers`,
        elementCount: n,
      },
      locationKey: mapLoc("initialize", locationMap),
    })

    yield ctx.record({
      type: "variable.set",
      payload: { name: "n", value: n, scope: "insertionSort" },
      locationKey: mapLoc("initialize", locationMap),
    })
  }

  if (n <= 1) {
    if (emitLifecycleEvents) {
      yield ctx.record({
        type: "variable.set",
        payload: { name: "sortedPrefixLength", value: n, scope: "insertionSort" },
        locationKey: mapLoc("initialize", locationMap),
      })
      if (n === 1) {
        yield ctx.record({
          type: "range.completed",
          payload: {
            sortedFromIndex: 0,
            settledIndex: 0,
            sortedPrefixLength: 1,
          },
          locationKey: mapLoc("return", locationMap),
        })
      }
      yield ctx.record({
        type: "execution.completed",
        payload: {
          summary:
            n === 0
              ? "Empty array is trivially sorted (0 comparisons, 0 shifts, 0 insertions)."
              : "Single-element array is already sorted (0 comparisons, 0 shifts, 0 insertions).",
          completedIndices: n === 1 ? [0] : [],
        },
        locationKey: mapLoc("return", locationMap),
      })
    }
    return {
      sortedItems: working,
      comparisons: 0,
      shifts: 0,
      insertions: 0,
      writes: 0,
    }
  }

  if (emitLifecycleEvents) {
    yield ctx.record({
      type: "variable.set",
      payload: { name: "sortedPrefixLength", value: 1, scope: "insertionSort" },
      locationKey: mapLoc("initialize", locationMap),
    })
    yield ctx.record({
      type: "range.completed",
      payload: {
        sortedFromIndex: n,
        settledIndex: 0,
        sortedPrefixLength: 1,
      },
      explanation: {
        key: "insertion.initial_prefix",
        summary: `Element at index [0] (${working[0]!.value}) forms the initial sorted prefix.`,
      },
      locationKey: mapLoc("initialize", locationMap),
    })
    yield ctx.record({
      type: "range.highlight",
      payload: {
        id: "sorted-prefix",
        start: 0,
        end: 0,
        label: "Sorted prefix",
        tone: "sorted",
      },
      locationKey: mapLoc("initialize", locationMap),
    })
    yield ctx.record({
      type: "range.highlight",
      payload: {
        id: "unprocessed",
        start: 1,
        end: n - 1,
        label: "Unprocessed",
        tone: "active",
      },
      locationKey: mapLoc("initialize", locationMap),
    })
  }

  const totalPossiblePasses = n - 1

  for (let i = 1; i < n; i++) {
    ctx.checkCancelled()
    const passNumber = i
    let comparisonsInPass = 0
    let shiftsInPass = 0

    yield ctx.record({
      type: "pass.started",
      payload: {
        passNumber,
        totalPossiblePasses,
        unsortedEndIndex: n - 1,
      },
      explanation: {
        key: "pass.started",
        summary: isNested
          ? `Local pass ${passNumber} of ${totalPossiblePasses}: process element at local index [${i}] (value ${working[i]!.value}).`
          : `Starting pass ${passNumber} of ${totalPossiblePasses}: process element at index [${i}] (value ${working[i]!.value}).`,
      },
      locationKey: mapLoc("outer_loop", locationMap),
    })

    if (!isNested) {
      yield ctx.record({
        type: "variable.set",
        payload: { name: "i", value: i, scope: "insertionSort" },
        locationKey: mapLoc("outer_loop", locationMap),
      })
      yield ctx.record({
        type: "pointer.move",
        payload: { name: "i", index: i, role: "boundary" },
        locationKey: mapLoc("outer_loop", locationMap),
      })
    }

    const keyItem = { ...working[i]! }
    const key = keyItem.value

    yield ctx.record({
      type: "key.extracted",
      payload: {
        passNumber,
        index: i,
        value: key,
        itemId: keyItem.id,
        initialIndex: keyItem.initialIndex,
      },
      metricDeltas: { reads: 1 },
      locationKey: mapLoc("extract_key", locationMap),
    })

    if (!isNested) {
      yield ctx.record({
        type: "variable.set",
        payload: { name: "key", value: key, scope: "insertionSort" },
        locationKey: mapLoc("extract_key", locationMap),
      })
      yield ctx.record({
        type: "variable.set",
        payload: { name: "holeIndex", value: i, scope: "insertionSort" },
        locationKey: mapLoc("extract_key", locationMap),
      })
    }

    let j = i - 1
    let currentHole = i

    if (!isNested) {
      yield ctx.record({
        type: "variable.set",
        payload: { name: "j", value: j, scope: "insertionSort" },
        locationKey: mapLoc("initialize_pointer", locationMap),
      })
      yield ctx.record({
        type: "variable.set",
        payload: { name: "a[j]", value: working[j]!.value, scope: "insertionSort" },
        locationKey: mapLoc("initialize_pointer", locationMap),
      })
      yield ctx.record({
        type: "pointer.move",
        payload: { name: "j", index: j, role: "secondary" },
        locationKey: mapLoc("initialize_pointer", locationMap),
      })
    }

    while (j >= 0) {
      ctx.checkCancelled()
      const predItem = working[j]!
      const predVal = predItem.value
      // Strict greater-than keeps equal keys in their encounter order (stable)
      const outcome: "lt" | "eq" | "gt" =
        predVal > key ? "gt" : predVal < key ? "lt" : "eq"
      const shouldShift = predVal > key
      comparisonsInPass += 1
      totalComparisons += 1

      const compareDeltas: Partial<Record<MetricKey, number>> = isNested
        ? { comparisons: 1, localComparisons: 1, reads: 1, iterations: 1 }
        : { comparisons: 1, reads: 1, iterations: 1 }

      yield ctx.record({
        type: "element.compare",
        payload: {
          leftIndex: j,
          rightIndex: currentHole,
          leftValue: predVal,
          rightValue: key,
          outcome,
        },
        metricDeltas: compareDeltas,
        explanation: {
          key: "element.compare",
          summary: isNested
            ? `Compare local[${j}] (${predVal}) with held key (${key}).`
            : `Comparing predecessor a[${j}] (${predVal}) with held key (${key}).`,
          detail: `${predVal} ${outcome === "gt" ? ">" : outcome === "lt" ? "<" : "="} ${key}`,
        },
        locationKey: mapLoc("compare_predecessor", locationMap),
      })

      yield ctx.record({
        type: "comparison.resolved",
        payload: {
          leftIndex: j,
          rightIndex: currentHole,
          leftValue: predVal,
          rightValue: key,
          swapRequired: shouldShift,
          mode: "insertion",
        },
        explanation: {
          key: "comparison.resolved",
          summary: shouldShift
            ? `${predVal} > ${key}: shift ${predVal} one position right.`
            : `${predVal} <= ${key}: stop shifting; insertion slot is [${j + 1}].`,
        },
        locationKey: mapLoc("compare_predecessor", locationMap),
      })

      if (!shouldShift) {
        break
      }

      const prevHole = currentHole
      working[j + 1] = { ...predItem }
      shiftsInPass += 1
      totalShifts += 1
      currentHole = j

      const shiftDeltas: Partial<Record<MetricKey, number>> = isNested
        ? { shifts: 1, localArrayWrites: 1, auxiliaryWrites: 1, reads: 1 }
        : { shifts: 1, writes: 1, reads: 1 }

      yield ctx.record({
        type: "element.shift",
        payload: {
          passNumber,
          fromIndex: j,
          toIndex: j + 1,
          value: predVal,
          itemId: predItem.id,
        },
        metricDeltas: shiftDeltas,
        locationKey: mapLoc("shift_element", locationMap),
      })

      yield ctx.record({
        type: "slot.moved",
        payload: {
          fromIndex: prevHole,
          toIndex: currentHole,
        },
        locationKey: mapLoc("shift_element", locationMap),
      })

      if (!isNested) {
        yield ctx.record({
          type: "variable.set",
          payload: { name: "holeIndex", value: currentHole, scope: "insertionSort" },
          locationKey: mapLoc("shift_element", locationMap),
        })
      }

      j -= 1

      if (!isNested) {
        yield ctx.record({
          type: "variable.set",
          payload: { name: "j", value: j, scope: "insertionSort" },
          locationKey: mapLoc("decrement_pointer", locationMap),
        })

        if (j >= 0) {
          yield ctx.record({
            type: "variable.set",
            payload: { name: "a[j]", value: working[j]!.value, scope: "insertionSort" },
            locationKey: mapLoc("decrement_pointer", locationMap),
          })
          yield ctx.record({
            type: "pointer.move",
            payload: { name: "j", index: j, role: "secondary" },
            locationKey: mapLoc("decrement_pointer", locationMap),
          })
        } else {
          yield ctx.record({
            type: "variable.set",
            payload: { name: "a[j]", value: "n/a (j = -1)", scope: "insertionSort" },
            locationKey: mapLoc("decrement_pointer", locationMap),
          })
        }
      }
    }

    const insertionIndex = j + 1
    const alreadyOrdered = shiftsInPass === 0
    const insertedAtStart = j < 0

    yield ctx.record({
      type: "insertion.position_found",
      payload: {
        passNumber,
        keyValue: key,
        insertionIndex,
        alreadyOrdered,
        insertedAtStart,
        predecessorValue: j >= 0 ? working[j]!.value : undefined,
      },
      explanation: {
        key: "insertion.position_found",
        summary: alreadyOrdered
          ? `Key ${key} is already in order at slot [${insertionIndex}] — 0 shifts required.`
          : insertedAtStart
            ? `Key ${key} is smaller than every predecessor — insert at slot [0].`
            : `${working[j]!.value} <= ${key}: confirmed insertion position at slot [${insertionIndex}].`,
      },
      locationKey: mapLoc("insert_key", locationMap),
    })

    if (!isNested) {
      yield ctx.record({
        type: "variable.set",
        payload: {
          name: "insertionIndex",
          value: insertionIndex,
          scope: "insertionSort",
        },
        locationKey: mapLoc("insert_key", locationMap),
      })
    }

    working[insertionIndex] = { ...keyItem }
    totalInsertions += 1

    const insertDeltas: Partial<Record<MetricKey, number>> = isNested
      ? { insertions: 1, localArrayWrites: 1, auxiliaryWrites: 1 }
      : { insertions: 1, writes: 1 }

    yield ctx.record({
      type: "key.inserted",
      payload: {
        passNumber,
        index: insertionIndex,
        originalPassIndex: i,
        value: key,
        itemId: keyItem.id,
        initialIndex: keyItem.initialIndex,
        comparisonsInPass,
        shiftsInPass,
        writesInPass: shiftsInPass + 1,
      },
      metricDeltas: insertDeltas,
      isCheckpointHint: !isNested,
      locationKey: mapLoc("insert_key", locationMap),
    })

    const sortedPrefixLength = i + 1
    if (!isNested) {
      yield ctx.record({
        type: "variable.set",
        payload: { name: "holeIndex", value: null, scope: "insertionSort" },
        locationKey: mapLoc("complete_pass", locationMap),
      })
      yield ctx.record({
        type: "variable.set",
        payload: {
          name: "sortedPrefixLength",
          value: sortedPrefixLength,
          scope: "insertionSort",
        },
        locationKey: mapLoc("complete_pass", locationMap),
      })
      yield ctx.record({
        type: "range.highlight",
        payload: {
          id: "sorted-prefix",
          start: 0,
          end: i,
          label: "Sorted prefix",
          tone: "sorted",
        },
        locationKey: mapLoc("complete_pass", locationMap),
      })
      if (i + 1 < n) {
        yield ctx.record({
          type: "range.highlight",
          payload: {
            id: "unprocessed",
            start: i + 1,
            end: n - 1,
            label: "Unprocessed",
            tone: "active",
          },
          locationKey: mapLoc("complete_pass", locationMap),
        })
      } else {
        yield ctx.record({
          type: "range.clear",
          payload: { id: "unprocessed" },
          locationKey: mapLoc("complete_pass", locationMap),
        })
      }
      yield ctx.record({
        type: "range.completed",
        payload: {
          sortedFromIndex: n,
          settledIndex: i,
          sortedPrefixLength,
        },
        explanation: {
          key: "range.completed",
          summary: `Sorted prefix now covers indices [0..${i}] (${sortedPrefixLength} elements).`,
        },
        locationKey: mapLoc("complete_pass", locationMap),
      })
    }

    yield ctx.record({
      type: "pass.completed",
      payload: {
        passNumber,
        swappedInPass: shiftsInPass > 0,
        sortedFromIndex: isNested ? sortedPrefixLength : n,
        sortedPrefixLength,
        shiftsInPass,
        comparisonsInPass,
        insertedKey: key,
        insertionIndex,
        snapshot: working.map((item) => item.value),
      },
      metricDeltas: isNested ? undefined : { passes: 1, completedPasses: 1 },
      explanation: {
        key: "pass.completed",
        summary: `Pass ${passNumber} completed: inserted ${key} at [${insertionIndex}] (${shiftsInPass} shift${shiftsInPass === 1 ? "" : "s"}, ${comparisonsInPass} cmp).`,
      },
      isCheckpointHint: true,
      locationKey: mapLoc("complete_pass", locationMap),
    })
  }

  if (emitLifecycleEvents) {
    yield ctx.record({
      type: "range.clear",
      payload: { id: "sorted-prefix" },
      locationKey: mapLoc("return", locationMap),
    })
    yield ctx.record({
      type: "variable.set",
      payload: { name: "insertionIndex", value: null, scope: "insertionSort" },
      locationKey: mapLoc("return", locationMap),
    })
    yield ctx.record({
      type: "execution.completed",
      payload: {
        summary: `Insertion Sort completed (${computeInversionCount(options.items.map((x) => x.value))} initial inversions): [${working.map((x) => x.value).join(", ")}].`,
        completedIndices: Array.from({ length: n }, (_, idx) => idx),
      },
      locationKey: mapLoc("return", locationMap),
    })
  }

  return {
    sortedItems: working,
    comparisons: totalComparisons,
    shifts: totalShifts,
    insertions: totalInsertions,
    writes: totalShifts + totalInsertions,
  }
}
