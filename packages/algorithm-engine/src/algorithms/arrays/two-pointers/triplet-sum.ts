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

export function* executeTripletSum(
  parsed: TwoPointersInput,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  const n = parsed.values.length
  yield* emitTwoPointersInit({
    context,
    parsed,
    pointers: {
      anchor: n >= 3 ? 0 : null,
      left: n >= 3 ? 1 : null,
      right: n >= 3 ? n - 1 : null,
    },
    detail: {
      title: "Initialize Three Sum (3Sum)",
      formula:
        n >= 3
          ? `anchor = 0, left = 1, right = ${n - 1}, target = ${parsed.target}`
          : `n = ${n} (< 3)`,
      detail:
        n >= 3
          ? `Fix anchor i and run two-pointer search on [i+1..${n - 1}] for target ${parsed.target}.`
          : `Array length ${n} cannot form a three-element triplet.`,
      decision: "init",
    },
  })

  const prep = yield* emitExplicitSortPreprocessingIfNeeded({
    context,
    mode: "triplet-sum",
    values: parsed.values,
    sortAndSearch: parsed.sortAndSearch,
    pointers: {
      anchor: n >= 3 ? 0 : null,
      left: n >= 3 ? 1 : null,
      right: n >= 3 ? n - 1 : null,
    },
  })

  const values = prep.sortedValues
  if (n < 3) {
    const result = emptyResultBase("triplet-sum")
    result.summary = `Cannot form a triplet with ${n} element${n === 1 ? "" : "s"}.`
    result.formula = `n = ${n} < 3 -> []`
    yield* emitTwoPointersResult({
      context,
      mode: "triplet-sum",
      result,
      detail: {
        title: "Insufficient elements for 3Sum",
        formula: result.formula,
        detail: result.summary,
        decision: "terminate",
      },
    })
    return
  }

  const foundTriplets: [number, number, number][] = []
  let step = 0

  for (let i = 0; i <= n - 3; i++) {
    const anchorVal = values[i]!
    if (parsed.uniqueTriplets && i > 0 && anchorVal === values[i - 1]) {
      yield context.record({
        type: "tp.pointers.moved",
        locationKey: "tp.triplet.skip-anchor",
        metricDeltas: { duplicateSkips: 1, pointerMovements: 1 },
        payload: {
          phase: "TRAVERSAL",
          pointers: {
            anchor: i,
            left: i + 1,
            right: n - 1,
          },
          duplicateSkippedIndices: [i],
          invariant: buildTwoPointersInvariant({
            mode: "triplet-sum",
            pointers: { left: i + 1, right: n - 1 },
          }),
          detail: {
            title: `Skip duplicate anchor at [${i}]`,
            formula: `A[${i}] (${anchorVal}) === A[${i - 1}]`,
            detail: "Duplicate anchors yield identical value triplets and are skipped safely.",
            decision: "skip-anchor",
          },
          metricsDelta: { duplicateSkips: 1, pointerMovements: 1 },
        },
      })
      continue
    }

    // Safe lower-bound early pruning on ascending array
    if (anchorVal + values[i + 1]! + values[i + 2]! > parsed.target) {
      yield context.record({
        type: "tp.pointers.moved",
        locationKey: "tp.triplet.prune-anchor",
        metricDeltas: { comparisons: 1 },
        payload: {
          phase: "TRAVERSAL",
          pointers: { anchor: i, left: null, right: null },
          invariant: buildTwoPointersInvariant({
            mode: "triplet-sum",
            pointers: { left: i + 1, right: n - 1 },
          }),
          detail: {
            title: `Early prune at anchor [${i}]`,
            formula: `${anchorVal} + ${values[i + 1]} + ${values[i + 2]} > ${parsed.target}`,
            detail: "Minimum possible sum from anchor i onward exceeds target; terminate early.",
            decision: "prune-break",
          },
          metricsDelta: { comparisons: 1 },
        },
      })
      break
    }

    let left = i + 1
    let right = n - 1
    yield context.record({
      type: "tp.pointers.moved",
      locationKey: "tp.triplet.set-anchor",
      metricDeltas: { pointerMovements: 3 },
      payload: {
        phase: "TRAVERSAL",
        pointers: { anchor: i, left, right },
        activePair: [left, right],
        invariant: buildTwoPointersInvariant({
          mode: "triplet-sum",
          pointers: { left, right },
        }),
        detail: {
          title: `Anchor i = ${i} (${anchorVal})`,
          formula: `anchor=${i} (${anchorVal}), left=${left}, right=${right}`,
          detail: `Search [${left}..${right}] for pair sum = ${parsed.target - anchorVal}.`,
          decision: "anchor",
        },
        metricsDelta: { pointerMovements: 3 },
      },
    })

    while (left < right) {
      step += 1
      const lv = values[left]!
      const rv = values[right]!
      const sum = anchorVal + lv + rv

      if (sum === parsed.target) {
        foundTriplets.push([anchorVal, lv, rv])
        yield context.record({
          type: "tp.pair.compared",
          locationKey: "tp.triplet.compare",
          metricDeltas: { reads: 3, additions: 2, comparisons: 1 },
          payload: {
            currentSum: sum,
            activePair: [left, right],
            candidateEntry: {
              step,
              anchorIndex: i,
              left,
              right,
              leftValue: lv,
              rightValue: rv,
              combinedValue: sum,
              outcome: "match",
              eliminatedSide: "both",
            },
            invariant: buildTwoPointersInvariant({
              mode: "triplet-sum",
              pointers: { left, right },
            }),
            detail: {
              title: `Found triplet [${anchorVal}, ${lv}, ${rv}]`,
              formula: `${anchorVal} + ${lv} + ${rv} = ${sum}`,
              detail: `Triplet at indices (${i}, ${left}, ${right}) matches target ${parsed.target}.`,
              decision: "match",
            },
            metricsDelta: { reads: 3, additions: 2, comparisons: 1 },
          },
        })

        yield context.record({
          type: "tp.match.recorded",
          locationKey: "tp.triplet.match",
          metricDeltas: { matchesFound: 1 },
          payload: {
            triplet: [anchorVal, lv, rv],
            matchedIndices: [i, left, right],
            invariant: buildTwoPointersInvariant({
              mode: "triplet-sum",
              pointers: { left, right },
            }),
            detail: {
              title: `Recorded triplet (${anchorVal}, ${lv}, ${rv})`,
              formula: `[${anchorVal}, ${lv}, ${rv}]`,
              detail: "Stored verified triplet; shrinking left and right inward.",
              decision: "record-match",
            },
          },
        })

        left += 1
        right -= 1
        let skips = 0
        const skipped: number[] = []
        if (parsed.uniqueTriplets) {
          while (left < right && values[left] === values[left - 1]) {
            skipped.push(left)
            left += 1
            skips += 1
          }
          while (left < right && values[right] === values[right + 1]) {
            skipped.push(right)
            right -= 1
            skips += 1
          }
        }
        yield context.record({
          type: "tp.pointers.moved",
          locationKey: "tp.triplet.advance",
          metricDeltas: { pointerMovements: 2 + skips, duplicateSkips: skips },
          payload: {
            phase: "TRAVERSAL",
            pointers: { anchor: i, left, right },
            activePair: left < right ? [left, right] : null,
            duplicateSkippedIndices: skipped,
            invariant: buildTwoPointersInvariant({
              mode: "triplet-sum",
              pointers: { left, right },
            }),
            detail: {
              title: "Advance inner pointers",
              formula: `left -> ${left}, right -> ${right}${skips > 0 ? ` (skipped ${skips})` : ""}`,
              detail: "Continued inward search after deduplicating inner bounds.",
              decision: "advance-both",
            },
            metricsDelta: { pointerMovements: 2 + skips, duplicateSkips: skips },
          },
        })
      } else if (sum < parsed.target) {
        yield context.record({
          type: "tp.pair.compared",
          locationKey: "tp.triplet.compare",
          metricDeltas: { reads: 3, additions: 2, comparisons: 1 },
          payload: {
            currentSum: sum,
            activePair: [left, right],
            candidateEntry: {
              step,
              anchorIndex: i,
              left,
              right,
              leftValue: lv,
              rightValue: rv,
              combinedValue: sum,
              outcome: "too-small",
              eliminatedSide: "left",
            },
            invariant: buildTwoPointersInvariant({
              mode: "triplet-sum",
              pointers: { left, right },
            }),
            detail: {
              title: `Sum ${sum} < ${parsed.target}`,
              formula: `${anchorVal} + ${lv} + ${rv} = ${sum} < ${parsed.target}`,
              detail: "Move left inward to increase triplet sum.",
              decision: "left++",
            },
            metricsDelta: { reads: 3, additions: 2, comparisons: 1, eliminatedElements: 1 },
          },
        })
        left += 1
        yield context.record({
          type: "tp.pointers.moved",
          locationKey: "tp.triplet.inc-left",
          metricDeltas: { pointerMovements: 1, eliminatedElements: 1 },
          payload: {
            phase: "TRAVERSAL",
            pointers: { anchor: i, left, right },
            activePair: left < right ? [left, right] : null,
            invariant: buildTwoPointersInvariant({
              mode: "triplet-sum",
              pointers: { left, right },
            }),
            detail: {
              title: `Move left -> ${left}`,
              formula: `anchor=${i}, left=${left}, right=${right}`,
              detail: `Incremented left to ${left}.`,
              decision: "left++",
            },
            metricsDelta: { pointerMovements: 1 },
          },
        })
      } else {
        yield context.record({
          type: "tp.pair.compared",
          locationKey: "tp.triplet.compare",
          metricDeltas: { reads: 3, additions: 2, comparisons: 1 },
          payload: {
            currentSum: sum,
            activePair: [left, right],
            candidateEntry: {
              step,
              anchorIndex: i,
              left,
              right,
              leftValue: lv,
              rightValue: rv,
              combinedValue: sum,
              outcome: "too-large",
              eliminatedSide: "right",
            },
            invariant: buildTwoPointersInvariant({
              mode: "triplet-sum",
              pointers: { left, right },
            }),
            detail: {
              title: `Sum ${sum} > ${parsed.target}`,
              formula: `${anchorVal} + ${lv} + ${rv} = ${sum} > ${parsed.target}`,
              detail: "Move right inward to decrease triplet sum.",
              decision: "right--",
            },
            metricsDelta: { reads: 3, additions: 2, comparisons: 1, eliminatedElements: 1 },
          },
        })
        right -= 1
        yield context.record({
          type: "tp.pointers.moved",
          locationKey: "tp.triplet.dec-right",
          metricDeltas: { pointerMovements: 1, eliminatedElements: 1 },
          payload: {
            phase: "TRAVERSAL",
            pointers: { anchor: i, left, right },
            activePair: left < right ? [left, right] : null,
            invariant: buildTwoPointersInvariant({
              mode: "triplet-sum",
              pointers: { left, right },
            }),
            detail: {
              title: `Move right -> ${right}`,
              formula: `anchor=${i}, left=${left}, right=${right}`,
              detail: `Decremented right to ${right}.`,
              decision: "right--",
            },
            metricsDelta: { pointerMovements: 1 },
          },
        })
      }
    }
  }

  const result = emptyResultBase("triplet-sum")
  result.foundMatch = foundTriplets.length > 0
  result.foundTriplets = foundTriplets
  result.summary =
    foundTriplets.length > 0
      ? `Found ${foundTriplets.length} unique triplet${foundTriplets.length === 1 ? "" : "s"} summing to ${parsed.target}.`
      : `No triplet sums to ${parsed.target}.`
  result.formula =
    foundTriplets.length > 0
      ? foundTriplets.map((t) => `[${t.join(",")}]`).join(", ")
      : "[]"

  yield* emitTwoPointersResult({
    context,
    mode: "triplet-sum",
    result,
    detail: {
      title: "3Sum execution complete",
      formula: result.formula,
      detail: result.summary,
      decision: result.foundMatch ? "completed" : "no-match",
    },
  })
}
