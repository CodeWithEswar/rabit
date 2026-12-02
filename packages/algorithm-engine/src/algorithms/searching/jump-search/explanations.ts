export function explainJumpEndpointTest(
  blockIndex: number,
  start: number,
  end: number,
  endpoint: number,
  value: number,
  target: number,
): string {
  if (value < target) {
    return `Block ${blockIndex} [${start}, ${end}) endpoint a[${endpoint}] = ${value} < ${target}: eliminate block and jump forward.`
  }
  return `Block ${blockIndex} [${start}, ${end}) endpoint a[${endpoint}] = ${value} >= ${target}: candidate block detected; switch from jumping to scanning.`
}

export function explainJumpScanStep(
  index: number,
  value: number,
  target: number,
): string {
  if (value === target) {
    return `Compare a[${index}] = ${value} with target ${target}: exact match found at index ${index}.`
  }
  if (value > target) {
    return `Compare a[${index}] = ${value} > ${target}: sorted order guarantees target is absent; terminate scan.`
  }
  return `Compare a[${index}] = ${value} < ${target}: advance sequential scan pointer.`
}
