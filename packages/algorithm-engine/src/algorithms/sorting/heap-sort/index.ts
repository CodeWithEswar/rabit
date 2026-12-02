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
  createInitialHeapState,
  hasHigherHeapPriority,
  heapInvariantOperator,
  heapLastInternalIndex,
  heapLeftChildIndex,
  heapModeOperator,
  heapRightChildIndex,
  type HeapMode,
  verifyHeapProperty,
} from "../../../structures/heap/heap-state"
import { createNumericArraySchema } from "../../../validation/input-validation"
import {
  computeTheoreticalHeapSortMetrics,
  HEAP_SORT_DEFAULT_INPUT,
  HEAP_SORT_DUPLICATE_INPUT,
  HEAP_SORT_GUIDED_INPUT,
  HEAP_SORT_METRIC_FIXTURE_INPUT,
  HEAP_SORT_STABILITY_INPUT,
  HEAP_VS_QUICK_VS_MERGE_ROWS,
} from "./complexity"
import {
  HEAP_SORT_LEARNING_METADATA,
  HEAP_SORT_PRACTICE_QUESTIONS,
} from "./learning"
import { getHeapSortSourceCode } from "./source-code"

export {
  computeTheoreticalHeapSortMetrics,
  getHeapSortSourceCode,
  HEAP_SORT_DEFAULT_INPUT,
  HEAP_SORT_DUPLICATE_INPUT,
  HEAP_SORT_GUIDED_INPUT,
  HEAP_SORT_LEARNING_METADATA,
  HEAP_SORT_METRIC_FIXTURE_INPUT,
  HEAP_SORT_PRACTICE_QUESTIONS,
  HEAP_SORT_STABILITY_INPUT,
  HEAP_VS_QUICK_VS_MERGE_ROWS,
}
export type {
  HeapComparisonRow,
  HeapSortTheoreticalMetrics,
} from "./complexity"
export type { HeapSortPracticeQuestion } from "./learning"

export interface HeapSortInput {
  values: number[]
}

export const heapSortInputSchema = createNumericArraySchema({
  minLength: 0,
  maxLength: 128,
  minValue: -999,
  maxValue: 999,
  integerOnly: true,
})

export function resolveHeapMode(variant?: string): HeapMode {
  return variant === "min" || variant === "min-heap" ? "min" : "max"
}

function* executeHeapSort(
  input: HeapSortInput,
  ctx: ExecutionContextInterface<ExecutionEvent>,
  variant?: string,
): Generator<ExecutionEvent, void, void> {
  const mode = resolveHeapMode(variant)
  const opSymbol = heapModeOperator(mode)
  const items: ArrayItemState[] = input.values.map((value, idx) => ({
    id: `el-${idx}`,
    value,
    initialIndex: idx,
  }))
  const n = items.length
  const totalInternalNodes = Math.max(0, Math.floor(n / 2))
  const lastInternalIndex = heapLastInternalIndex(n)
  let constructionComparisons = 0
  let constructionSwaps = 0

  function swapItems(i: number, j: number) {
    const tmp = items[i]!
    items[i] = items[j]!
    items[j] = tmp
  }

  yield ctx.record({
    type: "execution.started",
    payload: {
      inputSummary: `${n} integer(s) · ${mode}-heap · Floyd bottom-up + iterative sift-down`,
      elementCount: n,
    },
    locationKey: "build_loop",
  })

  yield ctx.record({
    type: "heap.build_started",
    payload: {
      mode,
      elementCount: n,
      lastInternalIndex,
      totalInternalNodes,
    },
    locationKey: "build_loop",
  })

  yield ctx.record({
    type: "variable.set",
    payload: { name: "n", value: n, scope: "heapSort" },
    locationKey: "build_loop",
  })
  yield ctx.record({
    type: "variable.set",
    payload: { name: "mode", value: mode, scope: "heapSort" },
    locationKey: "build_loop",
  })
  yield ctx.record({
    type: "variable.set",
    payload: { name: "heapSize", value: n, scope: "heapSort" },
    locationKey: "build_loop",
  })

  if (n === 0) {
    yield ctx.record({
      type: "heap.build_completed",
      payload: {
        mode,
        heapSize: 0,
        rootValue: null,
        constructionComparisons: 0,
        constructionSwaps: 0,
        heapValues: [],
      },
      isCheckpointHint: true,
      locationKey: "complete",
    })
    yield ctx.record({
      type: "execution.completed",
      payload: { summary: "Empty array [] requires no heap construction.", completedIndices: [] },
      locationKey: "complete",
    })
    return
  }

  if (n === 1) {
    const only = items[0]!
    yield ctx.record({
      type: "heap.build_completed",
      payload: {
        mode,
        heapSize: 1,
        rootValue: only.value,
        constructionComparisons: 0,
        constructionSwaps: 0,
        heapValues: [only.value],
      },
      isCheckpointHint: true,
      locationKey: "complete",
    })
    yield ctx.record({
      type: "element.finalized",
      payload: {
        index: 0,
        value: only.value,
        itemId: only.id,
        reason: "last-remaining-singleton",
      },
      locationKey: "complete",
    })
    yield ctx.record({
      type: "execution.completed",
      payload: {
        summary: `Single-element array [${only.value}] is trivially sorted.`,
        completedIndices: [0],
      },
      locationKey: "complete",
    })
    return
  }

  function* siftDown(
    startRoot: number,
    size: number,
    origin: "construction" | "extraction",
  ): Generator<ExecutionEvent, void, void> {
    let root = startRoot
    const siftPath = [root]
    let levelsDescended = 0

    yield ctx.record({
      type: "heap.sift_started",
      payload: {
        origin,
        rootIndex: root,
        rootValue: items[root]!.value,
        heapSize: size,
        mode,
      },
      metricDeltas: { siftCalls: 1 },
      locationKey: "sift_call",
    })

    while (2 * root + 1 < size) {
      ctx.checkCancelled()
      let best = root
      const left = heapLeftChildIndex(root, size)!
      const right = heapRightChildIndex(root, size)

      yield ctx.record({
        type: "variable.set",
        payload: { name: "root", value: root, scope: "siftDown" },
        locationKey: "initialize_candidate",
      })
      yield ctx.record({
        type: "variable.set",
        payload: { name: "best", value: best, scope: "siftDown" },
        locationKey: "initialize_candidate",
      })
      yield ctx.record({
        type: "heap.children_identified",
        payload: {
          rootIndex: root,
          rootValue: items[root]!.value,
          leftIndex: left,
          leftValue: items[left]!.value,
          rightIndex: right,
          rightValue: right !== null ? items[right]!.value : null,
          heapSize: size,
        },
        locationKey: right !== null ? "calculate_right_child" : "calculate_left_child",
      })

      const leftVal = items[left]!.value
      const bestBeforeLeft = items[best]!.value
      const leftWins = hasHigherHeapPriority(mode, leftVal, bestBeforeLeft)
      if (origin === "construction") constructionComparisons += 1

      yield ctx.record({
        type: "element.compare",
        payload: {
          leftIndex: left,
          rightIndex: best,
          leftValue: leftVal,
          rightValue: bestBeforeLeft,
          outcome: leftVal > bestBeforeLeft ? "gt" : leftVal < bestBeforeLeft ? "lt" : "eq",
        },
        metricDeltas: { comparisons: 1 },
        locationKey: "compare_left_child",
      })
      yield ctx.record({
        type: "comparison.resolved",
        payload: {
          leftIndex: left,
          rightIndex: best,
          leftValue: leftVal,
          rightValue: bestBeforeLeft,
          swapRequired: leftWins,
          mode: "heap",
        },
        locationKey: "compare_left_child",
      })

      if (leftWins) {
        const prevBest = best
        const prevVal = bestBeforeLeft
        best = left
        yield ctx.record({
          type: "heap.candidate_changed",
          payload: {
            rootIndex: root,
            previousCandidateIndex: prevBest,
            previousCandidateValue: prevVal,
            candidateIndex: best,
            candidateValue: leftVal,
            childSide: "left",
            mode,
            reason: `Left child [${left}]=${leftVal} ${opSymbol} parent [${prevBest}]=${prevVal} → True`,
          },
          locationKey: "select_left_candidate",
        })
      } else {
        yield ctx.record({
          type: "heap.candidate_selected",
          payload: {
            rootIndex: root,
            candidateIndex: best,
            candidateValue: bestBeforeLeft,
            reason: `Parent [${best}]=${bestBeforeLeft} retains priority over left child [${left}]=${leftVal}`,
          },
          locationKey: "compare_left_child",
        })
      }

      if (right !== null) {
        const rightVal = items[right]!.value
        const bestBeforeRight = items[best]!.value
        const rightWins = hasHigherHeapPriority(mode, rightVal, bestBeforeRight)
        if (origin === "construction") constructionComparisons += 1

        yield ctx.record({
          type: "element.compare",
          payload: {
            leftIndex: right,
            rightIndex: best,
            leftValue: rightVal,
            rightValue: bestBeforeRight,
            outcome: rightVal > bestBeforeRight ? "gt" : rightVal < bestBeforeRight ? "lt" : "eq",
          },
          metricDeltas: { comparisons: 1 },
          locationKey: "compare_right_child",
        })
        yield ctx.record({
          type: "comparison.resolved",
          payload: {
            leftIndex: right,
            rightIndex: best,
            leftValue: rightVal,
            rightValue: bestBeforeRight,
            swapRequired: rightWins,
            mode: "heap",
          },
          locationKey: "compare_right_child",
        })

        if (rightWins) {
          const prevBest = best
          const prevVal = bestBeforeRight
          best = right
          yield ctx.record({
            type: "heap.candidate_changed",
            payload: {
              rootIndex: root,
              previousCandidateIndex: prevBest,
              previousCandidateValue: prevVal,
              candidateIndex: best,
              candidateValue: rightVal,
              childSide: "right",
              mode,
              reason: `Right child [${right}]=${rightVal} ${opSymbol} [${prevBest}]=${prevVal} → True`,
            },
            locationKey: "select_right_candidate",
          })
        } else {
          yield ctx.record({
            type: "heap.candidate_selected",
            payload: {
              rootIndex: root,
              candidateIndex: best,
              candidateValue: bestBeforeRight,
              reason: `Candidate [${best}]=${bestBeforeRight} retains priority over right child [${right}]=${rightVal}`,
            },
            locationKey: "compare_right_child",
          })
        }
      }

      if (best === root) {
        yield ctx.record({
          type: "heap.sift_completed",
          payload: {
            origin,
            terminationKind: "heap-order-satisfied",
            rootIndex: root,
            levelsDescended,
            siftPath: [...siftPath],
            reason: `Stop sift-down: parent [${root}] (${items[root]!.value}) satisfies ${mode}-heap order (${heapInvariantOperator(mode)} children).`,
          },
          locationKey: "check_termination",
        })
        return
      }

      const parentVal = items[root]!.value
      const childVal = items[best]!.value
      swapItems(root, best)
      if (origin === "construction") constructionSwaps += 1

      yield ctx.record({
        type: "element.swap",
        payload: {
          leftIndex: root,
          rightIndex: best,
          leftValue: parentVal,
          rightValue: childVal,
        },
        metricDeltas: { swaps: 1, writes: 2 },
        locationKey: "swap_parent_child",
      })

      const prevRoot = root
      root = best
      levelsDescended += 1
      siftPath.push(root)

      yield ctx.record({
        type: "heap.sift_continued",
        payload: {
          previousRootIndex: prevRoot,
          nextRootIndex: root,
          siftPath: [...siftPath],
          levelsDescended,
        },
        metricDeltas: { siftLevelsDescended: 1 },
        locationKey: "advance_root",
      })
    }

    yield ctx.record({
      type: "heap.sift_completed",
      payload: {
        origin,
        terminationKind: size <= 1 ? "single-element" : "leaf-reached",
        rootIndex: root,
        levelsDescended,
        siftPath: [...siftPath],
        reason:
          size <= 1
            ? `Active heap has 1 element [${root}] — trivially restored.`
            : `Stop sift-down: reached leaf slot [${root}] (${items[root]!.value}) with no active children inside [0, ${size}).`,
      },
      locationKey: "check_termination",
    })
  }

  let processedCount = 0
  for (let i = lastInternalIndex; i >= 0; i--) {
    ctx.checkCancelled()
    yield ctx.record({
      type: "variable.set",
      payload: { name: "i", value: i, scope: "buildHeap" },
      locationKey: "select_internal_node",
    })
    yield ctx.record({
      type: "heap.build_node_selected",
      payload: {
        nodeIndex: i,
        nodeValue: items[i]!.value,
        leftIndex: heapLeftChildIndex(i, n),
        rightIndex: heapRightChildIndex(i, n),
        totalInternalNodes,
      },
      isCheckpointHint: true,
      locationKey: "select_internal_node",
    })

    yield* siftDown(i, n, "construction")

    processedCount += 1
    yield ctx.record({
      type: "heap.build_node_completed",
      payload: {
        nodeIndex: i,
        processedCount,
        totalInternalNodes,
      },
      metricDeltas: { processedBuildNodes: 1 },
      locationKey: "build_loop",
    })

    if (i === 0) {
      const report = verifyHeapProperty(
        items.map((x) => x.value),
        n,
        mode,
        "complete-heap-valid",
      )
      yield ctx.record({
        type: "heap.invariant_checked",
        payload: { report },
        locationKey: "build_loop",
      })
    }
  }

  yield ctx.record({
    type: "heap.build_completed",
    payload: {
      mode,
      heapSize: n,
      rootValue: items[0]!.value,
      constructionComparisons,
      constructionSwaps,
      heapValues: items.map((x) => x.value),
    },
    isCheckpointHint: true,
    locationKey: "build_loop",
  })

  for (let end = n - 1; end > 0; end--) {
    ctx.checkCancelled()
    const rootItem = items[0]!
    const endItem = items[end]!

    yield ctx.record({
      type: "variable.set",
      payload: { name: "end", value: end, scope: "extractLoop" },
      locationKey: "extraction_loop",
    })
    yield ctx.record({
      type: "heap.extraction_started",
      payload: {
        mode,
        rootIndex: 0,
        rootValue: rootItem.value,
        extractionIndex: end,
        endValue: endItem.value,
        heapSize: end + 1,
      },
      isCheckpointHint: true,
      locationKey: "swap_root_end",
    })

    swapItems(0, end)
    yield ctx.record({
      type: "element.swap",
      payload: {
        leftIndex: 0,
        rightIndex: end,
        leftValue: rootItem.value,
        rightValue: endItem.value,
      },
      metricDeltas: { swaps: 1, writes: 2 },
      locationKey: "swap_root_end",
    })

    yield ctx.record({
      type: "heap.root_extracted",
      payload: {
        mode,
        extractedValue: rootItem.value,
        extractedItemId: rootItem.id,
        finalizedIndex: end,
        replacedWithValue: endItem.value,
      },
      metricDeltas: { rootExtractions: 1 },
      locationKey: "swap_root_end",
    })

    yield ctx.record({
      type: "heap.boundary_changed",
      payload: {
        previousHeapSize: end + 1,
        nextHeapSize: end,
        finalizedFromIndex: end,
      },
      locationKey: "shrink_heap",
    })

    yield ctx.record({
      type: "element.finalized",
      payload: {
        index: end,
        value: rootItem.value,
        itemId: rootItem.id,
        reason: "extracted-root",
      },
      locationKey: "shrink_heap",
    })

    yield ctx.record({
      type: "variable.set",
      payload: { name: "heapSize", value: end, scope: "heapSort" },
      locationKey: "shrink_heap",
    })

    yield ctx.record({
      type: "heap.restore_started",
      payload: {
        mode,
        heapSize: end,
        rootValue: items[0]!.value,
      },
      locationKey: "restore_heap",
    })

    if (end > 1) {
      yield* siftDown(0, end, "extraction")
    } else {
      yield ctx.record({
        type: "heap.sift_completed",
        payload: {
          origin: "extraction",
          terminationKind: "single-element",
          rootIndex: 0,
          levelsDescended: 0,
          siftPath: [0],
          reason: "Only element [0] remains inside heap — no children exist to compare.",
        },
        metricDeltas: { siftCalls: 1 },
        locationKey: "restore_heap",
      })
    }

    const restoreReport = verifyHeapProperty(
      items.map((x) => x.value),
      end,
      mode,
      "complete-heap-restored",
    )
    yield ctx.record({
      type: "heap.invariant_checked",
      payload: { report: restoreReport },
      locationKey: "restore_heap",
    })

    yield ctx.record({
      type: "heap.restore_completed",
      payload: {
        mode,
        heapSize: end,
        rootValue: items[0]!.value,
      },
      isCheckpointHint: true,
      locationKey: "restore_heap",
    })
  }

  // Finalize last remaining singleton without an extra extraction swap.
  const finalSingleton = items[0]!
  yield ctx.record({
    type: "element.finalized",
    payload: {
      index: 0,
      value: finalSingleton.value,
      itemId: finalSingleton.id,
      reason: "last-remaining-singleton",
    },
    locationKey: "complete",
  })

  yield ctx.record({
    type: "heap.invariant_checked",
    payload: {
      report: verifyHeapProperty(
        [],
        0,
        mode,
        "execution-complete",
        `All ${n} positions finalized cleanly (${mode}-heap sort complete).`,
      ),
    },
    locationKey: "complete",
  })

  yield ctx.record({
    type: "execution.completed",
    payload: {
      summary: `Heap Sort (${mode}-heap) completed cleanly across ${n} element(s).`,
      completedIndices: Array.from({ length: n }, (_, idx) => idx),
    },
    locationKey: "complete",
  })
}

export const heapSortAlgorithm: AlgorithmDefinition<
  HeapSortInput,
  UniversalVisualizationState,
  ExecutionEvent
> = {
  id: "heap-sort",
  version: 1,
  name: "Heap Sort",
  category: "sorting",
  description:
    "Build a binary heap bottom-up in O(n), extract the root repeatedly, and sift down to sort in-place in O(n log n).",
  difficulty: "intermediate",
  inputSchema: heapSortInputSchema,
  defaultInput: { values: [...HEAP_SORT_DEFAULT_INPUT] },
  inputFields: [
    {
      kind: "array",
      key: "values",
      label: "Integer sequence",
      description: "Comma-separated integers (-999 to 999, 0 to 128 elements).",
      minLength: 0,
      maxLength: 128,
      minValue: -999,
      maxValue: 999,
    },
  ],
  supportedPresets: [
    "random",
    "ascending",
    "descending",
    "nearly-sorted",
    "duplicate-stability",
    "all-equal",
    "alternating",
    "valid-max-heap",
    "valid-min-heap",
    "incomplete-level",
  ],
  rendererId: "heap",
  supportedRenderers: [
    "heap",
    "binary-tree",
    "array-cells",
    "array-bars",
    "memory",
  ],
  metricKeys: [
    "comparisons",
    "swaps",
    "rootExtractions",
    "heapSize",
    "writes",
    "siftCalls",
    "siftLevelsDescended",
    "processedBuildNodes",
  ],
  defaultVariant: "max",
  variants: [
    {
      id: "max",
      label: "Max heap (ascending)",
      description:
        "Parent >= child; each extraction moves maximum root to the sorted suffix for ascending order.",
    },
    {
      id: "min",
      label: "Min heap (descending)",
      description:
        "Parent <= child; each extraction moves minimum root to the sorted suffix for descending order.",
    },
  ],
  limits: {
    minArrayLength: 0,
    maxArrayLength: 128,
    maxTraceEvents: 25_000,
  },
  createInitialState(input, _seed, variant) {
    const mode = resolveHeapMode(variant)
    const state = createInitialArrayState(
      input.values,
      `Ready to run Heap Sort (${mode}-heap) across ${input.values.length} element(s).`,
      mode,
    )
    state.heapMode = mode
    state.heapState = createInitialHeapState(input.values.length, mode)
    state.metrics.heapSize = input.values.length
    return state
  },
  execute: executeHeapSort,
  reduce: applyUniversalEvent,
  complexity: {
    bestTime: "Theta(n log n) distinct / Theta(n) all-equal",
    averageTime: "Theta(n log n)",
    worstTime: "Theta(n log n)",
    auxiliarySpace: "Theta(1)",
    stable: false,
    inPlace: true,
    adaptive: false,
    online: false,
    recursive: false,
    assumptions: [
      "Floyd bottom-up heap construction costs O(n) via geometric height summation.",
      "Early-exit iterative sift-down avoids swaps when children equal parent priority.",
      "Theta(1) auxiliary space measures the in-place algorithm excluding visualization traces and defensive copies.",
    ],
    explanation:
      "Heap Sort interprets the working array as a 0-based complete binary tree, builds heap order bottom-up in O(n), and performs n - 1 root extractions with O(log n) sift-down restoration.",
  },
  sourceCode: getHeapSortSourceCode(),
  capabilities: {
    supportsCustomInput: true,
    supportsRandomInput: true,
    supportsReversePlayback: true,
    supportsComparison: true,
    supportsCodeSynchronization: true,
    supportsMemoryInspection: true,
    supportsCallStack: false,
    supportsGraphInteraction: true,
    supportsExport: true,
  },
  learning: HEAP_SORT_LEARNING_METADATA,
}
