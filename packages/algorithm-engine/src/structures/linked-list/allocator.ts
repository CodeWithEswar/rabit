import { createSeededRng } from "../../validation/input-validation"
import type {
  LinkedListAllocationEntry,
  LinkedListAllocationMetadata,
  LinkedListKind,
  LinkedListMemoryLayoutModel,
  NodeId,
} from "./types"

export const DEFAULT_SIMULATED_HEAP_BASE = 0x1000
export const DEFAULT_ALIGNMENT_BYTES = 8
export const DEFAULT_VALUE_FIELD_BYTES = 4

export interface LinkedListAllocatorConfig {
  seed?: number
  baseAddress?: number
  alignmentBytes?: number
  valueBytes?: number
  referenceBytes?: number
}

export interface SeededLinkedListAllocator {
  readonly seed: number
  readonly alignmentBytes: number
  allocate(nodeId: NodeId, kind: LinkedListKind): LinkedListAllocationEntry
  release(nodeId: NodeId): LinkedListAllocationEntry | null
  getMetadata(): LinkedListAllocationMetadata
}

export function linkedListSupportsPrev(kind: LinkedListKind): boolean {
  return kind === "doubly" || kind === "circular-doubly"
}

export function isCircularLinkedListKind(kind: LinkedListKind): boolean {
  return kind === "circular-singly" || kind === "circular-doubly"
}

export function computeIllustrativeLinkedListMemory(
  kind: LinkedListKind,
  allocatedNodeCount: number,
  options: {
    valueBytes?: number
    referenceBytes?: 4 | 8
    alignmentBytes?: number
  } = {},
): LinkedListMemoryLayoutModel {
  const valueBytes = options.valueBytes ?? DEFAULT_VALUE_FIELD_BYTES
  const referenceBytes = options.referenceBytes ?? 8
  const alignmentBytes = options.alignmentBytes ?? referenceBytes
  const referenceFieldCount: 1 | 2 = linkedListSupportsPrev(kind) ? 2 : 1
  const rawValueBlock = Math.ceil(valueBytes / alignmentBytes) * alignmentBytes
  const paddingBytes = Math.max(0, rawValueBlock - valueBytes)
  const bytesPerNode =
    valueBytes + paddingBytes + referenceFieldCount * referenceBytes
  const count = Math.max(0, Math.trunc(allocatedNodeCount))
  const valueStorageBytes = count * valueBytes
  const paddingStorageBytes = count * paddingBytes
  const referenceStorageBytes = count * referenceFieldCount * referenceBytes
  const totalNodeStorageBytes = count * bytesPerNode

  return {
    kind,
    valueBytes,
    referenceBytes,
    alignmentBytes,
    paddingBytes,
    referenceFieldCount,
    bytesPerNode,
    allocatedNodeCount: count,
    totalNodeStorageBytes,
    valueStorageBytes,
    referenceStorageBytes,
    paddingStorageBytes,
    illustrative: true,
    formula: `${count} × (${valueBytes}B value${paddingBytes > 0 ? ` + ${paddingBytes}B padding` : ""} + ${referenceFieldCount} × ${referenceBytes}B ref) = ${totalNodeStorageBytes} B`,
    disclaimer:
      "Illustrative fixed-width C-style layout excluding VM object headers, GC tags, and allocator bookkeeping. Not actual JavaScript heap measurements.",
  }
}

export function formatSimulatedAddress(
  address: number,
  notation: "hex" | "decimal" = "hex",
): string {
  if (!Number.isFinite(address)) return "unavailable"
  const normalized = Math.max(0, Math.trunc(address))
  return notation === "hex"
    ? `0x${normalized.toString(16).toUpperCase().padStart(4, "0")}`
    : `${normalized}`
}

/**
 * Deterministic seeded simulated allocator emitting unique, 8-byte aligned,
 * noncontiguous addresses so logical traversal order is visibly decoupled from
 * numerical address ordering.
 */
export function createSeededLinkedListAllocator(
  config: LinkedListAllocatorConfig = {},
): SeededLinkedListAllocator {
  const seed = Math.trunc(config.seed ?? 20260401)
  const rng = createSeededRng(seed)
  const alignmentBytes = Math.max(4, config.alignmentBytes ?? DEFAULT_ALIGNMENT_BYTES)
  const baseAddress =
    Math.ceil((config.baseAddress ?? DEFAULT_SIMULATED_HEAP_BASE) / alignmentBytes) *
    alignmentBytes
  const referenceBytes: 4 | 8 = config.referenceBytes === 4 ? 4 : 8
  const valueBytes = config.valueBytes ?? DEFAULT_VALUE_FIELD_BYTES

  const usedAddresses = new Set<number>()
  const entriesByNode = new Map<NodeId, LinkedListAllocationEntry>()
  const freedPool: number[] = []
  let allocationOrder = 0
  let cursorAddress = baseAddress + Math.floor(rng() * 6) * alignmentBytes

  function nextNoncontiguousAddress(): number {
    if (freedPool.length > 0) {
      const reused = freedPool.shift()!
      if (!usedAddresses.has(reused)) {
        usedAddresses.add(reused)
        return reused
      }
    }
    // Noncontiguous stride with pseudorandom page gaps so node k never equals base + k * w
    const gapUnits = 3 + Math.floor(rng() * 11)
    let candidate = cursorAddress + gapUnits * alignmentBytes
    while (usedAddresses.has(candidate)) {
      candidate += 2 * alignmentBytes
    }
    cursorAddress = candidate
    usedAddresses.add(candidate)
    return candidate
  }

  return {
    seed,
    alignmentBytes,
    allocate(nodeId: NodeId, kind: LinkedListKind): LinkedListAllocationEntry {
      const existing = entriesByNode.get(nodeId)
      if (existing) {
        return existing
      }
      const layout = computeIllustrativeLinkedListMemory(kind, 1, {
        valueBytes,
        referenceBytes,
        alignmentBytes,
      })
      const entry: LinkedListAllocationEntry = {
        nodeId,
        simulatedAddress: nextNoncontiguousAddress(),
        bytesAllocated: layout.bytesPerNode,
        orderAllocated: allocationOrder++,
      }
      entriesByNode.set(nodeId, entry)
      return entry
    },
    release(nodeId: NodeId): LinkedListAllocationEntry | null {
      const entry = entriesByNode.get(nodeId)
      if (!entry) return null
      entriesByNode.delete(nodeId)
      usedAddresses.delete(entry.simulatedAddress)
      freedPool.push(entry.simulatedAddress)
      return entry
    },
    getMetadata(): LinkedListAllocationMetadata {
      return {
        seed,
        illustrative: true,
        allocationCount: entriesByNode.size,
        addressSpaceStart: baseAddress,
        alignmentBytes,
        entries: Array.from(entriesByNode.values()),
        disclaimer:
          "Simulated noncontiguous addresses allocated deterministically from seed; logical link order determines traversal.",
      }
    },
  }
}

/**
 * Computes noncontiguous addresses across an array of node IDs with seeded permutation
 * so simulated addresses do not follow a monotone sequence matching logical order.
 */
export function allocateNoncontiguousNodeAddresses(
  nodeIds: readonly NodeId[],
  kind: LinkedListKind,
  seed: number = 20260401,
): {
  addressesByNodeId: Record<NodeId, number>
  metadata: LinkedListAllocationMetadata
} {
  const allocator = createSeededLinkedListAllocator({ seed })
  const slots = nodeIds.map((id) => allocator.allocate(id, kind).simulatedAddress)
  const rng = createSeededRng(seed ^ 0x9e3779b9)

  // Shuffle assigned slot pool when >= 2 nodes so address order visibly differs from link order
  const shuffled = [...slots]
  if (shuffled.length >= 2) {
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1))
      const tmp = shuffled[i]!
      shuffled[i] = shuffled[j]!
      shuffled[j] = tmp
    }
    // Ensure not strictly sorted when n >= 3 so noncontiguous visual point is unmistakable
    if (shuffled.length >= 3) {
      const isSorted = shuffled.every((v, idx) => idx === 0 || shuffled[idx - 1]! < v)
      if (isSorted) {
        const last = shuffled[shuffled.length - 1]!
        shuffled[shuffled.length - 1] = shuffled[0]!
        shuffled[0] = last
      }
    }
  }

  const addressesByNodeId: Record<NodeId, number> = {}
  const baseMeta = allocator.getMetadata()
  const updatedEntries = nodeIds.map((nodeId, idx) => {
    const addr = shuffled[idx]!
    addressesByNodeId[nodeId] = addr
    const prevEntry = baseMeta.entries[idx]!
    return {
      ...prevEntry,
      simulatedAddress: addr,
    }
  })

  return {
    addressesByNodeId,
    metadata: {
      ...baseMeta,
      entries: updatedEntries,
    },
  }
}
