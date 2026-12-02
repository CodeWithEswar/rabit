import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import type { TernarySearchMode } from "../../../structures/search/ternary-search-state"
import {
  explainTernaryCoincideStop,
  explainTernaryExactMatch,
  explainTernaryFirstProbe,
  explainTernaryMidpoints,
  explainTernaryOrderingCheck,
  explainTernaryPartitionSelection,
  explainTernaryProvisionalMatch,
  explainTernaryResult,
  explainTernarySecondProbe,
} from "./explanations"
import { calculateTernaryMidpoints } from "./midpoint-calculator"
import { computeTernaryPartitions } from "./partition"
import { normalizeTernarySearchMode, type TernarySearchInput } from "./schema"

/**
 * Canonical iterative exact-value Ternary Search kernel over sorted arrays (§15).
 */
export function ternarySearchCanonical(
  array: readonly number[],
  target: number,
  mode: TernarySearchMode = "any-match",
): number {
  let low = 0
  let high = array.length - 1
  let result = -1

  while (low <= high) {
    const third = Math.floor((high - low) / 3)
    const mid1 = low + third
    const mid2 = high - third

    const value1 = array[mid1]!
    if (value1 === target) {
      result = mid1
      if (mode === "any-match") return result
      high = mid1 - 1
      continue
    }

    if (mid1 === mid2) {
      break
    }

    const value2 = array[mid2]!
    if (value2 === target) {
      result = mid2
      if (mode === "any-match") return result
      high = mid2 - 1
      continue
    }

    if (target < value1) {
      high = mid1 - 1
    } else if (target > value2) {
      low = mid2 + 1
    } else {
      low = mid1 + 1
      high = mid2 - 1
    }
  }

  return result
}

export function* executeTernarySearch(
  input: TernarySearchInput,
  context: ExecutionContextInterface<ExecutionEvent>,
  variant?: string,
): Generator<ExecutionEvent, void, void> {
  const values = [...input.values]
  const n = values.length
  const target = input.target
  const mode = normalizeTernarySearchMode(variant ?? input.mode)

  yield context.record({
    type: "execution.started",
    payload: {
      inputSummary:
        n <= 12
          ? `[${values.join(", ")}] target=${target} (${mode})`
          : `${n} sorted elements, target=${target} (${mode})`,
      elementCount: n,
    },
    locationKey: "init",
  })

  yield context.record({
    type: "search.started",
    payload: {
      mode,
      target,
      elementCount: n,
    },
    locationKey: "init",
  })

  if (n === 0) {
    const emptyExpl = explainTernaryResult({
      index: -1,
      target,
      mode,
      reads: 0,
      comparisons: 0,
      iterations: 0,
    })

    yield context.record({
      type: "search.range_exhausted",
      payload: {
        mode,
        visitedCount: 0,
        matchCount: 0,
      },
      explanation: emptyExpl,
      locationKey: "returnResult",
    })

    yield context.record({
      type: "search.result_returned",
      payload: {
        mode,
        target,
        result: {
          found: false,
          index: -1,
          mode,
          terminationReason: "empty-array",
        },
        comparisons: 0,
      },
      explanation: emptyExpl,
      locationKey: "returnResult",
    })

    yield context.record({
      type: "execution.completed",
      payload: {
        summary: emptyExpl.summary,
      },
      explanation: emptyExpl,
      locationKey: "returnResult",
    })
    return
  }

  let low = 0
  let high = n - 1
  let result = -1
  let iteration = 0
  let reads = 0
  let comparisons = 0
  let coincidingMiss = false
  const visitedSet = new Set<number>()
  const eliminatedSet = new Set<number>()

  const markEliminatedRange = (start: number, end: number): number[] => {
    const newly: number[] = []
    for (let idx = Math.max(0, start); idx <= Math.min(n - 1, end); idx += 1) {
      if (!eliminatedSet.has(idx)) {
        eliminatedSet.add(idx)
        newly.push(idx)
      }
    }
    return newly
  }

  while (low <= high) {
    iteration += 1
    const calc = calculateTernaryMidpoints(low, high)
    const parts = computeTernaryPartitions(low, calc.mid1, calc.mid2, high)

    yield context.record({
      type: "ternary.iteration_started",
      payload: {
        iteration,
        low,
        high,
        remaining: calc.remaining,
      },
      metricDeltas: {
        iterations: 1,
      },
      locationKey: "midpoints",
    })

    yield context.record({
      type: "ternary.third_calculated",
      payload: {
        iteration,
        low,
        high,
        third: calc.third,
      },
      metricDeltas: {
        thirdCalculations: 1,
      },
      locationKey: "midpoints",
    })

    yield context.record({
      type: "ternary.midpoints_calculated",
      payload: {
        iteration,
        low,
        high,
        third: calc.third,
        mid1: calc.mid1,
        mid2: calc.mid2,
        midpointsCoincide: calc.midpointsCoincide,
        left: parts.left,
        middle: parts.middle,
        right: parts.right,
      },
      metricDeltas: {
        midpointCalculations: 1,
      },
      explanation: explainTernaryMidpoints({
        iteration,
        low,
        high,
        third: calc.third,
        mid1: calc.mid1,
        mid2: calc.mid2,
      }),
      isCheckpointHint: true,
      locationKey: "midpoints",
    })

    // First midpoint inspection
    yield context.record({
      type: "ternary.first_probe_selected",
      payload: {
        iteration,
        mid1: calc.mid1,
      },
      locationKey: "probeMid1",
    })

    const value1 = values[calc.mid1]!
    const isNewMid1 = !visitedSet.has(calc.mid1)
    visitedSet.add(calc.mid1)
    reads += 1

    yield context.record({
      type: "element.read",
      payload: {
        index: calc.mid1,
        value: value1,
      },
      metricDeltas: {
        reads: 1,
        probes: 1,
        ...(isNewMid1 ? { uniqueInspectedIndices: 1 } : {}),
      },
      locationKey: "probeMid1",
    })

    comparisons += 1
    const eq1 = value1 === target
    yield context.record({
      type: "element.compare",
      payload: {
        leftIndex: calc.mid1,
        rightIndex: -1,
        leftValue: value1,
        rightValue: target,
        outcome: eq1 ? "eq" : value1 < target ? "lt" : "gt",
      },
      metricDeltas: {
        comparisons: 1,
        equalityComparisons: 1,
      },
      explanation: explainTernaryFirstProbe({
        mid1: calc.mid1,
        value1,
        target,
      }),
      locationKey: "probeMid1",
    })

    yield context.record({
      type: "comparison.resolved",
      payload: {
        leftIndex: calc.mid1,
        rightIndex: -1,
        leftValue: value1,
        rightValue: target,
        swapRequired: false,
      },
      locationKey: "probeMid1",
    })

    if (eq1) {
      const prevBest = result >= 0 ? result : null
      result = calc.mid1

      yield context.record({
        type: "search.match_found",
        payload: {
          index: calc.mid1,
          value: value1,
          target,
          mode,
        },
        metricDeltas: {
          firstMidpointMatches: 1,
          ...(prevBest === null ? { matchesFound: 1 } : {}),
          ...(mode === "first-occurrence" ? { provisionalMatches: 1 } : {}),
        },
        locationKey: "probeMid1",
      })

      yield context.record({
        type: "search.best_match_updated",
        payload: {
          candidateIndex: calc.mid1,
          previousCandidate: prevBest,
          value: value1,
          target,
        },
        explanation:
          mode === "any-match"
            ? explainTernaryExactMatch({
                role: "first",
                index: calc.mid1,
                value: value1,
                target,
              })
            : explainTernaryProvisionalMatch({
                index: calc.mid1,
                nextHigh: calc.mid1 - 1,
              }),
        locationKey: "probeMid1",
      })

      yield context.record({
        type: "ternary.second_probe_skipped",
        payload: {
          iteration,
          mid1: calc.mid1,
          mid2: calc.mid2,
          reason: "first-midpoint-matched",
        },
        metricDeltas: {
          secondProbesSkipped: 1,
        },
        locationKey: "probeMid1",
      })

      if (mode === "any-match") {
        yield context.record({
          type: "ternary.partition_selected",
          payload: {
            iteration,
            decision: "match",
            mid1: calc.mid1,
            mid2: calc.mid2,
            nextLow: calc.mid1,
            nextHigh: calc.mid1,
          },
          explanation: explainTernaryExactMatch({
            role: "first",
            index: calc.mid1,
            value: value1,
            target,
          }),
          locationKey: "probeMid1",
        })
        yield context.record({
          type: "search.early_exit",
          payload: {
            matchedIndex: calc.mid1,
            value: value1,
            comparisons,
            reason: "Matched first midpoint in any-match mode.",
          },
          metricDeltas: { earlyExit: 1 },
          locationKey: "probeMid1",
        })
        yield context.record({
          type: "ternary.iteration_completed",
          payload: { iteration, low, high },
          locationKey: "probeMid1",
        })
        break
      }

      const nextHigh = calc.mid1 - 1
      const newlyEliminated = markEliminatedRange(calc.mid1, high)

      yield context.record({
        type: "ternary.partition_selected",
        payload: {
          iteration,
          decision: "first-occurrence-left",
          mid1: calc.mid1,
          mid2: calc.mid2,
          nextLow: low,
          nextHigh,
        },
        explanation: explainTernaryProvisionalMatch({
          index: calc.mid1,
          nextHigh,
        }),
        locationKey: "probeMid1",
      })

      if (newlyEliminated.length > 0) {
        yield context.record({
          type: "search.range_eliminated",
          payload: {
            eliminatedIndices: newlyEliminated,
            side: "right",
            low,
            high: nextHigh,
          },
          metricDeltas: {
            eliminatedElements: newlyEliminated.length,
          },
          locationKey: "probeMid1",
        })
      }

      const prevHigh = high
      high = nextHigh
      yield context.record({
        type: "search.boundaries_updated",
        payload: {
          previousLow: low,
          previousHigh: prevHigh,
          low,
          high,
          updatedPointer: "high",
          comparisonText: `a[${calc.mid1}] === ${target} (first-occurrence)`,
          outcomeText: `Retain [${low}, ${high}] strictly before provisional match ${result}.`,
        },
        metricDeltas: {
          boundaryUpdates: 1,
        },
        locationKey: "probeMid1",
      })

      yield context.record({
        type: "ternary.iteration_completed",
        payload: { iteration, low, high },
        locationKey: "probeMid1",
      })
      continue
    }

    // Check coinciding midpoints before reading mid2
    if (calc.midpointsCoincide) {
      coincidingMiss = true
      const newlyEliminated = markEliminatedRange(calc.mid1, calc.mid1)

      yield context.record({
        type: "ternary.second_probe_skipped",
        payload: {
          iteration,
          mid1: calc.mid1,
          mid2: calc.mid2,
          reason: "midpoints-coincide",
        },
        metricDeltas: {
          secondProbesSkipped: 1,
          coincidingMidpointStops: 1,
        },
        locationKey: "coincideGuard",
      })

      if (newlyEliminated.length > 0) {
        yield context.record({
          type: "search.range_eliminated",
          payload: {
            eliminatedIndices: newlyEliminated,
            side: "midpoint",
            low: calc.mid1 + 1,
            high: calc.mid1 - 1,
          },
          metricDeltas: {
            eliminatedElements: newlyEliminated.length,
          },
          locationKey: "coincideGuard",
        })
      }

      yield context.record({
        type: "ternary.partition_selected",
        payload: {
          iteration,
          decision: "coinciding-stop",
          mid1: calc.mid1,
          mid2: calc.mid2,
          nextLow: low + 1,
          nextHigh: high - 1,
        },
        explanation: explainTernaryCoincideStop({
          mid1: calc.mid1,
          value1,
          target,
        }),
        locationKey: "coincideGuard",
      })

      yield context.record({
        type: "ternary.iteration_completed",
        payload: { iteration, low, high },
        locationKey: "coincideGuard",
      })
      break
    }

    // Distinct second midpoint read + equality comparison
    yield context.record({
      type: "ternary.second_probe_selected",
      payload: {
        iteration,
        mid2: calc.mid2,
      },
      locationKey: "probeMid2",
    })

    const value2 = values[calc.mid2]!
    const isNewMid2 = !visitedSet.has(calc.mid2)
    visitedSet.add(calc.mid2)
    reads += 1

    yield context.record({
      type: "element.read",
      payload: {
        index: calc.mid2,
        value: value2,
      },
      metricDeltas: {
        reads: 1,
        probes: 1,
        ...(isNewMid2 ? { uniqueInspectedIndices: 1 } : {}),
      },
      locationKey: "probeMid2",
    })

    comparisons += 1
    const eq2 = value2 === target
    yield context.record({
      type: "element.compare",
      payload: {
        leftIndex: calc.mid2,
        rightIndex: -1,
        leftValue: value2,
        rightValue: target,
        outcome: eq2 ? "eq" : value2 < target ? "lt" : "gt",
      },
      metricDeltas: {
        comparisons: 1,
        equalityComparisons: 1,
      },
      explanation: explainTernarySecondProbe({
        mid2: calc.mid2,
        value2,
        target,
      }),
      locationKey: "probeMid2",
    })

    yield context.record({
      type: "comparison.resolved",
      payload: {
        leftIndex: calc.mid2,
        rightIndex: -1,
        leftValue: value2,
        rightValue: target,
        swapRequired: false,
      },
      locationKey: "probeMid2",
    })

    if (eq2) {
      const prevBest = result >= 0 ? result : null
      result = calc.mid2

      yield context.record({
        type: "search.match_found",
        payload: {
          index: calc.mid2,
          value: value2,
          target,
          mode,
        },
        metricDeltas: {
          secondMidpointMatches: 1,
          ...(prevBest === null ? { matchesFound: 1 } : {}),
          ...(mode === "first-occurrence" ? { provisionalMatches: 1 } : {}),
        },
        locationKey: "probeMid2",
      })

      yield context.record({
        type: "search.best_match_updated",
        payload: {
          candidateIndex: calc.mid2,
          previousCandidate: prevBest,
          value: value2,
          target,
        },
        explanation:
          mode === "any-match"
            ? explainTernaryExactMatch({
                role: "second",
                index: calc.mid2,
                value: value2,
                target,
              })
            : explainTernaryProvisionalMatch({
                index: calc.mid2,
                nextHigh: calc.mid2 - 1,
              }),
        locationKey: "probeMid2",
      })

      if (mode === "any-match") {
        yield context.record({
          type: "ternary.partition_selected",
          payload: {
            iteration,
            decision: "match",
            mid1: calc.mid1,
            mid2: calc.mid2,
            nextLow: calc.mid2,
            nextHigh: calc.mid2,
          },
          explanation: explainTernaryExactMatch({
            role: "second",
            index: calc.mid2,
            value: value2,
            target,
          }),
          locationKey: "probeMid2",
        })
        yield context.record({
          type: "search.early_exit",
          payload: {
            matchedIndex: calc.mid2,
            value: value2,
            comparisons,
            reason: "Matched second midpoint in any-match mode.",
          },
          metricDeltas: { earlyExit: 1 },
          locationKey: "probeMid2",
        })
        yield context.record({
          type: "ternary.iteration_completed",
          payload: { iteration, low, high },
          locationKey: "probeMid2",
        })
        break
      }

      const nextHigh = calc.mid2 - 1
      const newlyEliminated = markEliminatedRange(calc.mid2, high)

      yield context.record({
        type: "ternary.partition_selected",
        payload: {
          iteration,
          decision: "first-occurrence-left",
          mid1: calc.mid1,
          mid2: calc.mid2,
          nextLow: low,
          nextHigh,
        },
        explanation: explainTernaryProvisionalMatch({
          index: calc.mid2,
          nextHigh,
        }),
        locationKey: "probeMid2",
      })

      if (newlyEliminated.length > 0) {
        yield context.record({
          type: "search.range_eliminated",
          payload: {
            eliminatedIndices: newlyEliminated,
            side: "right",
            low,
            high: nextHigh,
          },
          metricDeltas: {
            eliminatedElements: newlyEliminated.length,
          },
          locationKey: "probeMid2",
        })
      }

      const prevHigh = high
      high = nextHigh
      yield context.record({
        type: "search.boundaries_updated",
        payload: {
          previousLow: low,
          previousHigh: prevHigh,
          low,
          high,
          updatedPointer: "high",
          comparisonText: `a[${calc.mid2}] === ${target} (first-occurrence)`,
          outcomeText: `Retain [${low}, ${high}] (includes left & middle) before provisional match ${result}.`,
        },
        metricDeltas: {
          boundaryUpdates: 1,
        },
        locationKey: "probeMid2",
      })

      yield context.record({
        type: "ternary.iteration_completed",
        payload: { iteration, low, high },
        locationKey: "probeMid2",
      })
      continue
    }

    // Ordering predicate 1: target < value1
    comparisons += 1
    const goLeft = target < value1
    yield context.record({
      type: "element.compare",
      payload: {
        leftIndex: calc.mid1,
        rightIndex: -1,
        leftValue: value1,
        rightValue: target,
        outcome: goLeft ? "gt" : "lt",
      },
      metricDeltas: {
        comparisons: 1,
        orderingComparisons: 1,
      },
      explanation: explainTernaryOrderingCheck({
        predicate: `target ${target} < a[${calc.mid1}] (${value1})`,
        passed: goLeft,
        branch: "left partition",
      }),
      locationKey: "leftBranch",
    })

    if (goLeft) {
      const nextHigh = calc.mid1 - 1
      const newlyEliminated = markEliminatedRange(calc.mid1, high)

      yield context.record({
        type: "ternary.partition_selected",
        payload: {
          iteration,
          decision: "left",
          mid1: calc.mid1,
          mid2: calc.mid2,
          nextLow: low,
          nextHigh,
        },
        metricDeltas: {
          leftPartitions: 1,
        },
        explanation: explainTernaryPartitionSelection({
          decision: "left",
          value1,
          value2,
          target,
          nextLow: low,
          nextHigh,
        }),
        locationKey: "leftBranch",
      })

      if (newlyEliminated.length > 0) {
        yield context.record({
          type: "search.range_eliminated",
          payload: {
            eliminatedIndices: newlyEliminated,
            side: "right",
            low,
            high: nextHigh,
          },
          metricDeltas: {
            eliminatedElements: newlyEliminated.length,
          },
          locationKey: "leftBranch",
        })
      }

      const prevHigh = high
      high = nextHigh
      yield context.record({
        type: "search.boundaries_updated",
        payload: {
          previousLow: low,
          previousHigh: prevHigh,
          low,
          high,
          updatedPointer: "high",
          comparisonText: `${target} < ${value1}`,
          outcomeText: `Retain left partition [${low}, ${high}].`,
        },
        metricDeltas: {
          boundaryUpdates: 1,
        },
        locationKey: "leftBranch",
      })

      yield context.record({
        type: "ternary.iteration_completed",
        payload: { iteration, low, high },
        locationKey: "leftBranch",
      })
      continue
    }

    // Ordering predicate 2: target > value2
    comparisons += 1
    const goRight = target > value2
    yield context.record({
      type: "element.compare",
      payload: {
        leftIndex: calc.mid2,
        rightIndex: -1,
        leftValue: value2,
        rightValue: target,
        outcome: goRight ? "lt" : "gt",
      },
      metricDeltas: {
        comparisons: 1,
        orderingComparisons: 1,
      },
      explanation: explainTernaryOrderingCheck({
        predicate: `target ${target} > a[${calc.mid2}] (${value2})`,
        passed: goRight,
        branch: "right partition",
      }),
      locationKey: goRight ? "rightBranch" : "middleBranch",
    })

    if (goRight) {
      const nextLow = calc.mid2 + 1
      const newlyEliminated = markEliminatedRange(low, calc.mid2)

      yield context.record({
        type: "ternary.partition_selected",
        payload: {
          iteration,
          decision: "right",
          mid1: calc.mid1,
          mid2: calc.mid2,
          nextLow,
          nextHigh: high,
        },
        metricDeltas: {
          rightPartitions: 1,
        },
        explanation: explainTernaryPartitionSelection({
          decision: "right",
          value1,
          value2,
          target,
          nextLow,
          nextHigh: high,
        }),
        locationKey: "rightBranch",
      })

      if (newlyEliminated.length > 0) {
        yield context.record({
          type: "search.range_eliminated",
          payload: {
            eliminatedIndices: newlyEliminated,
            side: "left",
            low: nextLow,
            high,
          },
          metricDeltas: {
            eliminatedElements: newlyEliminated.length,
          },
          locationKey: "rightBranch",
        })
      }

      const prevLow = low
      low = nextLow
      yield context.record({
        type: "search.boundaries_updated",
        payload: {
          previousLow: prevLow,
          previousHigh: high,
          low,
          high,
          updatedPointer: "low",
          comparisonText: `${target} > ${value2}`,
          outcomeText: `Retain right partition [${low}, ${high}].`,
        },
        metricDeltas: {
          boundaryUpdates: 1,
        },
        locationKey: "rightBranch",
      })
    } else {
      const nextLow = calc.mid1 + 1
      const nextHigh = calc.mid2 - 1
      const elimLeft = markEliminatedRange(low, calc.mid1)
      const elimRight = markEliminatedRange(calc.mid2, high)
      const newlyEliminated = [...elimLeft, ...elimRight]

      yield context.record({
        type: "ternary.partition_selected",
        payload: {
          iteration,
          decision: "middle",
          mid1: calc.mid1,
          mid2: calc.mid2,
          nextLow,
          nextHigh,
        },
        metricDeltas: {
          middlePartitions: 1,
        },
        explanation: explainTernaryPartitionSelection({
          decision: "middle",
          value1,
          value2,
          target,
          nextLow,
          nextHigh,
        }),
        locationKey: "middleBranch",
      })

      if (newlyEliminated.length > 0) {
        yield context.record({
          type: "search.range_eliminated",
          payload: {
            eliminatedIndices: newlyEliminated,
            side: "outer",
            low: nextLow,
            high: nextHigh,
          },
          metricDeltas: {
            eliminatedElements: newlyEliminated.length,
          },
          locationKey: "middleBranch",
        })
      }

      const prevLow = low
      const prevHigh = high
      low = nextLow
      high = nextHigh
      yield context.record({
        type: "search.boundaries_updated",
        payload: {
          previousLow: prevLow,
          previousHigh: prevHigh,
          low,
          high,
          updatedPointer: "both",
          comparisonText: `${value1} < ${target} < ${value2}`,
          outcomeText: `Retain middle partition [${low}, ${high}] (both midpoints excluded).`,
        },
        metricDeltas: {
          boundaryUpdates: 1,
        },
        locationKey: "middleBranch",
      })
    }

    yield context.record({
      type: "ternary.iteration_completed",
      payload: { iteration, low, high },
      locationKey: "midpoints",
    })
  }

  const terminationReason =
    result >= 0
      ? mode === "first-occurrence"
        ? "first-occurrence-confirmed"
        : "match-found"
      : coincidingMiss
        ? "coinciding-miss"
        : "range-exhausted"

  if (result === -1) {
    yield context.record({
      type: "search.range_exhausted",
      payload: {
        mode,
        visitedCount: visitedSet.size,
        matchCount: 0,
      },
      explanation: explainTernaryResult({
        index: -1,
        target,
        mode,
        reads,
        comparisons,
        iterations: iteration,
      }),
      locationKey: "returnResult",
    })
  }

  const finalExpl = explainTernaryResult({
    index: result,
    target,
    mode,
    reads,
    comparisons,
    iterations: iteration,
  })

  yield context.record({
    type: "search.result_returned",
    payload: {
      mode,
      target,
      result: {
        found: result >= 0,
        index: result,
        mode,
        terminationReason,
      },
      comparisons,
    },
    explanation: finalExpl,
    isCheckpointHint: true,
    locationKey: "returnResult",
  })

  yield context.record({
    type: "execution.completed",
    payload: {
      summary: finalExpl.summary,
    },
    explanation: finalExpl,
    locationKey: "returnResult",
  })
}
