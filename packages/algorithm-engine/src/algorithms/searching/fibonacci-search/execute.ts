import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import type { FibonacciSearchMode } from "../../../structures/search/fibonacci-search-state"
import {
  explainFibonacciComparison,
  explainFibonacciFinalCandidate,
  explainFibonacciGenerationStart,
  explainFibonacciInitialWindow,
  explainFibonacciNumberGenerated,
  explainFibonacciOffsetInitialized,
  explainFibonacciProbeCalculated,
  explainFibonacciWindowUpdated,
} from "./explanations"
import { generateCoveringFibonacciTriple } from "./fibonacci-sequence"
import { reduceFibonacciLeft, reduceFibonacciRight } from "./fibonacci-window"
import { calculateFibonacciProbe } from "./probe-calculator"
import {
  normalizeFibonacciSearchMode,
  type FibonacciSearchInput,
} from "./schema"

/**
 * Canonical deterministic Fibonacci Search kernel matching §15.
 */
export function fibonacciSearchCanonical(
  array: readonly number[],
  target: number,
  mode: FibonacciSearchMode = "any-match",
): number {
  const n = array.length
  if (n === 0) return -1

  let fibM2 = 0
  let fibM1 = 1
  let fibM = 1

  while (fibM < n) {
    fibM2 = fibM1
    fibM1 = fibM
    fibM = fibM1 + fibM2
  }

  let offset = -1
  let result = -1

  while (fibM > 1) {
    const i = Math.min(offset + fibM2, n - 1)
    const value = array[i]!

    if (value < target) {
      fibM = fibM1
      fibM1 = fibM2
      fibM2 = fibM - fibM1
      offset = i
    } else {
      if (value === target) {
        result = i
        if (mode === "any-match") return result
      }
      fibM = fibM2
      fibM1 = fibM1 - fibM2
      fibM2 = fibM - fibM1
    }
  }

  const finalIndex = offset + 1
  if (fibM1 === 1 && finalIndex >= 0 && finalIndex < n) {
    const value = array[finalIndex]!
    if (value === target && (result === -1 || finalIndex < result)) {
      result = finalIndex
    }
  }

  return result
}

export function* executeFibonacciSearch(
  input: FibonacciSearchInput,
  context: ExecutionContextInterface<ExecutionEvent>,
  variant?: string,
): Generator<ExecutionEvent, void, void> {
  const values = [...input.values]
  const n = values.length
  const target = input.target
  const mode = normalizeFibonacciSearchMode(variant ?? input.mode)

  yield context.record({
    type: "execution.started",
    payload: {
      inputSummary:
        n <= 12
          ? `[${values.join(", ")}] target=${target} (${mode})`
          : `${n} sorted elements, target=${target} (${mode})`,
      elementCount: n,
    },
    locationKey: "emptyCheck",
  })

  yield context.record({
    type: "search.started",
    payload: {
      target,
      mode,
      elementCount: n,
      implementation: "fibonacci",
    },
    locationKey: "emptyCheck",
  })

  if (n === 0) {
    yield context.record({
      type: "search.range_exhausted",
      payload: { mode, visitedCount: 0, matchCount: 0 },
      locationKey: "emptyCheck",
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
      locationKey: "emptyCheck",
    })
    yield context.record({
      type: "execution.completed",
      payload: {
        summary: `Empty array (n = 0): target ${target} not found (-1).`,
        completedIndices: [],
      },
      locationKey: "emptyCheck",
    })
    return
  }

  // Stage 1 — Constant-space Fibonacci triple generation until fibM >= n
  yield context.record({
    type: "fibonacci.generation_started",
    payload: {
      arrayLength: n,
      initialSequence: [0, 1, 1],
      fibM2: 0,
      fibM1: 1,
      fibM: 1,
    },
    explanation: explainFibonacciGenerationStart(n),
    locationKey: "initTriple",
  })

  const generated = generateCoveringFibonacciTriple(n)
  for (const step of generated.steps) {
    yield context.record({
      type: "fibonacci.number_generated",
      payload: {
        step: step.step,
        prev2: step.prev2,
        prev1: step.prev1,
        nextValue: step.nextValue,
        sequenceIndex: step.sequenceIndex,
        targetLength: n,
      },
      metricDeltas: {
        fibonacciAdditions: 1,
        fibonacciInitIterations: 1,
      },
      explanation: explainFibonacciNumberGenerated({
        prev2: step.prev2,
        prev1: step.prev1,
        nextValue: step.nextValue,
        arrayLength: n,
      }),
      locationKey: "initTriple",
    })
  }

  let fibM2 = generated.fibM2
  let fibM1 = generated.fibM1
  let fibM = generated.fibM

  yield context.record({
    type: "fibonacci.initial_window_selected",
    payload: {
      arrayLength: n,
      fibM2,
      fibM1,
      fibM,
      sequence: generated.sequence,
      additions: generated.additions,
    },
    metricDeltas: {
      conceptualWindow: fibM,
    },
    explanation: explainFibonacciInitialWindow({
      fibM2,
      fibM1,
      fibM,
      arrayLength: n,
      additions: generated.additions,
    }),
    locationKey: "initTriple",
  })

  let offset = -1
  let result = -1
  let totalComparisons = 0
  let totalReads = 0
  let activeUpperBound = n - 1
  const visitedSet = new Set<number>()
  const eliminatedSet = new Set<number>()

  yield context.record({
    type: "fibonacci.offset_initialized",
    payload: {
      offset,
      arrayLength: n,
    },
    explanation: explainFibonacciOffsetInitialized(),
    locationKey: "initOffset",
  })

  // Stage 2 — Fibonacci partition search loop
  while (fibM > 1) {
    const probe = calculateFibonacciProbe({
      offset,
      fibM2,
      arrayLength: n,
    })

    yield context.record({
      type: "fibonacci.probe_calculated",
      payload: {
        offset,
        fibM2,
        rawIndex: probe.rawIndex,
        maxIndex: probe.maxIndex,
        clampedIndex: probe.clampedIndex,
        wasClamped: probe.wasClamped,
        fibM1,
        fibM,
      },
      explanation: explainFibonacciProbeCalculated(probe),
      locationKey: "calcProbe",
    })

    if (probe.wasClamped) {
      yield context.record({
        type: "fibonacci.probe_clamped",
        payload: {
          rawIndex: probe.rawIndex,
          maxIndex: probe.maxIndex,
          clampedIndex: probe.clampedIndex,
        },
        metricDeltas: {
          probeClamps: 1,
        },
        locationKey: "calcProbe",
      })
    }

    const i = probe.clampedIndex
    const value = values[i]!
    const isNewIndex = !visitedSet.has(i)
    visitedSet.add(i)
    totalReads += 1

    yield context.record({
      type: "element.read",
      payload: { index: i, value },
      metricDeltas: {
        reads: 1,
        mainLoopProbes: 1,
        probes: 1,
        ...(isNewIndex ? { uniqueInspectedIndices: 1 } : {}),
      },
      locationKey: "calcProbe",
    })

    totalComparisons += 1
    yield context.record({
      type: "element.compare",
      payload: {
        leftIndex: i,
        rightIndex: -1,
        leftValue: value,
        rightValue: target,
        outcome: value < target ? "lt" : value > target ? "gt" : "eq",
      },
      metricDeltas: {
        comparisons: 1,
        orderingComparisons: 1,
      },
      explanation: explainFibonacciComparison({
        probeIndex: i,
        probeValue: value,
        target,
        mode,
      }),
      locationKey: value < target ? "rightReduce" : "handleMatch",
    })

    yield context.record({
      type: "comparison.resolved",
      payload: {
        leftIndex: i,
        rightIndex: -1,
        leftValue: value,
        rightValue: target,
        swapRequired: false,
      },
      locationKey: value < target ? "rightReduce" : "handleMatch",
    })

    if (value < target) {
      yield context.record({
        type: "fibonacci.partition_selected",
        payload: {
          direction: "right",
          probeIndex: i,
          probeValue: value,
          target,
        },
        explanation: explainFibonacciComparison({
          probeIndex: i,
          probeValue: value,
          target,
          mode,
        }),
        locationKey: "rightReduce",
      })

      const newlyEliminated: number[] = []
      for (let idx = offset + 1; idx <= Math.min(i, activeUpperBound); idx++) {
        if (!eliminatedSet.has(idx)) {
          eliminatedSet.add(idx)
          newlyEliminated.push(idx)
        }
      }
      if (newlyEliminated.length > 0) {
        yield context.record({
          type: "search.range_eliminated",
          payload: {
            eliminatedIndices: newlyEliminated,
            side: "left",
            low: i + 1,
            high: activeUpperBound,
          },
          metricDeltas: {
            eliminatedElements: newlyEliminated.length,
          },
          locationKey: "rightReduce",
        })
      }

      const nextTriple = reduceFibonacciRight({ fibM2, fibM1, fibM })
      const prevFibM = fibM
      const prevFibM1 = fibM1
      const prevFibM2 = fibM2
      fibM2 = nextTriple.fibM2
      fibM1 = nextTriple.fibM1
      fibM = nextTriple.fibM

      yield context.record({
        type: "fibonacci.window_updated",
        payload: {
          direction: "right",
          prevFibM2,
          prevFibM1,
          prevFibM,
          fibM2,
          fibM1,
          fibM,
        },
        metricDeltas: {
          windowReductions: 1,
          rightReductions: 1,
          conceptualWindow: fibM - prevFibM,
        },
        explanation: explainFibonacciWindowUpdated({
          direction: "right",
          prevFibM2,
          prevFibM1,
          prevFibM,
          fibM2,
          fibM1,
          fibM,
        }),
        locationKey: "rightReduce",
      })

      const previousOffset = offset
      offset = i
      yield context.record({
        type: "fibonacci.offset_updated",
        payload: {
          previousOffset,
          nextOffset: offset,
          excludedCount: newlyEliminated.length,
        },
        metricDeltas: {
          offsetUpdates: 1,
        },
        locationKey: "rightReduce",
      })
    } else {
      // Ordering test (value < target) was false -> test equality value === target
      totalComparisons += 1
      yield context.record({
        type: "element.compare",
        payload: {
          leftIndex: i,
          rightIndex: -1,
          leftValue: value,
          rightValue: target,
          outcome: value === target ? "eq" : "gt",
        },
        metricDeltas: {
          comparisons: 1,
          equalityComparisons: 1,
        },
        explanation: explainFibonacciComparison({
          probeIndex: i,
          probeValue: value,
          target,
          mode,
        }),
        locationKey: value === target ? "handleMatch" : "leftReduce",
      })

      if (value === target) {
        result = i
        if (mode === "any-match") {
          yield context.record({
            type: "fibonacci.partition_selected",
            payload: {
              direction: "match",
              probeIndex: i,
              probeValue: value,
              target,
            },
            explanation: explainFibonacciComparison({
              probeIndex: i,
              probeValue: value,
              target,
              mode,
            }),
            locationKey: "handleMatch",
          })

          yield context.record({
            type: "search.match_found",
            payload: {
              index: i,
              value,
              target,
              mode,
            },
            metricDeltas: {
              matchesFound: 1,
              earlyExit: 1,
            },
            locationKey: "handleMatch",
          })

          yield context.record({
            type: "search.result_returned",
            payload: {
              mode,
              target,
              result: {
                found: true,
                index: result,
                mode,
                terminationReason: "match-found",
              },
              comparisons: totalComparisons,
            },
            locationKey: "handleMatch",
          })

          yield context.record({
            type: "execution.completed",
            payload: {
              summary: `Fibonacci Search found ${target} at index ${result} (${totalReads} read(s), ${totalComparisons} comparison(s), ${generated.additions} initialization addition(s)).`,
              completedIndices: [result],
            },
            locationKey: "handleMatch",
          })
          return
        }

        // First-occurrence mode: record provisional match and narrow left
        yield context.record({
          type: "search.best_match_updated",
          payload: {
            candidateIndex: i,
            previousCandidate: null,
            value,
            target,
          },
          metricDeltas: {
            provisionalMatches: 1,
          },
          locationKey: "handleMatch",
        })
      }

      yield context.record({
        type: "fibonacci.partition_selected",
        payload: {
          direction: value === target ? "left-first-occurrence" : "left",
          probeIndex: i,
          probeValue: value,
          target,
        },
        explanation: explainFibonacciComparison({
          probeIndex: i,
          probeValue: value,
          target,
          mode,
        }),
        locationKey: "leftReduce",
      })

      const newlyEliminated: number[] = []
      const elimStart = value === target ? i : i
      for (
        let idx = Math.max(offset + 1, elimStart);
        idx <= activeUpperBound;
        idx++
      ) {
        if (!eliminatedSet.has(idx)) {
          eliminatedSet.add(idx)
          newlyEliminated.push(idx)
        }
      }
      activeUpperBound = Math.min(activeUpperBound, i - 1)
      if (newlyEliminated.length > 0) {
        yield context.record({
          type: "search.range_eliminated",
          payload: {
            eliminatedIndices: newlyEliminated,
            side: "right",
            low: offset + 1,
            high: activeUpperBound,
          },
          metricDeltas: {
            eliminatedElements: newlyEliminated.length,
          },
          locationKey: "leftReduce",
        })
      }

      const nextTriple = reduceFibonacciLeft({ fibM2, fibM1, fibM })
      const prevFibM = fibM
      const prevFibM1 = fibM1
      const prevFibM2 = fibM2
      fibM2 = nextTriple.fibM2
      fibM1 = nextTriple.fibM1
      fibM = nextTriple.fibM

      yield context.record({
        type: "fibonacci.window_updated",
        payload: {
          direction: "left",
          prevFibM2,
          prevFibM1,
          prevFibM,
          fibM2,
          fibM1,
          fibM,
        },
        metricDeltas: {
          windowReductions: 1,
          leftReductions: 1,
          conceptualWindow: fibM - prevFibM,
        },
        explanation: explainFibonacciWindowUpdated({
          direction: "left",
          prevFibM2,
          prevFibM1,
          prevFibM,
          fibM2,
          fibM1,
          fibM,
        }),
        locationKey: "leftReduce",
      })
    }
  }

  // Stage 3 — Final candidate check at offset + 1 when fibM1 === 1 and bounds permit
  const finalIndex = offset + 1
  let matchedFinalCandidate = false

  if (fibM1 === 1 && finalIndex >= 0 && finalIndex < n) {
    const finalValue = values[finalIndex]!
    const isNewFinal = !visitedSet.has(finalIndex)
    visitedSet.add(finalIndex)
    totalReads += 1

    yield context.record({
      type: "fibonacci.final_candidate_selected",
      payload: {
        finalIndex,
        fibM1,
        offset,
        value: finalValue,
      },
      explanation: explainFibonacciFinalCandidate({
        finalIndex,
        value: finalValue,
        target,
        matched: finalValue === target,
      }),
      locationKey: "finalCandidate",
    })

    yield context.record({
      type: "element.read",
      payload: { index: finalIndex, value: finalValue },
      metricDeltas: {
        reads: 1,
        finalCandidateProbes: 1,
        probes: 1,
        ...(isNewFinal ? { uniqueInspectedIndices: 1 } : {}),
      },
      locationKey: "finalCandidate",
    })

    totalComparisons += 1
    const finalMatches = finalValue === target
    yield context.record({
      type: "element.compare",
      payload: {
        leftIndex: finalIndex,
        rightIndex: -1,
        leftValue: finalValue,
        rightValue: target,
        outcome: finalMatches ? "eq" : finalValue < target ? "lt" : "gt",
      },
      metricDeltas: {
        comparisons: 1,
        equalityComparisons: 1,
      },
      explanation: explainFibonacciFinalCandidate({
        finalIndex,
        value: finalValue,
        target,
        matched: finalMatches,
      }),
      locationKey: "finalCandidate",
    })

    if (finalMatches && (result === -1 || finalIndex < result)) {
      const prevResult = result
      result = finalIndex
      matchedFinalCandidate = true
      if (mode === "first-occurrence") {
        yield context.record({
          type: "search.best_match_updated",
          payload: {
            candidateIndex: finalIndex,
            previousCandidate: prevResult === -1 ? null : prevResult,
            value: finalValue,
            target,
          },
          metricDeltas: {
            provisionalMatches: 1,
          },
          locationKey: "finalCandidate",
        })
      }
    }
  } else {
    const skipReason =
      fibM1 !== 1
        ? `fibM1 = ${fibM1} != 1; no uninspected singleton candidate remains.`
        : `finalIndex = ${finalIndex} is outside valid array range [0, ${n - 1}].`
    yield context.record({
      type: "fibonacci.final_candidate_skipped",
      payload: {
        fibM1,
        finalIndex,
        arrayLength: n,
        reason: skipReason,
      },
      locationKey: "finalCandidate",
    })
  }

  if (result !== -1) {
    yield context.record({
      type: "search.match_found",
      payload: {
        index: result,
        value: values[result]!,
        target,
        mode,
      },
      metricDeltas: {
        matchesFound: 1,
      },
      locationKey: "returnResult",
    })
  } else {
    yield context.record({
      type: "search.range_exhausted",
      payload: {
        mode,
        visitedCount: visitedSet.size,
        matchCount: 0,
      },
      locationKey: "returnResult",
    })
  }

  const terminationReason =
    result === -1
      ? "range-exhausted"
      : matchedFinalCandidate && mode === "any-match"
        ? "final-candidate-match"
        : mode === "first-occurrence"
          ? "first-occurrence-confirmed"
          : "match-found"

  yield context.record({
    type: "search.result_returned",
    payload: {
      mode,
      target,
      result: {
        found: result !== -1,
        index: result,
        mode,
        terminationReason,
      },
      comparisons: totalComparisons,
    },
    locationKey: "returnResult",
  })

  yield context.record({
    type: "execution.completed",
    payload: {
      summary:
        result !== -1
          ? `Fibonacci Search found ${target} at index ${result} (${totalReads} read(s), ${totalComparisons} comparison(s), ${generated.additions} initialization addition(s)).`
          : `Target ${target} is not present in the array -> -1 (${totalReads} read(s), ${totalComparisons} comparison(s), ${generated.additions} initialization addition(s)).`,
      completedIndices: result !== -1 ? [result] : [],
    },
    locationKey: "returnResult",
  })
}
