import type { LinearSearchMode, LinearSearchResult } from "./search-modes"

export function explainSearchStart(
  target: number,
  mode: LinearSearchMode,
  elementCount: number,
): string {
  return `Start ${mode}-occurrence Linear Search for target ${target} across ${elementCount} element(s).`
}

export function explainComparisonOutcome(params: {
  index: number
  value: number
  target: number
  matched: boolean
  mode: LinearSearchMode
}): string {
  if (!params.matched) {
    return `Compare a[${params.index}] (${params.value} === ${params.target}) -> false; advance pointer i to ${params.index + 1}.`
  }
  if (params.mode === "first") {
    return `Compare a[${params.index}] (${params.value} === ${params.target}) -> true; return first matching index ${params.index}.`
  }
  if (params.mode === "last") {
    return `Compare a[${params.index}] (${params.value} === ${params.target}) -> true; update lastMatch = ${params.index} and continue scan.`
  }
  return `Compare a[${params.index}] (${params.value} === ${params.target}) -> true; append index ${params.index} and continue scan.`
}

export function explainFinalResult(
  result: LinearSearchResult,
  target: number,
  comparisons: number,
): string {
  if (result.mode === "all") {
    return result.found
      ? `Found ${result.indices.length} match(es) for ${target} at indices [${result.indices.join(", ")}] after ${comparisons} comparison(s).`
      : `Target ${target} absent — returning [] after ${comparisons} comparison(s).`
  }
  return result.found
    ? `Found ${target} (${result.mode}) at index ${result.index} (position ${result.index + 1}) after ${comparisons} comparison(s).`
    : `Target ${target} absent — returning -1 after ${comparisons} comparison(s).`
}
