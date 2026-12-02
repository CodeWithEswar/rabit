import type { UniversalVisualizationState } from "../../core/contracts"
import type { ExecutionEvent } from "../../core/events"
import {
  createRecursionFrameId,
  type RecursionFrame,
} from "../recursion/call-frame"
import type {
  PartitionInvariantStatus,
  QuickSortPartitionState,
} from "./partition-state"

export function clonePartitionState(
  partition: Readonly<QuickSortPartitionState> | null,
): QuickSortPartitionState | null {
  if (!partition) return null
  return {
    ...partition,
    candidates: partition.candidates.map((c) => ({ ...c })),
  }
}

function evaluatePartitionInvariant(
  state: Readonly<UniversalVisualizationState>,
  boundaryKind: PartitionInvariantStatus["boundaryKind"],
  stepIndex: number,
): PartitionInvariantStatus | null {
  const p = state.partitionState
  if (!p) return null
  const items = state.items
  const pivotIdx = p.finalizedPivotIndex ?? p.pivotIndex
  const pivotVal = p.pivotValue
  const pivotItem = items[pivotIdx]
  const pivotIdentityPreserved = Boolean(
    pivotItem && pivotItem.id === p.pivotElementId,
  )

  if (boundaryKind === "partition-complete" && p.finalizedPivotIndex !== null) {
    let leftOk = true
    for (let idx = p.lo; idx < p.finalizedPivotIndex; idx++) {
      if ((items[idx]?.value ?? 0) > pivotVal) {
        leftOk = false
        break
      }
    }
    let rightOk = true
    for (let idx = p.finalizedPivotIndex + 1; idx < p.hi; idx++) {
      if ((items[idx]?.value ?? 0) <= pivotVal) {
        rightOk = false
        break
      }
    }
    return {
      checkedAtStep: stepIndex,
      boundaryKind,
      leftPartitionOk: leftOk,
      rightPartitionOk: rightOk,
      unprocessedIntact: true,
      pivotIdentityPreserved,
      pivotExcludedFromChildren:
        p.finalizedPivotIndex >= p.lo && p.finalizedPivotIndex < p.hi,
      message:
        leftOk && rightOk && pivotIdentityPreserved
          ? `Verified: [${p.lo}, ${p.finalizedPivotIndex}) ≤ ${pivotVal} < [${p.finalizedPivotIndex + 1}, ${p.hi}); finalized pivot at [${p.finalizedPivotIndex}] excluded from child calls.`
          : "Partition post-condition invariant mismatch detected.",
    }
  }

  let leftOk = true
  for (let idx = p.lo; idx < p.i; idx++) {
    if ((items[idx]?.value ?? 0) > pivotVal) {
      leftOk = false
      break
    }
  }
  const scanLimit =
    boundaryKind === "scan-complete"
      ? p.hi - 1
      : Math.max(p.i, Math.min(p.hi - 1, p.j ?? p.i))
  let rightOk = true
  for (let idx = p.i; idx < scanLimit; idx++) {
    if ((items[idx]?.value ?? 0) <= pivotVal) {
      rightOk = false
      break
    }
  }

  return {
    checkedAtStep: stepIndex,
    boundaryKind,
    leftPartitionOk: leftOk,
    rightPartitionOk: rightOk,
    unprocessedIntact: boundaryKind === "scan-complete" || scanLimit <= p.hi - 1,
    pivotIdentityPreserved,
    pivotExcludedFromChildren: true,
    message:
      leftOk && rightOk && pivotIdentityPreserved
        ? boundaryKind === "scan-complete"
          ? `Scan complete: [${p.lo}, ${p.i}) ≤ ${pivotVal}, [${p.i}, ${p.hi - 1}) > ${pivotVal}, pivot at [${p.hi - 1}].`
          : `Invariant holds: [${p.lo}, ${p.i}) ≤ ${pivotVal}, [${p.i}, ${scanLimit}) > ${pivotVal}, [${scanLimit}, ${p.hi - 1}) unprocessed.`
        : "Partition invariant violation detected.",
  }
}

export function reducePartitionEvent(
  next: UniversalVisualizationState,
  event: ExecutionEvent,
): boolean {
  switch (event.type) {
    case "partition.started": {
      const { frameId, lo, hi, strategy } = event.payload
      next.pivotStrategy = strategy
      const frame = next.recursionFrames.find((f) => f.id === frameId)
      if (frame) frame.phase = "partitioning"
      const node = next.recursionNodes[frameId]
      if (node) node.status = "selecting-pivot"
      next.activeRangeBounds = [lo, hi]
      next.activeMidpoint = null
      next.pointers = {}
      next.lastPivotComparisonNote = null
      next.partitionState = {
        frameId,
        strategy,
        lo,
        hi,
        pivotElementId: next.items[hi - 1]?.id ?? "",
        pivotValue: next.items[hi - 1]?.value ?? 0,
        pivotIndex: hi - 1,
        selectedCandidateIndex: hi - 1,
        candidates: [],
        i: lo,
        j: null,
        phase: "selecting-pivot",
        finalizedPivotIndex: null,
        scanExhausted: false,
      }
      return true
    }

    case "pivot.candidates_identified": {
      const { frameId, candidates } = event.payload
      if (next.partitionState && next.partitionState.frameId === frameId) {
        next.partitionState.candidates = candidates.map((c) => ({ ...c }))
        next.partitionState.phase = "selecting-pivot"
      }
      next.activeIndices = candidates.map((c) => c.index)
      return true
    }

    case "pivot.candidate_compared": {
      const { leftCandidate, rightCandidate, note } = event.payload
      next.comparingIndices = [leftCandidate.index, rightCandidate.index]
      next.lastPivotComparisonNote = note
      return true
    }

    case "pivot.selected": {
      const { frameId, pivotIndex, pivotValue, pivotElementId } = event.payload
      if (next.partitionState && next.partitionState.frameId === frameId) {
        next.partitionState.pivotIndex = pivotIndex
        next.partitionState.selectedCandidateIndex = pivotIndex
        next.partitionState.pivotValue = pivotValue
        next.partitionState.pivotElementId = pivotElementId
        next.partitionState.phase = "selecting-pivot"
      }
      const frame = next.recursionFrames.find((f) => f.id === frameId)
      if (frame) frame.pivotValue = pivotValue
      const node = next.recursionNodes[frameId]
      if (node) {
        node.pivotValue = pivotValue
        node.status = "partitioning"
      }
      next.activeIndices = [pivotIndex]
      next.pointers.pivot = {
        name: "pivot",
        index: pivotIndex,
        role: "pivot",
      }
      return true
    }

    case "pivot.relocated": {
      const { frameId, fromIndex, toIndex, pivotValue, pivotElementId, relocated } =
        event.payload
      if (relocated && fromIndex !== toIndex) {
        const left = next.items[fromIndex]
        const right = next.items[toIndex]
        if (left && right) {
          next.items[fromIndex] = right
          next.items[toIndex] = left
          next.slots[fromIndex] = { ...right }
          next.slots[toIndex] = { ...left }
        }
        next.swappingIndices = [fromIndex, toIndex]
        next.activeIndices = [fromIndex, toIndex]
      } else {
        next.activeIndices = [toIndex]
      }
      if (next.partitionState && next.partitionState.frameId === frameId) {
        next.partitionState.pivotIndex = toIndex
        next.partitionState.pivotValue = pivotValue
        next.partitionState.pivotElementId = pivotElementId
        next.partitionState.phase = "relocating-pivot"
      }
      next.pointers.pivot = {
        name: "pivot",
        index: toIndex,
        role: "pivot",
      }
      return true
    }

    case "partition.boundary_moved": {
      const { frameId, nextI, includedIndex } = event.payload
      if (next.partitionState && next.partitionState.frameId === frameId) {
        next.partitionState.i = nextI
        next.partitionState.phase = "scanning"
      }
      next.pointers.i = {
        name: "i",
        index: nextI,
        role: "boundary",
      }
      next.activeIndices = [includedIndex]
      next.lastPartitionInvariant = evaluatePartitionInvariant(
        next,
        "step",
        event.stepIndex,
      )
      return true
    }

    case "partition.scan_completed": {
      const { frameId, boundaryIndex, pivotIndex } = event.payload
      if (next.partitionState && next.partitionState.frameId === frameId) {
        next.partitionState.i = boundaryIndex
        next.partitionState.j = null
        next.partitionState.scanExhausted = true
        next.partitionState.phase = "placing-pivot"
      }
      delete next.pointers.j
      next.pointers.i = {
        name: "i",
        index: boundaryIndex,
        role: "boundary",
      }
      next.pointers.pivot = {
        name: "pivot",
        index: pivotIndex,
        role: "pivot",
      }
      next.lastPartitionInvariant = evaluatePartitionInvariant(
        next,
        "scan-complete",
        event.stepIndex,
      )
      return true
    }

    case "pivot.placement_started": {
      const { frameId, fromIndex, toIndex, swapRequired } = event.payload
      if (next.partitionState && next.partitionState.frameId === frameId) {
        next.partitionState.phase = "placing-pivot"
      }
      next.activeIndices = swapRequired ? [fromIndex, toIndex] : [toIndex]
      return true
    }

    case "pivot.finalized": {
      const {
        frameId,
        finalIndex,
        pivotValue,
        pivotElementId,
        leftLo,
        leftHi,
        rightLo,
        rightHi,
        depth,
      } = event.payload
      if (next.partitionState && next.partitionState.frameId === frameId) {
        next.partitionState.pivotIndex = finalIndex
        next.partitionState.finalizedPivotIndex = finalIndex
        next.partitionState.phase = "completed"
      }
      if (!next.completedIndices.includes(finalIndex)) {
        next.completedIndices = [...next.completedIndices, finalIndex].sort(
          (a, b) => a - b,
        )
      }
      next.metrics.settledElements = next.completedIndices.length
      next.pointers.pivot = {
        name: "pivot",
        index: finalIndex,
        role: "pivot",
      }
      const frame = next.recursionFrames.find((f) => f.id === frameId)
      if (frame) {
        frame.finalizedPivotIndex = finalIndex
        frame.mid = finalIndex
      }
      const parentNode = next.recursionNodes[frameId]
      if (parentNode) {
        parentNode.finalizedPivotIndex = finalIndex
        parentNode.pivotValue = pivotValue
        parentNode.mid = finalIndex
        parentNode.status = "pivot-finalized"
        parentNode.values = next.items
          .slice(parentNode.lo, parentNode.hi)
          .map((item) => item.value)

        // Attach actual partition child placeholders (including empty [lo, p) / [p+1, hi) calls)
        const leftId = createRecursionFrameId(
          "quickSort",
          depth + 1,
          leftLo,
          leftHi,
          "left",
        )
        const rightId = createRecursionFrameId(
          "quickSort",
          depth + 1,
          rightLo,
          rightHi,
          "right",
        )
        parentNode.childIds = [leftId, rightId]
        if (!next.recursionNodes[leftId]) {
          next.recursionNodes[leftId] = {
            id: leftId,
            parentId: frameId,
            childIds: [],
            lo: leftLo,
            hi: leftHi,
            mid: null,
            depth: depth + 1,
            status: "pending",
            values: next.items.slice(leftLo, leftHi).map((x) => x.value),
            side: "left",
          }
        }
        if (!next.recursionNodes[rightId]) {
          next.recursionNodes[rightId] = {
            id: rightId,
            parentId: frameId,
            childIds: [],
            lo: rightLo,
            hi: rightHi,
            mid: null,
            depth: depth + 1,
            status: "pending",
            values: next.items.slice(rightLo, rightHi).map((x) => x.value),
            side: "right",
          }
        }
      }
      next.activeMidpoint = finalIndex
      next.activeIndices = [finalIndex]
      void pivotElementId
      next.lastPartitionInvariant = evaluatePartitionInvariant(
        next,
        "partition-complete",
        event.stepIndex,
      )
      return true
    }

    case "partition.completed": {
      const {
        frameId,
        depth,
        strategy,
        lo,
        hi,
        pivotIndex,
        pivotValue,
        pivotElementId,
        leftSize,
        rightSize,
        balanceScore,
        comparisons,
        swaps,
      } = event.payload
      const node = next.recursionNodes[frameId]
      if (node) {
        node.balanceScore = balanceScore
      }
      next.completedPartitions.push({
        stepIndex: event.stepIndex,
        frameId,
        depth,
        strategy,
        lo,
        hi,
        pivotValue,
        pivotElementId,
        pivotIndex,
        leftSize,
        rightSize,
        balanceScore,
        comparisons,
        swaps,
      })
      next.metrics.completedPartitions += 1
      return true
    }

    default: {
      // Type-safe helper ref
      const _unused: RecursionFrame | undefined = undefined
      void _unused
      return false
    }
  }
}
