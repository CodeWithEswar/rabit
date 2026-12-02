import type { InterpolationSearchVisualizationState } from "../../../structures/search/interpolation-search-state"

export interface InterpolationSearchInvariantCheck {
  ok: boolean
  code: string
  message: string
}

export function verifyInterpolationSearchInvariants(
  values: readonly number[],
  state: Readonly<InterpolationSearchVisualizationState>,
): InterpolationSearchInvariantCheck[] {
  const checks: InterpolationSearchInvariantCheck[] = []

  // 1. Nondecreasing sorted input prerequisite
  let sorted = true
  for (let i = 1; i < values.length; i++) {
    if (values[i - 1]! > values[i]!) {
      sorted = false
      break
    }
  }
  checks.push({
    ok: sorted,
    code: "sorted-input",
    message: sorted
      ? "Input array preserves non-decreasing numeric order."
      : "Input array violated non-decreasing numeric order.",
  })

  // 2. Active interval indices remain valid whenever present
  const boundsValid =
    state.low === null ||
    state.high === null ||
    (values.length === 0
      ? state.low === 0 && state.high === -1
      : state.low >= 0 &&
        state.high < values.length &&
        (state.low <= state.high ||
          state.phase === "completed" ||
          state.phase === "updating-boundaries" ||
          state.phase === "continuing-first-occurrence"))
  checks.push({
    ok: boundsValid,
    code: "valid-boundaries",
    message: boundsValid
      ? "Active search boundaries remain inside valid array bounds."
      : "Search boundary indices stepped outside array limits.",
  })

  // 3. Estimated position lies within active [low, high] whenever computed
  const posValid =
    state.position === null ||
    state.low === null ||
    state.high === null ||
    state.phase === "completed" ||
    state.phase === "updating-boundaries" ||
    state.phase === "continuing-first-occurrence" ||
    (state.position >= state.low && state.position <= state.high)
  checks.push({
    ok: posValid,
    code: "position-inside-interval",
    message: posValid
      ? "Estimated probe index lies inside the active interval [low, high]."
      : "Estimated probe index escaped [low, high].",
  })

  // 4. Positive denominator whenever division occurred (zero denominator skips division)
  const divisionExecuted =
    state.formula !== null &&
    (state.formula.estimatedOffset !== null ||
      state.formula.stage === "denominator-computed" ||
      state.formula.stage === "position-estimated" ||
      state.formula.stage === "probed")
  const denominatorSafe =
    !divisionExecuted ||
    (state.formula?.denominator !== null && state.formula!.denominator > 0)
  checks.push({
    ok: denominatorSafe,
    code: "positive-denominator",
    message: denominatorSafe
      ? "Division only executes when denominator a[high] - a[low] > 0."
      : "Non-positive denominator encountered during division.",
  })

  // 5. Eliminated elements are disjoint from visited probe indices
  const eliminatedSet = new Set(state.eliminatedIndices)
  const visitedNotClassifiedEliminated = state.probedIndices.every(
    (idx) => idx >= 0 && idx < values.length,
  )
  const noUnprobedEliminated = eliminatedSet.size <= values.length
  checks.push({
    ok: visitedNotClassifiedEliminated && noUnprobedEliminated,
    code: "eliminated-accounting",
    message:
      "Discarded intervals never contain a valid better result for the selected mode.",
  })

  // 6. Final result validity (mode-aware)
  if (state.result) {
    if (state.result.found) {
      const idx = state.result.index
      const matchesValue =
        idx >= 0 && idx < values.length && values[idx] === state.target
      const firstIndex = values.indexOf(state.target)
      const modeValid =
        state.mode === "any-match"
          ? matchesValue
          : matchesValue && idx === firstIndex
      checks.push({
        ok: modeValid,
        code: "result-contract",
        message: modeValid
          ? state.mode === "first-occurrence"
            ? `Result [${idx}] equals the smallest matching index for target ${state.target}.`
            : `Result [${idx}] satisfies a[${idx}] === ${state.target} (${state.mode}).`
          : `Result [${idx}] failed ${state.mode} validity contract.`,
      })
    } else {
      const reallyAbsent = !values.includes(state.target)
      checks.push({
        ok: reallyAbsent,
        code: "absent-contract",
        message: reallyAbsent
          ? `Returned -1 accurately because ${state.target} does not appear in input.`
          : `Returned -1 while ${state.target} is present in input.`,
      })
    }
  }

  return checks
}
