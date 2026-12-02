import type { UniversalVisualizationState } from "../../core/contracts"
import type { ExecutionEvent } from "../../core/events"
import type { RecursionFrame, RecursionNodeState } from "./call-frame"

export function cloneRecursionNodes(
  nodes: Readonly<Record<string, RecursionNodeState>>,
): Record<string, RecursionNodeState> {
  const out: Record<string, RecursionNodeState> = {}
  for (const [id, node] of Object.entries(nodes)) {
    out[id] = {
      ...node,
      childIds: [...node.childIds],
      values: [...node.values],
    }
  }
  return out
}

export function reduceRecursionEvent(
  next: UniversalVisualizationState,
  event: ExecutionEvent,
): boolean {
  switch (event.type) {
    case "recursion.entered": {
      const { frameId, parentId, depth, functionName, lo, hi, values, side } =
        event.payload
      const frame: RecursionFrame = {
        id: frameId,
        parentId,
        depth,
        functionName,
        lo,
        hi,
        mid: null,
        phase: "entered",
        side,
      }
      next.recursionFrames.push(frame)
      next.callStack.push({
        frameId,
        functionName,
        args: { lo, hi },
        locals: { length: hi - lo, depth },
        depth: depth + 1,
        locationKey: event.locationKey,
      })

      if (!next.recursionRootId && parentId === null) {
        next.recursionRootId = frameId
      }

      const existing = next.recursionNodes[frameId]
      next.recursionNodes[frameId] = {
        id: frameId,
        parentId,
        childIds: existing ? [...existing.childIds] : [],
        lo,
        hi,
        mid: existing?.mid ?? null,
        depth,
        status: "active",
        values: [...values],
        side,
      }

      if (parentId && next.recursionNodes[parentId]) {
        const pNode = next.recursionNodes[parentId]!
        if (!pNode.childIds.includes(frameId)) {
          pNode.childIds.push(frameId)
        }
      }

      next.activeRecursionFrameId = frameId
      next.activeRangeBounds = [lo, hi]
      next.activeMidpoint = null
      next.metrics.recursiveCalls += 1
      next.metrics.maxRecursionDepth = Math.max(
        next.metrics.maxRecursionDepth,
        next.recursionFrames.length,
      )
      return true
    }

    case "recursion.base_case": {
      const { frameId, lo, hi } = event.payload
      const frame = next.recursionFrames.find((f) => f.id === frameId)
      if (frame) {
        frame.phase = "base-case"
      }
      const node = next.recursionNodes[frameId]
      if (node) {
        node.status = "completed"
        node.completedAtStep = event.stepIndex
      }
      if (hi - lo === 1 && !next.completedIndices.includes(lo)) {
        next.completedIndices = [...next.completedIndices, lo].sort((a, b) => a - b)
      }
      next.metrics.baseCases += 1
      return true
    }

    case "range.split": {
      const { frameId, lo, mid, hi, leftId, rightId } = event.payload
      const frame = next.recursionFrames.find((f) => f.id === frameId)
      if (frame) {
        frame.mid = mid
      }
      const parentNode = next.recursionNodes[frameId]
      if (parentNode) {
        parentNode.mid = mid
        parentNode.childIds = [leftId, rightId]
        const depth = parentNode.depth + 1
        if (!next.recursionNodes[leftId]) {
          next.recursionNodes[leftId] = {
            id: leftId,
            parentId: frameId,
            childIds: [],
            lo,
            hi: mid,
            mid: null,
            depth,
            status: "pending",
            values: next.items.slice(lo, mid).map((item) => item.value),
            side: "left",
          }
        }
        if (!next.recursionNodes[rightId]) {
          next.recursionNodes[rightId] = {
            id: rightId,
            parentId: frameId,
            childIds: [],
            lo: mid,
            hi,
            mid: null,
            depth,
            status: "pending",
            values: next.items.slice(mid, hi).map((item) => item.value),
            side: "right",
          }
        }
      }
      next.activeMidpoint = mid
      return true
    }

    case "recursion.child_started": {
      const { parentId, branch } = event.payload
      const parentFrame = next.recursionFrames.find((f) => f.id === parentId)
      if (parentFrame) {
        parentFrame.phase =
          branch === "left" ? "left-recursion" : "right-recursion"
      }
      const parentNode = next.recursionNodes[parentId]
      if (parentNode) {
        parentNode.status = "waiting"
      }
      return true
    }

    case "recursion.child_completed": {
      const { parentId } = event.payload
      const parentNode = next.recursionNodes[parentId]
      if (parentNode) {
        parentNode.status = "active"
        next.activeRangeBounds = [parentNode.lo, parentNode.hi]
        next.activeMidpoint = parentNode.mid
      }
      return true
    }

    case "recursion.returned": {
      const { frameId, sortedValues } = event.payload
      const node = next.recursionNodes[frameId]
      if (node) {
        node.status = "completed"
        node.values = [...sortedValues]
        node.completedAtStep = event.stepIndex
      }
      const frameIdx = next.recursionFrames.findIndex((f) => f.id === frameId)
      if (frameIdx >= 0) {
        next.recursionFrames.splice(frameIdx, 1)
      }
      const callIdx = next.callStack.findIndex((f) => f.frameId === frameId)
      if (callIdx >= 0) {
        next.callStack.splice(callIdx, 1)
      }
      const parentTop = next.recursionFrames[next.recursionFrames.length - 1]
      next.activeRecursionFrameId = parentTop ? parentTop.id : null
      next.activeRangeBounds = parentTop ? [parentTop.lo, parentTop.hi] : null
      next.activeMidpoint = parentTop ? parentTop.mid : null
      if (parentTop && next.recursionNodes[parentTop.id]) {
        next.recursionNodes[parentTop.id]!.status = "active"
      }
      return true
    }

    default:
      return false
  }
}
