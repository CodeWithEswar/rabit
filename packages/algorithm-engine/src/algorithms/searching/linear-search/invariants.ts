import type { ExecutionEvent } from "../../../core/events"
import { applyUniversalEvent, createInitialArrayState } from "../../../core/state-reducer"
import { createInitialSearchState } from "../../../structures/search/search-reducer"
import type { LinearSearchMode, LinearSearchResult } from "./search-modes"

export function linearSearchFirst(
  array: readonly number[],
  target: number,
): number {
  for (let i = 0; i < array.length; i++) {
    if (array[i] === target) {
      return i
    }
  }
  return -1
}

export function linearSearchLast(
  array: readonly number[],
  target: number,
): number {
  let lastIndex = -1
  for (let i = 0; i < array.length; i++) {
    if (array[i] === target) {
      lastIndex = i
    }
  }
  return lastIndex
}

export function linearSearchAll(
  array: readonly number[],
  target: number,
): number[] {
  const matches: number[] = []
  for (let i = 0; i < array.length; i++) {
    if (array[i] === target) {
      matches.push(i)
    }
  }
  return matches
}

export function linearSearchReference(
  array: readonly number[],
  target: number,
  mode: LinearSearchMode,
): LinearSearchResult {
  if (mode === "all") {
    const indices = linearSearchAll(array, target)
    return { mode: "all", found: indices.length > 0, indices }
  }
  if (mode === "last") {
    const index = linearSearchLast(array, target)
    return { mode: "last", found: index !== -1, index }
  }
  const index = linearSearchFirst(array, target)
  return { mode: "first", found: index !== -1, index }
}

export interface LinearSearchInvariantReport {
  ok: boolean
  violations: string[]
}

export function verifyLinearSearchTraceInvariants(
  initialValues: readonly number[],
  target: number,
  mode: LinearSearchMode,
  events: readonly ExecutionEvent[],
): LinearSearchInvariantReport {
  const violations: string[] = []
  let state = createInitialArrayState(initialValues, "Checking invariants", mode)
  state.searchState = createInitialSearchState(target, mode, mode)

  let lastVisited = -1
  for (const evt of events) {
    state = applyUniversalEvent(state, evt)
    const ss = state.searchState
    if (!ss) continue

    // 1. Input immutability
    const currentVals = state.items.map((x) => x.value)
    if (
      currentVals.length !== initialValues.length ||
      currentVals.some((v, idx) => v !== initialValues[idx])
    ) {
      violations.push(`Step ${evt.stepIndex}: Input array was mutated.`)
    }

    // 2. Sequential progression of visited indices
    for (const idx of ss.visitedIndices) {
      if (idx < 0 || idx >= initialValues.length) {
        violations.push(`Step ${evt.stepIndex}: Visited index ${idx} out of bounds.`)
      }
    }
    if (evt.type === "search.element_visited") {
      if (evt.payload.index !== lastVisited + 1) {
        violations.push(
          `Step ${evt.stepIndex}: Expected sequential index ${lastVisited + 1}, got ${evt.payload.index}.`,
        )
      }
      lastVisited = evt.payload.index
    }

    // 3. Mode-specific prefix invariants after each state-updating decision
    if (
      evt.type === "search.element_rejected" ||
      evt.type === "search.latest_match_updated" ||
      evt.type === "search.match_recorded"
    ) {
      const prefixLimit = ss.visitedIndices.length
      if (mode === "first" && evt.type === "search.element_rejected") {
        const hasMatchInPrefix = initialValues
          .slice(0, prefixLimit)
          .some((v) => v === target)
        if (hasMatchInPrefix) {
          violations.push(
            `Step ${evt.stepIndex}: First-occurrence mode rejected past an earlier match.`,
          )
        }
      }
      if (mode === "last" && evt.type === "search.latest_match_updated" && ss.latestMatchIndex !== null) {
        const maxInVisited = linearSearchLast(
          initialValues.slice(0, prefixLimit),
          target,
        )
        if (ss.latestMatchIndex !== maxInVisited) {
          violations.push(
            `Step ${evt.stepIndex}: latestMatchIndex=${ss.latestMatchIndex} != prefix max ${maxInVisited}.`,
          )
        }
      }
      if (mode === "all" && evt.type === "search.match_recorded") {
        const prefixMatches = linearSearchAll(
          initialValues.slice(0, prefixLimit),
          target,
        )
        if (
          ss.matchingIndices.length !== prefixMatches.length ||
          ss.matchingIndices.some((v, idx) => v !== prefixMatches[idx])
        ) {
          violations.push(
            `Step ${evt.stepIndex}: All-occurrence matches [${ss.matchingIndices.join(",")}] mismatch prefix matches [${prefixMatches.join(",")}].`,
          )
        }
      }
    }
  }

  return { ok: violations.length === 0, violations }
}
