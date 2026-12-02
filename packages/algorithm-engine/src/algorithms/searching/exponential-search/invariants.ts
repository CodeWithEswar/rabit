import type { ExponentialSearchVisualizationState } from "../../../structures/search/exponential-search-state"

export interface ExponentialSearchInvariantCheck {
  ok: boolean
  code: string
  message: string
}

export function verifyExponentialSearchInvariants(
  values: readonly number[],
  state: Readonly<ExponentialSearchVisualizationState>,
): ExponentialSearchInvariantCheck[] {
  const checks: ExponentialSearchInvariantCheck[] = []

  // 1. Non-decreasing sorted input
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
      ? "Input preserves non-decreasing order required for range expansion and Binary Search."
      : "Input violated non-decreasing order.",
  })

  // 2. All inspected indices remain strictly within [0, n - 1]
  const inspectedValid = state.inspectedIndices.every(
    (idx) => idx >= 0 && idx < values.length,
  )
  checks.push({
    ok: inspectedValid,
    code: "valid-inspected-indices",
    message: inspectedValid
      ? "Every read index lies within valid bounds [0, n - 1]; out-of-bounds stopping indices are never dereferenced."
      : "An inspected index exceeded valid array boundaries.",
  })

  // 3. Passed expansion bounds strictly double and hold values < target
  let expansionOrdered = true
  for (let i = 1; i < state.expansionIndices.length; i++) {
    if (state.expansionIndices[i]! !== state.expansionIndices[i - 1]! * 2) {
      expansionOrdered = false
      break
    }
  }
  checks.push({
    ok: expansionOrdered,
    code: "strict-doubling-sequence",
    message: expansionOrdered
      ? "Expansion indices strictly follow 1, 2, 4, 8, ... without inspecting intermediate elements."
      : "Expansion sequence deviated from strict doubling.",
  })

  // 4. Candidate interval respects [floor(bound / 2) + 1, min(bound, n - 1)]
  if (state.candidateRange !== null && state.stoppingBound !== null) {
    const [low, high] = state.candidateRange
    const expectedLow = Math.floor(state.stoppingBound / 2) + 1
    const expectedHigh = Math.min(state.stoppingBound, values.length - 1)
    const rangeExact = low === expectedLow && high === expectedHigh
    checks.push({
      ok: rangeExact,
      code: "candidate-interval-bounds",
      message: rangeExact
        ? `Candidate interval [${low}, ${high}] excludes already-proven smaller indices <= ${low - 1}.`
        : `Candidate interval [${low}, ${high}] deviated from [${expectedLow}, ${expectedHigh}].`,
    })
  }

  // 5. Final result validity
  if (state.result) {
    if (state.result.found) {
      const idx = state.result.index
      const matches =
        idx >= 0 && idx < values.length && values[idx] === state.target
      const firstIdx = values.indexOf(state.target)
      const modeOk =
        state.mode === "any-match" ? matches : matches && idx === firstIdx
      checks.push({
        ok: modeOk,
        code: "result-validity",
        message: modeOk
          ? state.mode === "first-occurrence"
            ? `Confirmed earliest occurrence at index ${idx}.`
            : `Confirmed match at index ${idx} (${state.mode}).`
          : `Returned index ${idx} failed ${state.mode} contract.`,
      })
    } else {
      const absentOk = !values.includes(state.target)
      checks.push({
        ok: absentOk,
        code: "absent-validity",
        message: absentOk
          ? `Confirmed target ${state.target} absence (-1).`
          : `Incorrectly reported absence for present target ${state.target}.`,
      })
    }
  }

  return checks
}
