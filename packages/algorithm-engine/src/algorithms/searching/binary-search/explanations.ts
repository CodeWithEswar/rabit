import type {
  BinaryBoundaryConvention,
  BinarySearchImplementation,
  BinarySearchMode,
} from "./search-modes"

export function explainBinarySearchStart(
  target: number,
  mode: BinarySearchMode,
  implementation: BinarySearchImplementation,
  n: number,
): string {
  if (n === 0) {
    return `Array is empty (n = 0); ${mode} Binary Search returns immediately with 0 probes.`
  }
  return `Start ${implementation} ${mode} Binary Search for target ${target} across sorted n = ${n} elements.`
}

export function explainMidpointCalc(
  low: number,
  high: number,
  mid: number,
  value: number,
  convention: BinaryBoundaryConvention,
): string {
  return `Calculate mid = ${low} + floor((${high} - ${low}) / 2) = ${mid} on ${convention} bounds -> read a[${mid}] = ${value}.`
}

export function explainDirectionChoice(
  mode: BinarySearchMode,
  mid: number,
  midValue: number,
  target: number,
): string {
  if (mode === "lower-bound") {
    return midValue < target
      ? `${midValue} < ${target}: eliminate [${mid}] and left half; advance low = ${mid + 1}.`
      : `${midValue} >= ${target}: keep ${mid} as upper bound and eliminate right tail (high = ${mid}).`
  }
  if (mode === "upper-bound") {
    return midValue <= target
      ? `${midValue} <= ${target}: advance past ${midValue}; set low = ${mid + 1}.`
      : `${midValue} > ${target}: ${midValue} exceeds ${target}; narrow right bound to high = ${mid}.`
  }
  if (midValue === target) {
    if (mode === "first") {
      return `${midValue} == ${target}: record candidate [${mid}] and shrink left (high = ${mid - 1}) for earlier matches.`
    }
    if (mode === "last") {
      return `${midValue} == ${target}: record candidate [${mid}] and search right (low = ${mid + 1}) for later matches.`
    }
    return `${midValue} == ${target}: match confirmed at index ${mid}.`
  }
  if (midValue < target) {
    return `${midValue} < ${target}: eliminate left half including index ${mid}; move low = ${mid + 1}.`
  }
  return `${midValue} > ${target}: eliminate right half including index ${mid}; move high = ${mid - 1}.`
}
