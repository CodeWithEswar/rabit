import type { JumpSearchVisualizationState } from "../../../structures/search/jump-search-state"

export interface JumpSearchInvariantCheck {
  ok: boolean
  code: string
  message: string
}

export function verifyJumpSearchInvariants(
  values: readonly number[],
  state: Readonly<JumpSearchVisualizationState>,
): JumpSearchInvariantCheck[] {
  const checks: JumpSearchInvariantCheck[] = []

  // 1. Nondecreasing array prerequisite
  let sorted = true
  for (let i = 1; i < values.length; i++) {
    if (values[i - 1]! > values[i]!) {
      sorted = false
      break
    }
  }
  checks.push({
    ok: sorted,
    code: "sorted-array",
    message: sorted
      ? "Input array maintains non-decreasing sorted order."
      : "Input array violated non-decreasing sorted order.",
  })

  // 2. Eliminated blocks precede current block and have endpoint < target
  const eliminatedValid = state.eliminatedBlocks.every((blkIdx) => {
    const blk = state.blocks.find((b) => b.index === blkIdx)
    if (!blk) return false
    const val = values[blk.endpoint]
    return val !== undefined && val < state.target
  })
  checks.push({
    ok: eliminatedValid,
    code: "eliminated-strictly-smaller",
    message: eliminatedValid
      ? "All eliminated blocks have endpoint < target."
      : "An eliminated block endpoint was >= target.",
  })

  // 3. Scan index strictly inside candidate block [start, end)
  const scanInBounds =
    state.scanIndex === null ||
    state.candidateBlock === null ||
    (state.scanIndex >= state.candidateBlock.start &&
      state.scanIndex < state.candidateBlock.end)
  checks.push({
    ok: scanInBounds,
    code: "scan-inside-candidate",
    message: scanInBounds
      ? "Scan pointer stayed strictly inside the candidate block."
      : "Scan pointer exceeded candidate block boundaries.",
  })

  // 4. First-occurrence result validity on completion
  if (state.result && state.result.found) {
    const firstIdx = values.indexOf(state.target)
    const firstOk = state.result.index === firstIdx
    checks.push({
      ok: firstOk,
      code: "first-occurrence",
      message: firstOk
        ? `Result [${state.result.index}] matches first occurrence index.`
        : `Expected first occurrence ${firstIdx}, got ${state.result.index}.`,
    })
  }

  return checks
}
