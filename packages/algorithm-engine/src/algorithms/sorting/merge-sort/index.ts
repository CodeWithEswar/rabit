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
  createRecursionFrameId,
  type RecursionBranchSide,
} from "../../../structures/recursion/call-frame"
import { createNumericArraySchema } from "../../../validation/input-validation"
import {
  computeTheoreticalMergeSortMetrics,
  MERGE_SORT_GUIDED_INPUT,
  MERGE_SORT_PROPERTY_COMPARISON,
  MERGE_SORT_STABILITY_INPUT,
  MERGE_SORT_UNEVEN_INPUT,
} from "./complexity"
import {
  MERGE_SORT_LEARNING_METADATA,
  MERGE_SORT_PRACTICE_QUESTIONS,
} from "./learning"
import { getMergeSortSourceCode } from "./source-code"

export {
  computeTheoreticalMergeSortMetrics,
  getMergeSortSourceCode,
  MERGE_SORT_GUIDED_INPUT,
  MERGE_SORT_LEARNING_METADATA,
  MERGE_SORT_PRACTICE_QUESTIONS,
  MERGE_SORT_PROPERTY_COMPARISON,
  MERGE_SORT_STABILITY_INPUT,
  MERGE_SORT_UNEVEN_INPUT,
}
export type { FullSortingPropertyRow, MergeSortTheoreticalMetrics } from "./complexity"
export type { MergeSortPracticeQuestion } from "./learning"

export interface MergeSortInput {
  values: number[]
}

export const mergeSortInputSchema = createNumericArraySchema({
  minLength: 0,
  maxLength: 128,
  minValue: -999,
  maxValue: 999,
  integerOnly: true,
})

function* executeMergeSort(
  input: MergeSortInput,
  ctx: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  const items: ArrayItemState[] = input.values.map((value, idx) => ({
    id: `el-${idx}`,
    value,
    initialIndex: idx,
  }))
  const n = items.length

  yield ctx.record({
    type: "execution.started",
    payload: {
      inputSummary: `${n} integers`,
      elementCount: n,
    },
    locationKey: "enter_function",
  })

  yield ctx.record({
    type: "variable.set",
    payload: { name: "n", value: n, scope: "mergeSort" },
    locationKey: "enter_function",
  })

  function* sort(
    lo: number,
    hi: number,
    depth: number,
    parentId: string | null,
    side: RecursionBranchSide,
  ): Generator<ExecutionEvent, void, void> {
    const frameId = createRecursionFrameId("mergeSort", depth, lo, hi, side)
    const sliceValues = items.slice(lo, hi).map((item) => item.value)

    yield ctx.record({
      type: "recursion.entered",
      payload: {
        frameId,
        parentId,
        depth,
        functionName: "mergeSort",
        lo,
        hi,
        values: sliceValues,
        side,
      },
      locationKey: "enter_function",
    })
    yield ctx.record({
      type: "variable.set",
      payload: { name: "lo", value: lo, scope: "mergeSort" },
      locationKey: "enter_function",
    })
    yield ctx.record({
      type: "variable.set",
      payload: { name: "hi", value: hi, scope: "mergeSort" },
      locationKey: "enter_function",
    })
    yield ctx.record({
      type: "variable.set",
      payload: { name: "depth", value: depth, scope: "mergeSort" },
      locationKey: "enter_function",
    })

    if (hi - lo <= 1) {
      yield ctx.record({
        type: "recursion.base_case",
        payload: {
          frameId,
          lo,
          hi,
          value: hi > lo ? items[lo]!.value : undefined,
        },
        metricDeltas: { iterations: 1 },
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
          sortedValues: items.slice(lo, hi).map((item) => item.value),
        },
        locationKey: "return",
      })
      return
    }

    const mid = lo + Math.floor((hi - lo) / 2)
    const leftId = createRecursionFrameId("mergeSort", depth + 1, lo, mid, "left")
    const rightId = createRecursionFrameId("mergeSort", depth + 1, mid, hi, "right")

    yield ctx.record({
      type: "range.split",
      payload: {
        frameId,
        lo,
        mid,
        hi,
        leftId,
        rightId,
      },
      locationKey: "calculate_midpoint",
    })
    yield ctx.record({
      type: "variable.set",
      payload: { name: "mid", value: mid, scope: "mergeSort" },
      locationKey: "calculate_midpoint",
    })
    yield ctx.record({
      type: "range.highlight",
      payload: {
        id: "active-range",
        start: lo,
        end: hi - 1,
        label: `Range [${lo}, ${hi})`,
        tone: "partition",
      },
      locationKey: "calculate_midpoint",
    })

    // Left recursive descent
    yield ctx.record({
      type: "recursion.child_started",
      payload: {
        parentId: frameId,
        childId: leftId,
        branch: "left",
        lo,
        hi: mid,
      },
      locationKey: "recurse_left",
    })
    yield* sort(lo, mid, depth + 1, frameId, "left")
    yield ctx.record({
      type: "recursion.child_completed",
      payload: {
        parentId: frameId,
        childId: leftId,
        branch: "left",
        lo,
        hi: mid,
      },
      locationKey: "recurse_left",
    })

    // Right recursive descent
    yield ctx.record({
      type: "recursion.child_started",
      payload: {
        parentId: frameId,
        childId: rightId,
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
        childId: rightId,
        branch: "right",
        lo: mid,
        hi,
      },
      locationKey: "recurse_right",
    })

    // Merge stage: allocate temporary left & right buffers preserving element identities
    const leftBuf: ArrayItemState[] = items.slice(lo, mid).map((item) => ({ ...item }))
    const rightBuf: ArrayItemState[] = items.slice(mid, hi).map((item) => ({ ...item }))
    const mergeLen = hi - lo

    yield ctx.record({
      type: "range.highlight",
      payload: {
        id: "active-range",
        start: lo,
        end: hi - 1,
        label: `Merging [${lo}, ${mid}) + [${mid}, ${hi})`,
        tone: "active",
      },
      locationKey: "allocate_left_buffer",
    })
    yield ctx.record({
      type: "merge.started",
      payload: { frameId, lo, mid, hi },
      locationKey: "allocate_left_buffer",
    })
    yield ctx.record({
      type: "buffer.allocated",
      payload: {
        frameId,
        leftCapacity: leftBuf.length,
        rightCapacity: rightBuf.length,
      },
      locationKey: "allocate_left_buffer",
    })
    yield ctx.record({
      type: "buffer.copied",
      payload: {
        frameId,
        lo,
        mid,
        hi,
        leftItems: leftBuf,
        rightItems: rightBuf,
      },
      metricDeltas: {
        auxiliaryWrites: mergeLen,
        reads: mergeLen,
      },
      locationKey: "allocate_right_buffer",
    })

    let i = 0
    let j = 0
    let k = lo

    yield ctx.record({
      type: "pointer.initialized",
      payload: { frameId, i: 0, j: 0, k: lo },
      locationKey: "initialize_pointers",
    })
    yield ctx.record({
      type: "variable.set",
      payload: { name: "i", value: 0, scope: "mergeSort" },
      locationKey: "initialize_pointers",
    })
    yield ctx.record({
      type: "variable.set",
      payload: { name: "j", value: 0, scope: "mergeSort" },
      locationKey: "initialize_pointers",
    })
    yield ctx.record({
      type: "variable.set",
      payload: { name: "k", value: lo, scope: "mergeSort" },
      locationKey: "initialize_pointers",
    })

    while (i < leftBuf.length && j < rightBuf.length) {
      const leftItem = leftBuf[i]!
      const rightItem = rightBuf[j]!
      const chooseLeft = leftItem.value <= rightItem.value
      const isTie = leftItem.value === rightItem.value
      const outcome: "lt" | "eq" | "gt" =
        leftItem.value < rightItem.value
          ? "lt"
          : leftItem.value > rightItem.value
            ? "gt"
            : "eq"

      yield ctx.record({
        type: "element.compare",
        payload: {
          leftIndex: lo + i,
          rightIndex: mid + j,
          leftValue: leftItem.value,
          rightValue: rightItem.value,
          outcome,
        },
        metricDeltas: {
          comparisons: 1,
          reads: 2,
          iterations: 1,
        },
        explanation: {
          key: "element.compare",
          summary: `Compare left[${i}] (${leftItem.value}) and right[${j}] (${rightItem.value}).`,
        },
        locationKey: "compare_heads",
      })

      yield ctx.record({
        type: "comparison.resolved",
        payload: {
          leftIndex: lo + i,
          rightIndex: mid + j,
          leftValue: leftItem.value,
          rightValue: rightItem.value,
          swapRequired: !chooseLeft,
          mode: "merge",
          selectedSource: chooseLeft ? "left" : "right",
          isTie,
        },
        explanation: {
          key: "comparison.resolved",
          summary: isTie
            ? `${leftItem.value} == ${rightItem.value}: choose left #${leftItem.initialIndex} to preserve stability.`
            : chooseLeft
              ? `${leftItem.value} ≤ ${rightItem.value}: select ${leftItem.value} from left buffer.`
              : `${leftItem.value} > ${rightItem.value}: select ${rightItem.value} from right buffer.`,
        },
        locationKey: chooseLeft ? "select_left" : "select_right",
      })

      const selectedSource: "left" | "right" = chooseLeft ? "left" : "right"
      const chosen = chooseLeft ? leftItem : rightItem
      const chosenBufferIndex = chooseLeft ? i : j

      yield ctx.record({
        type: "element.selected",
        payload: {
          frameId,
          source: selectedSource,
          bufferIndex: chosenBufferIndex,
          value: chosen.value,
          targetIndex: k,
          isTie,
        },
        locationKey: chooseLeft ? "select_left" : "select_right",
      })

      const prevValue = items[k]!.value
      items[k] = { ...chosen }

      yield ctx.record({
        type: "element.write",
        payload: {
          index: k,
          previousValue: prevValue,
          nextValue: chosen.value,
          itemId: chosen.id,
          initialIndex: chosen.initialIndex,
        },
        metricDeltas: { writes: 1 },
        locationKey: "write_output",
      })

      if (chooseLeft) {
        i += 1
        yield ctx.record({
          type: "pointer.move",
          payload: { name: "i", index: i, role: "secondary" },
          locationKey: "select_left",
        })
        yield ctx.record({
          type: "variable.set",
          payload: { name: "i", value: i, scope: "mergeSort" },
          locationKey: "select_left",
        })
      } else {
        j += 1
        yield ctx.record({
          type: "pointer.move",
          payload: { name: "j", index: j, role: "secondary" },
          locationKey: "select_right",
        })
        yield ctx.record({
          type: "variable.set",
          payload: { name: "j", value: j, scope: "mergeSort" },
          locationKey: "select_right",
        })
      }

      k += 1
      yield ctx.record({
        type: "pointer.move",
        payload: { name: "k", index: k, role: "primary" },
        locationKey: "write_output",
      })
      yield ctx.record({
        type: "variable.set",
        payload: { name: "k", value: k, scope: "mergeSort" },
        locationKey: "write_output",
      })
    }

    if (i < leftBuf.length || j < rightBuf.length) {
      const exhaustedSide: "left" | "right" =
        i >= leftBuf.length ? "left" : "right"
      const remainingSide: "left" | "right" =
        exhaustedSide === "left" ? "right" : "left"
      const remLoc =
        remainingSide === "left"
          ? "copy_left_remainder"
          : "copy_right_remainder"

      yield ctx.record({
        type: "buffer.exhausted",
        payload: { frameId, exhaustedSide, remainingSide },
        locationKey: remLoc,
      })

      while (i < leftBuf.length) {
        const rem = leftBuf[i]!
        yield ctx.record({
          type: "merge.remainder_copied",
          payload: {
            frameId,
            source: "left",
            bufferIndex: i,
            targetIndex: k,
            value: rem.value,
          },
          locationKey: "copy_left_remainder",
        })
        const prevValue = items[k]!.value
        items[k] = { ...rem }
        yield ctx.record({
          type: "element.write",
          payload: {
            index: k,
            previousValue: prevValue,
            nextValue: rem.value,
            itemId: rem.id,
            initialIndex: rem.initialIndex,
          },
          metricDeltas: { writes: 1 },
          locationKey: "copy_left_remainder",
        })
        i += 1
        k += 1
        yield ctx.record({
          type: "pointer.move",
          payload: { name: "i", index: i, role: "secondary" },
          locationKey: "copy_left_remainder",
        })
        yield ctx.record({
          type: "pointer.move",
          payload: { name: "k", index: k, role: "primary" },
          locationKey: "copy_left_remainder",
        })
      }

      while (j < rightBuf.length) {
        const rem = rightBuf[j]!
        yield ctx.record({
          type: "merge.remainder_copied",
          payload: {
            frameId,
            source: "right",
            bufferIndex: j,
            targetIndex: k,
            value: rem.value,
          },
          locationKey: "copy_right_remainder",
        })
        const prevValue = items[k]!.value
        items[k] = { ...rem }
        yield ctx.record({
          type: "element.write",
          payload: {
            index: k,
            previousValue: prevValue,
            nextValue: rem.value,
            itemId: rem.id,
            initialIndex: rem.initialIndex,
          },
          metricDeltas: { writes: 1 },
          locationKey: "copy_right_remainder",
        })
        j += 1
        k += 1
        yield ctx.record({
          type: "pointer.move",
          payload: { name: "j", index: j, role: "secondary" },
          locationKey: "copy_right_remainder",
        })
        yield ctx.record({
          type: "pointer.move",
          payload: { name: "k", index: k, role: "primary" },
          locationKey: "copy_right_remainder",
        })
      }
    }

    const sortedSlice = items.slice(lo, hi).map((item) => item.value)
    yield ctx.record({
      type: "merge.completed",
      payload: {
        frameId,
        lo,
        mid,
        hi,
        depth,
        sortedValues: sortedSlice,
      },
      metricDeltas: { completedMerges: 1 },
      isCheckpointHint: true,
      locationKey: "return",
    })
    yield ctx.record({
      type: "buffer.released",
      payload: {
        frameId,
        units: mergeLen,
      },
      locationKey: "return",
    })
    yield ctx.record({
      type: "recursion.returned",
      payload: {
        frameId,
        parentId,
        depth,
        lo,
        hi,
        sortedValues: sortedSlice,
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
      summary: `Merge Sort completed: [${items.map((x) => x.value).join(", ")}].`,
      completedIndices: Array.from({ length: n }, (_, idx) => idx),
    },
    locationKey: "return",
  })
}

export const mergeSortAlgorithm: AlgorithmDefinition<
  MergeSortInput,
  UniversalVisualizationState,
  ExecutionEvent
> = {
  id: "merge-sort",
  version: 1,
  isFixture: false,
  name: "Merge Sort",
  category: "sorting",
  description:
    "Divide the array recursively into smaller half-open ranges, sort each subrange, and stably merge sorted halves using auxiliary buffers.",
  difficulty: "intermediate",
  inputSchema: mergeSortInputSchema,
  defaultInput: { values: [...MERGE_SORT_GUIDED_INPUT] },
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
    "balanced-8",
    "uneven-7",
    "duplicate-stability",
    "interleaved-halves",
    "ordered-halves",
    "random",
    "ascending",
    "descending",
    "nearly-sorted",
    "all-equal",
    "few-unique",
    "negative",
    "mixed",
  ],
  limits: {
    minArrayLength: 0,
    maxArrayLength: 128,
  },
  rendererId: "recursion-tree",
  supportedRenderers: [
    "recursion-tree",
    "merge-workspace",
    "array-bars",
    "array-cells",
    "call-stack",
    "level-overview",
  ],
  metricKeys: [
    "comparisons",
    "writes",
    "auxiliaryWrites",
    "completedMerges",
    "recursiveCalls",
    "baseCases",
    "maxRecursionDepth",
    "auxiliaryStorageUnits",
  ],
  complexity: {
    bestTime: "Θ(n log n)",
    averageTime: "Θ(n log n)",
    worstTime: "Θ(n log n)",
    auxiliarySpace: "Θ(n) buffers + Θ(log n) stack",
    stable: true,
    inPlace: false,
    adaptive: false,
    recursive: true,
    assumptions: [
      "Top-down half-open range convention [lo, hi) splits cleanly at mid = lo + floor((hi - lo) / 2) without early merge skipping.",
      "Left-first tie rule (left[i] <= right[j]) preserves exact original relative order of duplicate values.",
      "Main-array writes equal Auxiliary-buffer writes (m per merge of length m; sum across tree levels equals n log2(n) for powers of two).",
    ],
    explanation:
      "Dividing logarithmically yields ceil(log2(n)) + 1 maximum stack frames, while each level performs linear Theta(n) comparisons and writes into temporary Theta(n) merge buffers.",
  },
  sourceCode: getMergeSortSourceCode(),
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
  learning: MERGE_SORT_LEARNING_METADATA,
  createInitialState(input) {
    return createInitialArrayState(input.values, "Merge Sort ready.")
  },
  reduce: applyUniversalEvent,
  execute: executeMergeSort,
}
