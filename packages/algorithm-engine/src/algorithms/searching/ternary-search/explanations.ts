import type { TernarySearchMode } from "../../../structures/search/ternary-search-state"

export function explainTernaryMidpoints(params: {
  iteration: number
  low: number
  high: number
  third: number
  mid1: number
  mid2: number
}) {
  return {
    key: "ternary.midpoints_calculated",
    summary: `Iteration ${params.iteration}: divide [${params.low}, ${params.high}] with third = floor((${params.high} - ${params.low}) / 3) = ${params.third} -> mid1 = ${params.mid1}, mid2 = ${params.mid2}.`,
    detail: `mid1 = ${params.low} + ${params.third} = ${params.mid1}, mid2 = ${params.high} - ${params.third} = ${params.mid2}.`,
  }
}

export function explainTernaryFirstProbe(params: {
  mid1: number
  value1: number
  target: number
}) {
  if (params.value1 === params.target) {
    return {
      key: "ternary.first_probe_match",
      summary: `Compare first midpoint a[${params.mid1}] = ${params.value1} === ${params.target}: match at index ${params.mid1}.`,
    }
  }
  return {
    key: "ternary.first_probe_miss",
    summary: `Compare first midpoint a[${params.mid1}] = ${params.value1} !== ${params.target}; check second midpoint if distinct.`,
  }
}

export function explainTernarySecondProbe(params: {
  mid2: number
  value2: number
  target: number
}) {
  if (params.value2 === params.target) {
    return {
      key: "ternary.second_probe_match",
      summary: `Compare second midpoint a[${params.mid2}] = ${params.value2} === ${params.target}: match at index ${params.mid2}.`,
    }
  }
  return {
    key: "ternary.second_probe_miss",
    summary: `Second midpoint a[${params.mid2}] = ${params.value2} !== ${params.target}; select remaining partition.`,
  }
}

export function explainTernaryPartitionSelection(params: {
  decision: "left" | "middle" | "right"
  value1: number
  value2: number
  target: number
  nextLow: number
  nextHigh: number
}) {
  if (params.decision === "left") {
    return {
      key: "ternary.partition_left",
      summary: `Target ${params.target} < first midpoint ${params.value1}. Retain left partition [${params.nextLow}, ${params.nextHigh}].`,
    }
  }
  if (params.decision === "right") {
    return {
      key: "ternary.partition_right",
      summary: `Target ${params.target} > second midpoint ${params.value2}. Retain right partition [${params.nextLow}, ${params.nextHigh}].`,
    }
  }
  return {
    key: "ternary.partition_middle",
    summary: `${params.value1} < ${params.target} < ${params.value2}. Retain middle partition [${params.nextLow}, ${params.nextHigh}] and exclude mid1, mid2.`,
  }
}

export function explainTernaryProvisionalMatch(params: {
  index: number
  nextHigh: number
}) {
  return {
    key: "ternary.provisional_match",
    summary: `Match at index ${params.index} recorded as provisional best; in first-occurrence mode, continue narrowing [low, ${params.nextHigh}] for an earlier duplicate.`,
  }
}

export function explainTernaryOrderingCheck(params: {
  predicate: string
  passed: boolean
  branch: string
}) {
  return {
    key: "ternary.ordering_check",
    summary: `Check ordering: ${params.predicate} -> ${params.passed ? `true (${params.branch})` : "false"}.`,
  }
}

export function explainTernaryCoincideStop(params: {
  mid1: number
  value1: number
  target: number
}) {
  return {
    key: "ternary.coincide_stop",
    summary: `mid1 === mid2 === ${params.mid1} with ${params.value1} !== ${params.target}: skip duplicate read and terminate.`,
  }
}

export function explainTernaryExactMatch(params: {
  role: "first" | "second"
  index: number
  value: number
  target: number
}) {
  return {
    key: "ternary.exact_match",
    summary: `Match at ${params.role} midpoint index ${params.index} (${params.value}) === target ${params.target}.`,
  }
}

export function explainTernaryResult(params: {
  index: number
  target: number
  mode: TernarySearchMode
  reads: number
  comparisons: number
  iterations: number
}) {
  if (params.index >= 0) {
    return {
      key: "ternary.result_found",
      summary: `Ternary Search (${params.mode}) found ${params.target} at index ${params.index} (${params.iterations} iteration(s), ${params.reads} read(s), ${params.comparisons} comparison(s)).`,
    }
  }
  return {
    key: "ternary.result_missing",
    summary: `Ternary Search (${params.mode}) terminated with -1: ${params.target} not found (${params.iterations} iteration(s), ${params.reads} read(s), ${params.comparisons} comparison(s)).`,
  }
}
