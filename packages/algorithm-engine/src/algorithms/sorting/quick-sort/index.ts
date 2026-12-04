import type {
  AlgorithmDefinition,
  ArrayItemState,
  ExecutionContextInterface,
  UniversalVisualizationState,
} from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  applyUniversalEvent,
  createInitialArrayState,
} from "../../../core/state-reducer"
import {
  PIVOT_STRATEGY_METADATA,
  type PivotStrategy,
} from "../../../structures/partition/partition-state"
import { runThreeWayPartitionKernel } from "../../../structures/arrays/three-way-partition"
import {
  createRecursionFrameId,
  type RecursionBranchSide,
} from "../../../structures/recursion/call-frame"
import { createNumericArraySchema } from "../../../validation/input-validation"
import {
  computeTheoreticalQuickSortMetrics,
  QUICK_SORT_CHALLENGE_INPUT,
  QUICK_SORT_DUPLICATE_INPUT,
  QUICK_SORT_GUIDED_INPUT,
  QUICK_SORT_STABILITY_INPUT,
  QUICK_VS_MERGE_COMPARISON_ROWS,
} from "./complexity"
import {
  QUICK_SORT_LEARNING_METADATA,
  QUICK_SORT_PRACTICE_QUESTIONS,
} from "./learning"
import {
  resolvePivotStrategy,
  selectPivotForRange,
} from "./pivot-strategies"
import { getQuickSortSourceCode } from "./source-code"

export {
  computeTheoreticalQuickSortMetrics,
  getQuickSortSourceCode,
  QUICK_SORT_CHALLENGE_INPUT,
  QUICK_SORT_DUPLICATE_INPUT,
  QUICK_SORT_GUIDED_INPUT,
  QUICK_SORT_LEARNING_METADATA,
  QUICK_SORT_PRACTICE_QUESTIONS,
  QUICK_SORT_STABILITY_INPUT,
  QUICK_VS_MERGE_COMPARISON_ROWS,
  resolvePivotStrategy,
}
export type { QuickSortTheoreticalMetrics, QuickVsMergeComparisonRow } from "./complexity"
export type { QuickSortPracticeQuestion } from "./learning"

export interface QuickSortInput {
  values: number[]
}

export const quickSortInputSchema = createNumericArraySchema({
  minLength: 0,
  maxLength: 128,
  minValue: -999,
  maxValue: 999,
  integerOnly: true,
})

function* executeQuickSort(
  input: QuickSortInput,
  ctx: ExecutionContextInterface<ExecutionEvent>,
  variant?: string,
): Generator<ExecutionEvent, void, void> {
  const strategy: PivotStrategy = resolvePivotStrategy(variant)
  const strategyMeta = PIVOT_STRATEGY_METADATA[strategy]
  const items: ArrayItemState[] = input.values.map((value, idx) => ({
    id: `el-${idx}`,
    value,
    initialIndex: idx,
  }))
  const n = items.length

  yield ctx.record({
    type: "execution.started",
    payload: {
      inputSummary: `${n} integer(s) · pivot strategy: ${strategyMeta.label} · Lomuto [lo, hi)`,
      elementCount: n,
    },
    locationKey: "enter_function",
  })

  yield ctx.record({
    type: "variable.set",
    payload: { name: "n", value: n, scope: "quickSort" },
    locationKey: "enter_function",
  })
  yield ctx.record({
    type: "variable.set",
    payload: { name: "pivotStrategy", value: strategyMeta.label, scope: "quickSort" },
    locationKey: "enter_function",
  })

  function swapItems(x: number, y: number) {
    const tmp = items[x]!
    items[x] = items[y]!
    items[y] = tmp
  }

  function* sort(
    lo: number,
    hi: number,
    depth: number,
    parentId: string | null,
    side: RecursionBranchSide,
  ): Generator<ExecutionEvent, void, void> {
    ctx.checkCancelled()
    const frameId = createRecursionFrameId("quickSort", depth, lo, hi, side)
    const subValues = items.slice(lo, hi).map((item) => item.value)

    yield ctx.record({
      type: "recursion.entered",
      payload: {
        frameId,
        parentId,
        depth,
        functionName: "quickSort",
        lo,
        hi,
        values: subValues,
        side,
      },
      isCheckpointHint: true,
      locationKey: "enter_function",
    })

    yield ctx.record({
      type: "range.highlight",
      payload: {
        id: "active-range",
        start: lo,
        end: hi,
        label: `Active [${lo}, ${hi})`,
        tone: "active",
      },
      locationKey: "enter_function",
    })

    yield ctx.record({
      type: "variable.set",
      payload: { name: "lo", value: lo, scope: "quickSort" },
      locationKey: "enter_function",
    })
    yield ctx.record({
      type: "variable.set",
      payload: { name: "hi", value: hi, scope: "quickSort" },
      locationKey: "enter_function",
    })
    yield ctx.record({
      type: "variable.set",
      payload: { name: "depth", value: depth, scope: "quickSort" },
      locationKey: "enter_function",
    })

    if (hi - lo <= 1) {
      yield ctx.record({
        type: "recursion.base_case",
        payload: { frameId, lo, hi, value: subValues[0] },
        isCheckpointHint: true,
        locationKey: "base_case",
      })
      yield ctx.record({
        type: "recursion.returned",
        payload: {
          frameId,
          parentId,
          depth,
          lo,
          hi,
          sortedValues: subValues,
        },
        isCheckpointHint: true,
        locationKey: "base_case",
      })
      return
    }

    yield ctx.record({
      type: "partition.started",
      payload: { frameId, lo, hi, strategy },
      locationKey: "select_pivot",
    })

    const selection = yield* selectPivotForRange(
      items,
      lo,
      hi,
      depth,
      frameId,
      strategy,
      ctx,
    )

    yield ctx.record({
      type: "variable.set",
      payload: {
        name: "pivot",
        value: selection.pivotValue,
        scope: "partition",
      },
      locationKey: "select_pivot",
    })

    if (strategy === "three-way") {
      const pivotVal = selection.pivotValue
      let partitionSwaps = 0
      let partitionComparisons = 0

      yield ctx.record({
        type: "pointer.initialized",
        payload: {
          frameId,
          i: lo,
          j: lo,
          lo,
          hi,
          pivotIndex: lo,
        },
        locationKey: "initialize_boundary",
      })

      const threeWayResult = yield* runThreeWayPartitionKernel({
        items,
        lo,
        hi,
        pivot: pivotVal,
        emitEvents: true,
        context: ctx,
        *onStep(step) {
          ctx.checkCancelled()
          const cmpCount = step.metricDeltas.totalValueComparisons ?? 1
          partitionComparisons += cmpCount
          const outcome: "lt" | "eq" | "gt" =
            step.classification === "less"
              ? "lt"
              : step.classification === "equal"
                ? "eq"
                : "gt"
          const scanIdx = step.activeIndex ?? step.mid
          const scannedValue = step.activeValue ?? pivotVal

          yield ctx.record({
            type: "pointer.move",
            payload: { name: "j", index: scanIdx, role: "primary" },
            locationKey: "advance_scan",
          })

          yield ctx.record({
            type: "element.compare",
            payload: {
              leftIndex: scanIdx,
              rightIndex: lo,
              leftValue: scannedValue,
              rightValue: pivotVal,
              outcome,
            },
            metricDeltas: { comparisons: cmpCount, reads: 1 },
            locationKey: "compare_element",
            explanation: {
              key: "element.compare",
              summary: step.detail,
            },
          })

          if (step.swapInfo && !step.swapInfo.skipped) {
            partitionSwaps += 1
            const { a, b } = step.swapInfo
            // runThreeWayPartitionKernel already swapped items[a] and items[b],
            // so pre-swap values are at swapped positions in elementsSnapshot.
            yield ctx.record({
              type: "element.swap",
              payload: {
                leftIndex: a,
                rightIndex: b,
                leftValue: step.elementsSnapshot[b]!.value,
                rightValue: step.elementsSnapshot[a]!.value,
              },
              metricDeltas: { swaps: 1, writes: 2 },
              locationKey: "swap_elements",
              explanation: {
                key: "element.swap",
                summary: step.swapInfo.note,
              },
            })
          } else if (step.swapInfo?.skipped) {
            yield ctx.record({
              type: "swap.skipped",
              payload: {
                passNumber: depth + 1,
                index: step.swapInfo.a,
                value: scannedValue,
                reason: step.swapInfo.note,
              },
              locationKey: "swap_elements",
            })
          }
        },
      })

      const { low, mid } = threeWayResult
      const leftSize = low - lo
      const rightSize = hi - mid
      const denom = leftSize + rightSize
      const balanceScore =
        denom > 0 ? Number(((2 * Math.min(leftSize, rightSize)) / denom).toFixed(3)) : 1

      yield ctx.record({
        type: "partition.completed",
        payload: {
          frameId,
          depth,
          strategy,
          lo,
          hi,
          pivotIndex: low,
          pivotValue: pivotVal,
          pivotElementId: selection.pivotElementId,
          leftSize,
          rightSize,
          balanceScore,
          comparisons: partitionComparisons,
          swaps: partitionSwaps,
        },
        isCheckpointHint: true,
        locationKey: "return_partition_index",
      })

      // Left recursion [lo, low) strictly less than pivot
      const leftChildId = createRecursionFrameId(
        "quickSort",
        depth + 1,
        lo,
        low,
        "left",
      )
      yield ctx.record({
        type: "recursion.child_started",
        payload: {
          parentId: frameId,
          childId: leftChildId,
          branch: "left",
          lo,
          hi: low,
        },
        locationKey: "recurse_left",
      })
      yield* sort(lo, low, depth + 1, frameId, "left")
      yield ctx.record({
        type: "recursion.child_completed",
        payload: {
          parentId: frameId,
          childId: leftChildId,
          branch: "left",
          lo,
          hi: low,
        },
        locationKey: "recurse_left",
      })

      // Right recursion [mid, hi) strictly greater than pivot; [low, mid) equal keys are skipped
      const rightChildId = createRecursionFrameId(
        "quickSort",
        depth + 1,
        mid,
        hi,
        "right",
      )
      yield ctx.record({
        type: "recursion.child_started",
        payload: {
          parentId: frameId,
          childId: rightChildId,
          branch: "right",
          lo: mid,
          hi,
        },
        locationKey: "recurse_right",
      })
      yield* sort(mid, hi, depth + 1, frameId, "right")
      yield ctx.record({
        type: "recursion.child_completed",
        payload: {
          parentId: frameId,
          childId: rightChildId,
          branch: "right",
          lo: mid,
          hi,
        },
        locationKey: "recurse_right",
      })

      yield ctx.record({
        type: "recursion.returned",
        payload: {
          frameId,
          parentId,
          depth,
          lo,
          hi,
          sortedValues: items.slice(lo, hi).map((x) => x.value),
        },
        isCheckpointHint: true,
        locationKey: "return",
      })
      return
    }

    const storageIdx = hi - 1
    let partitionSwaps = 0
    let partitionComparisons = 0

    if (selection.pivotIndex !== storageIdx) {
      const movedFrom = selection.pivotIndex
      swapItems(movedFrom, storageIdx)
      partitionSwaps += 1
      yield ctx.record({
        type: "pivot.relocated",
        payload: {
          frameId,
          fromIndex: movedFrom,
          toIndex: storageIdx,
          pivotValue: selection.pivotValue,
          pivotElementId: selection.pivotElementId,
          relocated: true,
        },
        metricDeltas: { swaps: 1, pivotRelocations: 1, writes: 2 },
        locationKey: "relocate_pivot",
      })
    } else {
      yield ctx.record({
        type: "pivot.relocated",
        payload: {
          frameId,
          fromIndex: storageIdx,
          toIndex: storageIdx,
          pivotValue: selection.pivotValue,
          pivotElementId: selection.pivotElementId,
          relocated: false,
        },
        locationKey: "relocate_pivot",
      })
    }

    let i = lo
    const pivotVal = items[storageIdx]!.value

    yield ctx.record({
      type: "pointer.initialized",
      payload: {
        frameId,
        i,
        j: lo,
        lo,
        hi,
        pivotIndex: storageIdx,
      },
      locationKey: "initialize_boundary",
    })
    yield ctx.record({
      type: "variable.set",
      payload: { name: "i", value: i, scope: "partition" },
      locationKey: "initialize_boundary",
    })

    for (let j = lo; j < storageIdx; j++) {
      ctx.checkCancelled()

      if (j > lo) {
        yield ctx.record({
          type: "pointer.move",
          payload: { name: "j", index: j, role: "primary" },
          locationKey: "advance_scan",
        })
      }
      yield ctx.record({
        type: "variable.set",
        payload: { name: "j", value: j, scope: "partition" },
        locationKey: "scan_loop",
      })

      const scannedItem = items[j]!
      const outcome: "lt" | "eq" | "gt" =
        scannedItem.value < pivotVal
          ? "lt"
          : scannedItem.value === pivotVal
            ? "eq"
            : "gt"
      const lePivot = scannedItem.value <= pivotVal
      partitionComparisons += 1

      yield ctx.record({
        type: "element.compare",
        payload: {
          leftIndex: j,
          rightIndex: storageIdx,
          leftValue: scannedItem.value,
          rightValue: pivotVal,
          outcome,
        },
        metricDeltas: { comparisons: 1, reads: 2 },
        locationKey: "compare_element",
        explanation: {
          key: "element.compare",
          summary: `${scannedItem.value} <= ${pivotVal} -> ${lePivot ? "True" : "False"} (scan j = [${j}]).`,
        },
      })

      yield ctx.record({
        type: "comparison.resolved",
        payload: {
          leftIndex: j,
          rightIndex: storageIdx,
          leftValue: scannedItem.value,
          rightValue: pivotVal,
          swapRequired: lePivot,
          mode: "quick",
        },
        locationKey: "compare_element",
        explanation: {
          key: "comparison.resolved",
          summary: lePivot
            ? `${scannedItem.value} <= ${pivotVal} -> True: move ${scannedItem.value} into left partition and advance boundary i.`
            : `${scannedItem.value} <= ${pivotVal} -> False: keep ${scannedItem.value} in greater-than-pivot region.`,
        },
      })

      if (lePivot) {
        if (i !== j) {
          const leftBefore = items[i]!.value
          const rightBefore = items[j]!.value
          swapItems(i, j)
          partitionSwaps += 1
          yield ctx.record({
            type: "element.swap",
            payload: {
              leftIndex: i,
              rightIndex: j,
              leftValue: leftBefore,
              rightValue: rightBefore,
            },
            metricDeltas: { swaps: 1, writes: 2 },
            locationKey: "swap_elements",
            explanation: {
              key: "element.swap",
              summary: `Swap indices [${i}] (${leftBefore}) and [${j}] (${rightBefore}) into left partition.`,
            },
          })
        } else {
          yield ctx.record({
            type: "swap.skipped",
            payload: {
              passNumber: depth + 1,
              index: i,
              value: scannedItem.value,
              reason: `Self-swap skipped at index [${i}]: ${scannedItem.value} already sits in the <= pivot prefix.`,
            },
            locationKey: "swap_elements",
          })
        }

        const includedVal = items[i]!.value
        const prevI = i
        i += 1
        yield ctx.record({
          type: "partition.boundary_moved",
          payload: {
            frameId,
            previousI: prevI,
            nextI: i,
            includedIndex: prevI,
            includedValue: includedVal,
            pivotValue: pivotVal,
          },
          locationKey: "advance_boundary",
        })
        yield ctx.record({
          type: "variable.set",
          payload: { name: "i", value: i, scope: "partition" },
          locationKey: "advance_boundary",
        })
      }
    }

    yield ctx.record({
      type: "partition.scan_completed",
      payload: {
        frameId,
        lo,
        hi,
        boundaryIndex: i,
        pivotIndex: storageIdx,
        pivotValue: pivotVal,
      },
      locationKey: "place_pivot",
    })

    const placementRequired = i !== storageIdx
    yield ctx.record({
      type: "pivot.placement_started",
      payload: {
        frameId,
        fromIndex: storageIdx,
        toIndex: i,
        pivotValue: pivotVal,
        pivotElementId: selection.pivotElementId,
        swapRequired: placementRequired,
      },
      locationKey: "place_pivot",
    })

    if (placementRequired) {
      const beforeAtI = items[i]!.value
      const beforeAtPivot = items[storageIdx]!.value
      swapItems(i, storageIdx)
      partitionSwaps += 1
      yield ctx.record({
        type: "element.swap",
        payload: {
          leftIndex: i,
          rightIndex: storageIdx,
          leftValue: beforeAtI,
          rightValue: beforeAtPivot,
        },
        metricDeltas: { swaps: 1, partitionPlacements: 1, writes: 2 },
        locationKey: "place_pivot",
        explanation: {
          key: "element.swap",
          summary: `Final pivot swap: place ${beforeAtPivot} into index [${i}] (moved ${beforeAtI} to [${storageIdx}]).`,
        },
      })
    } else {
      yield ctx.record({
        type: "swap.skipped",
        payload: {
          passNumber: depth + 1,
          index: i,
          value: pivotVal,
          reason: `Self-swap skipped: pivot ${pivotVal} already rests at final boundary index [${i}].`,
        },
        locationKey: "place_pivot",
      })
    }

    const p = i
    const leftSize = p - lo
    const rightSize = hi - p - 1
    const denom = leftSize + rightSize
    const balanceScore =
      denom > 0 ? Number(((2 * Math.min(leftSize, rightSize)) / denom).toFixed(3)) : 1

    yield ctx.record({
      type: "pivot.finalized",
      payload: {
        frameId,
        finalIndex: p,
        pivotValue: pivotVal,
        pivotElementId: selection.pivotElementId,
        leftLo: lo,
        leftHi: p,
        rightLo: p + 1,
        rightHi: hi,
        depth,
      },
      isCheckpointHint: true,
      locationKey: "return_partition_index",
    })

    yield ctx.record({
      type: "partition.completed",
      payload: {
        frameId,
        depth,
        strategy,
        lo,
        hi,
        pivotIndex: p,
        pivotValue: pivotVal,
        pivotElementId: selection.pivotElementId,
        leftSize,
        rightSize,
        balanceScore,
        comparisons: partitionComparisons,
        swaps: partitionSwaps,
      },
      isCheckpointHint: true,
      locationKey: "return_partition_index",
    })

    // Left recursion [lo, p)
    const leftChildId = createRecursionFrameId(
      "quickSort",
      depth + 1,
      lo,
      p,
      "left",
    )
    yield ctx.record({
      type: "recursion.child_started",
      payload: {
        parentId: frameId,
        childId: leftChildId,
        branch: "left",
        lo,
        hi: p,
      },
      locationKey: "recurse_left",
    })
    yield* sort(lo, p, depth + 1, frameId, "left")
    yield ctx.record({
      type: "recursion.child_completed",
      payload: {
        parentId: frameId,
        childId: leftChildId,
        branch: "left",
        lo,
        hi: p,
      },
      locationKey: "recurse_left",
    })

    // Right recursion [p + 1, hi)
    const rightChildId = createRecursionFrameId(
      "quickSort",
      depth + 1,
      p + 1,
      hi,
      "right",
    )
    yield ctx.record({
      type: "recursion.child_started",
      payload: {
        parentId: frameId,
        childId: rightChildId,
        branch: "right",
        lo: p + 1,
        hi,
      },
      locationKey: "recurse_right",
    })
    yield* sort(p + 1, hi, depth + 1, frameId, "right")
    yield ctx.record({
      type: "recursion.child_completed",
      payload: {
        parentId: frameId,
        childId: rightChildId,
        branch: "right",
        lo: p + 1,
        hi,
      },
      locationKey: "recurse_right",
    })

    yield ctx.record({
      type: "recursion.returned",
      payload: {
        frameId,
        parentId,
        depth,
        lo,
        hi,
        sortedValues: items.slice(lo, hi).map((x) => x.value),
      },
      isCheckpointHint: true,
      locationKey: "return",
    })
  }

  yield* sort(0, n, 0, null, "root")

  yield ctx.record({
    type: "range.clear",
    payload: { id: "active-range" },
    locationKey: "return",
  })

  yield ctx.record({
    type: "execution.completed",
    payload: {
      summary: `Quick Sort (${strategyMeta.label}) completed: [${items.map((x) => x.value).join(", ")}].`,
      completedIndices: Array.from({ length: n }, (_, idx) => idx),
    },
    locationKey: "return",
  })
}

export const quickSortAlgorithm: AlgorithmDefinition<
  QuickSortInput,
  UniversalVisualizationState,
  ExecutionEvent
> = {
  id: "quick-sort",
  version: 1,
  isFixture: false,
  name: "Quick Sort",
  category: "sorting",
  description:
    "Choose a pivot, partition elements around it using half-open Lomuto scans, and recursively sort the remaining ranges.",
  difficulty: "intermediate",
  inputSchema: quickSortInputSchema,
  defaultInput: { values: [...QUICK_SORT_GUIDED_INPUT] },
  defaultVariant: "last",
  variants: [
    {
      id: "last",
      label: "Last element pivot",
      description: PIVOT_STRATEGY_METADATA.last.summary,
    },
    {
      id: "first",
      label: "First element pivot",
      description: PIVOT_STRATEGY_METADATA.first.summary,
    },
    {
      id: "middle",
      label: "Middle element pivot",
      description: PIVOT_STRATEGY_METADATA.middle.summary,
    },
    {
      id: "random",
      label: "Random pivot (seeded)",
      description: PIVOT_STRATEGY_METADATA.random.summary,
    },
    {
      id: "median-of-three",
      label: "Median-of-three pivot",
      description: PIVOT_STRATEGY_METADATA["median-of-three"].summary,
    },
    {
      id: "three-way",
      label: "Three-way (DNF) pivot",
      description: PIVOT_STRATEGY_METADATA["three-way"].summary,
    },
  ],
  inputFields: [
    {
      kind: "array",
      key: "values",
      label: "Array integers",
      description: "Comma-separated integers (-999 to 999, 0 to 128 items).",
      minLength: 0,
      maxLength: 128,
      minValue: -999,
      maxValue: 999,
    },
  ],
  supportedPresets: [
    "balanced-partition",
    "unbalanced-partition",
    "random",
    "ascending",
    "descending",
    "nearly-sorted",
    "duplicate-stability",
    "all-equal",
    "few-unique",
    "alternating",
    "negative",
    "mixed",
  ],
  limits: {
    minArrayLength: 0,
    maxArrayLength: 128,
    maxTraceEvents: 100_000,
  },
  rendererId: "partition-regions",
  supportedRenderers: [
    "partition-regions",
    "array-bars",
    "array-cells",
    "recursion-tree",
    "call-stack",
  ],
  metricKeys: [
    "comparisons",
    "swaps",
    "completedPartitions",
    "maxRecursionDepth",
    "pivotComparisons",
    "writes",
    "recursiveCalls",
    "settledElements",
  ],
  complexity: {
    bestTime: "Θ(n log n)",
    averageTime: "Θ(n log n)*",
    worstTime: "Θ(n²)",
    auxiliarySpace: "O(1) partition buffer · O(log n) typical / Θ(n) worst stack",
    stable: false,
    inPlace: true,
    adaptive: false,
    recursive: true,
    assumptions: [
      "Half-open Lomuto partitioning [lo, hi) places values <= pivot in [lo, p) and values > pivot in [p + 1, hi).",
      "Expected Θ(n log n) randomized behavior assumes distinct keys or three-way duplicate handling; this two-way <= variant degrades to Θ(n²) on all-equal arrays.",
      "Partitioning operates in-place without O(n) shadow buffers, while recursion frames consume O(log n) balanced or Θ(n) unbalanced stack space.",
    ],
    explanation:
      "Each non-base partition places one pivot at its final sorted position in Θ(hi - lo) comparisons. Balanced splits produce logarithmic stack depth and Θ(n log n) work, whereas extreme splits produce T(n) = T(n - 1) + Θ(n) = Θ(n²) comparisons and linear stack depth.",
  },
  sourceCode: getQuickSortSourceCode(),
  capabilities: {
    supportsCustomInput: true,
    supportsRandomInput: true,
    supportsReversePlayback: true,
    supportsComparison: true,
    supportsCodeSynchronization: true,
    supportsMemoryInspection: true,
    supportsCallStack: true,
    supportsGraphInteraction: false,
    supportsExport: true,
  },
  learning: QUICK_SORT_LEARNING_METADATA,
  createInitialState(input, _seed, variant) {
    const strategy = resolvePivotStrategy(variant)
    const state = createInitialArrayState(
      input.values,
      `Quick Sort (${PIVOT_STRATEGY_METADATA[strategy].label}) ready.`,
      strategy,
    )
    state.pivotStrategy = strategy
    return state
  },
  reduce: applyUniversalEvent,
  execute: executeQuickSort,
}
