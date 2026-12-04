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

export function* executeMergeSorted(
  parsed: TwoPointersInput,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  const m = parsed.values.length
  const k = parsed.arrayB.length
  const isBackward = parsed.mergeDirection === "backward"

  yield* emitTwoPointersInit({
    context,
    parsed,
    pointers: {
      sourceA: m > 0 ? (isBackward ? m - 1 : 0) : null,
      sourceB: k > 0 ? (isBackward ? k - 1 : 0) : null,
      destination: m + k > 0 ? (isBackward ? m + k - 1 : 0) : null,
    },
    detail: {
      title: isBackward
        ? "Initialize Backward In-Place Sorted Merge"
        : "Initialize Forward Auxiliary Sorted Merge",
      formula: `m = ${m}, n = ${k}, direction = ${parsed.mergeDirection}`,
      detail: isBackward
        ? `Merge largest elements from the back into A[0..${m + k - 1}] without overwriting unread A items.`
        : `Merge smallest elements from front pointers sourceA and sourceB into output[0..${m + k - 1}].`,
      decision: "init",
    },
  })

  const prepA = yield* emitExplicitSortPreprocessingIfNeeded({
    context,
    mode: "merge-sorted",
    values: parsed.values,
    sortAndSearch: parsed.sortAndSearch,
  })
  const arrA = prepA.sortedValues
  const arrB = parsed.sortAndSearch
    ? [...parsed.arrayB].sort((a, b) => a - b)
    : [...parsed.arrayB]

  if (m + k === 0) {
    const result = emptyResultBase("merge-sorted")
    result.foundMatch = true
    result.outputValues = []
    result.summary = "Both arrays are empty; merged output is []."
    result.formula = "[]"
    yield* emitTwoPointersResult({
      context,
      mode: "merge-sorted",
      result,
      detail: {
        title: "Empty arrays merged",
        formula: "[]",
        detail: result.summary,
        decision: "terminate",
      },
    })
    return
  }

  if (isBackward) {
    const merged = [...arrA, ...Array.from({ length: k }, () => 0)]
    let i = m - 1
    let j = k - 1
    let write = m + k - 1

    while (j >= 0) {
      if (i >= 0 && arrA[i]! > arrB[j]!) {
        const picked = arrA[i]!
        yield context.record({
          type: "tp.pair.compared",
          locationKey: "tp.merge.back-compare",
          metricDeltas: { reads: 2, comparisons: 1 },
          payload: {
            invariant: buildTwoPointersInvariant({
              mode: "merge-sorted",
              pointers: { sourceA: i, sourceB: j, destination: write },
            }),
            detail: {
              title: `Pick A[${i}] = ${picked}`,
              formula: `A[${i}] (${picked}) > B[${j}] (${arrB[j]})`,
              detail: `Write larger tail element ${picked} into A[${write}].`,
              decision: "take-a",
            },
            metricsDelta: { reads: 2, comparisons: 1 },
          },
        })
        merged[write] = picked
        i -= 1
      } else {
        const picked = arrB[j]!
        if (i >= 0) {
          yield context.record({
            type: "tp.pair.compared",
            locationKey: "tp.merge.back-compare",
            metricDeltas: { reads: 2, comparisons: 1 },
            payload: {
              invariant: buildTwoPointersInvariant({
                mode: "merge-sorted",
                pointers: { sourceA: i, sourceB: j, destination: write },
              }),
              detail: {
                title: `Pick B[${j}] = ${picked}`,
                formula: `B[${j}] (${picked}) >= A[${i}] (${arrA[i]})`,
                detail: `Write larger tail element ${picked} into A[${write}].`,
                decision: "take-b",
              },
              metricsDelta: { reads: 2, comparisons: 1 },
            },
          })
        }
        merged[write] = picked
        j -= 1
      }

      const writtenSlot = write
      write -= 1
      yield context.record({
        type: "tp.array.written",
        locationKey: "tp.merge.back-write",
        metricDeltas: { writes: 1, pointerMovements: 2 },
        payload: {
          phase: "MERGING",
          values: [...merged],
          retainedLength: m + k,
          finalizedIndices: [writtenSlot],
          invariant: buildTwoPointersInvariant({
            mode: "merge-sorted",
            pointers: {
              sourceA: i >= 0 ? i : null,
              sourceB: j >= 0 ? j : null,
              destination: write >= 0 ? write : null,
            },
          }),
          detail: {
            title: `Merged A[${writtenSlot}] = ${merged[writtenSlot]}`,
            formula: `A[${writtenSlot}] <- ${merged[writtenSlot]}`,
            detail: `Filled tail slot ${writtenSlot}; remaining write cursor = ${write}.`,
            decision: "write",
          },
          metricsDelta: { writes: 1, pointerMovements: 2 },
        },
      })

      yield context.record({
        type: "tp.pointers.moved",
        locationKey: "tp.merge.back-step",
        payload: {
          phase: "MERGING",
          pointers: {
            sourceA: i >= 0 ? i : null,
            sourceB: j >= 0 ? j : null,
            destination: write >= 0 ? write : null,
          },
          detail: {
            title: "Advance backward merge pointers",
            formula: `i=${i}, j=${j}, write=${write}`,
            detail: "Zero unread elements of A were clobbered.",
            decision: "step",
          },
        },
      })
    }

    const result = emptyResultBase("merge-sorted")
    result.foundMatch = true
    result.retainedLength = m + k
    result.outputValues = merged
    result.summary = `Merged ${m} + ${k} elements in-place backward into [${merged.join(", ")}].`
    result.formula = `[${merged.join(", ")}]`

    yield* emitTwoPointersResult({
      context,
      mode: "merge-sorted",
      result,
      finalValues: merged,
      retainedLength: m + k,
      detail: {
        title: "Backward in-place merge complete",
        formula: result.formula,
        detail: result.summary,
        decision: "completed",
      },
    })
    return
  }

  // Forward auxiliary merge
  const output: (number | null)[] = Array.from({ length: m + k }, () => null)
  let i = 0
  let j = 0
  let outIdx = 0

  while (i < m && j < k) {
    const va = arrA[i]!
    const vb = arrB[j]!
    const pickA = va <= vb

    yield context.record({
      type: "tp.pair.compared",
      locationKey: "tp.merge.fwd-compare",
      metricDeltas: { reads: 2, comparisons: 1 },
      payload: {
        invariant: buildTwoPointersInvariant({
          mode: "merge-sorted",
          pointers: { sourceA: i, sourceB: j, destination: outIdx },
        }),
        detail: {
          title: pickA ? `Pick A[${i}] = ${va}` : `Pick B[${j}] = ${vb}`,
          formula: `${va} ${pickA ? "<=" : ">"} ${vb}`,
          detail: pickA
            ? `A[${i}] is smaller or equal; emit ${va} to output[${outIdx}].`
            : `B[${j}] is smaller; emit ${vb} to output[${outIdx}].`,
          decision: pickA ? "take-a" : "take-b",
        },
        metricsDelta: { reads: 2, comparisons: 1 },
      },
    })

    if (pickA) {
      output[outIdx] = va
      i += 1
    } else {
      output[outIdx] = vb
      j += 1
    }

    const writtenAt = outIdx
    outIdx += 1

    yield context.record({
      type: "tp.array.written",
      locationKey: "tp.merge.fwd-write",
      metricDeltas: { writes: 1, outputWrites: 1, pointerMovements: 2 },
      payload: {
        phase: "MERGING",
        outputValues: [...output],
        detail: {
          title: `Output[${writtenAt}] <- ${output[writtenAt]}`,
          formula: `output[${writtenAt}] = ${output[writtenAt]}`,
          detail: `Written ${output[writtenAt]} to auxiliary output buffer.`,
          decision: "write",
        },
        metricsDelta: { writes: 1, pointerMovements: 2 },
      },
    })

    yield context.record({
      type: "tp.pointers.moved",
      locationKey: "tp.merge.fwd-step",
      payload: {
        phase: "MERGING",
        pointers: {
          sourceA: i < m ? i : null,
          sourceB: j < k ? j : null,
          destination: outIdx < m + k ? outIdx : null,
        },
        detail: {
          title: "Advance forward merge cursors",
          formula: `i=${i}, j=${j}, out=${outIdx}`,
          detail: "Ready for next element comparison.",
          decision: "step",
        },
      },
    })
  }

  while (i < m) {
    output[outIdx] = arrA[i]!
    const val = arrA[i]!
    const slot = outIdx
    i += 1
    outIdx += 1
    yield context.record({
      type: "tp.array.written",
      locationKey: "tp.merge.tail-a",
      metricDeltas: { reads: 1, writes: 1, outputWrites: 1, pointerMovements: 2 },
      payload: {
        phase: "MERGING",
        outputValues: [...output],
        detail: {
          title: `Drain A[${i - 1}] = ${val}`,
          formula: `output[${slot}] = ${val}`,
          detail: `B exhausted; copied remaining element from A[${i - 1}].`,
          decision: "drain-a",
        },
        metricsDelta: { reads: 1, writes: 1, pointerMovements: 2 },
      },
    })
  }

  while (j < k) {
    output[outIdx] = arrB[j]!
    const val = arrB[j]!
    const slot = outIdx
    j += 1
    outIdx += 1
    yield context.record({
      type: "tp.array.written",
      locationKey: "tp.merge.tail-b",
      metricDeltas: { reads: 1, writes: 1, outputWrites: 1, pointerMovements: 2 },
      payload: {
        phase: "MERGING",
        outputValues: [...output],
        detail: {
          title: `Drain B[${j - 1}] = ${val}`,
          formula: `output[${slot}] = ${val}`,
          detail: `A exhausted; copied remaining element from B[${j - 1}].`,
          decision: "drain-b",
        },
        metricsDelta: { reads: 1, writes: 1, pointerMovements: 2 },
      },
    })
  }

  const finalNums = output.map((v) => v ?? 0)
  const result = emptyResultBase("merge-sorted")
  result.foundMatch = true
  result.outputValues = finalNums
  result.summary = `Merged [${arrA.join(", ")}] and [${arrB.join(", ")}] into [${finalNums.join(", ")}].`
  result.formula = `[${finalNums.join(", ")}]`

  yield* emitTwoPointersResult({
    context,
    mode: "merge-sorted",
    result,
    finalOutputValues: finalNums,
    detail: {
      title: "Forward sorted merge complete",
      formula: result.formula,
      detail: result.summary,
      decision: "completed",
    },
  })
}

export function* executeSortedIntersection(
  parsed: TwoPointersInput,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  const prepA = yield* emitExplicitSortPreprocessingIfNeeded({
    context,
    mode: "sorted-intersection",
    values: parsed.values,
    sortAndSearch: parsed.sortAndSearch,
  })
  const arrA = prepA.sortedValues
  const arrB = parsed.sortAndSearch
    ? [...parsed.arrayB].sort((a, b) => a - b)
    : [...parsed.arrayB]
  const m = arrA.length
  const k = arrB.length
  const isUnique = parsed.intersectionMode === "unique"

  yield* emitTwoPointersInit({
    context,
    parsed: { ...parsed, values: arrA, arrayB: arrB },
    pointers: {
      sourceA: m > 0 ? 0 : null,
      sourceB: k > 0 ? 0 : null,
    },
    detail: {
      title: `Initialize Sorted Intersection (${parsed.intersectionMode})`,
      formula: `|A| = ${m}, |B| = ${k}`,
      detail: isUnique
        ? "Emit each shared value once by skipping consecutive duplicate occurrences."
        : "Emit min(countA, countB) occurrences for each shared sorted value.",
      decision: "init",
    },
  })

  const out: number[] = []
  let i = 0
  let j = 0

  while (i < m && j < k) {
    const va = arrA[i]!
    const vb = arrB[j]!

    yield context.record({
      type: "tp.pair.compared",
      locationKey: "tp.intersect.compare",
      metricDeltas: { reads: 2, comparisons: 1 },
      payload: {
        invariant: buildTwoPointersInvariant({
          mode: "sorted-intersection",
          pointers: { sourceA: i, sourceB: j },
        }),
        detail: {
          title: `Compare A[${i}]=${va} vs B[${j}]=${vb}`,
          formula: `${va} ${va === vb ? "===" : va < vb ? "<" : ">"} ${vb}`,
          detail:
            va === vb
              ? "Shared value found; emit and advance both pointers."
              : va < vb
                ? `A[${i}] is smaller and cannot match any B[>=${j}]; advance i.`
                : `B[${j}] is smaller and cannot match any A[>=${i}]; advance j.`,
          decision: va === vb ? "match" : va < vb ? "i++" : "j++",
        },
        metricsDelta: { reads: 2, comparisons: 1 },
      },
    })

    if (va === vb) {
      if (!isUnique || out.length === 0 || out[out.length - 1] !== va) {
        out.push(va)
        yield context.record({
          type: "tp.match.recorded",
          locationKey: "tp.intersect.emit",
          metricDeltas: { matchesFound: 1, outputWrites: 1 },
          payload: {
            outputAppend: va,
            matchedIndices: [i],
            detail: {
              title: `Emit intersection element ${va}`,
              formula: `output.push(${va})`,
              detail: `Recorded common sorted value ${va}.`,
              decision: "emit",
            },
          },
        })
      } else {
        yield context.record({
          type: "tp.pointers.moved",
          locationKey: "tp.intersect.dedup-skip",
          metricDeltas: { duplicateSkips: 1 },
          payload: {
            phase: "TRAVERSAL",
            pointers: { sourceA: i, sourceB: j },
            duplicateSkippedIndices: [i],
            detail: {
              title: `Skip duplicate common value ${va}`,
              formula: `output.last === ${va}`,
              detail: "Unique intersection mode skips repeated copies.",
              decision: "skip-duplicate",
            },
            metricsDelta: { duplicateSkips: 1 },
          },
        })
      }
      i += 1
      j += 1
      if (isUnique) {
        while (i < m && arrA[i] === va) i += 1
        while (j < k && arrB[j] === vb) j += 1
      }
    } else if (va < vb) {
      i += 1
    } else {
      j += 1
    }

    yield context.record({
      type: "tp.pointers.moved",
      locationKey: "tp.intersect.step",
      metricDeltas: { pointerMovements: va === vb ? 2 : 1 },
      payload: {
        phase: "TRAVERSAL",
        pointers: {
          sourceA: i < m ? i : null,
          sourceB: j < k ? j : null,
        },
        detail: {
          title: `Advance pointers -> i=${i}, j=${j}`,
          formula: `i=${i}, j=${j}`,
          detail: "Continuing monotonic sorted intersection.",
          decision: "step",
        },
        metricsDelta: { pointerMovements: va === vb ? 2 : 1 },
      },
    })
  }

  const result = emptyResultBase("sorted-intersection")
  result.foundMatch = out.length > 0
  result.outputValues = out
  result.summary = `Found ${out.length} ${parsed.intersectionMode} intersection element${out.length === 1 ? "" : "s"}: [${out.join(", ")}].`
  result.formula = `[${out.join(", ")}]`

  yield* emitTwoPointersResult({
    context,
    mode: "sorted-intersection",
    result,
    finalOutputValues: out,
    detail: {
      title: "Sorted intersection complete",
      formula: result.formula,
      detail: result.summary,
      decision: "completed",
    },
  })
}

export function* executeSortedSquares(
  parsed: TwoPointersInput,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  const prep = yield* emitExplicitSortPreprocessingIfNeeded({
    context,
    mode: "sorted-squares",
    values: parsed.values,
    sortAndSearch: parsed.sortAndSearch,
  })
  const values = prep.sortedValues
  const n = values.length

  yield* emitTwoPointersInit({
    context,
    parsed: { ...parsed, values },
    pointers: {
      left: n > 0 ? 0 : null,
      right: n > 0 ? n - 1 : null,
      destination: n > 0 ? n - 1 : null,
    },
    detail: {
      title: "Initialize Sorted Squares",
      formula: n > 0 ? `left = 0, right = ${n - 1}, write = ${n - 1}` : "n = 0",
      detail: "Compare outer squares A[L]^2 and A[R]^2 and write larger square backward.",
      decision: "init",
    },
  })

  if (n === 0) {
    const result = emptyResultBase("sorted-squares")
    result.foundMatch = true
    result.outputValues = []
    result.summary = "Empty array: sorted squares = []."
    result.formula = "[]"
    yield* emitTwoPointersResult({
      context,
      mode: "sorted-squares",
      result,
      detail: {
        title: "Empty input",
        formula: "[]",
        detail: result.summary,
        decision: "terminate",
      },
    })
    return
  }

  const output: (number | null)[] = Array.from({ length: n }, () => null)
  let left = 0
  let right = n - 1
  let write = n - 1

  while (left <= right) {
    const lv = values[left]!
    const rv = values[right]!
    const lSq = lv * lv
    const rSq = rv * rv
    const pickLeft = lSq > rSq

    yield context.record({
      type: "tp.pair.compared",
      locationKey: "tp.squares.compare",
      metricDeltas: { reads: 2, multiplications: 2, comparisons: 1 },
      payload: {
        activePair: [left, right],
        invariant: buildTwoPointersInvariant({
          mode: "sorted-squares",
          pointers: { left, right },
        }),
        detail: {
          title: `Compare (${lv})^2 = ${lSq} vs (${rv})^2 = ${rSq}`,
          formula: `${lSq} ${pickLeft ? ">" : "<="} ${rSq}`,
          detail: pickLeft
            ? `Left magnitude |${lv}| is larger; write ${lSq} to output[${write}].`
            : `Right magnitude |${rv}| is >= |${lv}|; write ${rSq} to output[${write}].`,
          decision: pickLeft ? "take-left" : "take-right",
        },
        metricsDelta: { reads: 2, multiplications: 2, comparisons: 1 },
      },
    })

    if (pickLeft) {
      output[write] = lSq
      left += 1
    } else {
      output[write] = rSq
      right -= 1
    }

    const writtenSlot = write
    write -= 1
    yield context.record({
      type: "tp.array.written",
      locationKey: "tp.squares.write",
      metricDeltas: { writes: 1, outputWrites: 1, pointerMovements: 2 },
      payload: {
        phase: "MERGING",
        outputValues: [...output],
        detail: {
          title: `Output[${writtenSlot}] <- ${output[writtenSlot]}`,
          formula: `output[${writtenSlot}] = ${output[writtenSlot]}`,
          detail: `Placed largest remaining square into sorted slot ${writtenSlot}.`,
          decision: "write",
        },
        metricsDelta: { writes: 1, pointerMovements: 2 },
      },
    })

    yield context.record({
      type: "tp.pointers.moved",
      locationKey: "tp.squares.step",
      payload: {
        phase: "MERGING",
        pointers: {
          left: left <= right ? left : null,
          right: left <= right ? right : null,
          destination: write >= 0 ? write : null,
        },
        activePair: left <= right ? [left, right] : null,
        detail: {
          title: `Shrink outer range -> [${left}, ${right}]`,
          formula: `left=${left}, right=${right}, dest=${write}`,
          detail: "Next largest square lives at the updated boundary.",
          decision: "step",
        },
      },
    })
  }

  const finalNums = output.map((v) => v ?? 0)
  const result = emptyResultBase("sorted-squares")
  result.foundMatch = true
  result.outputValues = finalNums
  result.summary = `Sorted squares: [${finalNums.join(", ")}].`
  result.formula = `[${finalNums.join(", ")}]`

  yield* emitTwoPointersResult({
    context,
    mode: "sorted-squares",
    result,
    finalOutputValues: finalNums,
    detail: {
      title: "Sorted squares complete",
      formula: result.formula,
      detail: result.summary,
      decision: "completed",
    },
  })
}
