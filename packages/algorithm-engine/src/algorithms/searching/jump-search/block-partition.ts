import type { JumpBlock } from "../../../structures/search/jump-search-state"

export function computeBlockCount(length: number, jumpSize: number): number {
  if (length <= 0 || jumpSize <= 0) return 0
  return Math.ceil(length / jumpSize)
}

export function getBlockBounds(
  blockIndex: number,
  jumpSize: number,
  length: number,
): { start: number; end: number; endpoint: number; length: number } {
  const start = blockIndex * jumpSize
  const end = Math.min(start + jumpSize, length)
  return {
    start,
    end,
    endpoint: end - 1,
    length: Math.max(0, end - start),
  }
}

export function buildJumpBlocks(length: number, jumpSize: number): JumpBlock[] {
  if (length <= 0 || jumpSize <= 0) return []
  const count = computeBlockCount(length, jumpSize)
  const blocks: JumpBlock[] = []
  for (let index = 0; index < count; index++) {
    const bounds = getBlockBounds(index, jumpSize, length)
    blocks.push({
      index,
      start: bounds.start,
      end: bounds.end,
      endpoint: bounds.endpoint,
      length: bounds.length,
      status: "unvisited",
    })
  }
  return blocks
}

export function computeJumpTheoreticalBounds(length: number, jumpSize: number) {
  if (length <= 0 || jumpSize <= 0) {
    return {
      endpointBound: 0,
      scanBound: 0,
      combinedBound: 0,
      continuousCost: 0,
      automaticJumpSize: null as number | null,
      minimumDiscreteBound: 0,
    }
  }
  const endpointBound = Math.ceil(length / jumpSize)
  const scanBound = jumpSize
  const combinedBound = endpointBound + scanBound
  const continuousCost = length / jumpSize + jumpSize
  let minimumDiscreteBound = combinedBound
  for (let m = 1; m <= length; m++) {
    minimumDiscreteBound = Math.min(minimumDiscreteBound, Math.ceil(length / m) + m)
  }
  return {
    endpointBound,
    scanBound,
    combinedBound,
    continuousCost,
    automaticJumpSize: Math.max(1, Math.floor(Math.sqrt(length))),
    minimumDiscreteBound,
  }
}
